import type { CSSProperties } from 'react'

/**
 * 滚动显现的错峰延迟。
 *
 * 列表项依次进入而不是整块出现 —— 这是「动效服务于层级」的典型用法：
 * 它让眼睛按顺序读，而不是被一整块内容撞上来。
 * 上限 8 档，避免长列表末尾要等很久才出现。
 */
export function revealDelay(index: number, step = 90): CSSProperties {
  return { '--reveal-delay': `${Math.min(index, 8) * step}ms` } as CSSProperties
}