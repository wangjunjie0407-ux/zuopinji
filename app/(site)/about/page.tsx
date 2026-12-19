import { ArrowUpRight } from 'lucide-react'
import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import type { Skill } from '@/lib/site/types'
import { getAboutProfile, getSiteSettings, listSkills, listWorkflowSteps } from '@/server/queries/site'
import styles from './about.module.css'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings()
  return { title: `关于 · ${settings.siteTitle}` }
}

export default async function AboutPage() {
  const [about, skills, workflow] = await Promise.all([
    getAboutProfile(),
    listSkills(),
    listWorkflowSteps(),
  ])
  const steps = workflow.filter((step) => step.published)
  const groups = new Map<string, Skill[]>()
  for (const skill of skills) {
    if (!skill.published) continue
    const key = skill.groupName || (skill.kind === 'tool' ? '工具' : '技能')
    groups.set(key, [...(groups.get(key) ?? []), skill])
  }

  return (
    <>
      <section className={styles.profile}>
        <div>
          <p className={styles.caption}>
            {['关于我', about.location, about.availability].filter(Boolean).join(' · ')}
          </p>
          <h1>{about.headline || '从一段文字，到一组镜头。'}</h1>
          {about.introMd && <p className={styles.intro}>{about.introMd}</p>}
          <div className={styles.links}>
            <Link href="/resume">
              查看简历 <ArrowUpRight size={20} strokeWidth={1.6} aria-hidden />
            </Link>
            <Link href="/contact">
              联系我 <ArrowUpRight size={20} strokeWidth={1.6} aria-hidden />
            </Link>
          </div>
        </div>
        <div className={styles.photo}>
          <Image
            src={about.portraitUrl || '/portfolio/storyboard.webp'}
            alt=""
            fill
            sizes="(max-width: 750px) 90vw, (max-width: 1516px) 49vw, 740px"
            draggable={false}
            loading="eager"
          />
        </div>
      </section>

      {steps.length > 0 && (
        <section className={styles.section} id="workflow">
          <h2>创作流程</h2>
          <ol className={styles.grid}>
            {steps.map((step, index) => (
              <li key={step.id}>
                <h3>
                  <span aria-hidden>{String(index + 1).padStart(2, '0')}</span>
                  {step.title}
                </h3>
                {step.description && <p>{step.description}</p>}
              </li>
            ))}
          </ol>
        </section>
      )}

      {groups.size > 0 && (
        <section className={styles.section} id="skills">
          <h2>技能与工具</h2>
          <dl className={styles.grid}>
            {Array.from(groups, ([name, items]) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd>{items.map((item) => item.name).join('、')}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
    </>
  )
}
