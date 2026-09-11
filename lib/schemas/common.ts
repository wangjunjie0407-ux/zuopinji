import { z } from 'zod'

/** slug：只允许小写字母、数字与连字符，用于 URL */
export const SlugSchema = z
  .string()
  .min(1, '缺少 slug')
  .max(80, 'slug 最多 80 字符')
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'slug 只能包含小写字母、数字与连字符')

export const SortOrderSchema = z.number().int().min(0, '排序值不能为负')

/** 年份用字符串而非数字，以兼容 '2024–2025' 这类写法 */
export const YearSchema = z.string().max(20, '年份最多 20 字符')

export const OptionalUrlSchema = z.string().max(2000).optional()

export const OptionalTextSchema = (max: number) => z.string().max(max).optional()