/**
 * 模块编辑界面的字段描述体系。
 *
 * 为什么不给 14 种模块各写一个编辑器组件：
 *   1) 大量重复——「一个文本框 + 一个下拉」这种结构会被抄十几遍；
 *   2) 新增模块要同时改 schema、注册表、编辑器三处，容易漏；
 *   3) 校验规则已经在 Zod 里定义过一遍，编辑器再描述一遍字段，
 *      至少让这份描述是声明式的、可被一个通用渲染器消费。
 *
 * 因此每种模块只声明 fields，由 components/admin/blocks/BlockDataForm.tsx 渲染。
 */

export type FieldOption = {
  /** 真实要写入数据的值，保留原始类型（数字 / 布尔 / 字符串） */
  value: string | number | boolean
  label: string
}

export type FieldSpec =
  | { kind: 'text'; key: string; label: string; placeholder?: string }
  | { kind: 'textarea'; key: string; label: string; rows?: number; placeholder?: string }
  | { kind: 'select'; key: string; label: string; options: FieldOption[] }
  | { kind: 'boolean'; key: string; label: string }
  | { kind: 'media'; key: string; label: string; accept: 'image' | 'video' }
  /** 字符串数组，例如角色的转面图列表 */
  | { kind: 'stringList'; key: string; label: string; itemLabel: string }
  /** 可增删的对象数组，例如多图、分镜、角色、场景、工作流步骤 */
  | { kind: 'list'; key: string; label: string; itemLabel: string; fields: FieldSpec[] }