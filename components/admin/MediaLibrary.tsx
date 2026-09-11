'use client'

import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { useRef, useState } from 'react'
import { formatBytes } from '@/lib/format'
import type { MediaItem } from '@/lib/media/types'
import { createUploadTicket, deleteMedia, registerMedia } from '@/server/actions/media'
import { readImageSize, readVideoMeta, uploadWithProgress } from './media/upload'

type QueueStatus = 'preparing' | 'uploading' | 'registering' | 'done' | 'error'

type QueueEntry = {
  id: string
  name: string
  percent: number
  status: QueueStatus
  error?: string
}

const STATUS_LABEL: Record<QueueStatus, string> = {
  preparing: '读取中',
  uploading: '上传中',
  registering: '登记中',
  done: '完成',
  error: '失败',
}

function formatDuration(ms: number | null): string | null {
  if (!ms || ms <= 0) return null
  const total = Math.round(ms / 1000)
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`
}

export function MediaLibrary({ items }: { items: MediaItem[] }) {
  const router = useRouter()
  const inputRef = useRef<HTMLInputElement>(null)
  const [queue, setQueue] = useState<QueueEntry[]>([])
  const [dragging, setDragging] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [notice, setNotice] = useState<{ tone: 'info' | 'error'; text: string } | null>(null)

  const patchEntry = (id: string, patch: Partial<QueueEntry>) =>
    setQueue((current) =>
      current.map((entry) => (entry.id === id ? { ...entry, ...patch } : entry)),
    )

  async function uploadOne(file: File) {
    const id = crypto.randomUUID()
    setQueue((current) => [
      ...current,
      { id, name: file.name, percent: 0, status: 'preparing' },
    ])
    const fail = (message: string) => patchEntry(id, { status: 'error', error: message })

    // 1) 本地读取元数据；视频顺带抽封面帧
    let width: number | null = null
    let height: number | null = null
    let durationMs: number | null = null
    let posterBlob: Blob | null = null

    if (file.type.startsWith('image/')) {
      const size = await readImageSize(file)
      width = size?.width ?? null
      height = size?.height ?? null
    } else if (file.type.startsWith('video/')) {
      const meta = await readVideoMeta(file)
      width = meta.width || null
      height = meta.height || null
      durationMs = meta.durationMs || null
      posterBlob = meta.poster
    }

    // 2) 申请直传票据（类型与体积上限在服务端判定）
    const ticket = await createUploadTicket({
      fileName: file.name,
      mimeType: file.type,
      sizeBytes: file.size,
      folder: 'library',
    })
    if (!ticket.ok) {
      fail(ticket.error)
      return
    }

    // 3) 直接传到 Supabase Storage，不经过 Next.js
    patchEntry(id, { status: 'uploading' })
    try {
      await uploadWithProgress(ticket.signedUrl, file, file.type, (percent) =>
        patchEntry(id, { percent }),
      )
    } catch (error) {
      fail(error instanceof Error ? error.message : '上传失败')
      return
    }

    // 4) 封面帧作为独立素材登记；失败不影响视频本身
    let posterUrl: string | null = null
    if (posterBlob) {
      const posterTicket = await createUploadTicket({
        fileName: `${file.name}-poster.jpg`,
        mimeType: 'image/jpeg',
        sizeBytes: posterBlob.size,
        folder: 'library',
      })
      if (posterTicket.ok) {
        try {
          await uploadWithProgress(posterTicket.signedUrl, posterBlob, 'image/jpeg', () => {})
          const posterRegistered = await registerMedia({
            storagePath: posterTicket.storagePath,
            publicUrl: posterTicket.publicUrl,
            kind: 'image',
            mimeType: 'image/jpeg',
            fileName: `${file.name}（封面帧）`,
            sizeBytes: posterBlob.size,
            folder: 'library',
          })
          if (posterRegistered.ok) posterUrl = posterTicket.publicUrl
        } catch {
          // 抽帧失败不该让视频上传失败
        }
      }
    }

    // 5) 登记到素材库
    patchEntry(id, { status: 'registering' })
    const registered = await registerMedia({
      storagePath: ticket.storagePath,
      publicUrl: ticket.publicUrl,
      kind: ticket.kind,
      mimeType: file.type,
      fileName: file.name,
      sizeBytes: file.size,
      width,
      height,
      durationMs,
      posterUrl,
      folder: 'library',
    })
    if (!registered.ok) {
      fail(registered.error)
      return
    }

    patchEntry(id, { status: 'done', percent: 100 })
    router.refresh()
    setTimeout(
      () => setQueue((current) => current.filter((entry) => entry.id !== id)),
      1500,
    )
  }

  async function handleFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return
    setNotice(null)
    for (const file of Array.from(fileList)) {
      await uploadOne(file)
    }
    if (inputRef.current) inputRef.current.value = ''
  }

  async function handleDelete(item: MediaItem) {
    setNotice(null)
    setDeletingId(item.id)
    try {
      const result = await deleteMedia(item.id)
      if (result.ok) {
        router.refresh()
      } else {
        setNotice({
          tone: 'error',
          text: result.references?.length
            ? `${result.error}：${result.references.join('、')}`
            : result.error,
        })
      }
    } finally {
      setDeletingId(null)
    }
  }

  async function handleCopy(item: MediaItem) {
    try {
      await navigator.clipboard.writeText(item.publicUrl)
      setNotice({ tone: 'info', text: '地址已复制到剪贴板' })
    } catch {
      setNotice({ tone: 'error', text: '复制失败，请手动选择地址' })
    }
  }

  const totalBytes = items.reduce((sum, item) => sum + (item.sizeBytes ?? 0), 0)

  return (
    <div className="mt-12">
      <div
        onDragOver={(event) => {
          event.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault()
          setDragging(false)
          void handleFiles(event.dataTransfer.files)
        }}
        className={
          'border border-dashed px-8 py-14 text-center transition-colors duration-200 ' +
          (dragging ? 'border-brand bg-surface' : 'border-line')
        }
      >
        <p className="text-body text-ink">把文件拖到这里</p>
        <p className="mt-3 text-meta font-mono uppercase tracking-[0.24em] text-muted-foreground">
          图片 / 视频 · 可多选
        </p>
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="mt-8 cursor-pointer border border-ink px-6 py-3 text-meta font-mono uppercase tracking-[0.24em] text-ink transition-colors duration-200 hover:bg-ink hover:text-bg"
        >
          选择文件
        </button>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept="image/*,video/*"
          className="hidden"
          onChange={(event) => void handleFiles(event.target.files)}
        />
      </div>

      {notice ? (
        <p
          role="status"
          className={
            'mt-5 text-body ' +
            (notice.tone === 'error' ? 'text-destructive' : 'text-muted-foreground')
          }
        >
          {notice.text}
        </p>
      ) : null}

      {queue.length > 0 ? (
        <ul className="mt-8 divide-y divide-line border-y border-line">
          {queue.map((entry) => (
            <li key={entry.id} className="py-4">
              <div className="flex items-center justify-between gap-6">
                <span className="truncate text-body text-ink">{entry.name}</span>
                <span
                  className={
                    'shrink-0 text-meta font-mono uppercase tracking-[0.2em] ' +
                    (entry.status === 'error'
                      ? 'text-destructive'
                      : 'text-muted-foreground')
                  }
                >
                  {STATUS_LABEL[entry.status]}
                  {entry.status === 'uploading' ? ` ${entry.percent}%` : ''}
                </span>
              </div>
              {entry.status === 'error' ? (
                <p className="mt-2 text-meta text-destructive">{entry.error}</p>
              ) : (
                <div className="mt-3 h-px w-full bg-line">
                  <div
                    className="h-px bg-brand transition-[width] duration-200"
                    style={{ width: `${entry.percent}%` }}
                  />
                </div>
              )}
            </li>
          ))}
        </ul>
      ) : null}

      <div className="mt-14 flex items-baseline justify-between">
        <h2 className="text-meta font-mono uppercase tracking-[0.24em] text-muted-foreground">
          素材库
        </h2>
        <p className="text-meta font-mono text-muted-foreground">
          {items.length} 个 · {formatBytes(totalBytes)}
        </p>
      </div>

      {items.length === 0 ? (
        <p className="mt-6 text-body text-muted-foreground">
          还没有素材。上传第一张图片或第一个视频吧。
        </p>
      ) : (
        <ul className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {items.map((item) => {
            const preview = item.kind === 'video' ? item.posterUrl : item.publicUrl
            const duration = formatDuration(item.durationMs)
            return (
              <li key={item.id} className="border border-line bg-surface">
                <div className="relative aspect-video overflow-hidden bg-bg">
                  {preview ? (
                    <Image
                      src={preview}
                      alt={item.alt ?? item.fileName ?? ''}
                      fill
                      sizes="(max-width: 640px) 50vw, 280px"
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-meta font-mono uppercase tracking-[0.24em] text-muted-foreground">
                      {item.kind === 'video' ? '视频' : '素材'}
                    </div>
                  )}
                  {duration ? (
                    <span className="absolute right-2 bottom-2 bg-bg/85 px-2 py-1 text-meta font-mono text-ink">
                      {duration}
                    </span>
                  ) : null}
                </div>
                <div className="p-4">
                  <p className="truncate text-body text-ink">
                    {item.fileName ?? item.storagePath}
                  </p>
                  <p className="mt-1.5 text-meta font-mono text-muted-foreground">
                    {formatBytes(item.sizeBytes ?? 0)}
                    {item.width && item.height ? ` · ${item.width}×${item.height}` : ''}
                  </p>
                  <div className="mt-4 flex gap-4">
                    <button
                      type="button"
                      onClick={() => void handleCopy(item)}
                      className="cursor-pointer text-meta font-mono uppercase tracking-[0.2em] text-muted-foreground transition-colors duration-200 hover:text-ink"
                    >
                      复制地址
                    </button>
                    <button
                      type="button"
                      disabled={deletingId === item.id}
                      onClick={() => void handleDelete(item)}
                      className="cursor-pointer text-meta font-mono uppercase tracking-[0.2em] text-muted-foreground transition-colors duration-200 hover:text-destructive disabled:opacity-50"
                    >
                      {deletingId === item.id ? '删除中…' : '删除'}
                    </button>
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}