import type { PublicProjectCard } from '@/server/queries/public'

/** 保留后台排序，同一标题的不同作品仍有独立的详情地址。 */
export function groupProjects(projects: PublicProjectCard[]): PublicProjectCard[][] {
  const groups = new Map<string, PublicProjectCard[]>()
  for (const project of projects) {
    const title = project.title.trim()
    const group = groups.get(title)
    if (group) group.push(project)
    else groups.set(title, [project])
  }
  return Array.from(groups.values())
}
