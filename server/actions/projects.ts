'use server'

import { revalidatePath } from 'next/cache'
import { requireAdmin } from '@/lib/auth/guard'
import type { DraftBlock } from '@/lib/blocks/schema'
import type { ProjectMetaPatch, ProjectMutationResult } from '@/lib/projects/types'
import { SlugSchema } from '@/lib/schemas/common'
import { PublishProjectSchema } from '@/lib/schemas/project'
import { slugify, uniqueSlug } from '@/lib/slug'
import { getAdminClient } from '@/lib/supabase/admin'
import { getProjectDetail, takenSlugs } from '@/server/queries/projects'

// 注意：'use server' 文件只能导出 async 函数。
// 类型在 lib/projects/types.ts。

function revalidateProjectViews(id?: string) {
  revalidatePath('/admin')
  revalidatePath('/admin/projects')
  if (id) revalidatePath(`/admin/projects/${id}`)
}

export async function createProject(input: {
  title: string
  categoryId?: string | null
  year?: string | null
}): Promise<ProjectMutationResult> {
  await requireAdmin()

  const title = input.title.trim()
  if (!title) return { ok: false, error: '请填写作品标题' }

  const supabase = getAdminClient()
  const slug = uniqueSlug(slugify(title), await takenSlugs())

  const { data: last } = await supabase
    .from('projects')
    .select('sort_order')
    .order('sort_order', { ascending: false })
    .limit(1)
    .maybeSingle()

  const { data, error } = await supabase
    .from('projects')
    .insert({
      title,
      slug,
      year: input.year ?? null,
      category_id: input.categoryId ?? null,
      sort_order: (last?.sort_order ?? 0) + 10,
      published: false,
      featured: false,
    })
    .select('id')
    .single()

  if (error || !data) {
    return { ok: false, error: '创建失败：' + (error?.message ?? '未知错误') }
  }

  revalidateProjectViews()
  return { ok: true, id: data.id }
}

export async function updateProjectMeta(
  id: string,
  patch: ProjectMetaPatch,
): Promise<ProjectMutationResult> {
  await requireAdmin()

  const update: Record<string, unknown> = {}

  if (patch.title !== undefined) {
    const title = patch.title.trim()
    if (!title) return { ok: false, error: '标题不能为空' }
    update.title = title
  }

  if (patch.slug !== undefined) {
    const parsed = SlugSchema.safeParse(patch.slug.trim())
    if (!parsed.success) {
      return { ok: false, error: 'slug 只能包含小写字母、数字与连字符' }
    }
    const taken = await takenSlugs(id)
    if (taken.has(parsed.data)) {
      return { ok: false, error: `slug「${parsed.data}」已被其他作品占用` }
    }
    update.slug = parsed.data
  }

  if (patch.subtitle !== undefined) update.subtitle = patch.subtitle?.trim() || null
  if (patch.year !== undefined) update.year = patch.year?.trim() || null
  if (patch.categoryId !== undefined) update.category_id = patch.categoryId || null
  if (patch.client !== undefined) update.client = patch.client?.trim() || null
  if (patch.summary !== undefined) update.summary = patch.summary?.trim() || null
  if (patch.coverImageUrl !== undefined) update.cover_image_url = patch.coverImageUrl || null
  if (patch.coverVideoUrl !== undefined) update.cover_video_url = patch.coverVideoUrl || null
  if (patch.posterUrl !== undefined) update.poster_url = patch.posterUrl || null

  if (patch.role !== undefined) {
    update.role = patch.role.map((item) => item.trim()).filter(Boolean)
  }
  if (patch.tools !== undefined) {
    update.tools = patch.tools.map((item) => item.trim()).filter(Boolean)
  }

  if (Object.keys(update).length === 0) return { ok: true, id }

  const supabase = getAdminClient()
  const { error } = await supabase.from('projects').update(update).eq('id', id)
  if (error) return { ok: false, error: '保存失败：' + error.message }

  revalidateProjectViews(id)
  return { ok: true, id }
}

/**
 * 发布开关。
 *
 * 发布是严格校验：必须有封面图、至少一个内容模块，且每个模块内容完整。
 * 草稿则完全放行 —— 这样内容可以随时存，但公网上的东西不会是半成品。
 */
export async function setProjectPublished(
  id: string,
  published: boolean,
): Promise<ProjectMutationResult> {
  await requireAdmin()

  const supabase = getAdminClient()

  if (published) {
    const detail = await getProjectDetail(id)
    if (!detail) return { ok: false, error: '作品不存在' }

    const validation = PublishProjectSchema.safeParse({
      slug: detail.slug,
      title: detail.title,
      published: true,
      coverImageUrl: detail.coverImageUrl,
      blocks: detail.blocks,
      role: detail.role,
      tools: detail.tools,
      featured: detail.featured,
      sortOrder: detail.sortOrder,
    })

    if (!validation.success) {
      // 把 Zod 的字段名翻译成人话 —— 直接抛 coverImageUrl 这种名字，用户看不懂该去改哪里
      const FIELD_LABELS: Record<string, string> = {
        coverImageUrl: '封面图',
        blocks: '内容模块',
        title: '作品标题',
        slug: '地址',
      }
      const issue = validation.error.issues[0]
      const field = String(issue?.path?.slice(-1)[0] ?? '')
      const label = FIELD_LABELS[field]

      const hint =
        field === 'coverImageUrl'
          ? '到「封面图」选一张图片，点「保存」，再点「发布」。'
          : field === 'blocks'
            ? '到下面的「内容模块」至少添加一个模块，点「保存」，再点「发布」。'
            : '补全后点「保存」，再点「发布」。'

      return {
        ok: false,
        error: label
          ? `还不能发布：缺少${label}。${hint}`
          : `还不能发布：${issue?.message ?? '内容不完整'}`,
      }
    }
  }

  const { error } = await supabase
    .from('projects')
    .update({
      published,
      published_at: published ? new Date().toISOString() : null,
    })
    .eq('id', id)

  if (error) return { ok: false, error: '操作失败：' + error.message }

  revalidateProjectViews(id)
  return { ok: true, id }
}

export async function setProjectFeatured(
  id: string,
  featured: boolean,
): Promise<ProjectMutationResult> {
  await requireAdmin()

  const supabase = getAdminClient()
  const { error } = await supabase.from('projects').update({ featured }).eq('id', id)
  if (error) return { ok: false, error: '操作失败：' + error.message }

  revalidateProjectViews(id)
  return { ok: true, id }
}

export async function reorderProjects(
  orderedIds: string[],
): Promise<ProjectMutationResult> {
  await requireAdmin()

  if (orderedIds.length === 0) return { ok: true }

  const supabase = getAdminClient()
  const results = await Promise.all(
    orderedIds.map((id, index) =>
      supabase
        .from('projects')
        .update({ sort_order: (index + 1) * 10 })
        .eq('id', id),
    ),
  )

  const failed = results.find((result) => result.error)
  if (failed?.error) return { ok: false, error: '排序保存失败：' + failed.error.message }

  revalidateProjectViews()
  return { ok: true }
}

export async function deleteProject(id: string): Promise<ProjectMutationResult> {
  await requireAdmin()

  const supabase = getAdminClient()
  // project_blocks 通过外键 on delete cascade 一并清掉
  const { error } = await supabase.from('projects').delete().eq('id', id)
  if (error) return { ok: false, error: '删除失败：' + error.message }

  revalidateProjectViews()
  return { ok: true }
}

/**
 * 保存作品的模块列表。
 *
 * 先删掉已不在列表里的模块，再整体 upsert 剩下的。
 * 不做「先全删再全插」——那样一旦中途失败，用户的整篇内容就没了。
 */
export async function saveProjectBlocks(
  projectId: string,
  blocks: DraftBlock[],
): Promise<ProjectMutationResult> {
  await requireAdmin()

  const supabase = getAdminClient()

  const { data: existing, error: readError } = await supabase
    .from('project_blocks')
    .select('id')
    .eq('project_id', projectId)
  if (readError) return { ok: false, error: readError.message }

  const existingIds = new Set((existing ?? []).map((row) => row.id))
  const incomingIds = new Set(blocks.map((block) => block.id))
  const toRemove = [...existingIds].filter((id) => !incomingIds.has(id))

  if (toRemove.length > 0) {
    const { error } = await supabase.from('project_blocks').delete().in('id', toRemove)
    if (error) return { ok: false, error: '清理已删除模块失败：' + error.message }
  }

  if (blocks.length > 0) {
    const rows = blocks.map((block, index) => ({
      id: block.id,
      project_id: projectId,
      type: block.type,
      sort_order: (index + 1) * 10,
      data: block.data,
      visible: block.visible,
    }))
    const { error } = await supabase
      .from('project_blocks')
      .upsert(rows, { onConflict: 'id' })
    if (error) return { ok: false, error: '保存模块失败：' + error.message }
  }

  revalidateProjectViews(projectId)
  return { ok: true, id: projectId }
}