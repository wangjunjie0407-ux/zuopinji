import 'server-only'

import { BlockSchema, type Block } from '@/lib/blocks/schema'
import { groupProjects } from '@/lib/site/project-groups'
import { getProjectStills } from '@/lib/site/project-stills'
import type { SiteSettings } from '@/lib/site/types'
import { getAdminClient } from '@/lib/supabase/admin'
import { getSiteSettings, listHomepageSections } from '@/server/queries/site'

/**
 * 前台读取层。
 *
 * 与后台读取层的两点关键差别：
 *   1) 一律只读已发布内容（projects.published = true）
 *   2) 模块只返回 visible = true 的，隐藏模块在公网不可见
 *
 * 单个模块解析失败就跳过它，而不是让整页报错 —— 访客看到少一段，
 * 好过看到一个错误页。
 */

export type PublicProjectCard = {
  id: string
  slug: string
  title: string
  subtitle: string | null
  year: string | null
  categoryName: string | null
  coverImageUrl: string | null
  coverVideoUrl: string | null
  posterUrl: string | null
  stills?: string[]
  summary: string | null
  featured: boolean
  role: string[]
  tools: string[]
}

export type PublicProjectDetail = PublicProjectCard & {
  client: string | null
  blocks: Block[]
}

export type HomepageSectionView = {
  key: string
  title: string | null
  subtitle: string | null
}

export type HomepageData = {
  settings: SiteSettings
  sections: HomepageSectionView[]
  featured: PublicProjectCard[]
}

type ProjectRow = {
  id: string
  slug: string
  title: string
  subtitle: string | null
  year: string | null
  category_id: string | null
  cover_image_url: string | null
  cover_video_url: string | null
  poster_url: string | null
  summary: string | null
  role: string[] | null
  tools: string[] | null
  featured: boolean
  sort_order: number
}

const PROJECT_COLUMNS =
  'id, slug, title, subtitle, year, category_id, cover_image_url, cover_video_url, poster_url, summary, role, tools, featured, sort_order'

function toCard(row: ProjectRow, categoryName: string | null): PublicProjectCard {
  const stills = getProjectStills(row.cover_video_url, row.cover_image_url, row.poster_url)
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    subtitle: row.subtitle,
    year: row.year,
    categoryName,
    coverImageUrl: stills[0] ?? row.cover_image_url,
    stills,
    coverVideoUrl: row.cover_video_url,
    posterUrl: row.poster_url,
    summary: row.summary,
    featured: row.featured,
    role: row.role ?? [],
    tools: row.tools ?? [],
  }
}

async function categoryNames(): Promise<Map<string, string>> {
  const supabase = getAdminClient()
  const { data } = await supabase.from('categories').select('id, name')
  return new Map((data ?? []).map((row) => [row.id, row.name]))
}

/**
 * 前台只渲染通过【严格校验】的模块。
 *
 * 这与后台刻意不同：后台用宽松校验以便打开未完成的作品，
 * 但公网上不该出现内容不完整的模块 —— 宁可少一段，也不出半成品。
 */
function parseVisibleBlocks(
  rows: Array<{
    id: string
    type: string
    sort_order: number
    visible: boolean
    data: unknown
  }>,
): Block[] {
  const blocks: Block[] = []
  for (const row of rows) {
    if (!row.visible) continue
    const result = BlockSchema.safeParse({
      id: row.id,
      type: row.type,
      sortOrder: row.sort_order,
      visible: row.visible,
      data: row.data,
    })
    if (result.success) blocks.push(result.data)
  }
  return blocks
}

export async function getHomepageData(): Promise<HomepageData> {
  const [settings, sections, projects] = await Promise.all([
    getSiteSettings(),
    listHomepageSections(),
    listPublicProjects(),
  ])
  const picks = projects.filter((p) => p.featured)

  return {
    settings,
    sections: sections.filter((s) => s.visible).map(({ key, title, subtitle }) =>
      ({ key, title, subtitle }),
    ),
    // 先合并同名作品再限制数量，避免一个系列占满首屏。
    featured: groupProjects(picks.length ? picks : projects)
      .slice(0, 6)
      .map(([first]) => first),
  }
}

export async function listPublicProjects(): Promise<PublicProjectCard[]> {
  const supabase = getAdminClient()
  const [result, categories] = await Promise.all([
    supabase.from('projects').select(PROJECT_COLUMNS)
      .eq('published', true).order('sort_order', { ascending: true }),
    categoryNames(),
  ])
  if (result.error) throw new Error('读取作品失败：' + result.error.message)

  return ((result.data ?? []) as ProjectRow[]).map((row) =>
    toCard(row, row.category_id ? categories.get(row.category_id) ?? null : null),
  )
}

export async function getPublicProjectBySlug(
  slug: string,
): Promise<PublicProjectDetail | null> {
  const supabase = getAdminClient()
  const { data, error } = await supabase
    .from('projects')
    .select('*')
    .eq('slug', slug)
    .eq('published', true)
    .maybeSingle()
  if (error) throw new Error('读取作品失败：' + error.message)
  if (!data) return null

  const categories = await categoryNames()
  const { data: blockRows, error: blockError } = await supabase
    .from('project_blocks')
    .select('id, type, sort_order, visible, data')
    .eq('project_id', data.id)
    .order('sort_order', { ascending: true })
  if (blockError) throw new Error('读取内容模块失败：' + blockError.message)

  const asRow: ProjectRow = {
    ...(data as Omit<ProjectRow, 'featured'>),
    featured: data.featured,
  }

  return {
    ...toCard(asRow, data.category_id ? categories.get(data.category_id) ?? null : null),
    client: data.client,
    blocks: parseVisibleBlocks(blockRows ?? []),
  }
}
