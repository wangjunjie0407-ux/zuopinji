import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  BLOCK_TYPES,
  BlockListSchema,
  BlockSchema,
  DraftBlockListSchema,
  parseBlockData,
  type BlockType,
} from '@/lib/blocks/schema'
import { BLOCK_LIST, BLOCK_REGISTRY } from '@/lib/blocks/registry'

const ID = '11111111-1111-4111-8111-111111111111'

/** 每种模块各一份合法负载，用于覆盖全部 14 种类型 */
const VALID_DATA: Record<BlockType, unknown> = {
  heading: { text: '创作背景', level: 3 },
  text: { body: '这是一段正文。' },
  image: { url: 'https://example.com/a.jpg', ratio: '16:9' },
  gallery: { items: [{ url: 'https://example.com/a.jpg' }], columns: 2 },
  video: { url: 'https://example.com/v.mp4', autoplay: true, loop: false },
  image_text: { image: 'https://example.com/i.jpg', body: '说明', imageSide: 'left' },
  storyboard: { items: [{ image: 'https://example.com/s.jpg', shotNo: '01' }], layout: 'strip' },
  character_design: { items: [{ name: '主角', image: 'https://example.com/c.jpg', turnaround: [] }] },
  scene_design: { items: [{ name: '竹林', image: 'https://example.com/e.jpg', mood: '静谧' }] },
  ai_workflow: { steps: [{ step: '分镜', tool: 'Kling' }] },
  before_after: { before: 'https://example.com/b.jpg', after: 'https://example.com/a.jpg' },
  quote: { text: '叙事优先于炫技。' },
  stats: { items: [{ label: '镜头数', value: '42' }] },
  divider: { style: 'space' },
}

const makeBlock = (type: BlockType, data: unknown) => ({
  id: ID,
  type,
  sortOrder: 0,
  visible: true,
  data,
})

describe('Block 严格校验（发布态）', () => {
  it('14 种模块的合法负载全部通过', () => {
    expect(BLOCK_TYPES).toHaveLength(14)
    for (const type of BLOCK_TYPES) {
      const result = BlockSchema.safeParse(makeBlock(type, VALID_DATA[type]))
      expect(result.success, `模块 ${type} 应当通过校验`).toBe(true)
    }
  })

  it('整份模块列表可以通过列表校验', () => {
    const list = BLOCK_TYPES.map((type, index) => ({
      ...makeBlock(type, VALID_DATA[type]),
      sortOrder: index * 10,
    }))
    expect(BlockListSchema.safeParse(list).success).toBe(true)
  })

  it('拒绝空的正文字段', () => {
    expect(parseBlockData('text', { body: '' }).success).toBe(false)
  })

  it('拒绝空的资源地址', () => {
    expect(parseBlockData('image', { url: '' }).success).toBe(false)
  })

  it('拒绝未知的模块类型', () => {
    expect(BlockSchema.safeParse(makeBlock('unknown' as BlockType, {})).success).toBe(false)
  })

  it('拒绝非法枚举值', () => {
    expect(parseBlockData('divider', { style: 'dashed' }).success).toBe(false)
    expect(parseBlockData('image', { url: 'https://a/b.jpg', ratio: '1:1' }).success).toBe(false)
  })

  it('拒绝负载类型错误', () => {
    expect(parseBlockData('stats', { items: 'not-an-array' }).success).toBe(false)
    expect(parseBlockData('heading', { text: '标题', level: 9 }).success).toBe(false)
  })

  it('空图集与空分镜被拒绝', () => {
    expect(parseBlockData('gallery', { items: [] }).success).toBe(false)
    expect(parseBlockData('storyboard', { items: [], layout: 'grid' }).success).toBe(false)
  })
})

describe('Block 默认值', () => {
  it('模块级 visible 默认为 true', () => {
    const parsed = BlockSchema.parse({
      id: ID,
      type: 'quote',
      sortOrder: 0,
      data: { text: '一句话' },
    })
    expect(parsed.visible).toBe(true)
  })

  it('各模块的版式字段有合理默认值', () => {
    expect(parseBlockData('heading', { text: '标题' })).toMatchObject({ data: { level: 2 } })
    expect(parseBlockData('image_text', { image: 'a', body: 'b' })).toMatchObject({
      data: { imageSide: 'right' },
    })
    expect(parseBlockData('gallery', { items: [{ url: 'a' }] })).toMatchObject({
      data: { columns: 3 },
    })
    expect(parseBlockData('storyboard', { items: [{ image: 'a', shotNo: '01' }] })).toMatchObject({
      data: { layout: 'grid' },
    })
    expect(parseBlockData('divider', {})).toMatchObject({ data: { style: 'line' } })
  })
})

describe('Block 草稿态校验', () => {
  it('允许内容不完整，便于随时保存草稿', () => {
    const incomplete = [
      makeBlock('text', { body: '' }),
      makeBlock('image', { url: '' }),
    ]
    expect(DraftBlockListSchema.safeParse(incomplete).success).toBe(true)
  })

  it('仍然拒绝未知的模块类型', () => {
    expect(
      DraftBlockListSchema.safeParse([makeBlock('nope' as BlockType, {})]).success,
    ).toBe(false)
  })

  it('仍然拒绝缺少 id 或排序值非法的模块', () => {
    expect(
      DraftBlockListSchema.safeParse([{ type: 'text', sortOrder: 0, data: {} }]).success,
    ).toBe(false)
    expect(
      DraftBlockListSchema.safeParse([
        { id: ID, type: 'text', sortOrder: -1, data: {} },
      ]).success,
    ).toBe(false)
  })
})

describe('Block 注册表', () => {
  it('覆盖全部 14 种模块类型', () => {
    expect(Object.keys(BLOCK_REGISTRY).sort()).toEqual([...BLOCK_TYPES].sort())
    expect(BLOCK_LIST).toHaveLength(14)
  })

  it('每种模块都有中文标签与说明', () => {
    for (const definition of BLOCK_LIST) {
      expect(definition.label.length, `${definition.type} 缺少标签`).toBeGreaterThan(0)
      expect(
        definition.description.length,
        `${definition.type} 缺少说明`,
      ).toBeGreaterThan(0)
    }
  })

  it('默认数据一定能被草稿态接受（保证新增模块后立刻可保存）', () => {
    const drafts = BLOCK_LIST.map((definition, index) => ({
      id: ID,
      type: definition.type,
      sortOrder: index * 10,
      visible: true,
      data: definition.createDefaultData(),
    }))
    const result = DraftBlockListSchema.safeParse(drafts)
    expect(result.success, JSON.stringify(result.error?.issues ?? [])).toBe(true)
  })
})

describe('数据库约束与代码定义一致', () => {
  it('project_blocks.type 的 CHECK 列表与 BLOCK_TYPES 完全相同', () => {
    const sql = readFileSync(
      join(process.cwd(), 'supabase', 'migrations', '0001_init.sql'),
      'utf8',
    )
    const match = sql.match(/check \(type in \(([\s\S]*?)\)\)/)
    expect(match, '未能在迁移文件中找到 project_blocks.type 的 CHECK 约束').not.toBeNull()

    const inSql = [...match![1].matchAll(/'([a-z_]+)'/g)].map((m) => m[1]).sort()
    expect(inSql).toEqual([...BLOCK_TYPES].sort())
  })
})