'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import type { AboutProfile } from '@/lib/site/types'
import { updateAboutProfile } from '@/server/actions/site'
import {
  MediaField,
  primaryButtonClass,
  SaveBar,
  TextAreaField,
  TextField,
} from './fields'

export function AboutForm({ profile }: { profile: AboutProfile }) {
  const router = useRouter()
  const [headline, setHeadline] = useState(profile.headline ?? '')
  const [introMd, setIntroMd] = useState(profile.introMd ?? '')
  const [portraitUrl, setPortraitUrl] = useState(profile.portraitUrl ?? '')
  const [location, setLocation] = useState(profile.location ?? '')
  const [availability, setAvailability] = useState(profile.availability ?? '')
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState<{ tone: 'info' | 'error'; text: string } | null>(null)

  async function handleSave() {
    setNotice(null)
    setSaving(true)
    try {
      const result = await updateAboutProfile({
        headline,
        introMd,
        portraitUrl: portraitUrl || null,
        location,
        availability,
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
    <div className="mt-12">
      <SaveBar>
        <button
          type="button"
          onClick={() => void handleSave()}
          disabled={saving}
          className={primaryButtonClass}
        >
          {saving ? '保存中…' : '保存'}
        </button>
        {notice ? (
          <span
            role="status"
            className={
              'text-body ' +
              (notice.tone === 'error' ? 'text-destructive' : 'text-muted-foreground')
            }
          >
            {notice.text}
          </span>
        ) : null}
      </SaveBar>

      <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_320px]">
        <div className="grid gap-8">
          <TextField
            label="一句话标题"
            value={headline}
            onChange={setHeadline}
            placeholder="例如：用生成式 AI 做电影级的视觉叙事"
          />
          <TextAreaField
            label="个人介绍"
            value={introMd}
            onChange={setIntroMd}
            rows={14}
            hint="支持 Markdown。分段之间空一行即可。"
          />
        </div>

        <div className="grid content-start gap-8">
          <MediaField
            label="头像 / 工作照"
            accept="image"
            value={portraitUrl}
            onChange={setPortraitUrl}
          />
          <TextField
            label="所在地"
            value={location}
            onChange={setLocation}
            placeholder="例如：上海"
          />
          <TextField
            label="当前状态"
            value={availability}
            onChange={setAvailability}
            placeholder="例如：接受 2026 Q1 项目"
          />
        </div>
      </div>
    </div>
  )
}