/**
 * 站点自托管的视频。
 *
 * 成品视频放在 public/media/video/ 随站点一起发布，由 CDN 直接提供：
 * 路径固定、支持分段请求、可缓存。
 *
 * 为什么不走对象存储直链：境外存储在国内网络下很慢。
 * 为什么不反向代理到本站域名：会和页面抢同一域名的连接，跳转变慢（试过）。
 *
 * 键是对象存储里的文件名（数据库保存的地址以它结尾），值是 public 下的路径。
 * 新增视频：文件放进 public/media/video/，再在下面加一行。
 *
 * 数据库与后台始终保存原始地址 —— 上传登记与删除前的引用检查依赖字符串比对。
 */
const SELF_HOSTED_VIDEOS: Record<string, string> = {
  '07161d55-fd1e-4612-b159-e756ee585956.mp4': '/media/video/qi-shi-yu-hei-long.mp4',
  '69e93b43-07fb-45d9-bea6-ec253eeca7ef.mp4': '/media/video/xiao-xiao-ren.mp4',
}

/** 命中映射表就换成站点内路径，否则原样返回。 */
export function toSelfHostedVideo<T extends string | null | undefined>(url: T): T {
  if (typeof url !== 'string' || url.length === 0) return url
  const file = url.split('?')[0].split('/').pop() ?? ''
  return (SELF_HOSTED_VIDEOS[file] ?? url) as T
}