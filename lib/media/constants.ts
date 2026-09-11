/**
 * 媒体上传的规则。
 *
 * 这些限制是安全边界，必须在服务端生效——前端的提示只是体验，
 * 真正的拒绝发生在 createUploadTicket()。
 */

/** 公开桶：前台需要直链图片与视频 */
export const MEDIA_BUCKET = process.env.SUPABASE_MEDIA_BUCKET ?? 'media'

/** 私有桶：简历原始 PDF 等绝不公开的文件 */
export const PRIVATE_BUCKET = 'portfolio-private'

export const IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
  'image/gif',
] as const

export const VIDEO_MIME_TYPES = [
  'video/mp4',
  'video/webm',
  'video/quicktime',
] as const

export const DOCUMENT_MIME_TYPES = ['application/pdf'] as const

export const MAX_IMAGE_BYTES = 20 * 1024 * 1024
export const MAX_DOCUMENT_BYTES = 20 * 1024 * 1024

/**
 * 视频不设业务上限（需求确认过），这里只是一个防滥用的安全天花板，
 * 可通过 site_settings.max_upload_mb 调整。
 * 签名直传本身没有大小限制——浏览器直接 PUT 到 Storage，不经过 Next.js。
 */
export const DEFAULT_MAX_VIDEO_BYTES = 2048 * 1024 * 1024

export type MediaKind = 'image' | 'video' | 'pdf'

const EXTENSION_BY_MIME: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/avif': 'avif',
  'image/gif': 'gif',
  'video/mp4': 'mp4',
  'video/webm': 'webm',
  'video/quicktime': 'mov',
  'application/pdf': 'pdf',
}

export function kindForMime(mimeType: string): MediaKind | null {
  if ((IMAGE_MIME_TYPES as readonly string[]).includes(mimeType)) return 'image'
  if ((VIDEO_MIME_TYPES as readonly string[]).includes(mimeType)) return 'video'
  if ((DOCUMENT_MIME_TYPES as readonly string[]).includes(mimeType)) return 'pdf'
  return null
}

export function extensionFor(mimeType: string): string {
  return EXTENSION_BY_MIME[mimeType] ?? 'bin'
}

export function maxBytesFor(kind: MediaKind): number {
  if (kind === 'image') return MAX_IMAGE_BYTES
  if (kind === 'pdf') return MAX_DOCUMENT_BYTES
  return DEFAULT_MAX_VIDEO_BYTES
}

/** 去掉路径分隔符与控制字符，只用于展示文件名 */
export function sanitizeFileName(name: string): string {
  return name.replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').slice(0, 180)
}