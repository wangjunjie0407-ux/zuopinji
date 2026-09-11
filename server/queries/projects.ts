import 'server-only'

import { DraftBlockSchema, type DraftBlock } from '@/lib/blocks/schema'
import type {
  AdminCategory,
  AdminProjectDetail,
  AdminProjectListItem,
} from '@/lib/projects/types'
import { getAdminClient } from '@/lib/supabase/admin'

type ProjectBlockRow = {
  id: string
  type: string
  sort_order: number
  visible: boolean
  data: unknown
}

/**
 * 模块读取刻意走草稿态的宽松校验。
 *
 * 后台要能打开「内容还不完整」的作品，所以这里不能用发布态的严格 schema。
 * 单个模块解析失败就跳过它，而不是让整个编辑页崩掉 —— 这比报错更接近用户预期。
 */
function parseBlocks(rows: ProjectBlockRow[]): DraftBlock[] {
  const parsed: DraftBlock[] = []
  for (const row of rows) {
    const result = DraftBlockSchema.safeParse({
      id: row.id,
      type: row.type,
      sortOrder: row.sort_order,
      visible: row.visible,
      data: row.data,
    })
    if (result.success) parsed.push(result.data)
  }
  return parsed
}

export async function listCategories(): Promise<AdminCategory[]> {
  const supabase = getAdminClient()
  const { data, error } = await supabase
    .from('categories')
    .select('id, name, slug, sort_order')
    .order('sort_order', { ascending: true })
  if (error) throw new Error('读取分类失败：' + error.message)
  return (data ?? []).map((row) => ({
    id: row.id,
    name: row.name,
    slug: row.slug,
    sortOrder: row.sort_order,
  }))
}

export async function listProjects(): Promise<AdminProjectListItem[]> {
  const supabase = getAdminClient()

  const { data: projects, error } = await supabase
    .from('projects')
    .select(
      'id, slug, title, subtitle, year, category_id, cover_image_url, poster_url, published, featured, sort_order, updated_at',
    )
    .order('sort_order', { ascending: true })
  if (error) throw new Error('读取作品失败：' + error.message)

  const [{ data: categories }, { data: blocks }] = await Promise.all([
    supabase.from('categories').select('id, name'),
    supabase.from('project_blocks').select('project_id'),
  ])

  const categoryName = new Map((categories ?? []).map((row) => [row.id, row.name]))
  const blockCount = new Map<string, number>()
  for (const row of blocks ?? []) {
    blockCount.set(row.project_id, (blockCount.get(row.project_id) ?? 0) + 1)
  }

  return (projects ?? []).map((row) => ({
    id: row.id,
    slug: row.slug,
    title: row.title,
    subtitle: row.subtitle,
    year: row.year,
    categoryId: row.category_id,
    categoryName: row.category_id ? categoryName.get(row.category_id) ?? null : null,
    coverImageUrl: row.cover_image_url,
    posterUrl: row.poster_url,
    published: row.published,
    featured: row.featured,
    sortOrder: row.sort_order,
    updatedAt: row.updated_at,
    blockCount: blockCount.get(row.id) ?? 0,
  }))
}

export async function getProjectDetail(
  id: string,
): Promise<AdminProjectDetail | null> {
  const supabase = getAdminClient()

  const { data: project, error } = await supabase
    .from('projects')
    .select('*')
    .eq('id', id)
    .maybeSingle()
  if (error) throw new Error('读取作品失败：' + error.message)
  if (!project) return null

  const { data: blocks, error: blockError } = await supabase
    .from('project_blocks')
    .select('id, type, sort_order, visible, data')
    .eq('project_id', id)
    .order('sort_order', { ascending: true })
  if (blockError) throw new Error('读取内容模块失败：' + blockError.message)

  return {
    id: project.id,
    slug: project.slug,
    title: project.title,
    subtitle: project.subtitle,
    year: project.year,
    categoryId: project.category_id,
    role: project.role ?? [],
    tools: project.tools ?? [],
    client: project.client,
    coverImageUrl: project.cover_image_url,
    coverVideoUrl: project.cover_video_url,
    posterUrl: project.poster_url,
    summary: project.summary,
    published: project.published,
    featured: project.featured,
    sortOrder: project.sort_order,
    updatedAt: project.updated_at,
    blocks: parseBlocks(blocks ?? []),
  }
}

/** 用于生成不冲突的 slug */
export async function takenSlugs(exceptId?: string): Promise<Set<string>> {
  const supabase = getAdminClient()
  const { data, error } = await supabase.from('projects').select('id, slug')
  if (error) throw new Error('读取 slug 失败：' + error.message)
  return new Set(
    (data ?? []).filter((row) => row.id !== exceptId).map((row) => row.slug),
  )
}