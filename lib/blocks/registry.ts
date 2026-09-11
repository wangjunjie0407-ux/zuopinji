import { BLOCK_TYPES, type Block, type BlockType } from './schema'
import type { FieldSpec } from './fields'

/**
 * Block 注册表：每种模块的中文标签、默认数据与编辑字段。
 *
 * 后台「添加模块」菜单（Phase 4）与前台渲染器（Phase 6）都从这里取信息。
 * 新增一种模块需要四处同步：schema.ts 的 Zod 与 BLOCK_TYPES、
 * 数据库迁移的 CHECK 约束、这里的标签与字段；前两项有测试兜底。
 */

type BlockOf<T extends BlockType> = Extract<Block, { type: T }>

export type BlockDefinition<T extends BlockType = BlockType> = {
  type: T
  label: string
  description: string
  /** 新建模块时的初始负载，必须能通过对应 Zod 校验 */
  createDefaultData: () => BlockOf<T>['data']
  /** 编辑界面字段描述 */
  fields: FieldSpec[]
}

function defineBlock<T extends BlockType>(
  definition: BlockDefinition<T>,
): BlockDefinition<T> {
  return definition
}

const RATIO_OPTIONS = [
  { value: 'auto', label: '自适应' },
  { value: '16:9', label: '16:9 电影' },
  { value: '3:2', label: '3:2 编辑式' },
  { value: '4:5', label: '4:5 海报' },
  { value: '9:16', label: '9:16 竖屏' },
]

export const BLOCK_REGISTRY = {
  heading: defineBlock({
    type: 'heading',
    label: '标题',
    description: '章节小标题',
    createDefaultData: () => ({ text: '新标题', level: 2 }),
    fields: [
      { kind: 'text', key: 'text', label: '标题文字' },
      {
        kind: 'select',
        key: 'level',
        label: '层级',
        options: [
          { value: 2, label: '二级 · 章节' },
          { value: 3, label: '三级 · 小节' },
          { value: 4, label: '四级 · 注释' },
        ],
      },
    ],
  }),

  text: defineBlock({
    type: 'text',
    label: '文本',
    description: '一段正文',
    createDefaultData: () => ({ body: '' }),
    fields: [{ kind: 'textarea', key: 'body', label: '正文', rows: 6 }],
  }),

  image: defineBlock({
    type: 'image',
    label: '单张图片',
    description: '一张图片，可加比例与说明',
    createDefaultData: () => ({ url: '', ratio: 'auto' }),
    fields: [
      { kind: 'media', key: 'url', label: '图片', accept: 'image' },
      { kind: 'select', key: 'ratio', label: '比例', options: RATIO_OPTIONS },
      { kind: 'text', key: 'caption', label: '图片说明' },
      { kind: 'text', key: 'alt', label: '替代文字（无障碍）' },
    ],
  }),

  gallery: defineBlock({
    type: 'gallery',
    label: '多图',
    description: '图集网格',
    createDefaultData: () => ({ items: [{ url: '' }], columns: 3 }),
    fields: [
      {
        kind: 'select',
        key: 'columns',
        label: '每行列数',
        options: [
          { value: 2, label: '两列' },
          { value: 3, label: '三列' },
          { value: 4, label: '四列' },
        ],
      },
      {
        kind: 'list',
        key: 'items',
        label: '图片',
        itemLabel: '张图片',
        fields: [
          { kind: 'media', key: 'url', label: '图片', accept: 'image' },
          { kind: 'text', key: 'caption', label: '说明' },
          { kind: 'text', key: 'alt', label: '替代文字' },
        ],
      },
    ],
  }),

  video: defineBlock({
    type: 'video',
    label: '视频',
    description: '内嵌视频，带封面帧',
    createDefaultData: () => ({ url: '', autoplay: false, loop: false }),
    fields: [
      { kind: 'media', key: 'url', label: '视频', accept: 'video' },
      { kind: 'media', key: 'poster', label: '封面帧', accept: 'image' },
      { kind: 'text', key: 'caption', label: '说明' },
      { kind: 'boolean', key: 'autoplay', label: '静音自动播放' },
      { kind: 'boolean', key: 'loop', label: '循环播放' },
    ],
  }),

  image_text: defineBlock({
    type: 'image_text',
    label: '图片 + 文字',
    description: '左右分栏的图文组合',
    createDefaultData: () => ({ image: '', body: '', imageSide: 'right' }),
    fields: [
      { kind: 'media', key: 'image', label: '图片', accept: 'image' },
      {
        kind: 'select',
        key: 'imageSide',
        label: '图片位置',
        options: [
          { value: 'left', label: '左图右文' },
          { value: 'right', label: '左文右图' },
        ],
      },
      { kind: 'text', key: 'title', label: '小标题' },
      { kind: 'textarea', key: 'body', label: '正文', rows: 5 },
    ],
  }),

  storyboard: defineBlock({
    type: 'storyboard',
    label: '分镜展示',
    description: '按镜号排列的分镜',
    createDefaultData: () => ({ items: [{ image: '', shotNo: '01' }], layout: 'grid' }),
    fields: [
      {
        kind: 'select',
        key: 'layout',
        label: '排列方式',
        options: [
          { value: 'grid', label: '网格' },
          { value: 'strip', label: '横向条带' },
        ],
      },
      {
        kind: 'list',
        key: 'items',
        label: '镜头',
        itemLabel: '个镜头',
        fields: [
          { kind: 'text', key: 'shotNo', label: '镜号' },
          { kind: 'media', key: 'image', label: '分镜图', accept: 'image' },
          { kind: 'textarea', key: 'description', label: '画面说明', rows: 3 },
          { kind: 'text', key: 'duration', label: '时长（如 3s）' },
        ],
      },
    ],
  }),

  character_design: defineBlock({
    type: 'character_design',
    label: '角色设计',
    description: '角色形象、说明与转面图',
    createDefaultData: () => ({ items: [{ name: '', image: '', turnaround: [] }] }),
    fields: [
      {
        kind: 'list',
        key: 'items',
        label: '角色',
        itemLabel: '个角色',
        fields: [
          { kind: 'text', key: 'name', label: '角色名' },
          { kind: 'media', key: 'image', label: '主形象', accept: 'image' },
          { kind: 'textarea', key: 'description', label: '设定说明', rows: 3 },
          { kind: 'stringList', key: 'turnaround', label: '转面图', itemLabel: '张转面图' },
        ],
      },
    ],
  }),

  scene_design: defineBlock({
    type: 'scene_design',
    label: '场景设计',
    description: '场景概念图与氛围说明',
    createDefaultData: () => ({ items: [{ name: '', image: '' }] }),
    fields: [
      {
        kind: 'list',
        key: 'items',
        label: '场景',
        itemLabel: '个场景',
        fields: [
          { kind: 'text', key: 'name', label: '场景名' },
          { kind: 'media', key: 'image', label: '概念图', accept: 'image' },
          { kind: 'textarea', key: 'description', label: '设计说明', rows: 3 },
          { kind: 'text', key: 'mood', label: '氛围关键词' },
        ],
      },
    ],
  }),

  ai_workflow: defineBlock({
    type: 'ai_workflow',
    label: 'AI Workflow',
    description: '从想法到成片的步骤链',
    createDefaultData: () => ({ steps: [{ step: '' }] }),
    fields: [
      {
        kind: 'list',
        key: 'steps',
        label: '步骤',
        itemLabel: '个步骤',
        fields: [
          { kind: 'text', key: 'step', label: '步骤名' },
          { kind: 'text', key: 'tool', label: '使用工具' },
          { kind: 'textarea', key: 'prompt', label: '提示词 / 参数', rows: 4 },
          { kind: 'media', key: 'image', label: '示意图', accept: 'image' },
          { kind: 'textarea', key: 'note', label: '备注', rows: 2 },
        ],
      },
    ],
  }),

  before_after: defineBlock({
    type: 'before_after',
    label: '前后对比',
    description: '失败版与最终版对比',
    createDefaultData: () => ({ before: '', after: '' }),
    fields: [
      { kind: 'media', key: 'before', label: '调整前', accept: 'image' },
      { kind: 'media', key: 'after', label: '调整后', accept: 'image' },
      { kind: 'text', key: 'label', label: '对比说明' },
    ],
  }),

  quote: defineBlock({
    type: 'quote',
    label: '引言',
    description: '创作理念或一句话总结',
    createDefaultData: () => ({ text: '' }),
    fields: [
      { kind: 'textarea', key: 'text', label: '引文', rows: 3 },
      { kind: 'text', key: 'cite', label: '出处' },
    ],
  }),

  stats: defineBlock({
    type: 'stats',
    label: '数据',
    description: '成果数字，如时长、镜头数',
    createDefaultData: () => ({ items: [{ label: '', value: '' }] }),
    fields: [
      {
        kind: 'list',
        key: 'items',
        label: '数据项',
        itemLabel: '项数据',
        fields: [
          { kind: 'text', key: 'label', label: '名称' },
          { kind: 'text', key: 'value', label: '数值' },
        ],
      },
    ],
  }),

  divider: defineBlock({
    type: 'divider',
    label: '分隔',
    description: '一条细线或一段留白',
    createDefaultData: () => ({ style: 'line' }),
    fields: [
      {
        kind: 'select',
        key: 'style',
        label: '样式',
        options: [
          { value: 'line', label: '细线' },
          { value: 'space', label: '留白' },
        ],
      },
    ],
  }),
} satisfies { [T in BlockType]: BlockDefinition<T> }

/** 后台「添加模块」菜单按此顺序展示 */
export const BLOCK_LIST: ReadonlyArray<BlockDefinition> = BLOCK_TYPES.map(
  (type) => BLOCK_REGISTRY[type] as BlockDefinition,
)