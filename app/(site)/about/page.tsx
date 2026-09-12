import type { Metadata } from 'next'
import Image from 'next/image'
import { ContactSection, SkillsGrid } from '@/components/site/SiteSections'
import { getAboutProfile, getSiteSettings, listContactChannels, listSkills } from '@/server/queries/public-content'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings()
  return { title: `关于 · ${settings.siteTitle}` }
}

export default async function AboutPage() {
  const [about, skills, channels] = await Promise.all([
    getAboutProfile(),
    listSkills(),
    listContactChannels(),
  ])
  const publishedSkills = skills.filter((skill) => skill.published)
  const contact = channels.filter((channel) => channel.published)

  return (
    <div>
      <div className="mx-auto max-w-[1600px] px-6 pt-20 md:px-10 md:pt-28">
        <p className="text-meta font-mono uppercase tracking-[0.3em] text-brand">About</p>
        <h1 className="mt-6 max-w-[20ch] font-display text-[clamp(38px,5.4vw,92px)] leading-[1.05] tracking-[-0.02em] text-ink">
          {about.headline ?? '关于我'}
        </h1>
      </div>

      <div className="mx-auto max-w-[1600px] px-6 py-section-sm md:px-10">
        <div className="grid gap-14 md:grid-cols-[minmax(0,360px)_minmax(0,1fr)] md:gap-20">
          <div>
            {about.portraitUrl ? (
              <div className="relative aspect-[4/5] w-full overflow-hidden bg-surface">
                <Image
                  src={about.portraitUrl}
                  alt=""
                  fill
                  sizes="(max-width: 768px) 100vw, 360px"
                  className="object-cover"
                  draggable={false}
                />
              </div>
            ) : null}

            <dl className="mt-8 space-y-4">
              {about.location ? (
                <div>
                  <dt className="text-meta font-mono uppercase tracking-[0.24em] text-muted-foreground">
                    所在地
                  </dt>
                  <dd className="mt-2 text-body text-ink">{about.location}</dd>
                </div>
              ) : null}
              {about.availability ? (
                <div>
                  <dt className="text-meta font-mono uppercase tracking-[0.24em] text-muted-foreground">
                    当前状态
                  </dt>
                  <dd className="mt-2 text-body text-brand">{about.availability}</dd>
                </div>
              ) : null}
            </dl>
          </div>

          <div className="max-w-[68ch]">
            <p className="whitespace-pre-line text-body leading-[2.05] text-muted-foreground">
              {about.introMd ?? '还没有填写个人介绍。'}
            </p>
          </div>
        </div>
      </div>

      {publishedSkills.length > 0 ? <SkillsGrid skills={publishedSkills} /> : null}
      {contact.length > 0 ? <ContactSection channels={contact} /> : null}
    </div>
  )
}