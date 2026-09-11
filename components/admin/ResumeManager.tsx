'use client'

import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { useRef, useState } from 'react'
import { formatBytes } from '@/lib/format'
import type { ResumeFile } from '@/lib/site/types'
import { createUploadTicket, registerMedia } from '@/server/actions/media'
import {
  activateResumeVersion,
  createPrivateUploadTicket,
  deleteResumeVersion,
  saveResumeVersion,
} from '@/server/actions/resume'
import { uploadWithProgress } from './media/upload'
import { buttonClass } from './fields'

const MAX_PAGES = 30
/** 页面图片的目标宽度，兼顾清晰度与体积 */
const TARGET_PAGE_WIDTH = 1600

type Progress = {
  phase: string
  current: number
  total: number
}

export function ResumeManager({ versions }: { versions: ResumeFile[] }) {
  const router = useRouter()
  const inputRef = useRef<HTMLInputElement>(null)
  const [progress, setProgress] = useState<Progress | null>(null)
  const [notice, setNotice] = useState<{ tone: 'info' | 'error'; text: string } | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

  const active = versions.find((version) => version.isActive) ?? null

  async function handleFile(file: File) {
    setNotice(null)
    setProgress({ phase: '准备中', current: 0, total: 1 })

    try {
      // 1) 原始 PDF 存进私有桶 —— 前台与公网都拿不到
      setProgress({ phase: '归档原始 PDF', current: 0, total: 1 })
      const ticket = await createPrivateUploadTicket({
        fileName: file.name,
        sizeBytes: file.size,
      })
      if (!ticket.ok) {
        setNotice({ tone: 'error', text: ticket.error })
        return
      }
      await uploadWithProgress(ticket.signedUrl, file, 'application/pdf', () => {})

      // 2) 在浏览器里把每一页渲染成图片
      setProgress({ phase: '解析 PDF', current: 0, total: 1 })
      // 用 legacy 构建：pdf.js 6 依赖 Uint8Array.prototype.toHex() 等 2025 年才普及的新 API，
// 非 legacy 构建在老浏览器上解析带 /ID 字段的真实 PDF 时会直接报错。
// legacy 构建自带这些兼容垫片，是官方为老环境准备的版本。
      const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs')
      pdfjs.GlobalWorkerOptions.workerSrc = '/pdfjs/pdf.worker.min.mjs'

      const buffer = await file.arrayBuffer()
      const doc = await pdfjs.getDocument({ data: new Uint8Array(buffer) }).promise
      const pageCount = Math.min(doc.numPages, MAX_PAGES)

      const pageImages: string[] = []
      for (let index = 1; index <= pageCount; index += 1) {
        setProgress({ phase: '渲染页面', current: index, total: pageCount })

        const page = await doc.getPage(index)
        const base = page.getViewport({ scale: 1 })
        const scale = Math.min(3, TARGET_PAGE_WIDTH / base.width)
        const viewport = page.getViewport({ scale })

        const canvas = document.createElement('canvas')
        canvas.width = Math.round(viewport.width)
        canvas.height = Math.round(viewport.height)
        const context = canvas.getContext('2d')
        if (!context) throw new Error('浏览器不支持 canvas，无法渲染简历')

        await page.render({ canvas, canvasContext: context, viewport }).promise

        const blob = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob((result) => resolve(result), 'image/jpeg', 0.9),
        )
        if (!blob) throw new Error(`第 ${index} 页导出图片失败`)

        const imageTicket = await createUploadTicket({
          fileName: `${file.name}-p${index}.jpg`,
          mimeType: 'image/jpeg',
          sizeBytes: blob.size,
          folder: 'resume',
        })
        if (!imageTicket.ok) throw new Error(imageTicket.error)

        await uploadWithProgress(imageTicket.signedUrl, blob, 'image/jpeg', () => {})

        const registered = await registerMedia({
          storagePath: imageTicket.storagePath,
          publicUrl: imageTicket.publicUrl,
          kind: 'image',
          mimeType: 'image/jpeg',
          fileName: `${file.name} 第 ${index} 页`,
          sizeBytes: blob.size,
          width: canvas.width,
          height: canvas.height,
          folder: 'resume',
        })
        if (!registered.ok) throw new Error(registered.error)

        pageImages.push(imageTicket.publicUrl)
      }

      setProgress({ phase: '保存版本', current: pageCount, total: pageCount })
      const saved = await saveResumeVersion({
        originalPath: ticket.storagePath,
        fileName: file.name,
        sizeBytes: file.size,
        pageCount: doc.numPages,
        pageImages,
      })
      if (!saved.ok) {
        setNotice({ tone: 'error', text: saved.error })
        return
      }

      setNotice({
        tone: 'info',
        text:
          doc.numPages > MAX_PAGES
            ? `已保存（原始 PDF 共 ${doc.numPages} 页，只渲染了前 ${MAX_PAGES} 页）`
            : `已保存，共 ${pageCount} 页`,
      })
      router.refresh()
    } catch (error) {
      setNotice({
        tone: 'error',
        text: error instanceof Error ? error.message : '处理失败',
      })
    } finally {
      setProgress(null)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  async function run(id: string, task: () => Promise<{ ok: boolean; error?: string }>) {
    setNotice(null)
    setBusyId(id)
    try {
      const result = await task()
      if (result.ok) router.refresh()
      else setNotice({ tone: 'error', text: result.error ?? '操作失败' })
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="mt-12">
      <div className="border border-dashed border-line px-8 py-12 text-center">
        <p className="text-body text-ink">上传新的简历 PDF</p>
        <p className="mt-3 text-meta text-muted-foreground">
          上传后会在浏览器里逐页转成图片用于预览。
          <br />
          原始 PDF 存进私有桶，<strong className="text-ink">公网没有任何路径可以访问它</strong>。
        </p>
        <button
          type="button"
          disabled={progress !== null}
          onClick={() => inputRef.current?.click()}
          className={buttonClass + ' mt-8 px-6 py-3'}
        >
          {progress ? '处理中…' : '选择 PDF'}
        </button>
        <input
          ref={inputRef}
          type="file"
          accept="application/pdf"
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0]
            if (file) void handleFile(file)
          }}
        />
      </div>

      {progress ? (
        <div className="mt-6">
          <p className="text-meta font-mono text-muted-foreground">
            {progress.phase}
            {progress.total > 1 ? ` ${progress.current}/${progress.total}` : ''}
          </p>
          <div className="mt-3 h-px w-full bg-line">
            <div
              className="h-px bg-brand transition-[width] duration-200"
              style={{ width: `${Math.round((progress.current / progress.total) * 100)}%` }}
            />
          </div>
        </div>
      ) : null}

      {notice ? (
        <p
          role="status"
          className={
            'mt-6 text-body ' +
            (notice.tone === 'error' ? 'text-destructive' : 'text-muted-foreground')
          }
        >
          {notice.text}
        </p>
      ) : null}

      <section className="mt-14">
        <h2 className="text-meta font-mono uppercase tracking-[0.24em] text-muted-foreground">
          当前生效版本
        </h2>
        {active ? (
          <>
            <p className="mt-4 text-body text-ink">
              {active.fileName ?? '未命名'} · {active.pageCount ?? active.pageImages.length} 页 ·{' '}
              {formatBytes(active.sizeBytes ?? 0)}
            </p>
            <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {active.pageImages.map((url, index) => (
                <li key={url} className="relative aspect-[1/1.414] overflow-hidden border border-line bg-surface">
                  <Image
                    src={url}
                    alt={`简历第 ${index + 1} 页`}
                    fill
                    sizes="(max-width: 640px) 100vw, 320px"
                    className="object-contain"
                  />
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="mt-4 text-body text-muted-foreground">还没有上传简历。</p>
        )}
      </section>

      {versions.length > 1 ? (
        <section className="mt-14">
          <h2 className="text-meta font-mono uppercase tracking-[0.24em] text-muted-foreground">
            历史版本
          </h2>
          <ul className="mt-5 border-t border-line">
            {versions.map((version) => (
              <li
                key={version.id}
                className="flex flex-wrap items-center justify-between gap-4 border-b border-line py-4"
              >
                <div>
                  <p className="text-body text-ink">
                    {version.fileName ?? '未命名'}
                    {version.isActive ? (
                      <span className="ml-3 text-meta font-mono text-brand">当前</span>
                    ) : null}
                  </p>
                  <p className="mt-1 text-meta font-mono text-muted-foreground">
                    {new Date(version.uploadedAt).toLocaleString('zh-CN')} ·{' '}
                    {version.pageCount ?? version.pageImages.length} 页 ·{' '}
                    {formatBytes(version.sizeBytes ?? 0)}
                  </p>
                </div>
                <div className="flex gap-2">
                  {version.isActive ? null : (
                    <button
                      type="button"
                      disabled={busyId === version.id}
                      onClick={() => void run(version.id, () => activateResumeVersion(version.id))}
                      className={buttonClass}
                    >
                      设为当前
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={busyId === version.id || version.isActive}
                    onClick={() => {
                      if (!window.confirm('删除这个版本记录？页面图片会保留在素材库里。')) return
                      void run(version.id, () => deleteResumeVersion(version.id))
                    }}
                    className={buttonClass}
                  >
                    删除
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  )
}