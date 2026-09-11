import type { MediaKind } from './constants'

/** 素材库列表项 */
export type MediaItem = {
  id: string
  storagePath: string
  publicUrl: string
  kind: MediaKind
  mimeType: string | null
  fileName: string | null
  sizeBytes: number | null
  width: number | null
  height: number | null
  durationMs: number | null
  posterUrl: string | null
  alt: string | null
  createdAt: string
}

export type UploadTicketInput = {
  fileName: string
  mimeType: string
  sizeBytes: number
  folder?: string
}

export type UploadTicketResult =
  | {
      ok: true
      storagePath: string
      /** 直传用的签名地址与令牌；令牌只对这一个路径有效 */
      signedUrl: string
      token: string
      publicUrl: string
      kind: MediaKind
    }
  | { ok: false; error: string }

export type RegisterMediaInput = {
  storagePath: string
  publicUrl: string
  kind: MediaKind
  mimeType: string
  fileName: string
  sizeBytes: number
  width?: number | null
  height?: number | null
  durationMs?: number | null
  posterUrl?: string | null
  alt?: string | null
  folder?: string
}

export type RegisterMediaResult =
  | { ok: true; item: MediaItem }
  | { ok: false; error: string }

export type DeleteMediaResult =
  | { ok: true }
  | { ok: false; error: string; references?: string[] }