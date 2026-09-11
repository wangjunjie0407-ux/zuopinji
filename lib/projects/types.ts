import type { DraftBlock } from '@/lib/blocks/schema'

export type AdminProjectListItem = {
  id: string
  slug: string
  title: string
  subtitle: string | null
  year: string | null
  categoryId: string | null
  categoryName: string | null
  coverImageUrl: string | null
  posterUrl: string | null
  published: boolean
  featured: boolean
  sortOrder: number
  updatedAt: string
  blockCount: number
}

export type AdminCategory = {
  id: string
  name: string
  slug: string
  sortOrder: number
}

export type AdminProjectDetail = {
  id: string
  slug: string
  title: string
  subtitle: string | null
  year: string | null
  categoryId: string | null
  role: string[]
  tools: string[]
  client: string | null
  coverImageUrl: string | null
  coverVideoUrl: string | null
  posterUrl: string | null
  summary: string | null
  published: boolean
  featured: boolean
  sortOrder: number
  updatedAt: string
  blocks: DraftBlock[]
}

export type ProjectMetaPatch = {
  title?: string
  slug?: string
  subtitle?: string | null
  year?: string | null
  categoryId?: string | null
  role?: string[]
  tools?: string[]
  client?: string | null
  coverImageUrl?: string | null
  coverVideoUrl?: string | null
  posterUrl?: string | null
  summary?: string | null
}

export type ProjectMutationResult =
  | { ok: true; id?: string }
  | { ok: false; error: string }