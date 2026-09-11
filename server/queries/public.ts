import 'server-only'

import { BlockSchema, type Block } from '@/lib/blocks/schema'
import type {
  AboutProfile,
  ContactChannel,
  SiteSettings,
  Skill,
  WorkflowStep,
} from '@/lib/site/types'
import { getAdminClient } from '@/lib/supabase/admin'
import { getAboutProfile, getSiteSettings } from '@/server/queries/site'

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
  summary: string | null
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
  workflowSteps: WorkflowStep[]
  skills: Skill[]
  about: AboutProfile
  contact: ContactChannel[]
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
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    subtitle: row.subtitle,
    year: row.year,
    categoryName,
    coverImageUrl: row.cover_image_url,
    coverVideoUrl: row.cover_video_url,
    posterUrl: row.poster_url,
    summary: row.summary,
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
  const supabase = getAdminClient()

  const [
    settings,
    about,
    sectionsResult,
    workflowResult,
    skillsResult,
    projectsResult,
    contactResult,
    categories,
  ] = await Promise.all([
    getSiteSettings(),
    getAboutProfile(),
    supabase
      .from('homepage_sections')
      .select('key, title, subtitle, visible, sort_order')
      .eq('visible', true)
      .order('sort_order', { ascending: true }),
    supabase
      .from('workflow_steps')
      .select('id, title, description, media_url, sort_order, published')
      .eq('published', true)
      .order('sort_order', { ascending: true }),
    supabase
      .from('skills')
      .select('id, kind, group_name, name, note, level, sort_order, published')
      .eq('published', true)
      .order('sort_order', { ascending: true }),
    supabase
      .from('projects')
      .select(PROJECT_COLUMNS)
      .eq('published', true)
      .order('sort_order', { ascending: true }),
    supabase
      .from('contact_channels')
      .select('*')
      .eq('published', true)
      .order('sort_order', { ascending: true }),
    categoryNames(),
  ])

  if (sectionsResult.error) throw new Error('读取首页区块失败：' + sectionsResult.error.message)
  if (workflowResult.error) throw new Error('读取工作流失败：' + workflowResult.error.message)
  if (skillsResult.error) throw new Error('读取技能失败：' + skillsResult.error.message)
  if (projectsResult.error) throw new Error('读取作品失败：' + projectsResult.error.message)
  if (contactResult.error) throw new Error('读取联系方式失败：' + contactResult.error.message)

  const projects = (projectsResult.data ?? []) as ProjectRow[]
  const asCard = (row: ProjectRow) =>
    toCard(row, row.category_id ? categories.get(row.category_id) ?? null : null)

  // 首页只放精选作品；一件都没设时退回前 6 件已发布作品，避免首页开天窗。
  const featuredRows = projects.filter((row) => row.featured)
  const featured = (featuredRows.length > 0 ? featuredRows : projects).slice(0, 6)

  return {
    settings,
    sections: (sectionsResult.data ?? []).map((row) => ({
      key: row.key,
      title: row.title,
      subtitle: row.subtitle,
    })),
    featured: featured.map(asCard),
    workflowSteps: (workflowResult.data ?? []).map((row) => ({
      id: row.id,
      title: row.title,
      description: row.description,
      mediaUrl: row.media_url,
      sortOrder: row.sort_order,
      published: row.published,
    })),
    skills: (skillsResult.data ?? []).map((row) => ({
      id: row.id,
      kind: row.kind as Skill['kind'],
      groupName: row.group_name,
      name: row.name,
      note: row.note,
      level: row.level,
      sortOrder: row.sort_order,
      published: row.published,
    })),
    about,
    contact: (contactResult.data ?? []).map((row) => ({
      id: row.id,
      type: row.type as ContactChannel['type'],
      label: row.label,
      value: row.value,
      url: row.url,
      qrMediaUrl: row.qr_media_url,
      sortOrder: row.sort_order,
      published: row.published,
    })),
  }
}

export async function listPublicProjects(): Promise<PublicProjectCard[]> {
  const supabase = getAdminClient()
  const { data, error } = await supabase
    .from('projects')
    .select(PROJECT_COLUMNS)
    .eq('published', true)
    .order('sort_order', { ascending: true })
  if (error) throw new Error('读取作品失败：' + error.message)

  const categories = await categoryNames()
  return ((data ?? []) as ProjectRow[]).map((row) =>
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

/** 上一个 / 下一个作品，用于详情页底部的继续浏览 */
export async function getProjectNeighbours(slug: string): Promise<{
  previous: PublicProjectCard | null
  next: PublicProjectCard | null
}> {
  const projects = await listPublicProjects()
  const index = projects.findIndex((project) => project.slug === slug)
  if (index < 0) return { previous: null, next: null }
  return {
    previous: index > 0 ? projects[index - 1] : null,
    next: index < projects.length - 1 ? projects[index + 1] : null,
  }
}