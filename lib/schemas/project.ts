import { z } from 'zod'
import { BlockListSchema, DraftBlockListSchema } from '@/lib/blocks/schema'
import { OptionalUrlSchema, SlugSchema, SortOrderSchema, YearSchema } from './common'

/**
 * 作品实体的写入校验。
 *
 * 三档，对应三种写入场景：
 *   CreateProjectSchema  — 新建草稿，允许内容不完整
 *   UpdateProjectSchema  — 局部更新任意字段
 *   PublishProjectSchema — 发布，要求内容完整
 */

export const ProjectBaseSchema = z.object({
  slug: SlugSchema,
  title: z.string().min(1, '缺少作品标题').max(120, '标题最多 120 字'),
  subtitle: z.string().max(160).optional(),
  year: YearSchema.optional(),
  categoryId: z.uuid({ message: '分类 id 必须是 UUID' }).nullable().optional(),
  role: z.array(z.string().min(1)).default([]),
  tools: z.array(z.string().min(1)).default([]),
  client: z.string().max(120).optional(),
  coverImageUrl: OptionalUrlSchema,
  coverVideoUrl: OptionalUrlSchema,
  posterUrl: OptionalUrlSchema,
  summary: z.string().max(400, '摘要最多 400 字').optional(),
  published: z.boolean().default(false),
  featured: z.boolean().default(false),
  sortOrder: SortOrderSchema.default(0),
})

export const CreateProjectSchema = ProjectBaseSchema.extend({
  blocks: DraftBlockListSchema.default([]),
})

export const UpdateProjectSchema = ProjectBaseSchema.partial().extend({
  blocks: DraftBlockListSchema.optional(),
})

export const PublishProjectSchema = ProjectBaseSchema.extend({
  published: z.literal(true),
  blocks: BlockListSchema.min(1, '发布的作品至少需要一个内容模块'),
  coverImageUrl: z.string().min(1, '发布的作品必须有封面图'),
})

export type ProjectInput = z.infer<typeof CreateProjectSchema>
export type ProjectUpdate = z.infer<typeof UpdateProjectSchema>
export type PublishableProject = z.infer<typeof PublishProjectSchema>