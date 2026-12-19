'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import type { HomepageSection, SiteSettings, WorkflowStep } from '@/lib/site/types'
import { setProjectFeatured } from '@/server/actions/projects'
import {
  createWorkflowStep,
  deleteWorkflowStep,
  reorderWorkflowSteps,
  updateHomepageSections,
  updateSiteSettings,
  updateWorkflowStep,
} from '@/server/actions/site'
import {
  buttonClass,
  inputClass,
  MediaField,
  moveItem,
  primaryButtonClass,
  SaveBar,
  SelectField,
  TextField,
} from './fields'

/** 区块 key 到中文名的映射。数据库里存 key，界面给人看中文。 */
const SECTION_LABEL: Record<string, string> = {
  hero: '首屏 Hero',
  selected_works: '精选作品',
  workflow: 'AI 工作流',
  about_preview: '关于我（简介）',
  skills: '技能与工具',
  contact: '联系',
}

type FeaturedProject = {
  id: string
  title: string
  slug: string
  featured: boolean
  published: boolean
}

export function HomepageManager({
  settings,
  sections,
  workflowSteps,
  projects,
}: {
  settings: SiteSettings
  sections: HomepageSection[]
  workflowSteps: WorkflowStep[]
  projects: FeaturedProject[]
}) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<{ tone: 'info' | 'error'; text: string } | null>(null)

  // Hero
  const [heroName, setHeroName] = useState(settings.heroName)
  const [heroRole, setHeroRole] = useState(settings.heroRole ?? '')
  const [heroTagline, setHeroTagline] = useState(settings.heroTagline ?? '')
  const [heroMediaType, setHeroMediaType] = useState(settings.heroMediaType ?? '')
  const [heroMediaUrl, setHeroMediaUrl] = useState(settings.heroMediaUrl ?? '')
  const [heroPosterUrl, setHeroPosterUrl] = useState(settings.heroPosterUrl ?? '')

  // 区块
  const [sectionDrafts, setSectionDrafts] = useState(sections)

  async function run(task: () => Promise<{ ok: boolean; error?: string }>, okText?: string) {
    setNotice(null)
    setBusy(true)
    try {
      const result = await task()
      if (result.ok) {
        if (okText) setNotice({ tone: 'info', text: okText })
        router.refresh()
      } else {
        setNotice({ tone: 'error', text: result.error ?? '操作失败' })
      }
    } finally {
      setBusy(false)
    }
  }

  async function handleSaveHeroAndSections() {
    await run(async () => {
      const siteResult = await updateSiteSettings({
        heroName,
        heroRole,
        heroTagline,
        heroMediaUrl: heroMediaUrl || null,
        heroMediaType: (heroMediaType || null) as 'image' | 'video' | null,
        heroPosterUrl: heroPosterUrl || null,
      })
      if (!siteResult.ok) return siteResult

      return updateHomepageSections(
        sectionDrafts.map((section) => ({
          id: section.id,
          title: section.title,
          subtitle: section.subtitle,
          visible: section.visible,
        })),
        sectionDrafts.map((section) => section.id),
      )
    }, '已保存')
  }

  return (
    <div className="mt-10">
      {notice ? (
        <p
          role="status"
          className={
            'mb-4 text-body ' +
            (notice.tone === 'error' ? 'text-destructive' : 'text-muted-foreground')
          }
        >
          {notice.text}
        </p>
      ) : null}

      {/* ---------------------------------------------------------- Hero */}
      <SaveBar>
        <button
          type="button"
          onClick={() => void handleSaveHeroAndSections()}
          disabled={busy}
          className={primaryButtonClass}
        >
          {busy ? '保存中…' : '保存 Hero 与区块'}
        </button>
        <span className="text-meta text-muted-foreground">
          Hero 与首页区块的顺序、显隐会一起保存
        </span>
      </SaveBar>

      <section className="mt-12">
        <h2 className="text-meta font-mono uppercase tracking-[0.24em] text-muted-foreground">
          首屏 Hero
        </h2>
        <div className="mt-5 grid gap-6 lg:grid-cols-2">
          <TextField label="姓名 / 创作身份" value={heroName} onChange={setHeroName} />
          <TextField label="角色定位" value={heroRole} onChange={setHeroRole} placeholder="例如：AI 视觉创作者" />
          <TextField
            label="一句话定位"
            value={heroTagline}
            onChange={setHeroTagline}
            placeholder="例如：电影 × AI × 叙事"
            hint="在轮播的个人介绍画面中显示。"
          />
          <SelectField
            label="首屏主视觉类型"
            value={heroMediaType}
            onChange={setHeroMediaType}
            options={[
              { value: '', label: '不设置（使用精选作品）' },
              { value: 'image', label: '图片' },
              { value: 'video', label: '视频' },
            ]}
          />
        </div>

        {heroMediaType ? (
          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <MediaField
              label={heroMediaType === 'video' ? '首屏视频' : '首屏图片'}
              accept={heroMediaType === 'video' ? 'video' : 'image'}
              value={heroMediaUrl}
              onChange={setHeroMediaUrl}
            />
            {heroMediaType === 'video' ? (
              <MediaField label="视频封面帧" accept="image" value={heroPosterUrl} onChange={setHeroPosterUrl} />
            ) : null}
          </div>
        ) : null}
      </section>

      {/* ------------------------------------------------------- 首页区块 */}
      <section className="mt-16">
        <h2 className="text-meta font-mono uppercase tracking-[0.24em] text-muted-foreground">
          首页区块顺序与显隐
        </h2>
        <p className="mt-3 text-meta text-muted-foreground">
          首屏和精选作品按顺序展示。工作流、关于、技能和联系显示为首页底部的链接，按各自顺序排列。
        </p>

        <ul className="mt-5 border-t border-line">
          {sectionDrafts.map((section, index) => (
            <li key={section.id} className="border-b border-line py-5">
              <div className="flex flex-wrap items-center gap-4">
                <span className="w-40 shrink-0 text-body text-ink">
                  {SECTION_LABEL[section.key] ?? section.key}
                </span>
                <input
                  value={section.title ?? ''}
                  placeholder="区块标题"
                  onChange={(event) =>
                    setSectionDrafts((current) =>
                      current.map((item) =>
                        item.id === section.id ? { ...item, title: event.target.value } : item,
                      ),
                    )
                  }
                  className={inputClass + ' max-w-xs flex-1'}
                />
                <input
                  value={section.subtitle ?? ''}
                  placeholder="区块副标题"
                  onChange={(event) =>
                    setSectionDrafts((current) =>
                      current.map((item) =>
                        item.id === section.id ? { ...item, subtitle: event.target.value } : item,
                      ),
                    )
                  }
                  className={inputClass + ' max-w-xs flex-1'}
                />
                <div className="flex shrink-0 gap-2">
                  <button
                    type="button"
                    className={buttonClass}
                    disabled={index === 0}
                    onClick={() => setSectionDrafts((current) => moveItem(current, index, index - 1))}
                  >
                    上移
                  </button>
                  <button
                    type="button"
                    className={buttonClass}
                    disabled={index === sectionDrafts.length - 1}
                    onClick={() => setSectionDrafts((current) => moveItem(current, index, index + 1))}
                  >
                    下移
                  </button>
                  <button
                    type="button"
                    className={buttonClass}
                    onClick={() =>
                      setSectionDrafts((current) =>
                        current.map((item) =>
                          item.id === section.id ? { ...item, visible: !item.visible } : item,
                        ),
                      )
                    }
                  >
                    {section.visible ? '显示中' : '已隐藏'}
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* ------------------------------------------------------- 工作流 */}
      <section className="mt-16">
        <h2 className="text-meta font-mono uppercase tracking-[0.24em] text-muted-foreground">
          AI 工作流步骤
        </h2>
        <p className="mt-3 text-meta text-muted-foreground">
          步骤展示在「关于」页，顺序即创作流程。
        </p>

        <ul className="mt-5 border-t border-line">
          {workflowSteps.map((step, index) => (
            <li key={step.id} className="flex flex-wrap items-center gap-4 border-b border-line py-4">
              <span className="w-10 shrink-0 text-meta font-mono text-muted-foreground">
                {String(index + 1).padStart(2, '0')}
              </span>
              <input
                defaultValue={step.title}
                onBlur={(event) => {
                  if (event.target.value === step.title) return
                  void run(() => updateWorkflowStep(step.id, { title: event.target.value }))
                }}
                className={inputClass + ' max-w-xs flex-1'}
              />
              <input
                defaultValue={step.description ?? ''}
                placeholder="说明"
                onBlur={(event) => {
                  if (event.target.value === (step.description ?? '')) return
                  void run(() => updateWorkflowStep(step.id, { description: event.target.value }))
                }}
                className={inputClass + ' max-w-sm flex-1'}
              />
              <div className="flex shrink-0 gap-2">
                <button
                  type="button"
                  className={buttonClass}
                  disabled={busy || index === 0}
                  onClick={() => void run(() => reorderWorkflowSteps(moveItem(workflowSteps, index, index - 1).map((s) => s.id)))}
                >
                  上移
                </button>
                <button
                  type="button"
                  className={buttonClass}
                  disabled={busy || index === workflowSteps.length - 1}
                  onClick={() => void run(() => reorderWorkflowSteps(moveItem(workflowSteps, index, index + 1).map((s) => s.id)))}
                >
                  下移
                </button>
                <button
                  type="button"
                  className={buttonClass}
                  disabled={busy}
                  onClick={() => void run(() => updateWorkflowStep(step.id, { published: !step.published }))}
                >
                  {step.published ? '显示中' : '已隐藏'}
                </button>
                <button
                  type="button"
                  className={buttonClass}
                  disabled={busy}
                  onClick={() => {
                    if (!window.confirm(`删除步骤「${step.title}」？`)) return
                    void run(() => deleteWorkflowStep(step.id))
                  }}
                >
                  删除
                </button>
              </div>
            </li>
          ))}
        </ul>

        <button
          type="button"
          disabled={busy}
          onClick={() => void run(() => createWorkflowStep({ title: '新步骤' }))}
          className={buttonClass + ' mt-5 px-5 py-2.5'}
        >
          + 新增步骤
        </button>
      </section>

      {/* ------------------------------------------------------- 精选作品 */}
      <section className="mt-16">
        <h2 className="text-meta font-mono uppercase tracking-[0.24em] text-muted-foreground">
          首页精选作品
        </h2>
        <p className="mt-3 text-meta text-muted-foreground">
          首屏按作品顺序展示最多 6 组精选，同名作品合并为一组。不选时展示已发布作品。独立主视觉排在轮播末尾。
        </p>

        {projects.length === 0 ? (
          <p className="mt-5 text-body text-muted-foreground">
            还没有已发布的作品。先到「作品」模块发布一件。
          </p>
        ) : (
          <ul className="mt-5 grid gap-px border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
            {projects.map((project) => (
              <li key={project.id} className="bg-bg p-5">
                <p className="font-display text-[20px] text-ink">{project.title}</p>
                <p className="mt-1 text-meta font-mono text-muted-foreground">{project.slug}</p>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void run(() => setProjectFeatured(project.id, !project.featured))}
                  className={
                    buttonClass +
                    ' mt-4 ' +
                    (project.featured ? 'border-brand text-brand' : '')
                  }
                >
                  {project.featured ? '已精选' : '设为精选'}
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
