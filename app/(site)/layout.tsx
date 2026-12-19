import { MediaGuard } from '@/components/site/MediaGuard'
import { RouteProgress } from '@/components/site/RouteProgress'
import { SiteHeader } from '@/components/site/SiteHeader'
import { SkipLink } from '@/components/site/SkipLink'
import { getSiteSettings } from '@/server/queries/site'
import './portfolio.css'

export const dynamic = 'force-dynamic'

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const settings = await getSiteSettings()

  return (
    <div className="portfolio">
      <MediaGuard />
      <RouteProgress />
      <SkipLink />
      <div className="portfolio-wrap">
        <SiteHeader
          name={settings.heroName.trim() || settings.siteTitle}
          role={settings.heroRole}
        />
        <main id="main">{children}</main>
      </div>
    </div>
  )
}
