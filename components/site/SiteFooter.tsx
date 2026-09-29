import { contactHref, isExternalHref } from '@/lib/site/contact'
import type { ContactChannel } from '@/lib/site/types'

export function SiteFooter({
  siteTitle,
  contact,
}: {
  siteTitle: string
  contact: ContactChannel[]
}) {
  return (
    <footer className="mt-section border-t border-line px-6 py-12 md:px-10">
      <div className="mx-auto flex max-w-[1600px] flex-wrap items-end justify-between gap-8">
        <div>
          <p className="font-display text-[clamp(22px,2vw,30px)] text-ink">{siteTitle}</p>
          <p className="mt-3 text-meta font-mono uppercase tracking-[0.24em] text-muted-foreground">
            {new Date().getFullYear()}
          </p>
        </div>

        <ul className="flex flex-wrap gap-6">
          {contact.map((channel) => {
            const href = contactHref(channel)
            return href ? (
              <li key={channel.id}>
                <a
                  href={href}
                  {...(isExternalHref(href) ? { target: '_blank', rel: 'noreferrer' } : {})}
                  className="text-meta font-mono uppercase tracking-[0.24em] text-muted-foreground transition-colors duration-200 hover:text-ink"
                >
                  {channel.label}
                </a>
              </li>
            ) : (
              // 没有链接的（如微信）把值一并显示，否则页脚只剩一个标签没有用处
              <li
                key={channel.id}
                className="text-meta font-mono uppercase tracking-[0.24em] text-muted-foreground"
              >
                {channel.value ? `${channel.label} · ${channel.value}` : channel.label}
              </li>
            )
          })}
        </ul>
      </div>

      <p className="mx-auto mt-10 max-w-[1600px] text-meta text-muted-foreground/70">
        站内作品仅供浏览，未提供下载。如需合作请通过上方方式联系。
      </p>
    </footer>
  )
}