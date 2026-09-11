'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import type { Skill } from '@/lib/site/types'
import {
  createSkill,
  deleteSkill,
  reorderSkills,
  updateSkill,
} from '@/server/actions/site'
import {
  buttonClass,
  inputClass,
  labelClass,
  moveItem,
  primaryButtonClass,
} from './fields'

type Draft = {
  name: string
  groupName: string
  note: string
  kind: 'skill' | 'tool'
  published: boolean
}

const KIND_LABEL: Record<'skill' | 'tool', string> = {
  skill: '技能',
  tool: '工具',
}

export function SkillsManager({ skills }: { skills: Skill[] }) {
  const router = useRouter()
  const [editingId, setEditingId] = useState<string | null>(null)
  const [draft, setDraft] = useState<Draft | null>(null)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<{ tone: 'info' | 'error'; text: string } | null>(null)

  const [adding, setAdding] = useState(false)
  const [newDraft, setNewDraft] = useState<Draft>({
    name: '',
    groupName: '',
    note: '',
    kind: 'skill',
    published: true,
  })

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

  function startEdit(skill: Skill) {
    setEditingId(skill.id)
    setDraft({
      name: skill.name,
      groupName: skill.groupName ?? '',
      note: skill.note ?? '',
      kind: skill.kind,
      published: skill.published,
    })
  }

  async function handleReorder(index: number, offset: number) {
    const next = moveItem(skills, index, index + offset)
    if (next === skills) return
    await run(() => reorderSkills(next.map((item) => item.id)))
  }

  return (
    <div className="mt-12">
      <div className="flex flex-wrap items-center justify-between gap-4 border-y border-line py-5">
        <p className="text-meta font-mono text-muted-foreground">
          共 {skills.length} 项 · 技能 {skills.filter((s) => s.kind === 'skill').length} ·
          工具 {skills.filter((s) => s.kind === 'tool').length}
        </p>
        <button
          type="button"
          onClick={() => setAdding((value) => !value)}
          className={primaryButtonClass}
        >
          {adding ? '取消' : '+ 新增'}
        </button>
      </div>

      {notice ? (
        <p
          role="status"
          className={
            'mt-5 text-body ' +
            (notice.tone === 'error' ? 'text-destructive' : 'text-muted-foreground')
          }
        >
          {notice.text}
        </p>
      ) : null}

      {adding ? (
        <div className="mt-6 grid gap-4 border border-line bg-surface p-6 sm:grid-cols-4">
          <label className="block">
            <span className={labelClass}>类型</span>
            <select
              value={newDraft.kind}
              onChange={(event) =>
                setNewDraft({ ...newDraft, kind: event.target.value as 'skill' | 'tool' })
              }
              className={inputClass + ' mt-2'}
            >
              <option value="skill">技能</option>
              <option value="tool">工具</option>
            </select>
          </label>
          <label className="block">
            <span className={labelClass}>名称</span>
            <input
              value={newDraft.name}
              onChange={(event) => setNewDraft({ ...newDraft, name: event.target.value })}
              className={inputClass + ' mt-2'}
            />
          </label>
          <label className="block">
            <span className={labelClass}>分组</span>
            <input
              value={newDraft.groupName}
              placeholder="例如：视频生成"
              onChange={(event) => setNewDraft({ ...newDraft, groupName: event.target.value })}
              className={inputClass + ' mt-2'}
            />
          </label>
          <div className="flex items-end">
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                void run(async () => {
                  const result = await createSkill({
                    kind: newDraft.kind,
                    name: newDraft.name,
                    groupName: newDraft.groupName,
                    published: newDraft.published,
                  })
                  if (result.ok) {
                    setNewDraft({ name: '', groupName: '', note: '', kind: newDraft.kind, published: true })
                    setAdding(false)
                  }
                  return result
                })
              }
              className={buttonClass + ' w-full py-3'}
            >
              创建
            </button>
          </div>
        </div>
      ) : null}

      {skills.length === 0 ? (
        <p className="mt-10 text-body text-muted-foreground">还没有技能或工具。</p>
      ) : (
        <ul className="mt-8 border-t border-line">
          {skills.map((skill, index) => (
            <li key={skill.id} className="border-b border-line py-4">
              {editingId === skill.id && draft ? (
                <div className="grid gap-4 sm:grid-cols-4">
                  <label className="block">
                    <span className={labelClass}>类型</span>
                    <select
                      value={draft.kind}
                      onChange={(event) =>
                        setDraft({ ...draft, kind: event.target.value as 'skill' | 'tool' })
                      }
                      className={inputClass + ' mt-2'}
                    >
                      <option value="skill">技能</option>
                      <option value="tool">工具</option>
                    </select>
                  </label>
                  <label className="block">
                    <span className={labelClass}>名称</span>
                    <input
                      value={draft.name}
                      onChange={(event) => setDraft({ ...draft, name: event.target.value })}
                      className={inputClass + ' mt-2'}
                    />
                  </label>
                  <label className="block">
                    <span className={labelClass}>分组</span>
                    <input
                      value={draft.groupName}
                      onChange={(event) => setDraft({ ...draft, groupName: event.target.value })}
                      className={inputClass + ' mt-2'}
                    />
                  </label>
                  <label className="block">
                    <span className={labelClass}>备注</span>
                    <input
                      value={draft.note}
                      onChange={(event) => setDraft({ ...draft, note: event.target.value })}
                      className={inputClass + ' mt-2'}
                    />
                  </label>
                  <div className="flex gap-3 sm:col-span-4">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        void run(async () => {
                          const result = await updateSkill(skill.id, {
                            name: draft.name,
                            groupName: draft.groupName,
                            note: draft.note,
                            kind: draft.kind,
                            published: draft.published,
                          })
                          if (result.ok) setEditingId(null)
                          return result
                        })
                      }
                      className={buttonClass + ' px-5 py-2.5'}
                    >
                      保存
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className={buttonClass + ' px-5 py-2.5'}
                    >
                      取消
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-5">
                  <span className="w-12 shrink-0 text-meta font-mono text-muted-foreground">
                    {KIND_LABEL[skill.kind]}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className={'truncate font-display text-[20px] ' + (skill.published ? 'text-ink' : 'text-muted-foreground line-through')}>
                      {skill.name}
                    </p>
                    <p className="mt-1 truncate text-meta font-mono text-muted-foreground">
                      {skill.groupName ?? '未分组'}
                      {skill.note ? ` · ${skill.note}` : ''}
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <button type="button" className={buttonClass} disabled={busy || index === 0} onClick={() => void handleReorder(index, -1)}>
                      上移
                    </button>
                    <button type="button" className={buttonClass} disabled={busy || index === skills.length - 1} onClick={() => void handleReorder(index, 1)}>
                      下移
                    </button>
                    <button type="button" className={buttonClass} onClick={() => startEdit(skill)}>
                      编辑
                    </button>
                    <button
                      type="button"
                      className={buttonClass}
                      disabled={busy}
                      onClick={() =>
                        void run(async () => {
                          const result = await updateSkill(skill.id, { published: !skill.published })
                          return result
                        })
                      }
                    >
                      {skill.published ? '显示中' : '已隐藏'}
                    </button>
                    <button
                      type="button"
                      className={buttonClass}
                      disabled={busy}
                      onClick={() => {
                        if (!window.confirm(`删除「${skill.name}」？`)) return
                        void run(() => deleteSkill(skill.id))
                      }}
                    >
                      删除
                    </button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}