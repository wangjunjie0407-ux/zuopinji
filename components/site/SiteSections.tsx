import Image from 'next/image'
import Link from 'next/link'
import { revealDelay } from '@/lib/reveal'
import { contactHref, isExternalHref } from '@/lib/site/contact'
import { CopyValue } from './CopyValue'
import { ProjectCard } from './ProjectCard'
import type { AboutProfile, ContactChannel, Skill, WorkflowStep } from '@/lib/site/types'
import type { PublicProjectCard } from '@/server/queries/public'

function Wrap({ children }: { children: React.ReactNode }) {
  return (
    <section className="mx-auto max-w-[1600px] px-6 py-section-sm md:px-10">
      {children}
    </section>
  )
}

function Intro({ title, subtitle }: { title?: string | null; subtitle?: string | null }) {
  if (!title) return null
  return (
    <div className="mb-14 md:mb-20" data-reveal>
      <h2 className="font-display text-section leading-[1.08] text-ink">{title}</h2>
      {subtitle ? (
        <p className="mt-6 max-w-[52ch] text-body leading-relaxed text-muted-foreground">
          {subtitle}
        </p>
      ) : null}
    </div>
  )
}

export function SelectedWorks({
  projects,
  title,
  subtitle,
}: {
  projects: PublicProjectCard[]
  title?: string | null
  subtitle?: string | null
}) {
  if (projects.length === 0) return null

  return (
    <Wrap>
      <Intro title={title ?? '精选作品'} subtitle={subtitle} />
      {/* 精选作品一律单列全宽。
          作品是视频，尺寸就是观感 —— 半宽的格子看不出镜头运动。 */}
      <ul className="grid gap-y-20">
        {projects.map((project, index) => (
          <li key={project.id} data-reveal style={revealDelay(index)}>
            <ProjectCard project={project} index={index} />
          </li>
        ))}
      </ul>
      <Link
        href="/work"
        className="mt-16 inline-block text-meta font-mono uppercase tracking-[0.26em] text-muted-foreground transition-colors duration-200 hover:text-ink"
      >
        查看全部作品 →
      </Link>
    </Wrap>
  )
}

export function Workflow({
  steps,
  title,
  subtitle,
}: {
  steps: WorkflowStep[]
  title?: string | null
  subtitle?: string | null
}) {
  if (steps.length === 0) return null

  return (
    <Wrap>
      <Intro title={title ?? 'AI 工作流'} subtitle={subtitle} />
      <ol className="border-t border-line">
        {steps.map((step, index) => (
          <li
            key={step.id}
            data-reveal
            style={revealDelay(index, 60)}
            className="grid gap-3 border-b border-line py-6 md:grid-cols-[72px_220px_1fr] md:gap-8 md:py-7"
          >
            <span className="text-meta font-mono tracking-[0.2em] text-brand">
              {String(index + 1).padStart(2, '0')}
            </span>
            <span className="font-display text-[clamp(20px,1.8vw,26px)] text-ink">
              {step.title}
            </span>
            <span className="text-body leading-relaxed text-muted-foreground">
              {step.description ?? ''}
            </span>
          </li>
        ))}
      </ol>
    </Wrap>
  )
}

export function AboutPreview({ about }: { about: AboutProfile }) {
  const excerpt = about.introMd?.trim()
  if (!excerpt && !about.headline) return null

  return (
    <Wrap>
      <div className="grid items-start gap-12 md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] md:gap-20">
        {about.portraitUrl ? (
          <div className="relative aspect-[4/5] w-full overflow-hidden bg-surface" data-reveal data-reveal-media>
            <Image
              src={about.portraitUrl}
              alt=""
              fill
              sizes="(max-width: 768px) 100vw, 600px"
              className="object-cover"
              draggable={false}
            />
          </div>
        ) : (
          <div aria-hidden />
        )}

        <div data-reveal style={revealDelay(1)}>
          <h2 className="font-display text-section leading-[1.1] text-ink">
            {about.headline ?? '关于我'}
          </h2>
          {excerpt ? (
            <p className="mt-8 max-w-[58ch] text-body leading-[1.95] text-muted-foreground">
              {excerpt.length > 220 ? `${excerpt.slice(0, 220)}…` : excerpt}
            </p>
          ) : null}

          <div className="mt-8 flex flex-wrap gap-x-8 gap-y-3">
            {about.location ? (
              <span className="text-meta font-mono uppercase tracking-[0.24em] text-muted-foreground">
                {about.location}
              </span>
            ) : null}
            {about.availability ? (
              <span className="text-meta font-mono uppercase tracking-[0.24em] text-brand">
                {about.availability}
              </span>
            ) : null}
          </div>

          <Link
            href="/about"
            className="mt-10 inline-block text-meta font-mono uppercase tracking-[0.26em] text-muted-foreground transition-colors duration-200 hover:text-ink"
          >
            了解完整经历 →
          </Link>
        </div>
      </div>
    </Wrap>
  )
}

export function SkillsGrid({ skills, title }: { skills: Skill[]; title?: string | null }) {
  if (skills.length === 0) return null

  const groups = new Map<string, Skill[]>()
  for (const skill of skills) {
    const key = skill.groupName ?? '其他'
    groups.set(key, [...(groups.get(key) ?? []), skill])
  }

  return (
    <Wrap>
      <Intro title={title ?? '技能与工具'} />
      <div className="grid gap-12 sm:grid-cols-2 lg:grid-cols-4">
        {[...groups.entries()].map(([groupName, items], index) => (
          <div key={groupName} data-reveal style={revealDelay(index, 70)}>
            <h3 className="text-meta font-mono uppercase tracking-[0.26em] text-muted-foreground">
              {groupName}
            </h3>
            <ul className="mt-4 space-y-2">
              {items.map((skill) => (
                <li key={skill.id} className="text-body text-ink">
                  {skill.name}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </Wrap>
  )
}

export function ContactSection({ channels }: { channels: ContactChannel[] }) {
  return (
    <Wrap>
      <h2 className="font-display text-[clamp(44px,6vw,110px)] leading-[1.02] tracking-[-0.02em] text-ink" data-reveal>
        一起做点
        <br />
        值得记住的东西
      </h2>

      {channels.length > 0 ? (
        <ul className="mt-16 grid gap-px border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
          {channels.map((channel, index) => {
            const href = contactHref(channel)
            return (
              <li key={channel.id} className="bg-bg px-6 py-7" data-reveal style={revealDelay(index, 70)}>
                <p className="text-meta font-mono uppercase tracking-[0.24em] text-muted-foreground">
                  {channel.label}
                </p>
                {href ? (
                  <a
                    href={href}
                    {...(isExternalHref(href) ? { target: '_blank', rel: 'noreferrer' } : {})}
                    className="mt-4 block break-all font-display text-[clamp(18px,1.6vw,24px)] text-ink transition-colors duration-200 hover:text-brand"
                  >
                    {channel.value ?? channel.url}
                  </a>
                ) : channel.value ? (
                  // 微信号等没有链接协议的，给一键复制
                  <CopyValue value={channel.value} label={channel.label} />
                ) : (
                  <p className="mt-4 font-display text-[clamp(18px,1.6vw,24px)] text-ink">—</p>
                )}
              </li>
            )
          })}
        </ul>
      ) : null}
    </Wrap>
  )
}