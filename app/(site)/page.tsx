import type { Metadata } from 'next'
import { Hero } from '@/components/site/Hero'
import {
  AboutPreview,
  ContactSection,
  SelectedWorks,
  SkillsGrid,
  Workflow,
} from '@/components/site/SiteSections'
import {
  getHomepageData,
  type HomepageData,
  type HomepageSectionView,
} from '@/server/queries/public-content'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  const data = await getHomepageData()
  return {
    title: data.settings.seoTitle ?? data.settings.siteTitle,
    description: data.settings.seoDescription ?? data.settings.siteSubtitle ?? undefined,
    openGraph: data.settings.ogImageUrl
      ? { images: [data.settings.ogImageUrl] }
      : undefined,
  }
}

/** 区块顺序与显隐来自数据库（后台「首页」模块可调） */
function renderSection(section: HomepageSectionView, data: HomepageData) {
  switch (section.key) {
    case 'hero':
      return (
        <Hero
          name={data.settings.heroName || data.settings.siteTitle}
          role={data.settings.heroRole ?? ''}
          tagline={data.settings.heroTagline ?? ''}
          mediaUrl={data.settings.heroMediaUrl}
          mediaType={data.settings.heroMediaType}
          posterUrl={data.settings.heroPosterUrl}
        />
      )
    case 'selected_works':
      return (
        <SelectedWorks
          projects={data.featured}
          title={section.title}
          subtitle={section.subtitle}
        />
      )
    case 'workflow':
      return (
        <Workflow
          steps={data.workflowSteps}
          title={section.title}
          subtitle={section.subtitle}
        />
      )
    case 'about_preview':
      return <AboutPreview about={data.about} />
    case 'skills':
      return <SkillsGrid skills={data.skills} title={section.title} />
    case 'contact':
      return <ContactSection channels={data.contact} />
    default:
      return null
  }
}

export default async function HomePage() {
  const data = await getHomepageData()

  return (
    <>
      {data.sections.map((section) => (
        <div key={section.key}>{renderSection(section, data)}</div>
      ))}
    </>
  )
}