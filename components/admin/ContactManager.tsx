'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import type { ContactChannel, ContactType } from '@/lib/site/types'
import {
  createContactChannel,
  deleteContactChannel,
  reorderContactChannels,
  updateContactChannel,
} from '@/server/actions/site'
import {
  buttonClass,
  inputClass,
  labelClass,
  moveItem,
  primaryButtonClass,
} from './fields'

const TYPE_OPTIONS: Array<{ value: ContactType; label: string }> = [
  { value: 'email', label: '邮箱' },
  { value: 'wechat', label: '微信' },
  { value: 'phone', label: '电话' },
  { value: 'link', label: '链接' },
  { value: 'qr', label: '二维码' },
  { value: 'social', label: '社交账号' },
]

type Draft = {
  type: ContactType
  label: string
  value: string
  url: string
  published: boolean
}

const emptyDraft: Draft = { type: 'email', label: '', value: '', url: '', published: true }

export function ContactManager({ channels }: { channels: ContactChannel[] }) {
  const router = useRouter()
  const [editingId, setEditingId] = useState<string | null>(null)
  const [draft, setDraft] = useState<Draft | null>(null)
  const [adding, setAdding] = useState(false)
  const [newDraft, setNewDraft] = useState<Draft>(emptyDraft)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<{ tone: 'info' | 'error'; text: string } | null>(null)

  async function run(task: () => Promise<{ ok: boolean; error?: string }>) {
    setNotice(null)
    setBusy(true)
    try {
      const result = await task()
      if (result.ok) router.refresh()
      else setNotice({ tone: 'error', text: result.error ?? '操作失败' })
    } finally {
      setBusy(false)
    }
  }

  const fieldsFor = (value: Draft, setValue: (next: Draft) => void) => (
    <>
      <label className="block">
        <span className={labelClass}>类型</span>
        <select
          value={value.type}
          onChange={(event) => setValue({ ...value, type: event.target.value as ContactType })}
          className={inputClass + ' mt-2'}
        >
          {TYPE_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
      <label className="block">
        <span className={labelClass}>显示名称</span>
        <input
          value={value.label}
          onChange={(event) => setValue({ ...value, label: event.target.value })}
          className={inputClass + ' mt-2'}
        />
      </label>
      <label className="block">
        <span className={labelClass}>内容</span>
        <input
          value={value.value}
          placeholder="例如：hello@example.com"
          onChange={(event) => setValue({ ...value, value: event.target.value })}
          className={inputClass + ' mt-2'}
        />
      </label>
      <label className="block">
        <span className={labelClass}>链接地址</span>
        <input
          value={value.url}
          placeholder="https://…"
          onChange={(event) => setValue({ ...value, url: event.target.value })}
          className={inputClass + ' mt-2'}
        />
      </label>
    </>
  )

  return (
    <div className="mt-12">
      <div className="flex flex-wrap items-center justify-between gap-4 border-y border-line py-5">
        <p className="text-meta font-mono text-muted-foreground">共 {channels.length} 项联系方式</p>
        <button type="button" onClick={() => setAdding((v) => !v)} className={primaryButtonClass}>
          {adding ? '取消' : '+ 新增'}
        </button>
      </div>

      {notice ? (
        <p role="status" className={'mt-5 text-body ' + (notice.tone === 'error' ? 'text-destructive' : 'text-muted-foreground')}>
          {notice.text}
        </p>
      ) : null}

      {adding ? (
        <div className="mt-6 border border-line bg-surface p-6">
          <div className="grid gap-4 sm:grid-cols-4">{fieldsFor(newDraft, setNewDraft)}</div>
          <button
            type="button"
            disabled={busy}
            onClick={() =>
              void run(async () => {
                const result = await createContactChannel({
                  type: newDraft.type,
                  label: newDraft.label,
                  value: newDraft.value,
                  url: newDraft.url,
                  published: newDraft.published,
                })
                if (result.ok) {
                  setNewDraft(emptyDraft)
                  setAdding(false)
                }
                return result
              })
            }
            className={buttonClass + ' mt-5 px-5 py-2.5'}
          >
            创建
          </button>
        </div>
      ) : null}

      {channels.length === 0 ? (
        <p className="mt-10 text-body text-muted-foreground">还没有联系方式。</p>
      ) : (
        <ul className="mt-8 border-t border-line">
          {channels.map((channel, index) => (
            <li key={channel.id} className="border-b border-line py-4">
              {editingId === channel.id && draft ? (
                <div>
                  <div className="grid gap-4 sm:grid-cols-4">{fieldsFor(draft, setDraft)}</div>
                  <div className="mt-5 flex gap-3">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        void run(async () => {
                          const result = await updateContactChannel(channel.id, {
                            type: draft.type,
                            label: draft.label,
                            value: draft.value,
                            url: draft.url,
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
                    <button type="button" onClick={() => setEditingId(null)} className={buttonClass + ' px-5 py-2.5'}>
                      取消
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-5">
                  <span className="w-20 shrink-0 text-meta font-mono text-muted-foreground">
                    {TYPE_OPTIONS.find((option) => option.value === channel.type)?.label}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className={'font-display text-[20px] ' + (channel.published ? 'text-ink' : 'text-muted-foreground line-through')}>
                      {channel.label}
                    </p>
                    <p className="mt-1 truncate text-meta font-mono text-muted-foreground">
                      {channel.value ?? channel.url ?? '未填写'}
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <button
                      type="button"
                      className={buttonClass}
                      disabled={busy}
                      onClick={() => void run(() => reorderContactChannels(moveItem(channels, index, index - 1).map((c) => c.id)))}
                    >
                      上移
                    </button>
                    <button
                      type="button"
                      className={buttonClass}
                      disabled={busy}
                      onClick={() => void run(() => reorderContactChannels(moveItem(channels, index, index + 1).map((c) => c.id)))}
                    >
                      下移
                    </button>
                    <button
                      type="button"
                      className={buttonClass}
                      onClick={() => {
                        setEditingId(channel.id)
                        setDraft({
                          type: channel.type,
                          label: channel.label,
                          value: channel.value ?? '',
                          url: channel.url ?? '',
                          published: channel.published,
                        })
                      }}
                    >
                      编辑
                    </button>
                    <button
                      type="button"
                      className={buttonClass}
                      disabled={busy}
                      onClick={() => void run(() => updateContactChannel(channel.id, { published: !channel.published }))}
                    >
                      {channel.published ? '显示中' : '已隐藏'}
                    </button>
                    <button
                      type="button"
                      className={buttonClass}
                      disabled={busy}
                      onClick={() => {
                        if (!window.confirm(`删除「${channel.label}」？`)) return
                        void run(() => deleteContactChannel(channel.id))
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