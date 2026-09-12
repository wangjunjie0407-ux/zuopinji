import 'server-only'

import { withSiteMediaUrls } from '@/lib/media/url'
import type { AboutProfile, ContactChannel, ResumeFile, SiteSettings, Skill } from '@/lib/site/types'
import {
  getHomepageData as getHomepageDataRaw,
  getProjectNeighbours as getProjectNeighboursRaw,
  getPublicProjectBySlug as getPublicProjectBySlugRaw,
  listPublicProjects as listPublicProjectsRaw,
} from '@/server/queries/public'
import { listResumeFiles as listResumeFilesRaw } from '@/server/queries/resume'
import {
  getAboutProfile as getAboutProfileRaw,
  getSiteSettings as getSiteSettingsRaw,
  listContactChannels as listContactChannelsRaw,
  listSkills as listSkillsRaw,
} from '@/server/queries/site'

/**
 * 前台内容读取出口（公网唯一入口）。
 *
 * 与 server/queries/{public,site,resume} 的差别只有一处：
 * 媒体地址会被改写成站内同域路径 /media/...（见 lib/media/url.ts）。
 *
 * 为什么不直接在底层改：后台用的是同一批读取函数，而数据库里
 * 必须保存原始直链 —— 上传登记与删除前的「引用检查」都靠字符串
 * 比对工作，改写会让它们失效。
 */
export type {
  HomepageData,
  HomepageSectionView,
  PublicProjectCard,
  PublicProjectDetail,
} from '@/server/queries/public'

export async function getHomepageData() {
  return withSiteMediaUrls(await getHomepageDataRaw())
}

export async function listPublicProjects() {
  return withSiteMediaUrls(await listPublicProjectsRaw())
}

export async function getPublicProjectBySlug(slug: string) {
  return withSiteMediaUrls(await getPublicProjectBySlugRaw(slug))
}

export async function getProjectNeighbours(slug: string) {
  return withSiteMediaUrls(await getProjectNeighboursRaw(slug))
}

export async function getSiteSettings(): Promise<SiteSettings> {
  return withSiteMediaUrls(await getSiteSettingsRaw())
}

export async function getAboutProfile(): Promise<AboutProfile> {
  return withSiteMediaUrls(await getAboutProfileRaw())
}

export async function listSkills(): Promise<Skill[]> {
  return withSiteMediaUrls(await listSkillsRaw())
}

export async function listContactChannels(): Promise<ContactChannel[]> {
  return withSiteMediaUrls(await listContactChannelsRaw())
}

export async function listResumeFiles(): Promise<ResumeFile[]> {
  return withSiteMediaUrls(await listResumeFilesRaw())
}