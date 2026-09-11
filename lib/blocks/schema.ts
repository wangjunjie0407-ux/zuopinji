import { z } from 'zod'

/**
 * Block 系统的唯一真源。
 *
 * 类型不手写：`Block` 等类型由本文件的 Zod 定义推导（见 ./types.ts），
 * 避免「校验规则」和「TS 类型」两套定义漂移。
 *
 * 新增一种模块需要三处同步：
 *   1) 本文件：加入 BLOCK_TYPES 与对应的 Data Schema 与 Block Schema
 *   2) supabase/migrations：project_blocks.type 的 CHECK 约束
 *   3) ./registry.ts：加入中文标签与默认数据
 */

export const BLOCK_TYPES = [
  'heading',
  'text',
  'image',
  'gallery',
  'video',
  'image_text',
  'storyboard',
  'character_design',
  'scene_design',
  'ai_workflow',
  'before_after',
  'quote',
  'stats',
  'divider',
] as const

const assetUrl = z.string().min(1, '缺少资源地址')
const shortText = z.string().max(200, '说明文字最多 200 字')

/** 图片比例，用于约束前台版式 */
export const RatioSchema = z.enum(['auto', '16:9', '3:2', '4:5', '9:16'])

const blockBase = {
  id: z.uuid({ message: '模块 id 必须是 UUID' }),
  sortOrder: z.number().int().min(0, '排序值不能为负'),
  visible: z.boolean().default(true),
}

export const HeadingDataSchema = z.object({
  text: z.string().min(1, '标题不能为空').max(120, '标题最多 120 字'),
  level: z.union([z.literal(2), z.literal(3), z.literal(4)]).default(2),
})

export const TextDataSchema = z.object({
  body: z.string().min(1, '正文不能为空'),
})

export const ImageDataSchema = z.object({
  url: assetUrl,
  alt: shortText.optional(),
  caption: shortText.optional(),
  ratio: RatioSchema.default('auto'),
})

export const GalleryDataSchema = z.object({
  items: z.array(
    z.object({
      url: assetUrl,
      alt: shortText.optional(),
      caption: shortText.optional(),
    }),
  ).min(1, '多图模块至少需要一张图片'),
  columns: z.union([z.literal(2), z.literal(3), z.literal(4)]).default(3),
})

export const VideoDataSchema = z.object({
  url: assetUrl,
  poster: z.string().optional(),
  caption: shortText.optional(),
  autoplay: z.boolean().default(false),
  loop: z.boolean().default(false),
})

export const ImageTextDataSchema = z.object({
  image: assetUrl,
  imageSide: z.enum(['left', 'right']).default('right'),
  title: z.string().max(120).optional(),
  body: z.string().min(1, '正文不能为空'),
})

export const StoryboardDataSchema = z.object({
  items: z.array(
    z.object({
      image: assetUrl,
      shotNo: z.string().min(1, '缺少镜号'),
      description: z.string().optional(),
      duration: z.string().optional(),
    }),
  ).min(1, '分镜模块至少需要一个镜头'),
  layout: z.enum(['grid', 'strip']).default('grid'),
})

export const CharacterDesignDataSchema = z.object({
  items: z.array(
    z.object({
      name: z.string().min(1, '缺少角色名'),
      image: assetUrl,
      description: z.string().optional(),
      turnaround: z.array(z.string()).default([]),
    }),
  ).min(1, '角色设计模块至少需要一个角色'),
})

export const SceneDesignDataSchema = z.object({
  items: z.array(
    z.object({
      name: z.string().min(1, '缺少场景名'),
      image: assetUrl,
      description: z.string().optional(),
      mood: z.string().optional(),
    }),
  ).min(1, '场景设计模块至少需要一个场景'),
})

export const AiWorkflowDataSchema = z.object({
  steps: z.array(
    z.object({
      step: z.string().min(1, '缺少步骤名'),
      tool: z.string().optional(),
      prompt: z.string().optional(),
      image: z.string().optional(),
      note: z.string().optional(),
    }),
  ).min(1, '工作流模块至少需要一个步骤'),
})

export const BeforeAfterDataSchema = z.object({
  before: assetUrl,
  after: assetUrl,
  label: z.string().max(120).optional(),
})

export const QuoteDataSchema = z.object({
  text: z.string().min(1, '引言不能为空'),
  cite: z.string().max(120).optional(),
})

export const StatsDataSchema = z.object({
  items: z.array(
    z.object({
      label: z.string().min(1, '缺少名称'),
      value: z.string().min(1, '缺少数值'),
    }),
  ).min(1, '数据模块至少需要一项'),
})

export const DividerDataSchema = z.object({
  style: z.enum(['line', 'space']).default('line'),
})

export const HeadingBlockSchema = z.object({ ...blockBase, type: z.literal('heading'), data: HeadingDataSchema })
export const TextBlockSchema = z.object({ ...blockBase, type: z.literal('text'), data: TextDataSchema })
export const ImageBlockSchema = z.object({ ...blockBase, type: z.literal('image'), data: ImageDataSchema })
export const GalleryBlockSchema = z.object({ ...blockBase, type: z.literal('gallery'), data: GalleryDataSchema })
export const VideoBlockSchema = z.object({ ...blockBase, type: z.literal('video'), data: VideoDataSchema })
export const ImageTextBlockSchema = z.object({ ...blockBase, type: z.literal('image_text'), data: ImageTextDataSchema })
export const StoryboardBlockSchema = z.object({ ...blockBase, type: z.literal('storyboard'), data: StoryboardDataSchema })
export const CharacterDesignBlockSchema = z.object({ ...blockBase, type: z.literal('character_design'), data: CharacterDesignDataSchema })
export const SceneDesignBlockSchema = z.object({ ...blockBase, type: z.literal('scene_design'), data: SceneDesignDataSchema })
export const AiWorkflowBlockSchema = z.object({ ...blockBase, type: z.literal('ai_workflow'), data: AiWorkflowDataSchema })
export const BeforeAfterBlockSchema = z.object({ ...blockBase, type: z.literal('before_after'), data: BeforeAfterDataSchema })
export const QuoteBlockSchema = z.object({ ...blockBase, type: z.literal('quote'), data: QuoteDataSchema })
export const StatsBlockSchema = z.object({ ...blockBase, type: z.literal('stats'), data: StatsDataSchema })
export const DividerBlockSchema = z.object({ ...blockBase, type: z.literal('divider'), data: DividerDataSchema })

export const BlockSchema = z.discriminatedUnion('type', [
  HeadingBlockSchema,
  TextBlockSchema,
  ImageBlockSchema,
  GalleryBlockSchema,
  VideoBlockSchema,
  ImageTextBlockSchema,
  StoryboardBlockSchema,
  CharacterDesignBlockSchema,
  SceneDesignBlockSchema,
  AiWorkflowBlockSchema,
  BeforeAfterBlockSchema,
  QuoteBlockSchema,
  StatsBlockSchema,
  DividerBlockSchema,
])

export const BlockListSchema = z.array(BlockSchema)

/** 只校验单个模块的 data 负载，用于编辑器局部保存 */
export function parseBlockData<T extends (typeof BLOCK_TYPES)[number]>(
  type: T,
  data: unknown,
) {
  const definitions = {
    heading: HeadingDataSchema,
    text: TextDataSchema,
    image: ImageDataSchema,
    gallery: GalleryDataSchema,
    video: VideoDataSchema,
    image_text: ImageTextDataSchema,
    storyboard: StoryboardDataSchema,
    character_design: CharacterDesignDataSchema,
    scene_design: SceneDesignDataSchema,
    ai_workflow: AiWorkflowDataSchema,
    before_after: BeforeAfterDataSchema,
    quote: QuoteDataSchema,
    stats: StatsDataSchema,
    divider: DividerDataSchema,
  } as const

  return definitions[type].safeParse(data)
}

export type BlockType = (typeof BLOCK_TYPES)[number]
export type Block = z.infer<typeof BlockSchema>
export type HeadingData = z.infer<typeof HeadingDataSchema>
export type TextData = z.infer<typeof TextDataSchema>
export type ImageData = z.infer<typeof ImageDataSchema>
export type GalleryData = z.infer<typeof GalleryDataSchema>
export type VideoData = z.infer<typeof VideoDataSchema>
export type ImageTextData = z.infer<typeof ImageTextDataSchema>
export type StoryboardData = z.infer<typeof StoryboardDataSchema>
export type CharacterDesignData = z.infer<typeof CharacterDesignDataSchema>
export type SceneDesignData = z.infer<typeof SceneDesignDataSchema>
export type AiWorkflowData = z.infer<typeof AiWorkflowDataSchema>
export type BeforeAfterData = z.infer<typeof BeforeAfterDataSchema>
export type QuoteData = z.infer<typeof QuoteDataSchema>
export type StatsData = z.infer<typeof StatsDataSchema>
export type DividerData = z.infer<typeof DividerDataSchema>
/**
 * 草稿态校验。
 *
 * 为什么需要它：后台「新增一个模块」时内容必然是空的，如果只校验严格 schema，
 * 管理员会被迫先把内容填完才能保存，这是 CMS 的经典陷阱。
 * 因此分两层：
 *   - 草稿态（DraftBlockSchema）：只校验结构、模块类型与排序值，允许内容不完整
 *   - 发布态（BlockSchema）：要求每个模块的内容完整，发布时校验
 * 这样草稿随时可存，而公网上的内容永远不会是半成品。
 */
export const DraftBlockSchema = z.object({
  id: z.uuid({ message: '模块 id 必须是 UUID' }),
  type: z.enum(BLOCK_TYPES, { message: '未知的模块类型' }),
  sortOrder: z.number().int().min(0, '排序值不能为负'),
  visible: z.boolean().default(true),
  data: z.record(z.string(), z.unknown()),
})

export const DraftBlockListSchema = z.array(DraftBlockSchema)

export type DraftBlock = z.infer<typeof DraftBlockSchema>