'use server'

import { revalidatePath } from 'next/cache'
import { requireAdmin } from '@/lib/auth/guard'
import type { MutationResult, SkillKind, ContactType } from '@/lib/site/types'
import { getAdminClient } from '@/lib/supabase/admin'

// 注意：'use server' 文件只能导出 async 函数。类型在 lib/site/types.ts。

function revalidateSite() {
  revalidatePath('/admin')
  revalidatePath('/admin/homepage')
  revalidatePath('/admin/about')
  revalidatePath('/admin/skills')
  revalidatePath('/admin/contact')
  revalidatePath('/admin/settings')
  revalidatePath('/admin/resume')
}

/* ---------------------------------------------------------------- 站点设置 */

export type SiteSettingsPatch = {
  siteTitle?: string
  siteSubtitle?: string | null
  heroName?: string
  heroRole?: string | null
  heroTagline?: string | null
  heroMediaUrl?: string | null
  heroMediaType?: 'image' | 'video' | null
  heroPosterUrl?: string | null
  seoTitle?: string | null
  seoDescription?: string | null
  ogImageUrl?: string | null
  accentColor?: string
  allowResumeDownload?: boolean
  maxUploadMb?: number
}

export async function updateSiteSettings(
  patch: SiteSettingsPatch,
): Promise<MutationResult> {
  await requireAdmin()

  const update: Record<string, unknown> = {}
  if (patch.siteTitle !== undefined) update.site_title = patch.siteTitle.trim() || '作品集'
  if (patch.siteSubtitle !== undefined) update.site_subtitle = patch.siteSubtitle?.trim() || null
  if (patch.heroName !== undefined) update.hero_name = patch.heroName.trim()
  if (patch.heroRole !== undefined) update.hero_role = patch.heroRole?.trim() || null
  if (patch.heroTagline !== undefined) update.hero_tagline = patch.heroTagline?.trim() || null
  if (patch.heroMediaUrl !== undefined) update.hero_media_url = patch.heroMediaUrl || null
  if (patch.heroMediaType !== undefined) update.hero_media_type = patch.heroMediaType
  if (patch.heroPosterUrl !== undefined) update.hero_poster_url = patch.heroPosterUrl || null
  if (patch.seoTitle !== undefined) update.seo_title = patch.seoTitle?.trim() || null
  if (patch.seoDescription !== undefined) update.seo_description = patch.seoDescription?.trim() || null
  if (patch.ogImageUrl !== undefined) update.og_image_url = patch.ogImageUrl || null
  if (patch.accentColor !== undefined) {
    if (!/^#[0-9a-fA-F]{6}$/.test(patch.accentColor.trim())) {
      return { ok: false, error: '强调色需要是 #RRGGBB 格式' }
    }
    update.accent_color = patch.accentColor.trim()
  }
  if (patch.allowResumeDownload !== undefined) {
    update.allow_resume_download = patch.allowResumeDownload
  }
  if (patch.maxUploadMb !== undefined) {
    if (!Number.isInteger(patch.maxUploadMb) || patch.maxUploadMb <= 0) {
      return { ok: false, error: '上传上限需要是正整数（MB）' }
    }
    update.max_upload_mb = patch.maxUploadMb
  }

  if (Object.keys(update).length === 0) return { ok: true }

  const supabase = getAdminClient()
  const { error } = await supabase.from('site_settings').update(update).eq('id', 1)
  if (error) return { ok: false, error: '保存失败：' + error.message }

  revalidateSite()
  return { ok: true }
}

/* ---------------------------------------------------------------- 个人介绍 */

export type AboutPatch = {
  headline?: string | null
  introMd?: string | null
  portraitUrl?: string | null
  location?: string | null
  availability?: string | null
}

export async function updateAboutProfile(patch: AboutPatch): Promise<MutationResult> {
  await requireAdmin()

  const update: Record<string, unknown> = {}
  if (patch.headline !== undefined) update.headline = patch.headline?.trim() || null
  if (patch.introMd !== undefined) update.intro_md = patch.introMd?.trim() || null
  if (patch.portraitUrl !== undefined) update.portrait_url = patch.portraitUrl || null
  if (patch.location !== undefined) update.location = patch.location?.trim() || null
  if (patch.availability !== undefined) update.availability = patch.availability?.trim() || null

  if (Object.keys(update).length === 0) return { ok: true }

  const supabase = getAdminClient()
  const { error } = await supabase.from('about_profile').update(update).eq('id', 1)
  if (error) return { ok: false, error: '保存失败：' + error.message }

  revalidateSite()
  return { ok: true }
}

/* ------------------------------------------------------------ 技能与工具 */

export type SkillInput = {
  kind: SkillKind
  name: string
  groupName?: string | null
  note?: string | null
  level?: number | null
  published?: boolean
}

export async function createSkill(input: SkillInput): Promise<MutationResult> {
  await requireAdmin()

  const name = input.name.trim()
  if (!name) return { ok: false, error: '请填写名称' }

  const supabase = getAdminClient()
  const { data: last } = await supabase
    .from('skills')
    .select('sort_order')
    .order('sort_order', { ascending: false })
    .limit(1)
    .maybeSingle()

  const { data, error } = await supabase
    .from('skills')
    .insert({
      kind: input.kind,
      name,
      group_name: input.groupName?.trim() || null,
      note: input.note?.trim() || null,
      level: input.level ?? null,
      published: input.published ?? true,
      sort_order: (last?.sort_order ?? 0) + 10,
    })
    .select('id')
    .single()

  if (error || !data) return { ok: false, error: '创建失败：' + (error?.message ?? '未知错误') }
  revalidateSite()
  return { ok: true, id: data.id }
}

export async function updateSkill(
  id: string,
  patch: Partial<SkillInput> & { published?: boolean },
): Promise<MutationResult> {
  await requireAdmin()

  const update: Record<string, unknown> = {}
  if (patch.name !== undefined) {
    const name = patch.name.trim()
    if (!name) return { ok: false, error: '名称不能为空' }
    update.name = name
  }
  if (patch.kind !== undefined) update.kind = patch.kind
  if (patch.groupName !== undefined) update.group_name = patch.groupName?.trim() || null
  if (patch.note !== undefined) update.note = patch.note?.trim() || null
  if (patch.level !== undefined) update.level = patch.level
  if (patch.published !== undefined) update.published = patch.published

  if (Object.keys(update).length === 0) return { ok: true }

  const supabase = getAdminClient()
  const { error } = await supabase.from('skills').update(update).eq('id', id)
  if (error) return { ok: false, error: '保存失败：' + error.message }
  revalidateSite()
  return { ok: true, id }
}

export async function deleteSkill(id: string): Promise<MutationResult> {
  await requireAdmin()
  const supabase = getAdminClient()
  const { error } = await supabase.from('skills').delete().eq('id', id)
  if (error) return { ok: false, error: '删除失败：' + error.message }
  revalidateSite()
  return { ok: true }
}

export async function reorderSkills(orderedIds: string[]): Promise<MutationResult> {
  await requireAdmin()
  if (orderedIds.length === 0) return { ok: true }

  const supabase = getAdminClient()
  const results = await Promise.all(
    orderedIds.map((id, index) =>
      supabase.from('skills').update({ sort_order: (index + 1) * 10 }).eq('id', id),
    ),
  )
  const failed = results.find((result) => result.error)
  if (failed?.error) return { ok: false, error: '排序保存失败：' + failed.error.message }
  revalidateSite()
  return { ok: true }
}

/* ---------------------------------------------------------------- 联系方式 */

export type ContactInput = {
  type: ContactType
  label: string
  value?: string | null
  url?: string | null
  qrMediaUrl?: string | null
  published?: boolean
}

export async function createContactChannel(input: ContactInput): Promise<MutationResult> {
  await requireAdmin()

  const label = input.label.trim()
  if (!label) return { ok: false, error: '请填写显示名称' }

  const supabase = getAdminClient()
  const { data: last } = await supabase
    .from('contact_channels')
    .select('sort_order')
    .order('sort_order', { ascending: false })
    .limit(1)
    .maybeSingle()

  const { data, error } = await supabase
    .from('contact_channels')
    .insert({
      type: input.type,
      label,
      value: input.value?.trim() || null,
      url: input.url?.trim() || null,
      qr_media_url: input.qrMediaUrl || null,
      published: input.published ?? true,
      sort_order: (last?.sort_order ?? 0) + 10,
    })
    .select('id')
    .single()

  if (error || !data) return { ok: false, error: '创建失败：' + (error?.message ?? '未知错误') }
  revalidateSite()
  return { ok: true, id: data.id }
}

export async function updateContactChannel(
  id: string,
  patch: Partial<ContactInput>,
): Promise<MutationResult> {
  await requireAdmin()

  const update: Record<string, unknown> = {}
  if (patch.type !== undefined) update.type = patch.type
  if (patch.label !== undefined) {
    const label = patch.label.trim()
    if (!label) return { ok: false, error: '显示名称不能为空' }
    update.label = label
  }
  if (patch.value !== undefined) update.value = patch.value?.trim() || null
  if (patch.url !== undefined) update.url = patch.url?.trim() || null
  if (patch.qrMediaUrl !== undefined) update.qr_media_url = patch.qrMediaUrl || null
  if (patch.published !== undefined) update.published = patch.published

  if (Object.keys(update).length === 0) return { ok: true }

  const supabase = getAdminClient()
  const { error } = await supabase.from('contact_channels').update(update).eq('id', id)
  if (error) return { ok: false, error: '保存失败：' + error.message }
  revalidateSite()
  return { ok: true, id }
}

export async function deleteContactChannel(id: string): Promise<MutationResult> {
  await requireAdmin()
  const supabase = getAdminClient()
  const { error } = await supabase.from('contact_channels').delete().eq('id', id)
  if (error) return { ok: false, error: '删除失败：' + error.message }
  revalidateSite()
  return { ok: true }
}

export async function reorderContactChannels(orderedIds: string[]): Promise<MutationResult> {
  await requireAdmin()
  if (orderedIds.length === 0) return { ok: true }

  const supabase = getAdminClient()
  const results = await Promise.all(
    orderedIds.map((id, index) =>
      supabase.from('contact_channels').update({ sort_order: (index + 1) * 10 }).eq('id', id),
    ),
  )
  const failed = results.find((result) => result.error)
  if (failed?.error) return { ok: false, error: '排序保存失败：' + failed.error.message }
  revalidateSite()
  return { ok: true }
}

/* ------------------------------------------------------------ 首页区块顺序 */

export type HomepageSectionPatch = {
  id: string
  title?: string | null
  subtitle?: string | null
  visible?: boolean
}

export async function updateHomepageSections(
  patches: HomepageSectionPatch[],
  orderedIds?: string[],
): Promise<MutationResult> {
  await requireAdmin()

  const supabase = getAdminClient()

  for (const patch of patches) {
    const update: Record<string, unknown> = {}
    if (patch.title !== undefined) update.title = patch.title?.trim() || null
    if (patch.subtitle !== undefined) update.subtitle = patch.subtitle?.trim() || null
    if (patch.visible !== undefined) update.visible = patch.visible
    if (Object.keys(update).length > 0) {
      const { error } = await supabase
        .from('homepage_sections')
        .update(update)
        .eq('id', patch.id)
      if (error) return { ok: false, error: '保存失败：' + error.message }
    }
  }

  if (orderedIds && orderedIds.length > 0) {
    const results = await Promise.all(
      orderedIds.map((id, index) =>
        supabase
          .from('homepage_sections')
          .update({ sort_order: (index + 1) * 10 })
          .eq('id', id),
      ),
    )
    const failed = results.find((result) => result.error)
    if (failed?.error) return { ok: false, error: '排序保存失败：' + failed.error.message }
  }

  revalidateSite()
  return { ok: true }
}

/* ------------------------------------------------------------ 工作流步骤 */

export type WorkflowStepInput = {
  title: string
  description?: string | null
  mediaUrl?: string | null
  published?: boolean
}

export async function createWorkflowStep(input: WorkflowStepInput): Promise<MutationResult> {
  await requireAdmin()

  const title = input.title.trim()
  if (!title) return { ok: false, error: '请填写步骤名' }

  const supabase = getAdminClient()
  const { data: last } = await supabase
    .from('workflow_steps')
    .select('sort_order')
    .order('sort_order', { ascending: false })
    .limit(1)
    .maybeSingle()

  const { data, error } = await supabase
    .from('workflow_steps')
    .insert({
      title,
      description: input.description?.trim() || null,
      media_url: input.mediaUrl || null,
      published: input.published ?? true,
      sort_order: (last?.sort_order ?? 0) + 10,
    })
    .select('id')
    .single()

  if (error || !data) return { ok: false, error: '创建失败：' + (error?.message ?? '未知错误') }
  revalidateSite()
  return { ok: true, id: data.id }
}

export async function updateWorkflowStep(
  id: string,
  patch: Partial<WorkflowStepInput>,
): Promise<MutationResult> {
  await requireAdmin()

  const update: Record<string, unknown> = {}
  if (patch.title !== undefined) {
    const title = patch.title.trim()
    if (!title) return { ok: false, error: '步骤名不能为空' }
    update.title = title
  }
  if (patch.description !== undefined) update.description = patch.description?.trim() || null
  if (patch.mediaUrl !== undefined) update.media_url = patch.mediaUrl || null
  if (patch.published !== undefined) update.published = patch.published

  if (Object.keys(update).length === 0) return { ok: true }

  const supabase = getAdminClient()
  const { error } = await supabase.from('workflow_steps').update(update).eq('id', id)
  if (error) return { ok: false, error: '保存失败：' + error.message }
  revalidateSite()
  return { ok: true, id }
}

export async function deleteWorkflowStep(id: string): Promise<MutationResult> {
  await requireAdmin()
  const supabase = getAdminClient()
  const { error } = await supabase.from('workflow_steps').delete().eq('id', id)
  if (error) return { ok: false, error: '删除失败：' + error.message }
  revalidateSite()
  return { ok: true }
}

export async function reorderWorkflowSteps(orderedIds: string[]): Promise<MutationResult> {
  await requireAdmin()
  if (orderedIds.length === 0) return { ok: true }

  const supabase = getAdminClient()
  const results = await Promise.all(
    orderedIds.map((id, index) =>
      supabase.from('workflow_steps').update({ sort_order: (index + 1) * 10 }).eq('id', id),
    ),
  )
  const failed = results.find((result) => result.error)
  if (failed?.error) return { ok: false, error: '排序保存失败：' + failed.error.message }
  revalidateSite()
  return { ok: true }
}