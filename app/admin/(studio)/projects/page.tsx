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

      <p className="mt-8 max-w-[70ch] border-l border-brand pl-5 text-body leading-relaxed text-muted-foreground">
        <strong className="text-ink">草稿不会出现在前台。</strong>
        要让访客看到，作品需要满足两个条件：有封面图，并且至少有一个内容模块。
        满足后点「发布」，前台立刻就能看到。
      </p>
      <ProjectList projects={projects} categories={categories} />
    </div>
  )
}