import type { ContactChannel } from './types'

/**
 * 联系方式的可点击地址。
 *
 * 后台填写的 url 优先；邮箱与电话没填 url 时，按值推导 mailto: / tel:，
 * 让访客点一下就能发邮件或拨号。微信、二维码等没有通用协议，返回 null。
 */
export function contactHref(channel: Pick<ContactChannel, 'type' | 'value' | 'url'>): string | null {
  if (channel.url) return channel.url
  const value = channel.value?.trim()
  if (!value) return null

  if (channel.type === 'email' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
    return `mailto:${value}`
  }
  if (channel.type === 'phone') {
    const digits = value.replace(/[\s()-]/g, '')
    if (/^\+?\d{5,20}$/.test(digits)) return `tel:${digits}`
  }
  return null
}

/** 站外地址才需要新窗口打开；mailto: / tel: 交给系统处理 */
export function isExternalHref(href: string): boolean {
  return /^https?:\/\//i.test(href)
}
