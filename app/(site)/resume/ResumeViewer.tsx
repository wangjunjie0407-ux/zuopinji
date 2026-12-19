'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { ChevronLeft, ChevronRight, Maximize, Minimize, Minus, Plus } from 'lucide-react'
import styles from './resume.module.css'

export function ResumeViewer({ pages }: { pages: string[] }) {
  const [index, setIndex] = useState(0)
  const [zoom, setZoom] = useState(100)
  const [expanded, setExpanded] = useState(false)
  const [failed, setFailed] = useState<string | null>(null)
  const dialog = useRef<HTMLDialogElement>(null)

  // 原生模态框负责焦点约束、Esc 退出以及关闭后的焦点恢复。
  useEffect(() => {
    if (expanded) dialog.current?.showModal()
  }, [expanded])

  if (!pages.length) return <p className={styles.empty}>简历尚未上传。</p>

  function reader(full: boolean) {
    const src = pages[index]
    const multiple = pages.length > 1
    const width = Math.round((full ? 800 : 543) * zoom / 100)

    return (
      <>
        <div className={styles.toolbar}>
          <div className={styles.tools}>
            {multiple && (
              <button type="button" aria-label="上一页" disabled={index === 0} onClick={() => setIndex(index - 1)}>
                <ChevronLeft aria-hidden />
              </button>
            )}
            <span aria-live="polite" aria-atomic="true">{index + 1} / {pages.length}</span>
            {multiple && (
              <button type="button" aria-label="下一页" disabled={index === pages.length - 1} onClick={() => setIndex(index + 1)}>
                <ChevronRight aria-hidden />
              </button>
            )}
          </div>
          <div className={styles.tools}>
            <button type="button" aria-label="缩小" disabled={zoom === 75} onClick={() => setZoom(zoom - 25)}>
              <Minus aria-hidden />
            </button>
            <span aria-live="polite">{zoom}%</span>
            <button type="button" aria-label="放大" disabled={zoom === 200} onClick={() => setZoom(zoom + 25)}>
              <Plus aria-hidden />
            </button>
            <button
              type="button"
              className={styles.expand}
              aria-label={full ? '退出全屏' : '全屏阅读'}
              onClick={() => full ? dialog.current?.close() : setExpanded(true)}
            >
              {full ? <Minimize aria-hidden /> : <Maximize aria-hidden />}
            </button>
          </div>
        </div>
        <div key={src} role="region" aria-label="简历预览" tabIndex={0} className={styles.scroll}>
          {failed === src ? (
            <p className={styles.empty}>此页加载失败，请刷新页面重试。</p>
          ) : (
            <div className={styles.paper} style={{ width: `min(${zoom}%, ${width}px)` }}>
              <Image
                src={src}
                alt={`简历第 ${index + 1} 页`}
                fill
                sizes={`(max-width: 750px) ${zoom}vw, ${width}px`}
                className="object-contain"
                draggable={false}
                onError={() => setFailed(src)}
              />
            </div>
          )}
        </div>
      </>
    )
  }

  return (
    <div className={styles.viewer}>
      {reader(false)}
      <dialog
        className={styles.fullscreen}
        aria-label="简历全屏阅读"
        ref={dialog}
        onClose={() => setExpanded(false)}
      >
        {expanded && reader(true)}
      </dialog>
    </div>
  )
}
