'use server'

import { revalidatePath } from 'next/cache'
import { requireAdmin } from '@/lib/auth/guard'
import { MAX_DOCUMENT_BYTES, PRIVATE_BUCKET } from '@/lib/media/constants'
import type { MutationResult } from '@/lib/site/types'
import { getAdminClient } from '@/lib/supabase/admin'

// 注意：'use server' 文件只能导出 async 函数。

export type PrivateTicketResult =
  | { ok: true; storagePath: string; signedUrl: string }
  | { ok: false; error: string }

/**
 * 为简历原始 PDF 签发上传票据。
 *
 * 目标桶是 portfolio-private：它没有任何读取策略，连公开密钥都读不到，
 * 只有服务端 service_role 能访问。因此 PDF 原文永远不会出现在公网上。
 */
export async function createPrivateUploadTicket(input: {
  fileName: string
  sizeBytes: number
}): Promise<PrivateTicketResult> {
  await requireAdmin()

  if (input.sizeBytes <= 0 || input.sizeBytes > MAX_DOCUMENT_BYTES) {
    return { ok: false, error: `PDF 体积超出上限（${Math.round(MAX_DOCUMENT_BYTES / 1024 / 1024)}MB）` }
  }

  const storagePath = `resume/${crypto.randomUUID()}.pdf`
  const supabase = getAdminClient()
  const { data, error } = await supabase.storage
    .from(PRIVATE_BUCKET)
    .createSignedUploadUrl(storagePath)

  if (error || !data) {
    return { ok: false, error: '签发票据失败：' + (error?.message ?? '未知错误') }
  }

  return { ok: true, storagePath, signedUrl: data.signedUrl }
}

/**
 * 保存一个新简历版本。
 *
 * 先把旧版本全部置为非当前，再插入新版本并标记为当前 ——
 * 数据库上有「同时只允许一个当前版本」的唯一索引，顺序反了会直接报错。
 */
export async function saveResumeVersion(input: {
  originalPath: string
  fileName: string
  sizeBytes: number
  pageCount: number
  pageImages: string[]
}): Promise<MutationResult> {
  await requireAdmin()

  if (input.pageImages.length === 0) {
    return { ok: false, error: '没有生成任何页面图片，简历未保存' }
  }

  const supabase = getAdminClient()

  const { error: deactivateError } = await supabase
    .from('resume_files')
    .update({ is_active: false })
    .eq('is_active', true)
  if (deactivateError) return { ok: false, error: deactivateError.message }

  const { data, error } = await supabase
    .from('resume_files')
    .insert({
      original_path: input.originalPath,
      file_name: input.fileName,
      size_bytes: input.sizeBytes,
      page_count: input.pageCount,
      page_images: input.pageImages,
      is_active: true,
    })
    .select('id')
    .single()

  if (error || !data) {
    return { ok: false, error: '保存失败：' + (error?.message ?? '未知错误') }
  }

  revalidatePath('/admin/resume')
  revalidatePath('/resume')
  return { ok: true, id: data.id }
}

export async function activateResumeVersion(id: string): Promise<MutationResult> {
  await requireAdmin()

  const supabase = getAdminClient()

  const { error: deactivateError } = await supabase
    .from('resume_files')
    .update({ is_active: false })
    .eq('is_active', true)
  if (deactivateError) return { ok: false, error: deactivateError.message }

  const { error } = await supabase
    .from('resume_files')
    .update({ is_active: true })
    .eq('id', id)
  if (error) return { ok: false, error: '切换失败：' + error.message }

  revalidatePath('/admin/resume')
  revalidatePath('/resume')
  return { ok: true, id }
}

/**
 * 删除简历版本记录。
 *
 * 页面图片仍留在素材库里（可能被其他地方引用），这里只删除版本记录本身，
 * 避免连带删掉仍在使用的图片。
 */
export async function deleteResumeVersion(id: string): Promise<MutationResult> {
  await requireAdmin()

  const supabase = getAdminClient()
  const { error } = await supabase.from('resume_files').delete().eq('id', id)
  if (error) return { ok: false, error: '删除失败：' + error.message }

  revalidatePath('/admin/resume')
  revalidatePath('/resume')
  return { ok: true }
}