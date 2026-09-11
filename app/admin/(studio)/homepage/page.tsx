import type { Metadata } from 'next'
import { HomepageManager } from '@/components/admin/HomepageManager'
import { PageHeader } from '@/components/admin/PageHeader'
import {
  getSiteSettings,
  listFeaturedProjects,
  listHomepageSections,
  listWorkflowSteps,
} from '@/server/queries/site'

export const metadata: Metadata = {
  title: '首页 · 作品集后台',
  robots: { index: false, follow: false },
}

export default async function AdminHomepagePage() {
  const [settings, sections, workflowSteps, projects] = await Promise.all([
    getSiteSettings(),
    listHomepageSections(),
    listWorkflowSteps(),
    listFeaturedProjects(),
  ])

  return (
    <div>
      <PageHeader
        eyebrow="Homepage"
        title="首页"
        description="首屏文案与主视觉、区块顺序与显隐、AI 工作流步骤，以及首页精选作品。"
      />
      <HomepageManager
        settings={settings}
        sections={sections}
        workflowSteps={workflowSteps}
        projects={projects}
      />
    </div>
  )
}