import type { Metadata } from 'next'
import { PageHeader } from '@/components/admin/PageHeader'
import { SkillsManager } from '@/components/admin/SkillsManager'
import { listSkills } from '@/server/queries/site'

export const metadata: Metadata = {
  title: '技能 · 作品集后台',
  robots: { index: false, follow: false },
}

export default async function AdminSkillsPage() {
  const skills = await listSkills()

  return (
    <div>
      <PageHeader
        eyebrow="Skills"
        title="技能"
        description="技能与工具列表，会展示在关于页。可以分组、排序与隐藏。"
      />
      <SkillsManager skills={skills} />
    </div>
  )
}