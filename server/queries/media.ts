import 'server-only'

import type { MediaItem } from '@/lib/media/types'
import { getAdminClient } from '@/lib/supabase/admin'

/** 素材库列表：按创建时间倒序 */
export async function listMedia(): Promise<MediaItem[]> {
  const supabase = getAdminClient()
  const { data, error } = await supabase
    .from('media')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) throw new Error('读取素材失败：' + error.message)

  return (data ?? []).map((row) => ({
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
  }))
}