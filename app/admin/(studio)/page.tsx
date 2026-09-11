import type { Metadata } from 'next'
import Link from 'next/link'
import { PageHeader } from '@/components/admin/PageHeader'
import { formatBytes } from '@/lib/format'
import { getDashboardStats } from '@/server/queries/dashboard'

export const metadata: Metadata = {
  title: '概览 · 作品集后台',
  robots: { index: false, follow: false },
}

function Stat({
  label,
  value,
  emphasis = false,
}: {
  label: string
  value: string | number
  emphasis?: boolean
}) {
  return (
    <div className="px-6 py-7">
      <p className="text-meta font-mono uppercase tracking-[0.24em] text-muted-foreground">
        {label}
      </p>
      <p
        className={
          'mt-4 font-display leading-none ' +
          (emphasis ? 'text-[clamp(38px,3.4vw,52px)] text-brand' : 'text-[clamp(30px,2.6vw,40px)] text-ink')
        }
      >
        {value}
      </p>
    </div>
  )
}

function StatGroup({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  return (
    <section className="mt-14">
      <h2 className="text-meta font-mono uppercase tracking-[0.24em] text-muted-foreground">
        {title}
      </h2>
      <div className="mt-5 grid gap-px border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
        {children}
      </div>
    </section>
  )
}

export default async function AdminDashboardPage() {
  const stats = await getDashboardStats()

  return (
    <div>
      <PageHeader
        eyebrow="Dashboard"
        title="概览"
        description="站点当前的内容与素材状况。"
      />

      <StatGroup title="作品">
        <Stat label="总数" value={stats.projects.total} />
        <Stat label="已发布" value={stats.projects.published} emphasis />
        <Stat label="草稿" value={stats.projects.drafts} />
        <Stat label="首页精选" value={stats.projects.featured} />
      </StatGroup>

      <StatGroup title="素材">
        <Stat label="总数" value={stats.media.total} />
        <Stat label="图片" value={stats.media.images} />
        <Stat label="视频" value={stats.media.videos} />
        <Stat label="占用空间" value={formatBytes(stats.media.totalBytes)} />
      </StatGroup>

      <StatGroup title="站点内容">
        <Stat label="技能与工具" value={stats.skills} />
        <Stat label="工作流步骤" value={stats.workflowSteps} />
        <Stat label="首页区块" value={stats.homepageSections} />
        <Stat label="联系方式" value={stats.contactChannels} />
      </StatGroup>

      <section className="mt-14">
        <h2 className="text-meta font-mono uppercase tracking-[0.24em] text-muted-foreground">
          最近更新
        </h2>

        {stats.recentProjects.length === 0 ? (
          <p className="mt-5 text-body text-muted-foreground">
            还没有作品。到「作品」模块新建第一件吧。
          </p>
        ) : (
          <ul className="mt-5 divide-y divide-line border-y border-line">
            {stats.recentProjects.map((project) => (
              <li
                key={project.id}
                className="flex items-center justify-between gap-6 py-5"
              >
                <div className="min-w-0">
                  <p className="truncate font-display text-[22px] text-ink">
                    {project.title}
                  </p>
                  <p className="mt-1.5 text-meta font-mono text-muted-foreground">
                    {project.slug}
                  </p>
                </div>
                <span
                  className={
                    'shrink-0 text-meta font-mono uppercase tracking-[0.2em] ' +
                    (project.published ? 'text-brand' : 'text-muted-foreground')
                  }
                >
                  {project.published ? '已发布' : '草稿'}
                </span>
              </li>
            ))}
          </ul>
        )}

        <Link
          href="/admin/projects"
          className="mt-8 inline-block text-meta font-mono uppercase tracking-[0.24em] text-muted-foreground transition-colors duration-200 hover:text-ink"
        >
          前往作品管理 →
        </Link>
      </section>
    </div>
  )
}