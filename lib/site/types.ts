export type SiteSettings = {
  siteTitle: string
  siteSubtitle: string | null
  heroName: string
  heroRole: string | null
  heroTagline: string | null
  heroMediaUrl: string | null
  heroMediaType: 'image' | 'video' | null
  heroPosterUrl: string | null
  seoTitle: string | null
  seoDescription: string | null
  ogImageUrl: string | null
  accentColor: string
  allowResumeDownload: boolean
  maxUploadMb: number
}

export type AboutProfile = {
  headline: string | null
  introMd: string | null
  portraitUrl: string | null
  location: string | null
  availability: string | null
}

export type SkillKind = 'skill' | 'tool'

export type Skill = {
  id: string
  kind: SkillKind
  groupName: string | null
  name: string
  note: string | null
  level: number | null
  sortOrder: number
  published: boolean
}

export type ContactType = 'email' | 'wechat' | 'phone' | 'link' | 'qr' | 'social'

export type ContactChannel = {
  id: string
  type: ContactType
  label: string
  value: string | null
  url: string | null
  qrMediaUrl: string | null
  sortOrder: number
  published: boolean
}

export type HomepageSection = {
  id: string
  key: string
  title: string | null
  subtitle: string | null
  visible: boolean
  sortOrder: number
}

export type WorkflowStep = {
  id: string
  title: string
  description: string | null
  mediaUrl: string | null
  sortOrder: number
  published: boolean
}

export type MutationResult = { ok: true; id?: string } | { ok: false; error: string }
export type ResumeFile = {
  id: string
  fileName: string | null
  sizeBytes: number | null
  pageCount: number | null
  /** 逐页图片地址；前台只读这个，PDF 原文永不外发 */
  pageImages: string[]
  isActive: boolean
  uploadedAt: string
}