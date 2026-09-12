// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { toSiteMediaUrl, withSiteMediaUrls } from '@/lib/media/url'

/**
 * 媒体地址同域改写。
 *
 * 背景：媒体存在境外对象存储，国内直连很慢（实测「公司局域网能播、
 * 其它网络播不了」）。前台统一改写为 /media/... 走本站域名转发。
 * 这里锁死边界，防止改写误伤私有桶或外部地址。
 */
const BASE = 'https://demo.supabase.co'

beforeEach(() => {
  process.env.NEXT_PUBLIC_SUPABASE_URL = BASE
})

afterEach(() => {
  delete process.env.NEXT_PUBLIC_SUPABASE_URL
})

describe('媒体地址同域改写', () => {
  it('把公开桶的直链改成站内路径', () => {
    expect(toSiteMediaUrl(`${BASE}/storage/v1/object/public/media/library/a.mp4`)).toBe(
      '/media/library/a.mp4',
    )
  })

  it('保留文件名里的特殊字符', () => {
    expect(
      toSiteMediaUrl(`${BASE}/storage/v1/object/public/media/resume/汪俊杰 第 1 页.jpg`),
    ).toBe('/media/resume/汪俊杰 第 1 页.jpg')
  })

  it('外部域名原样返回', () => {
    expect(toSiteMediaUrl('https://example.com/a.mp4')).toBe('https://example.com/a.mp4')
  })

  it('私有桶绝不改写', () => {
    const privateUrl = `${BASE}/storage/v1/object/public/portfolio-private/resume.pdf`
    expect(toSiteMediaUrl(privateUrl)).toBe(privateUrl)
  })

  it('空值原样返回', () => {
    expect(toSiteMediaUrl(null)).toBeNull()
    expect(toSiteMediaUrl('')).toBe('')
  })

  it('环境变量缺失时不做任何改写', () => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL
    const url = `${BASE}/storage/v1/object/public/media/a.jpg`
    expect(toSiteMediaUrl(url)).toBe(url)
  })

  it('递归改写嵌套对象与数组（模块 JSON 场景）', () => {
    const input = {
      coverVideoUrl: `${BASE}/storage/v1/object/public/media/v.mp4`,
      blocks: [
        {
          type: 'video',
          sortOrder: 10,
          data: {
            url: `${BASE}/storage/v1/object/public/media/v.mp4`,
            poster: `${BASE}/storage/v1/object/public/media/p.jpg`,
            autoplay: true,
          },
        },
      ],
      title: '骑士与黑龙',
    }

    expect(withSiteMediaUrls(input)).toEqual({
      coverVideoUrl: '/media/v.mp4',
      blocks: [
        {
          type: 'video',
          sortOrder: 10,
          data: { url: '/media/v.mp4', poster: '/media/p.jpg', autoplay: true },
        },
      ],
      title: '骑士与黑龙',
    })
  })

  it('不修改传入的原始对象', () => {
    const input = { url: `${BASE}/storage/v1/object/public/media/v.mp4` }
    withSiteMediaUrls(input)
    expect(input.url).toBe(`${BASE}/storage/v1/object/public/media/v.mp4`)
  })
})