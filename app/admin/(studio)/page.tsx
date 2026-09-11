import type { Metadata } from 'next'
import Link from 'next/link'
import { formatBytes } from '@/lib/format'
import { getDashboardStats } from '@/server/queries/dashboard'

export const metadata: Metadata = {
  title: '概览 · 作品集后台',
  robots: { index: false, follow: false },
}

function Stat({
  label,
  value,
  hint,
}: {
  label: string
  value: string | number
  hint?: string
}) {
  return (
    <div className="bg-bg p-6">
      <p className="text-meta font-mono uppercase tracking-[0.2em] text-muted-foreground">
        {label}
      </p>
      <p className="mt-3 font-display text-project text-ink">{value}</p>
      {hint ? (
        <p className="mt-2 text-meta text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  )
}

export default async function AdminDashboardPage() {
  const stats = await getDashboardStats()

  return (
    <div>
      <p className="text-meta font-mono uppercase tracking-[0.2em] text-muted-foreground">
        Dashboard
      </p>
      <h1 className="mt-4 font-display text-section text-ink">概览</h1>

      <section className="mt-12">
        <h2 className="text-meta font-mono uppercase tracking-[0.2em] text-muted-foreground">
          作品
        </h2>
        <div className="mt-4 grid gap-px border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
          <Stat label="总数" value={stats.projects.total} />
          <Stat label="已发布" value={stats.projects.published} />
          <Stat label="草稿" value={stats.projects.drafts} />
          <Stat label="首页精选" value={stats.projects.featured} />
        </div>
      </section>

      <section className="mt-12">
        <h2 className="text-meta font-mono uppercase tracking-[0.2em] text-muted-foreground">
          素材
        </h2>
        <div className="mt-4 grid gap-px border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
          <Stat label="总数" value={stats.media.total} />
          <Stat label="图片" value={stats.media.images} />
          <Stat label="视频" value={stats.media.videos} />
          <Stat label="占用空间" value={formatBytes(stats.media.totalBytes)} />
        </div>
      </section>

      <section className="mt-12">
        <h2 className="text-meta font-mono uppercase tracking-[0.2em] text-muted-foreground">
          站点内容
        </h2>
        <div className="mt-4 grid gap-px border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
          <Stat label="技能与工具" value={stats.skills} />
          <Stat label="工作流步骤" value={stats.workflowSteps} />
          <Stat label="首页区块" value={stats.homepageSections} />
          <Stat label="联系方式" value={stats.contactChannels} />
        </div>
      </section>

      <section className="mt-12">
        <h2 className="text-meta font-mono uppercase tracking-[0.2em] text-muted-foreground">
          最近更新
        </h2>
        {stats.recentProjects.length === 0 ? (
          <p className="mt-4 text-body text-muted-foreground">
            还没有作品。到「作品」模块新建第一件吧。
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-line border-y border-line">
            {stats.recentProjects.map((project) => (
              <li
                key={project.id}
                className="flex items-center justify-between gap-6 py-4"
              >
                <div className="min-w-0">
                  <p className="truncate text-body text-ink">{project.title}</p>
                  <p className="mt-1 text-meta font-mono text-muted-foreground">
                    {project.slug}
                  </p>
                </div>
                <span
                  className={
                    'shrink-0 text-meta font-mono uppercase tracking-[0.16em] ' +
                    (project.published ? 'text-ink' : 'text-muted-foreground')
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
          className="mt-6 inline-block text-meta font-mono uppercase tracking-[0.2em] text-muted-foreground transition-colors duration-200 hover:text-ink"
        >
          前往作品管理 →
        </Link>
      </section>
    </div>
  )
}