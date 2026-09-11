import 'server-only'

import { getAdminClient } from '@/lib/supabase/admin'

/**
 * Dashboard 的真实统计。
 *
 * 刻意不用 PostgREST 的聚合语法：素材表只存元数据，行数有限，
 * 直接取回后在内存里求和既简单又不容易写错。
 */
export type DashboardStats = {
  projects: { total: number; published: number; drafts: number; featured: number }
  media: { total: number; images: number; videos: number; totalBytes: number }
  skills: number
  workflowSteps: number
  contactChannels: number
  homepageSections: number
  recentProjects: Array<{
    id: string
    slug: string
    title: string
    published: boolean
    updatedAt: string
  }>
}

async function countProjects(filter?: {
  published?: boolean
  featured?: boolean
}): Promise<number> {
  const supabase = getAdminClient()
  let query = supabase
    .from('projects')
    .select('*', { count: 'exact', head: true })

  if (filter?.published !== undefined) query = query.eq('published', filter.published)
  if (filter?.featured !== undefined) query = query.eq('featured', filter.featured)

  const { count, error } = await query
  if (error) throw new Error('作品统计失败：' + error.message)
  return count ?? 0
}

async function countRows(
  table: 'skills' | 'workflow_steps' | 'contact_channels' | 'homepage_sections',
): Promise<number> {
  const supabase = getAdminClient()
  const { count, error } = await supabase
    .from(table)
    .select('*', { count: 'exact', head: true })
  if (error) throw new Error(`${table} 统计失败：${error.message}`)
  return count ?? 0
}

export async function getDashboardStats(): Promise<DashboardStats> {
  const supabase = getAdminClient()

  const [total, published, featured, skills, workflowSteps, contactChannels, homepageSections] =
    await Promise.all([
      countProjects(),
      countProjects({ published: true }),
      countProjects({ featured: true }),
      countRows('skills'),
      countRows('workflow_steps'),
      countRows('contact_channels'),
      countRows('homepage_sections'),
    ])

  const { data: mediaRows, error: mediaError } = await supabase
    .from('media')
    .select('kind, size_bytes')
  if (mediaError) throw new Error('素材统计失败：' + mediaError.message)

  const media = mediaRows ?? []
  const images = media.filter((row) => row.kind === 'image').length
  const videos = media.filter((row) => row.kind === 'video').length
  const totalBytes = media.reduce((sum, row) => sum + (row.size_bytes ?? 0), 0)

  const { data: recent, error: recentError } = await supabase
    .from('projects')
    .select('id, slug, title, published, updated_at')
    .order('updated_at', { ascending: false })
    .limit(5)
  if (recentError) throw new Error('最近作品读取失败：' + recentError.message)

  return {
    projects: { total, published, drafts: total - published, featured },
    media: { total: media.length, images, videos, totalBytes },
    skills,
    workflowSteps,
    contactChannels,
    homepageSections,
    recentProjects: (recent ?? []).map((row) => ({
      id: row.id,
      slug: row.slug,
      title: row.title,
      published: row.published,
      updatedAt: row.updated_at,
    })),
  }
}