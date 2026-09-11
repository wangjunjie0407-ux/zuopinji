import { MediaGuard } from '@/components/site/MediaGuard'
import { SiteFooter } from '@/components/site/SiteFooter'
import { SiteHeader } from '@/components/site/SiteHeader'
import { SkipLink } from '@/components/site/SkipLink'
import { getSiteSettings, listContactChannels } from '@/server/queries/site'

// 前台强制动态渲染：内容以数据库为准，避免构建期依赖数据库或看到过期内容。
// 作品集流量小，正确性优先于缓存；将来若需要 ISR 可改为 revalidate。
export const dynamic = 'force-dynamic'

export default async function SiteLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const [settings, channels] = await Promise.all([
    getSiteSettings(),
    listContactChannels(),
  ])
  const contact = channels.filter((channel) => channel.published)

  return (
    <>
      <MediaGuard />
      <SkipLink />
      <SiteHeader siteTitle={settings.siteTitle} />
      <main id="main">{children}</main>
      <SiteFooter siteTitle={settings.siteTitle} contact={contact} />
    </>
  )
}