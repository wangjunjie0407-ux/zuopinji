import type { Metadata } from 'next'
import { PageHeader } from '@/components/admin/PageHeader'
import { ProjectList } from '@/components/admin/ProjectList'
import { listCategories, listProjects } from '@/server/queries/projects'

export const metadata: Metadata = {
  title: '作品 · 作品集后台',
  robots: { index: false, follow: false },
}

export default async function AdminProjectsPage() {
  const [projects, categories] = await Promise.all([listProjects(), listCategories()])

  return (
    <div>
      <PageHeader
        eyebrow="Projects"
        title="作品"
        description="新建、编辑、排序与发布作品。拖动左侧手柄可以调整顺序。"
      />
      <ProjectList projects={projects} categories={categories} />
    </div>
  )
}