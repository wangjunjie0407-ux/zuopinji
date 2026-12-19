'use client'

import Image from 'next/image'
import { useEffect, useRef, useState } from 'react'
import { MAX_VIDEO_MB } from '@/lib/media/constants'
import type { MediaItem } from '@/lib/media/types'
import { loadMediaLibrary } from '@/server/actions/media'
import { uploadMediaFile } from './media/upload-one'

/**
 * 从素材库里选一个文件，也可以直接在这里上传新文件。
 *
 * 加「上传新文件」是因为原来的流程要求先跑去媒体模块上传、再回来选，
 * 而人恰恰是在打开选择器这一刻才意识到「我还没传」。
 *
 * 同时保留「手动输入地址」：素材托管在外部时仍可用。
 */
export function MediaPicker({
  accept,
  onSelect,
  onClose,
}: {
  accept: 'image' | 'video'
  onSelect: (url: string) => void
  onClose: () => void
}) {
  const [items, setItems] = useState<MediaItem[] | null>(null)
  const [manualUrl, setManualUrl] = useState('')
  const [progress, setProgress] = useState<{ percent: number; phase: string } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const reload = () => {
    void loadMediaLibrary().then(setItems)
  }

  useEffect(() => {
    let cancelled = false
    void loadMediaLibrary().then((list) => {
      if (!cancelled) setItems(list)
    })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !progress) onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose, progress])

  async function handleUpload(file: File) {
    setError(null)
    setProgress({ percent: 0, phase: '准备中' })
    try {
      const { item } = await uploadMediaFile(file, {
        folder: 'library',
        onProgress: (percent, phase) => setProgress({ percent, phase }),
      })
      reload()
      onSelect(item.publicUrl)
      onClose()
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : '上传失败')
    } finally {
      setProgress(null)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  const filtered = (items ?? []).filter((item) =>
    accept === 'video' ? item.kind === 'video' : item.kind === 'image',
  )
  const label = accept === 'video' ? '视频' : '图片'

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-bg/90 p-4 md:p-10"
      onClick={() => {
        if (!progress) onClose()
      }}
      role="presentation"
    >
      <div
        className="flex max-h-[88vh] w-full max-w-4xl flex-col border border-line bg-surface"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-line px-6 py-5">
          <p className="text-meta font-mono uppercase tracking-[0.24em] text-muted-foreground">
            选择{label}
          </p>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer text-meta font-mono uppercase tracking-[0.24em] text-muted-foreground transition-colors duration-200 hover:text-ink"
          >
            关闭
          </button>
        </div>

        {/* 直接上传：不必先跑去媒体模块 */}
        <div className="border-b border-line px-6 py-5">
          {progress ? (
            <div>
              <p className="text-meta font-mono text-muted-foreground">
                {progress.phase}
                {progress.phase === '上传中' || progress.phase === '本机压缩中' ? ` ${progress.percent}%` : ''}
              </p>
              <div className="mt-3 h-px w-full bg-line">
                <div
                  className="h-px bg-brand transition-[width] duration-200"
                  style={{ width: `${progress.percent}%` }}
                />
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="cursor-pointer bg-ink px-5 py-3 text-meta font-mono uppercase tracking-[0.2em] text-bg transition-colors duration-200 hover:bg-brand"
              >
                上传新{label}
              </button>
              <span className="text-meta text-muted-foreground">
                或者从下面的素材库里选一个
              </span>
              {accept === 'video' && (
                <p className="w-full text-meta text-muted-foreground">
                  超过 {MAX_VIDEO_MB} MB 的视频会先在本机压缩为播放版，原片保持不变。
                </p>
              )}
              <input
                ref={inputRef}
                type="file"
                accept={accept === 'video' ? 'video/*' : 'image/*'}
                className="hidden"
                onChange={(event) => {
                  const file = event.target.files?.[0]
                  if (file) void handleUpload(file)
                }}
              />
            </div>
          )}
          {error ? (
            <p role="alert" className="mt-3 text-meta text-destructive">
              {error}
            </p>
          ) : null}
        </div>

        <div className="overflow-y-auto p-6">
          {items === null ? (
            <p className="text-body text-muted-foreground">正在读取素材库…</p>
          ) : filtered.length === 0 ? (
            <p className="text-body text-muted-foreground">
              素材库里还没有{label}。用上面的「上传新{label}」直接传一个。
            </p>
          ) : (
            <ul className="grid gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {filtered.map((item) => {
                const preview = item.kind === 'video' ? item.posterUrl : item.publicUrl
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => {
                        onSelect(item.publicUrl)
                        onClose()
                      }}
                      className="w-full cursor-pointer border border-line text-left transition-colors duration-200 hover:border-ink"
                    >
                      <div className="relative aspect-video bg-bg">
                        {preview ? (
                          <Image
                            src={preview}
                            alt=""
                            fill
                            sizes="200px"
                            className="object-cover"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center text-meta font-mono text-muted-foreground">
                            {item.kind === 'video' ? '视频' : '素材'}
                          </div>
                        )}
                      </div>
                      <p className="truncate px-3 py-2 text-meta text-muted-foreground">
                        {item.fileName ?? item.storagePath}
                      </p>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        <div className="border-t border-line px-6 py-5">
          <label className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <span className="flex-1">
              <span className="block text-meta font-mono uppercase tracking-[0.24em] text-muted-foreground">
                或手动输入地址（素材托管在外部时用）
              </span>
              <input
                value={manualUrl}
                onChange={(event) => setManualUrl(event.target.value)}
                placeholder="https://…"
                className="mt-3 w-full border border-line bg-bg px-4 py-3 text-body text-ink outline-none focus:border-ink"
              />
            </span>
            <button
              type="button"
              onClick={() => {
                if (!manualUrl.trim()) return
                onSelect(manualUrl.trim())
                onClose()
              }}
              className="cursor-pointer border border-ink px-5 py-3 text-meta font-mono uppercase tracking-[0.24em] text-ink transition-colors duration-200 hover:bg-ink hover:text-bg"
            >
              使用
            </button>
          </label>
        </div>
      </div>
    </div>
  )
}
