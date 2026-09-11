/**
 * 键盘用户的跳转链接。
 *
 * 默认视觉上隐藏，获得焦点时才出现 —— 这样鼠标用户不受影响，
 * 而用 Tab 浏览的人可以一次跳过页眉导航直达内容。
 */
export function SkipLink() {
  return (
    <a
      href="#main"
      className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:bg-ink focus:px-5 focus:py-3 focus:text-meta focus:font-mono focus:uppercase focus:tracking-[0.24em] focus:text-bg"
    >
      跳到主要内容
    </a>
  )
}