'use client'

import type { MediaItem } from '@/lib/media/types'
import { createUploadTicket, registerMedia } from '@/server/actions/media'
import { readImageSize, readVideoMeta, uploadWithProgress } from './upload'

/**
 * 完整的上传流程：读取元数据 → 申请凭证 → 直传 → 抽封面帧 → 登记素材。
 *
 * 抽成独立函数是因为它现在有两个使用场景：媒体库的拖拽上传，
 * 以及素材选择器里的「上传新文件」。两处各写一遍必然逐渐跑偏。
 */
export async function uploadMediaFile(
  file: File,
  options: {
    folder?: string
    onProgress?: (percent: number, phase: string) => void
  } = {},
): Promise<{ item: MediaItem; posterUrl: string | null }> {
  const folder = options.folder ?? 'library'
  const report = options.onProgress ?? (() => {})

  let width: number | null = null
  let height: number | null = null
  let durationMs: number | null = null
  let posterBlob: Blob | null = null

  if (file.type.startsWith('image/')) {
    report(0, '读取图片信息')
    const size = await readImageSize(file)
    width = size?.width ?? null
    height = size?.height ?? null
  } else if (file.type.startsWith('video/')) {
    report(0, '读取视频信息')
    const meta = await readVideoMeta(file)
    width = meta.width || null
    height = meta.height || null
    durationMs = meta.durationMs || null
    posterBlob = meta.poster
  }

  report(0, '申请上传凭证')
  const ticket = await createUploadTicket({
    fileName: file.name,
    mimeType: file.type,
    sizeBytes: file.size,
    folder,
  })
  if (!ticket.ok) throw new Error(ticket.error)

  await uploadWithProgress(ticket.signedUrl, file, file.type, (percent) =>
    report(percent, '上传中'),
  )

  let posterUrl: string | null = null
  if (posterBlob) {
    report(100, '生成封面帧')
    const posterTicket = await createUploadTicket({
      fileName: `${file.name}-poster.jpg`,
      mimeType: 'image/jpeg',
      sizeBytes: posterBlob.size,
      folder,
    })
    if (posterTicket.ok) {
      try {
        await uploadWithProgress(posterTicket.signedUrl, posterBlob, 'image/jpeg', () => {})
        const posterRegistered = await registerMedia({
          storagePath: posterTicket.storagePath,
          publicUrl: posterTicket.publicUrl,
          kind: 'image',
          mimeType: 'image/jpeg',
          fileName: `${file.name}（封面帧）`,
          sizeBytes: posterBlob.size,
          folder,
        })
        if (posterRegistered.ok) posterUrl = posterTicket.publicUrl
      } catch {
        // 抽帧失败不该让视频上传失败
      }
    }
  }

  report(100, '登记素材')
  const registered = await registerMedia({
    storagePath: ticket.storagePath,
    publicUrl: ticket.publicUrl,
    kind: ticket.kind,
    mimeType: file.type,
    fileName: file.name,
    sizeBytes: file.size,
    width,
    height,
    durationMs,
    posterUrl,
    folder,
  })
  if (!registered.ok) throw new Error(registered.error)

  return { item: registered.item, posterUrl }
}