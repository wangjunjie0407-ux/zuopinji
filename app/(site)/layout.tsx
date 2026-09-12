import { MediaGuard } from '@/components/site/MediaGuard'
import { SiteFooter } from '@/components/site/SiteFooter'
import { RevealOnScroll } from '@/components/site/RevealOnScroll'
import { RouteProgress } from '@/components/site/RouteProgress'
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
      {/* 在 body 解析前打标记，避免「先显示再隐藏」的闪烁。JS 被禁用时不会设置，内容照常显示。 */}
      <script
        dangerouslySetInnerHTML={{
          // 第一句打标记让 CSS 隐藏待显现元素；第二句是自愈兜底 ——
          // 3 秒后如果动效逻辑还没启动（JS 被缓存成旧版本、加载失败等），
          // 就把标记撤掉，内容立刻全部可见。
          // 动效可以有失败模式，「整页空白」不能有。
          __html:
            "document.documentElement.dataset.revealReady='1';" +
            "setTimeout(function(){if(document.documentElement.dataset.revealActive!=='1'){delete document.documentElement.dataset.revealReady;}},3000);",
        }}
      />
      <MediaGuard />
      <RevealOnScroll />
      <RouteProgress />
      <SkipLink />
      <SiteHeader siteTitle={settings.siteTitle} />
      <main id="main">{children}</main>
      <SiteFooter siteTitle={settings.siteTitle} contact={contact} />
    </>
  )
}
