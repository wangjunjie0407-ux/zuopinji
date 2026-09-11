'use client'

import { useEffect } from 'react'

/**
 * 滚动显现。
 *
 * 参考站（bigolab.com）的做法是纯 CSS + 少量 JS，没有引入动效库 ——
 * 一个失焦到对焦的过渡换来整页的质感，比装 GSAP 划算得多。
 *
 * 这里刻意**不用 IntersectionObserver**：它只在相交状态发生变化时回调，
 * 因此「被跳过的元素」永远不会收到回调。锚点跳转、快速滚动、刷新后停在
 * 页面中段，都会让中间的元素直接从视口上方掠过 —— 用观察器实现时它们会
 * 永远停在隐藏状态，等于内容消失。直接按位置扫描没有这个盲区。
 *
 * 判定条件是「元素顶端已进入视口 92% 以内」，因此「在视口里」与
 * 「已经被滚到视口上方」都会显现。
 */
export function RevealOnScroll() {
  useEffect(() => {
    const targets = Array.from(
      document.querySelectorAll<HTMLElement>('[data-reveal], [data-reveal-media]'),
    )
    // 告诉布局里的兜底脚本「动效逻辑已启动」，避免它撤销隐藏标记
    document.documentElement.dataset.revealActive = '1'

    if (targets.length === 0) return

    const revealAll = () => {
      for (const el of targets) el.classList.add('is-revealed')
    }

    // 系统开启了「减少动效」就全部直接显示
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      revealAll()
      return
    }

    let frame = 0

    const sweep = () => {
      frame = 0
      const limit = window.innerHeight * 0.92
      for (const el of targets) {
        if (el.classList.contains('is-revealed')) continue
        if (el.getBoundingClientRect().top < limit) el.classList.add('is-revealed')
      }
    }

    const schedule = () => {
      if (frame) return
      frame = window.requestAnimationFrame(sweep)
    }

    // 先扫一次：首屏元素立即进入，不必等用户滚动
    sweep()

    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)

    return () => {
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      if (frame) window.cancelAnimationFrame(frame)
    }
  }, [])

  return null
}