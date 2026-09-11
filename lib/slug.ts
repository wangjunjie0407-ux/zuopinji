import { pinyin } from 'pinyin-pro'

/**
 * 把中文标题转成 URL 友好的 slug。
 *
 * 「竹林追逐」→「zhu-lin-zhui-zhu」
 * 「AI 短片 2025」→「ai-duan-pian-2025」
 *
 * 用拼音而不是中文 URL：中文地址在部署、分享、统计工具里都容易出编码问题，
 * 而拼音既保持可读，又是纯 ASCII。
 */
export function slugify(input: string): string {
  const syllables = pinyin(input, {
    toneType: 'none',
    type: 'array',
    nonZh: 'consecutive',
  })

  const cleaned = syllables
    .join('-')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/g, '')

  return cleaned || 'project'
}

/** 在已占用的 slug 中找一个不冲突的：base、base-2、base-3 … */
export function uniqueSlug(base: string, taken: ReadonlySet<string>): string {
  if (!taken.has(base)) return base
  let suffix = 2
  while (taken.has(`${base}-${suffix}`)) suffix += 1
  return `${base}-${suffix}`
}