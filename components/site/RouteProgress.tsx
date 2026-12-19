'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'

/**
 * 手机端的跳转反馈。
 *
 * 站内跳转要等服务端返回，手机上这段等待没有任何提示，用户不知道
 * 自己有没有点中。这里做两件事：
 *   1. 点到站内链接的瞬间就显示一条细进度条（不等服务端）；
 *   2. 一直显示到路由真正变化（= 新页面到了）才收起；
 *      只有跳转彻底失败时才由 30 秒安全网收起。
 *
 * 只在手机上出现（md 以上不渲染），电脑端保持原样。
 */
export function RouteProgress() {
  const pathname = usePathname()
  const [from, setFrom] = useState<string | null>(null)

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0) return
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return

      const anchor = (event.target as HTMLElement | null)?.closest('a')
      if (!anchor) return

      const href = anchor.getAttribute('href')
      if (!href || !href.startsWith('/') || anchor.getAttribute('target') === '_blank') return
      // 分类只改变查询参数，usePathname 不会更新。
      if (href.split(/[?#]/)[0] === pathname) return

      setFrom(pathname)
    }

    document.addEventListener('click', onClick, true)
    return () => document.removeEventListener('click', onClick, true)
  }, [pathname])

  // 只在「跳转彻底失败」时才需要兜底，所以给一个很长的安全网（30 秒）。
  // 正常情况由下面的路由变化来收起，不会提前消失 —— 用户能看到
  // 「我点到了，正在加载」，而不是点了之后什么都没有。
  useEffect(() => {
    if (from === null) return
    const timer = setTimeout(() => setFrom(null), 30000)
    return () => clearTimeout(timer)
  }, [from])

  // 路由已经变了 = 新页面到了，进度条自动收起
  if (from === null || from !== pathname) return null

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[3px] overflow-hidden md:hidden"
    >
      <div className="route-progress-bar h-full w-1/4 bg-brand" />
    </div>
  )
}
