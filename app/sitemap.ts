import type { MetadataRoute } from 'next'
import { listPublicProjects } from '@/server/queries/public'

/** 站点根地址：部署前请在环境变量里设置 NEXT_PUBLIC_SITE_URL */
function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000').replace(/\/$/, '')
}

export const dynamic = 'force-dynamic'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl()
  let projects: Awaited<ReturnType<typeof listPublicProjects>> = []

  try {
    projects = await listPublicProjects()
  } catch {
    // 数据库不可用时也要能生成站点地图，至少给出静态页面
  }

  const staticPages = ['', '/work', '/about', '/resume', '/contact']

  return [
    ...staticPages.map((path) => ({
      url: `${base}${path}`,
      changeFrequency: 'monthly' as const,
      priority: path === '' ? 1 : 0.8,
    })),
    ...projects.map((project) => ({
      url: `${base}/work/${project.slug}`,
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    })),
  ]
}