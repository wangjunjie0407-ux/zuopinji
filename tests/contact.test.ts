import { describe, expect, it } from 'vitest'
import { contactHref, isExternalHref } from '@/lib/site/contact'

describe('contactHref', () => {
  it('后台填写的 url 优先', () => {
    expect(contactHref({ type: 'email', value: 'a@b.com', url: 'https://x.com' })).toBe('https://x.com')
  })

  it('邮箱没填 url 时推导 mailto:', () => {
    expect(contactHref({ type: 'email', value: ' user@example.com ', url: null })).toBe(
      'mailto:user@example.com',
    )
  })

  it('格式不对的邮箱不生成链接', () => {
    expect(contactHref({ type: 'email', value: 'not-an-email', url: null })).toBeNull()
  })

  it('电话推导 tel: 并去掉空格与连字符', () => {
    expect(contactHref({ type: 'phone', value: '+86 175-2731-3208', url: null })).toBe(
      'tel:+8617527313208',
    )
  })

  it('微信没有通用协议，返回 null', () => {
    expect(contactHref({ type: 'wechat', value: 'wxid_123', url: null })).toBeNull()
  })

  it('空值返回 null', () => {
    expect(contactHref({ type: 'email', value: '  ', url: null })).toBeNull()
    expect(contactHref({ type: 'phone', value: null, url: null })).toBeNull()
  })
})

describe('isExternalHref', () => {
  it('只有 http(s) 需要新窗口', () => {
    expect(isExternalHref('https://x.com')).toBe(true)
    expect(isExternalHref('mailto:a@b.com')).toBe(false)
    expect(isExternalHref('tel:123')).toBe(false)
  })
})
