import type { AdminNavItem } from '@/lib/admin/nav'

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
      <p className="text-meta font-mono uppercase tracking-[0.2em] text-muted-foreground">
        {item.en}
      </p>
      <h1 className="mt-4 font-display text-section text-ink">{item.zh}</h1>
      <p className="mt-8 max-w-2xl text-body text-muted-foreground">{description}</p>
      <p className="mt-6 text-meta font-mono uppercase tracking-[0.2em] text-brand">
        计划于 {phase} 实现
      </p>
    </div>
  )
}