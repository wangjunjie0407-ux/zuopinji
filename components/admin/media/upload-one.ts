'use client'

import { DEFAULT_MAX_VIDEO_BYTES, kindForMime, MAX_VIDEO_MB } from '@/lib/media/constants'
import type { MediaItem } from '@/lib/media/types'
import { createUploadTicket, registerMedia } from '@/server/actions/media'
import { readImageSize, readVideoMeta, uploadWithProgress } from './upload'

export type UploadPhase =
  | '本机压缩中' | '读取图片信息' | '读取视频信息' | '申请上传凭证' | '上传中' | '生成封面帧' | '登记素材'

/**
 * 大视频先在本机生成播放版，再按实际上传的文件读取元数据、申请凭证、直传和登记。
 *
 * 抽成独立函数是因为它现在有两个使用场景：媒体库的拖拽上传，
 * 以及素材选择器里的「上传新文件」。两处各写一遍必然逐渐跑偏。
 */
export async function uploadMediaFile(
  source: File,
  options: {
    folder?: string
    onProgress?: (percent: number, phase: UploadPhase) => void
  } = {},
): Promise<{ item: MediaItem; posterUrl: string | null }> {
  const folder = options.folder ?? 'library'
  const report = options.onProgress ?? (() => {})

  let file = source
  if (kindForMime(source.type) === 'video' && source.size > DEFAULT_MAX_VIDEO_BYTES) {
    report(0, '本机压缩中')
    try {
      const { compressVideo } = await import('./compress-video')
      file = await compressVideo(source, (percent) => report(percent, '本机压缩中'))
    } catch {
      throw new Error(
        `无法在当前浏览器完整压缩视频。请用最新版 Edge 或 Chrome 重试，或导出小于 ${MAX_VIDEO_MB} MB 的 H.264 MP4 后上传。原片未修改。`,
      )
    }
  }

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
