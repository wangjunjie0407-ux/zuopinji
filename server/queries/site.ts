import 'server-only'

import type {
  AboutProfile,
  ContactChannel,
  HomepageSection,
  SiteSettings,
  Skill,
  WorkflowStep,
} from '@/lib/site/types'
import { getAdminClient } from '@/lib/supabase/admin'

export async function getSiteSettings(): Promise<SiteSettings> {
  const supabase = getAdminClient()
  const { data, error } = await supabase
    .from('site_settings')
    .select('*')
    .eq('id', 1)
    .maybeSingle()
  if (error) throw new Error('读取站点设置失败：' + error.message)

  return {
    siteTitle: data?.site_title ?? '作品集',
    siteSubtitle: data?.site_subtitle ?? null,
    heroName: data?.hero_name ?? '',
    heroRole: data?.hero_role ?? null,
    heroTagline: data?.hero_tagline ?? null,
    heroMediaUrl: data?.hero_media_url ?? null,
    heroMediaType: (data?.hero_media_type as 'image' | 'video' | null) ?? null,
    heroPosterUrl: data?.hero_poster_url ?? null,
    seoTitle: data?.seo_title ?? null,
    seoDescription: data?.seo_description ?? null,
    ogImageUrl: data?.og_image_url ?? null,
    accentColor: data?.accent_color ?? '#c8a24a',
    allowResumeDownload: data?.allow_resume_download ?? false,
    maxUploadMb: data?.max_upload_mb ?? 2048,
  }
}

export async function getAboutProfile(): Promise<AboutProfile> {
  const supabase = getAdminClient()
  const { data, error } = await supabase
    .from('about_profile')
    .select('*')
    .eq('id', 1)
    .maybeSingle()
  if (error) throw new Error('读取个人介绍失败：' + error.message)

  return {
    headline: data?.headline ?? null,
    introMd: data?.intro_md ?? null,
    portraitUrl: data?.portrait_url ?? null,
    location: data?.location ?? null,
    availability: data?.availability ?? null,
  }
}

export async function listSkills(): Promise<Skill[]> {
  const supabase = getAdminClient()
  const { data, error } = await supabase
    .from('skills')
    .select('*')
    .order('sort_order', { ascending: true })
  if (error) throw new Error('读取技能失败：' + error.message)

  return (data ?? []).map((row) => ({
    id: row.id,
    kind: row.kind as Skill['kind'],
    groupName: row.group_name,
    name: row.name,
    note: row.note,
    level: row.level,
    sortOrder: row.sort_order,
    published: row.published,
  }))
}

export async function listContactChannels(): Promise<ContactChannel[]> {
  const supabase = getAdminClient()
  const { data, error } = await supabase
    .from('contact_channels')
    .select('*')
    .order('sort_order', { ascending: true })
  if (error) throw new Error('读取联系方式失败：' + error.message)

  return (data ?? []).map((row) => ({
    id: row.id,
    type: row.type as ContactChannel['type'],
    label: row.label,
    value: row.value,
    url: row.url,
    qrMediaUrl: row.qr_media_url,
    sortOrder: row.sort_order,
    published: row.published,
  }))
}

export async function listHomepageSections(): Promise<HomepageSection[]> {
  const supabase = getAdminClient()
  const { data, error } = await supabase
    .from('homepage_sections')
    .select('id, key, title, subtitle, visible, sort_order')
    .order('sort_order', { ascending: true })
  if (error) throw new Error('读取首页区块失败：' + error.message)

  return (data ?? []).map((row) => ({
    id: row.id,
    key: row.key,
    title: row.title,
    subtitle: row.subtitle,
    visible: row.visible,
    sortOrder: row.sort_order,
  }))
}

export async function listWorkflowSteps(): Promise<WorkflowStep[]> {
  const supabase = getAdminClient()
  const { data, error } = await supabase
    .from('workflow_steps')
    .select('id, title, description, media_url, sort_order, published')
    .order('sort_order', { ascending: true })
  if (error) throw new Error('读取工作流步骤失败：' + error.message)

  return (data ?? []).map((row) => ({
    id: row.id,
    title: row.title,
    description: row.description,
    mediaUrl: row.media_url,
    sortOrder: row.sort_order,
    published: row.published,
  }))
}

/** 首页精选：已发布且标记精选的作品，按排序值 */
export async function listFeaturedProjects(): Promise<
  Array<{ id: string; title: string; slug: string; featured: boolean; published: boolean }>
> {
  const supabase = getAdminClient()
  const { data, error } = await supabase
    .from('projects')
    .select('id, title, slug, featured, published')
    .eq('published', true)
    .order('sort_order', { ascending: true })
  if (error) throw new Error('读取作品失败：' + error.message)
  return data ?? []
}