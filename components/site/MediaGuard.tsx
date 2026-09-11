'use client'

import { useEffect } from 'react'

/**
 * 媒体预览保护。
 *
 * 必须诚实：浏览器能渲染的东西就能被截图或从开发者工具里拿到，
 * 这里做的是「不让访客顺手保存」，不是「无法获取」。
 * 真正有效的是传输层——前台只输出优化后的展示尺寸，
 * 原始大图与原始 PDF 都从不通过公网提供（见 PROJECT_PLAN 6.8 / 6.9）。
 */
export function MediaGuard() {
  useEffect(() => {
    const onContextMenu = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null
      if (target?.closest('img, video, picture, source')) event.preventDefault()
    }

    const onDragStart = (event: DragEvent) => {
      const target = event.target as HTMLElement | null
      if (target?.closest('img, video')) event.preventDefault()
    }

    document.addEventListener('contextmenu', onContextMenu)
    document.addEventListener('dragstart', onDragStart)
    return () => {
      document.removeEventListener('contextmenu', onContextMenu)
      document.removeEventListener('dragstart', onDragStart)
    }
  }, [])

  return null
}