'use client'

import Image from 'next/image'
import { useEffect, useState } from 'react'
import type { MediaItem } from '@/lib/media/types'
import { loadMediaLibrary } from '@/server/actions/media'

/**
 * 从素材库里选一个文件。
 *
 * 素材按需加载（打开时才拉取），避免每次进编辑页都把整个素材库塞进页面负载。
 * 同时保留「手动输入地址」的入口：有时素材来自外部托管，不该被硬拦在编辑器外面。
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
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const filtered = (items ?? []).filter((item) =>
    accept === 'video' ? item.kind === 'video' : item.kind === 'image',
  )

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-bg/90 p-4 md:p-10"
      onClick={onClose}
      role="presentation"
    >
      <div
        className="flex max-h-[85vh] w-full max-w-4xl flex-col border border-line bg-surface"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-line px-6 py-5">
          <p className="text-meta font-mono uppercase tracking-[0.24em] text-muted-foreground">
            {accept === 'video' ? '选择视频' : '选择图片'}
          </p>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer text-meta font-mono uppercase tracking-[0.24em] text-muted-foreground transition-colors duration-200 hover:text-ink"
          >
            关闭
          </button>
        </div>

        <div className="overflow-y-auto p-6">
          {items === null ? (
            <p className="text-body text-muted-foreground">正在读取素材库…</p>
          ) : filtered.length === 0 ? (
            <p className="text-body text-muted-foreground">
              素材库里还没有{accept === 'video' ? '视频' : '图片'}。先到「媒体」模块上传。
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
                或手动输入地址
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