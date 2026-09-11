/**
 * 后台页面标题。
 *
 * 九个模块共用同一个标题层级：英文 mono 眉标 + 中文衬线大标题 + 可选说明。
 * 抽出来是因为「每个模块各写一套标题」迟早会写出四五种字号。
 */
export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow: string
  title: string
  description?: string
  actions?: React.ReactNode
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-6">
      <div>
        <p className="text-meta font-mono uppercase tracking-[0.3em] text-muted-foreground">
          {eyebrow}
        </p>
        <h1 className="mt-5 font-display text-[clamp(34px,3.6vw,54px)] leading-[1.08] tracking-[-0.01em] text-ink">
          {title}
        </h1>
        {description ? (
          <p className="mt-5 max-w-2xl text-body text-muted-foreground">
            {description}
          </p>
        ) : null}
      </div>
      {actions}
    </header>
  )
}