import { describe, expect, it } from 'vitest'
import {
  CreateProjectSchema,
  PublishProjectSchema,
  UpdateProjectSchema,
} from '@/lib/schemas/project'

const ID = '11111111-1111-4111-8111-111111111111'

const draftBlock = {
  id: ID,
  type: 'text',
  sortOrder: 0,
  visible: true,
  data: { body: '' },
}

describe('作品 schema', () => {
  it('新建草稿时允许内容不完整，并填充默认值', () => {
    const result = CreateProjectSchema.safeParse({
      slug: 'zhulin-chase',
      title: '竹林追逐',
      blocks: [draftBlock],
    })
    expect(result.success).toBe(true)
    expect(result.data).toMatchObject({
      role: [],
      tools: [],
      published: false,
      featured: false,
      sortOrder: 0,
    })
  })

  it('slug 只接受小写字母、数字与连字符', () => {
    for (const bad of ['ZhuLin', '竹林追逐', 'zhulin chase', '-zhulin', 'zhulin-']) {
      expect(
        CreateProjectSchema.safeParse({ slug: bad, title: '标题' }).success,
        `slug「${bad}」应当被拒绝`,
      ).toBe(false)
    }
    expect(
      CreateProjectSchema.safeParse({ slug: 'zhulin-chase-2025', title: '标题' }).success,
    ).toBe(true)
  })

  it('缺少标题被拒绝', () => {
    expect(CreateProjectSchema.safeParse({ slug: 'a' }).success).toBe(false)
  })

  it('局部更新允许只改一个字段', () => {
    const result = UpdateProjectSchema.safeParse({ published: false })
    expect(result.success).toBe(true)
  })

  it('发布时要求至少一个内容模块', () => {
    const result = PublishProjectSchema.safeParse({
      slug: 'zhulin-chase',
      title: '竹林追逐',
      published: true,
      coverImageUrl: 'https://example.com/cover.jpg',
      blocks: [],
    })
    expect(result.success).toBe(false)
  })

  it('发布时要求有封面图', () => {
    const result = PublishProjectSchema.safeParse({
      slug: 'zhulin-chase',
      title: '竹林追逐',
      published: true,
      blocks: [{ ...draftBlock, data: { body: '正文' } }],
    })
    expect(result.success).toBe(false)
  })

  it('发布时要求每个模块内容完整', () => {
    const result = PublishProjectSchema.safeParse({
      slug: 'zhulin-chase',
      title: '竹林追逐',
      published: true,
      coverImageUrl: 'https://example.com/cover.jpg',
      blocks: [draftBlock],
    })
    expect(result.success).toBe(false)
  })

  it('内容完整的作品可以通过发布校验', () => {
    const result = PublishProjectSchema.safeParse({
      slug: 'zhulin-chase',
      title: '竹林追逐',
      published: true,
      coverImageUrl: 'https://example.com/cover.jpg',
      blocks: [{ ...draftBlock, data: { body: '正文' } }],
    })
    expect(result.success).toBe(true)
  })
})