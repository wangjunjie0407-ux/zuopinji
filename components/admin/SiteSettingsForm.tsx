'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import type { SiteSettings } from '@/lib/site/types'
import { updateSiteSettings } from '@/server/actions/site'
import {
  MediaField,
  primaryButtonClass,
  SaveBar,
  TextAreaField,
  TextField,
} from './fields'

export function SiteSettingsForm({ settings }: { settings: SiteSettings }) {
  const router = useRouter()
  const [siteTitle, setSiteTitle] = useState(settings.siteTitle)
  const [siteSubtitle, setSiteSubtitle] = useState(settings.siteSubtitle ?? '')
  const [seoTitle, setSeoTitle] = useState(settings.seoTitle ?? '')
  const [seoDescription, setSeoDescription] = useState(settings.seoDescription ?? '')
  const [ogImageUrl, setOgImageUrl] = useState(settings.ogImageUrl ?? '')
  const [accentColor, setAccentColor] = useState(settings.accentColor)
  const [maxUploadMb, setMaxUploadMb] = useState(String(settings.maxUploadMb))
  const [allowResumeDownload, setAllowResumeDownload] = useState(settings.allowResumeDownload)
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState<{ tone: 'info' | 'error'; text: string } | null>(null)

  async function handleSave() {
    setNotice(null)
    setSaving(true)
    try {
      const result = await updateSiteSettings({
        siteTitle,
        siteSubtitle,
        seoTitle,
        seoDescription,
        ogImageUrl: ogImageUrl || null,
        accentColor,
        maxUploadMb: Number(maxUploadMb),
        allowResumeDownload,
      })
      if (result.ok) {
        setNotice({ tone: 'info', text: '已保存' })
        router.refresh()
      } else {
        setNotice({ tone: 'error', text: result.error })
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="mt-10">
      <SaveBar>
        <button type="button" onClick={() => void handleSave()} disabled={saving} className={primaryButtonClass}>
          {saving ? '保存中…' : '保存'}
        </button>
        {notice ? (
          <span role="status" className={'text-body ' + (notice.tone === 'error' ? 'text-destructive' : 'text-muted-foreground')}>
            {notice.text}
          </span>
        ) : null}
      </SaveBar>

      <section className="mt-12">
        <h2 className="text-meta font-mono uppercase tracking-[0.24em] text-muted-foreground">站点</h2>
        <div className="mt-5 grid gap-6 lg:grid-cols-2">
          <TextField label="站点标题" value={siteTitle} onChange={setSiteTitle} />
          <TextField label="站点副标题" value={siteSubtitle} onChange={setSiteSubtitle} />
        </div>
      </section>

      <section className="mt-12">
        <h2 className="text-meta font-mono uppercase tracking-[0.24em] text-muted-foreground">搜索与分享</h2>
        <div className="mt-5 grid gap-6">
          <TextField label="SEO 标题" value={seoTitle} onChange={setSeoTitle} hint="搜索引擎与浏览器标签页显示的标题。" />
          <TextAreaField label="SEO 描述" value={seoDescription} onChange={setSeoDescription} rows={3} />
          <MediaField label="分享封面（OG 图）" accept="image" value={ogImageUrl} onChange={setOgImageUrl} />
        </div>
      </section>

      <section className="mt-12">
        <h2 className="text-meta font-mono uppercase tracking-[0.24em] text-muted-foreground">外观</h2>
        <div className="mt-5 grid gap-6 lg:grid-cols-2">
          <label className="block">
            <span className="block text-meta font-mono uppercase tracking-[0.2em] text-muted-foreground">
              强调色
            </span>
            <div className="mt-2 flex gap-3">
              <input
                type="color"
                value={accentColor}
                onChange={(event) => setAccentColor(event.target.value)}
                className="h-11 w-16 cursor-pointer border border-line bg-bg"
              />
              <input
                value={accentColor}
                onChange={(event) => setAccentColor(event.target.value)}
                className="flex-1 border border-line bg-bg px-3 py-2.5 font-mono text-body text-ink outline-none focus:border-ink"
              />
            </div>
            <span className="mt-2 block text-meta text-muted-foreground">
              用于强调线条、悬停与关键数字。整站只此一处颜色。
            </span>
          </label>
        </div>
      </section>

      <section className="mt-12">
        <h2 className="text-meta font-mono uppercase tracking-[0.24em] text-muted-foreground">上传与简历</h2>
        <div className="mt-5 grid gap-6 lg:grid-cols-2">
          <TextField
            label="单个视频上限（MB）"
            value={maxUploadMb}
            onChange={setMaxUploadMb}
            hint="签名直传本身没有大小限制，这只是防滥用的安全天花板。"
          />
          <label className="flex cursor-pointer items-center gap-3 pt-8">
            <input
              type="checkbox"
              checked={allowResumeDownload}
              onChange={(event) => setAllowResumeDownload(event.target.checked)}
              className="h-4 w-4 accent-[var(--brand)]"
            />
            <span className="text-body text-ink">
              允许访客下载简历
              <span className="mt-1 block text-meta text-muted-foreground">
                默认关闭。关闭时简历只以逐页图片预览，PDF 原文不会下发到浏览器。
              </span>
            </span>
          </label>
        </div>
      </section>
    </div>
  )
}