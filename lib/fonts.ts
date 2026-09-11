/**
 * 全站字体的唯一收敛点。
 *
 * Phase 0 使用系统字体栈，理由是：
 * 1. 中文字体完整包体积可达数 MB，直接加载会严重拖慢首屏；
 * 2. 自托管子集需要先确定站点实际使用的字符集，那是 Phase 6 视觉打磨阶段的工作；
 * 3. 现阶段把「字体定义在哪」固定下来，比提前选字体更重要。
 *
 * Phase 6 更换为自托管子集字体时，只修改本文件：
 * 用 next/font/local 引入 public/fonts/ 下的 woff2，并把它接到下面的常量上。
 */

export const FONT_STACKS = {
  display:
    '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans SC", system-ui, sans-serif',
  body: '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans SC", system-ui, sans-serif',
  mono: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
} as const

/** 挂到 html 元素上的类名。Phase 6 接入 next/font/local 后，这里换成字体变量类。 */
export const FONT_CLASS = ''