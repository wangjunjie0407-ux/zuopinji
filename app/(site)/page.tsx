import type { Metadata } from 'next'
import { Hero } from '@/components/site/Hero'
import { SiteFooter } from '@/components/site/SiteFooter'
import { SelectedWorks } from '@/components/site/SiteSections'
import { getHomepageData } from '@/server/queries/public'
import { getSiteSettings } from '@/server/queries/site'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings()
  return {
    title: settings.seoTitle ?? settings.siteTitle,
    description: settings.seoDescription ?? settings.siteSubtitle ?? undefined,
    openGraph: settings.ogImageUrl ? { images: [settings.ogImageUrl] } : undefined,
  }
}

export default async function HomePage() {
  const { settings, sections, featured } = await getHomepageData()
  const name = settings.heroName.trim() || settings.siteTitle
  const hasHero = sections.some((s) => s.key === 'hero')
  const heroFirst = sections.find((s) => ['hero', 'selected_works'].includes(s.key))?.key === 'hero'
  const cards = heroFirst && featured.length > 1 ? featured.slice(1) : featured

  return (
    <>
      {!hasHero && <h1 className="sr-only">{name} · 作品集</h1>}
      {sections.map(({ key, title, subtitle }) => {
        if (key === 'hero') {
          return (
            <Hero
              key={key}
              name={name}
              role={settings.heroRole ?? ''}
              tagline={settings.heroTagline ?? ''}
              mediaUrl={settings.heroMediaUrl}
              mediaType={settings.heroMediaType}
              posterUrl={settings.heroPosterUrl}
              projects={featured.map(({ slug, title, coverImageUrl, posterUrl, coverVideoUrl }) =>
                ({ slug, title, coverImageUrl, posterUrl, coverVideoUrl }),
              )}
            />
          )
        }
        if (key === 'selected_works') {
          return <SelectedWorks key={key} projects={cards} title={title} subtitle={subtitle} />
        }
        return null
      })}
      <SiteFooter sections={sections} />
    </>
  )
}
