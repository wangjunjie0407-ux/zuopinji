import { ArrowUpRight } from 'lucide-react'
import Link from 'next/link'
import type { PublicProjectCard } from '@/server/queries/public'
import { ProjectCard } from './ProjectCard'
import styles from './Works.module.css'

export function SelectedWorks({
  projects, title, subtitle,
}: {
  projects: PublicProjectCard[]
  title?: string | null
  subtitle?: string | null
}) {
  if (!projects.length) return null
  return (
    <section className={styles.selection}>
      <div className={styles.heading}>
        <h2>{title || '精选作品'}</h2>
        {subtitle && <p className="sr-only">{subtitle}</p>}
        <Link href="/work">全部作品 <ArrowUpRight aria-hidden size={20} strokeWidth={1.6} /></Link>
      </div>
      <ul className={styles.cards}>
        {projects.map((project) => (
          <li key={project.id}><ProjectCard project={project} featured /></li>
        ))}
      </ul>
    </section>
  )
}
