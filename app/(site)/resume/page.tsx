import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { listResumeFiles } from '@/server/queries/resume'
import { getAboutProfile, getSiteSettings } from '@/server/queries/site'
import { ResumeViewer } from './ResumeViewer'
import styles from './resume.module.css'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings()
  return { title: `简历 · ${settings.siteTitle}` }
}

export default async function ResumePage() {
  const [versions, about] = await Promise.all([listResumeFiles(), getAboutProfile()])
  const pages = versions.find((version) => version.isActive)?.pageImages ?? []
  const intro = about.introMd?.trim().split(/(?<=[。！？])|\n/, 1)[0]

  return (
    <div className={styles.layout}>
      <div className={styles.summary}>
        <h1>个人简历</h1>
        {intro && <p className={styles.intro}>{intro}</p>}
        <Link href="/contact" className={styles.contact}>
          联系我获取完整版 <ArrowUpRight size={21} strokeWidth={1.6} aria-hidden />
        </Link>
        {pages.length > 0 && (
          <p className={styles.note}>
            共 {pages.length} 页，仅供在线浏览
          </p>
        )}
      </div>
      <ResumeViewer pages={pages} />
    </div>
  )
}
