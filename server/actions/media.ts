'use server'

import { requireAdmin } from '@/lib/auth/guard'
import {
  extensionFor,
  kindForMime,
  maxBytesFor,
  MAX_VIDEO_MB,
  MEDIA_BUCKET,
  sanitizeFileName,
} from '@/lib/media/constants'
import type {
  DeleteMediaResult,
  MediaItem,
  RegisterMediaInput,
  RegisterMediaResult,
  UploadTicketInput,
  UploadTicketResult,
} from '@/lib/media/types'
import { getAdminClient } from '@/lib/supabase/admin'
import { listMedia } from '@/server/queries/media'

// 注意：'use server' 文件只能导出 async 函数。
// 相关类型定义在 lib/media/types.ts，常量在 lib/media/constants.ts。

type MediaRow = {
  id: string
  storage_path: string
  public_url: string
  kind: MediaItem['kind']
  mime_type: string | null
  file_name: string | null
  size_bytes: number | null
  width: number | null
  height: number | null
  duration_ms: number | null
  poster_url: string | null
  alt: string | null
  created_at: string
}

function toItem(row: MediaRow): MediaItem {
  return {
    id: row.id,
    storagePath: row.storage_path,
    publicUrl: row.public_url,
    kind: row.kind,
    mimeType: row.mime_type,
    fileName: row.file_name,
    sizeBytes: row.size_bytes,
    width: row.width,
    height: row.height,
    durationMs: row.duration_ms,
    posterUrl: row.poster_url,
    alt: row.alt,
    createdAt: row.created_at,
  }
}

/**
 * 第一步：签发票据。
 *
 * 这一步是安全边界——类型白名单与体积上限都在这里判定，
 * 前端做什么都无法绕过。签发后浏览器直接 PUT 到 Supabase Storage，
 * 不经过 Next.js，因此不受函数请求体上限（约 4.5MB）约束。
 */
export async function createUploadTicket(
  input: UploadTicketInput,
): Promise<UploadTicketResult> {
  await requireAdmin()

  const kind = kindForMime(input.mimeType)
  if (!kind) {
    return { ok: false, error: `不支持的文件类型：${input.mimeType || '未知'}` }
  }

  const limit = maxBytesFor(kind)
  if (!Number.isSafeInteger(input.sizeBytes) || input.sizeBytes <= 0) {
    return { ok: false, error: '文件大小无效，请检查文件是否已下载完整' }
  }
  if (input.sizeBytes > limit) {
    const limitMb = kind === 'video' ? MAX_VIDEO_MB : Math.round(limit / 1024 / 1024)
    return { ok: false, error: `文件体积超出上限（${limitMb}MB）` }
  }

  // 路径用 UUID 命名：不可枚举、天然去重
  const folder = (input.folder ?? 'library').replace(/[^a-zA-Z0-9/_-]/g, '')
  const storagePath = `${folder}/${crypto.randomUUID()}.${extensionFor(input.mimeType)}`

  const supabase = getAdminClient()
  const { data, error } = await supabase.storage
    .from(MEDIA_BUCKET)
    .createSignedUploadUrl(storagePath)

  if (error || !data) {
    return { ok: false, error: '签发票据失败：' + (error?.message ?? '未知错误') }
  }

  const { data: publicData } = supabase.storage
    .from(MEDIA_BUCKET)
    .getPublicUrl(storagePath)

  return {
    ok: true,
    storagePath,
    signedUrl: data.signedUrl,
    token: data.token,
    publicUrl: publicData.publicUrl,
    kind,
  }
}

/** 第三步：上传完成后登记素材 */
export async function registerMedia(
  input: RegisterMediaInput,
): Promise<RegisterMediaResult> {
  await requireAdmin()

  const supabase = getAdminClient()
  const { data, error } = await supabase
    .from('media')
    .insert({
      storage_path: input.storagePath,
      public_url: input.publicUrl,
      kind: input.kind,
      mime_type: input.mimeType,
      file_name: sanitizeFileName(input.fileName),
      size_bytes: input.sizeBytes,
      width: input.width ?? null,
      height: input.height ?? null,
      duration_ms: input.durationMs ?? null,
      poster_url: input.posterUrl ?? null,
      alt: input.alt ?? null,
      folder: input.folder ?? 'library',
    })
    .select('*')
    .single()

  if (error || !data) {
    return { ok: false, error: '登记素材失败：' + (error?.message ?? '未知错误') }
  }

  return { ok: true, item: toItem(data as MediaRow) }
}

/**
 * 找出仍在使用该素材的作品。
 *
 * 作品的封面/预览字段是独立列，直接比对；
 * 内容模块里的引用存在 jsonb 里，逐个模块做包含判断。
 * 这是刻意保守的做法——模块数量有限，宁可多查一点，也不要在删除时误删在用素材。
 */
async function findReferences(publicUrl: string): Promise<string[]> {
  const supabase = getAdminClient()
  const references: string[] = []

  const { data: projects, error: projectError } = await supabase
    .from('projects')
    .select('title, cover_image_url, cover_video_url, poster_url')
  if (projectError) throw new Error(projectError.message)

  for (const project of projects ?? []) {
    const used = [
      project.cover_image_url,
      project.cover_video_url,
      project.poster_url,
    ].includes(publicUrl)
    if (used) references.push(`作品「${project.title}」`)
  }

  const { data: blocks, error: blockError } = await supabase
    .from('project_blocks')
    .select('project_id, data')
  if (blockError) throw new Error(blockError.message)

  // 简历的页面图片也存在 jsonb 数组里。漏掉这一项会让简历正在使用的图片被误删，
  // 前台简历页就会出现裂图。
  const { data: resumes, error: resumeError } = await supabase
    .from('resume_files')
    .select('file_name, page_images')
  if (resumeError) throw new Error(resumeError.message)

  for (const resume of resumes ?? []) {
    const pages = Array.isArray(resume.page_images) ? (resume.page_images as string[]) : []
    if (pages.includes(publicUrl)) {
      references.push(`简历「${resume.file_name ?? '未命名'}」`)
    }
  }

  const projectIdsWithBlockRefs = new Set<string>()
  for (const block of blocks ?? []) {
    if (JSON.stringify(block.data).includes(publicUrl)) {
      projectIdsWithBlockRefs.add(block.project_id)
    }
  }
  if (projectIdsWithBlockRefs.size > 0) {
    references.push(
      `作品内容模块（涉及 ${projectIdsWithBlockRefs.size} 件作品）`,
    )
  }

  return references
}

/** 删除素材：先查引用，被引用就拒绝；未被引用才删存储对象与数据库行 */
export async function deleteMedia(id: string): Promise<DeleteMediaResult> {
  await requireAdmin()

  const supabase = getAdminClient()
  const { data: row, error: readError } = await supabase
    .from('media')
    .select('id, storage_path, public_url')
    .eq('id', id)
    .maybeSingle()

  if (readError) return { ok: false, error: readError.message }
  if (!row) return { ok: false, error: '素材不存在' }

  const references = await findReferences(row.public_url)
  if (references.length > 0) {
    return {
      ok: false,
      error: '该素材仍在使用中，无法删除',
      references,
    }
  }

  const { error: storageError } = await supabase.storage
    .from(MEDIA_BUCKET)
    .remove([row.storage_path])
  if (storageError) {
    return { ok: false, error: '删除存储对象失败：' + storageError.message }
  }

  const { error: deleteError } = await supabase.from('media').delete().eq('id', id)
  if (deleteError) return { ok: false, error: deleteError.message }

  return { ok: true }
}

/** 供后台素材选择器按需拉取素材库 */
export async function loadMediaLibrary(): Promise<MediaItem[]> {
  await requireAdmin()
  return listMedia()
}
