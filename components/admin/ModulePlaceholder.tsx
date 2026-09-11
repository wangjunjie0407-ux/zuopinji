import type { AdminNavItem } from '@/lib/admin/nav'
import { PageHeader } from './PageHeader'

/**
 * 尚未实现的模块占位。
 *
 * 后台九个模块已经在导航里全部可见，未开工的用这个组件占位，
 * 避免点进去 404 —— 导航的可信度本身就是后台体验的一部分。
 */
export function ModulePlaceholder({
  item,
  phase,
  description,
}: {
  item: AdminNavItem
  phase: string
  description: string
}) {
  return (
    <div>
      <PageHeader eyebrow={item.en} title={item.zh} description={description} />
      <p className="mt-10 inline-block border border-line px-4 py-2 text-meta font-mono uppercase tracking-[0.24em] text-brand">
        计划于 {phase} 实现
      </p>
    </div>
  )
}