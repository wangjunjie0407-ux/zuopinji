'use client'

import { usePathname } from 'next/navigation'
import { useEffect } from 'react'

/**
 * 滚动显现。
 *
 * 参考站（bigolab.com）用的是纯 CSS + 少量 JS，没有引入动效库。
 * 这里同样不依赖 IntersectionObserver —— 它只在相交状态变化时回调，
 * 被跳过的元素永远收不到通知，锚点跳转时会直接把内容留在隐藏状态。
 *
 * 两个必须遵守的实现约束，都是踩过坑才明白的：
 *
 * 1) 每次扫描都要**重新查询** DOM，不能在挂载时把元素列表固定下来。
 *    客户端导航（点击站内链接）不会重新挂载布局组件，只会替换页面内容；
 *    固定下来的旧列表里全是已经卸载的元素，新页面的元素永远不会被显现 ——
 *    表现就是「跳转后页面下半部分整片消失」。
 *
 * 2) 路由变化后要重新扫描。依赖 pathname 触发 effect 重跑。
 *
 * 判定条件是「元素顶端进入视口 92% 以内」，因此「在视口里」与
 * 「已经被滚到视口上方」都会显现。
 */
export function RevealOnScroll() {
  const pathname = usePathname()

  useEffect(() => {
    document.documentElement.dataset.revealActive = '1'

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      for (const el of document.querySelectorAll('[data-reveal], [data-reveal-media]')) {
        el.classList.add('is-revealed')
      }
      return
    }

    let frame = 0

    const sweep = () => {
      frame = 0
      const limit = window.innerHeight * 0.92
      // 每次扫描都现场查询，选择器里排除已显现的，既准确又不重复处理
      const pending = document.querySelectorAll<HTMLElement>(
        '[data-reveal]:not(.is-revealed), [data-reveal-media]:not(.is-revealed)',
      )
      for (const el of pending) {
        if (el.getBoundingClientRect().top < limit) el.classList.add('is-revealed')
      }
    }

    const schedule = () => {
      if (frame) return
      frame = window.requestAnimationFrame(sweep)
    }

    // 路由变化后先扫一次：新页面的首屏元素立刻进入
    sweep()

    // 再补扫两次：图片与字体加载会改变布局高度，可能把元素推进视口。
    // 只靠 load 事件不够，它一次页面加载只触发一次，客户端导航不会重新触发。
    const settle1 = window.setTimeout(schedule, 150)
    const settle2 = window.setTimeout(schedule, 600)

    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)

    return () => {
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      window.clearTimeout(settle1)
      window.clearTimeout(settle2)
      if (frame) window.cancelAnimationFrame(frame)
    }
  }, [pathname])

  return null
}