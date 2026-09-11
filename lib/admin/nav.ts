/**
 * 后台导航的单一来源。
 *
 * 侧边栏、移动端横向导航、以及各页面标题的英文眉标都从这里取，
 * 避免九个模块在多个地方各写一份而对不上。
 */
export type AdminNavItem = {
  href: string
  /** 中文名，用于侧边栏与页面标题 */
  zh: string
  /** 英文名，用于页面标题的 mono 眉标，保持 Portfolio Studio 的专业感 */
  en: string
}

export const ADMIN_NAV: readonly AdminNavItem[] = [
  { href: '/admin', zh: '概览', en: 'Dashboard' },
  { href: '/admin/projects', zh: '作品', en: 'Projects' },
  { href: '/admin/media', zh: '媒体', en: 'Media' },
  { href: '/admin/homepage', zh: '首页', en: 'Homepage' },
  { href: '/admin/about', zh: '关于', en: 'About' },
  { href: '/admin/skills', zh: '技能', en: 'Skills' },
  { href: '/admin/resume', zh: '简历', en: 'Resume' },
  { href: '/admin/contact', zh: '联系', en: 'Contact' },
  { href: '/admin/settings', zh: '设置', en: 'Settings' },
] as const

/** 判断某个导航项是否为当前页。'/admin' 需要精确匹配，否则会一直高亮。 */
export function isNavItemActive(href: string, pathname: string): boolean {
  if (href === '/admin') return pathname === '/admin'
  return pathname === href || pathname.startsWith(href + '/')
}
/** 按 href 取导航项。找不到就抛错，避免占位页悄悄用了错误的标题。 */
export function getNavItem(href: string): AdminNavItem {
  const item = ADMIN_NAV.find((entry) => entry.href === href)
  if (!item) throw new Error(`导航中不存在 ${href}`)
  return item
}