import 'server-only'

import type { ResumeFile } from '@/lib/site/types'
import { getAdminClient } from '@/lib/supabase/admin'

export async function listResumeFiles(): Promise<ResumeFile[]> {
  const supabase = getAdminClient()
  const { data, error } = await supabase
    .from('resume_files')
    .select('*')
    .order('uploaded_at', { ascending: false })
  if (error) throw new Error('读取简历版本失败：' + error.message)

  return (data ?? []).map((row) => ({
    id: row.id,
    fileName: row.file_name,
    sizeBytes: row.size_bytes,
    pageCount: row.page_count,
    pageImages: Array.isArray(row.page_images) ? (row.page_images as string[]) : [],
    isActive: row.is_active,
    uploadedAt: row.uploaded_at,
  }))
}