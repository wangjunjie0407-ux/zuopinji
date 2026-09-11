import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { PageHeader } from '@/components/admin/PageHeader'
import { ProjectEditor } from '@/components/admin/ProjectEditor'
import { getProjectDetail, listCategories } from '@/server/queries/projects'

export const metadata: Metadata = {
  title: '编辑作品 · 作品集后台',
  robots: { index: false, follow: false },
}

export default async function ProjectEditorPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const [project, categories] = await Promise.all([
    getProjectDetail(id),
    listCategories(),
  ])
  if (!project) notFound()

  return (
    <div>
      <PageHeader
        eyebrow="Projects"
        title={project.title}
        description={`最后更新：${new Date(project.updatedAt).toLocaleString('zh-CN')}`}
        actions={
          <Link
            href="/admin/projects"
            className="text-meta font-mono uppercase tracking-[0.24em] text-muted-foreground transition-colors duration-200 hover:text-ink"
          >
            ← 返回列表
          </Link>
        }
      />
      <ProjectEditor project={project} categories={categories} />
    </div>
  )
}