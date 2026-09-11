import {
  BLOCK_TYPES,
  type Block,
  type BlockType,
} from './schema'

/**
 * Block 注册表：每种模块的中文标签与默认数据。
 *
 * 后台「添加模块」菜单（Phase 4）与前台渲染器（Phase 6）都从这里取信息，
 * 因此新增一种模块只需要改 schema.ts 与这里，不需要动页面代码。
 */

type BlockOf<T extends BlockType> = Extract<Block, { type: T }>

export type BlockDefinition<T extends BlockType = BlockType> = {
  type: T
  label: string
  description: string
  /** 新建模块时的初始负载，必须能通过对应 Zod 校验 */
  createDefaultData: () => BlockOf<T>['data']
}

function defineBlock<T extends BlockType>(
  definition: BlockDefinition<T>,
): BlockDefinition<T> {
  return definition
}

export const BLOCK_REGISTRY = {
  heading: defineBlock({
    type: 'heading',
    label: '标题',
    description: '章节小标题',
    createDefaultData: () => ({ text: '新标题', level: 2 }),
  }),
  text: defineBlock({
    type: 'text',
    label: '文本',
    description: '一段正文，支持 Markdown',
    createDefaultData: () => ({ body: '' }),
  }),
  image: defineBlock({
    type: 'image',
    label: '单张图片',
    description: '一张全宽或半宽图片，可加说明',
    createDefaultData: () => ({ url: '', ratio: 'auto' }),
  }),
  gallery: defineBlock({
    type: 'gallery',
    label: '多图',
    description: '图集网格',
    createDefaultData: () => ({ items: [{ url: '' }], columns: 3 }),
  }),
  video: defineBlock({
    type: 'video',
    label: '视频',
    description: '内嵌视频，带封面帧',
    createDefaultData: () => ({ url: '', autoplay: false, loop: false }),
  }),
  image_text: defineBlock({
    type: 'image_text',
    label: '图片 + 文字',
    description: '左右分栏的图文组合',
    createDefaultData: () => ({ image: '', body: '', imageSide: 'right' }),
  }),
  storyboard: defineBlock({
    type: 'storyboard',
    label: '分镜展示',
    description: '按镜号排列的分镜，可网格或横向条带',
    createDefaultData: () => ({ items: [{ image: '', shotNo: '01' }], layout: 'grid' }),
  }),
  character_design: defineBlock({
    type: 'character_design',
    label: '角色设计',
    description: '角色形象、说明与转面图',
    createDefaultData: () => ({ items: [{ name: '', image: '', turnaround: [] }] }),
  }),
  scene_design: defineBlock({
    type: 'scene_design',
    label: '场景设计',
    description: '场景概念图与氛围说明',
    createDefaultData: () => ({ items: [{ name: '', image: '' }] }),
  }),
  ai_workflow: defineBlock({
    type: 'ai_workflow',
    label: 'AI Workflow',
    description: '从想法到成片的步骤链，可附工具与提示词',
    createDefaultData: () => ({ steps: [{ step: '' }] }),
  }),
  before_after: defineBlock({
    type: 'before_after',
    label: '前后对比',
    description: '失败版与最终版对比',
    createDefaultData: () => ({ before: '', after: '' }),
  }),
  quote: defineBlock({
    type: 'quote',
    label: '引言',
    description: '创作理念或一句话总结',
    createDefaultData: () => ({ text: '' }),
  }),
  stats: defineBlock({
    type: 'stats',
    label: '数据',
    description: '成果数字，如时长、镜头数',
    createDefaultData: () => ({ items: [{ label: '', value: '' }] }),
  }),
  divider: defineBlock({
    type: 'divider',
    label: '分隔',
    description: '一条细线或一段留白',
    createDefaultData: () => ({ style: 'line' }),
  }),
} satisfies { [T in BlockType]: BlockDefinition<T> }

/** 后台「添加模块」菜单按此顺序展示 */
export const BLOCK_LIST: ReadonlyArray<BlockDefinition> = BLOCK_TYPES.map(
  (type) => BLOCK_REGISTRY[type] as BlockDefinition,
)