import { MEDIA_BUCKET } from '@/lib/media/constants'

/**
 * 媒体地址改写：把对象存储的公开直链换成站内同域路径。
 *
 * 为什么必须做：媒体存放在境外对象存储，国内直连该域名很慢，
 * 实测表现是「公司局域网能播，换到其它任何网络都播不了」。
 * 改写为 /media/... 之后，浏览器只与本站域名通信，境外那一跳
 * 由 Netlify 的服务器承担（转发规则见 netlify.toml）。
 *
 * 只在前台读取出口使用。数据库里必须保留原始地址 ——
 * 上传登记与「引用检查」依赖字符串比对，改写会让它们失效。
 */
const PUBLIC_STORAGE_MARKER = '/storage/v1/object/public/'

export function toSiteMediaUrl<T extends string | null | undefined>(value: T): T {
  if (typeof value !== 'string' || value.length === 0) return value

  const base = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? '').replace(/\/+$/, '')
  if (!base) return value

  const prefix = `${base}${PUBLIC_STORAGE_MARKER}${MEDIA_BUCKET}/`
  if (!value.startsWith(prefix)) return value

  return `/media/${value.slice(prefix.length)}` as T
}

/**
 * 递归改写对象与数组里的所有字符串。
 *
 * 前台数据里媒体地址散布在几十个字段与模块 JSON 中，逐字段改写必然漏，
 * 因此统一在读取出口做一次深度遍历。
 */
export function withSiteMediaUrls<T>(value: T): T {
  if (typeof value === 'string') return toSiteMediaUrl(value) as unknown as T
  if (Array.isArray(value)) return value.map((item) => withSiteMediaUrls(item)) as unknown as T
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {}
    for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
      out[key] = withSiteMediaUrls(item)
    }
    return out as T
  }
  return value
}