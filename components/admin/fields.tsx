'use client'

import { useState, type ReactNode } from 'react'
import { MediaPicker } from './MediaPicker'

/**
 * 后台表单的共用字段组件。
 *
 * 抽出来是因为站点设置、关于、技能、联系、首页五个模块都要用同一套输入样式；
 * 各写一份的结果是它们会慢慢长得不一样。
 */

export const labelClass =
  'block text-meta font-mono uppercase tracking-[0.2em] text-muted-foreground'
export const inputClass =
  'w-full border border-line bg-bg px-3 py-2.5 text-body text-ink outline-none transition-colors duration-200 focus:border-ink'
export const buttonClass =
  'cursor-pointer border border-line px-3 py-1.5 text-meta font-mono uppercase tracking-[0.18em] text-muted-foreground transition-colors duration-200 hover:border-ink hover:text-ink disabled:cursor-not-allowed disabled:opacity-40'
export const primaryButtonClass =
  'cursor-pointer bg-ink px-5 py-3 text-meta font-mono uppercase tracking-[0.24em] text-bg transition-colors duration-200 hover:bg-brand disabled:opacity-60'

export function TextField({
  label,
  value,
  onChange,
  placeholder,
  hint,
  mono,
}: {
  label: string
  value: string
  onChange: (next: string) => void
  placeholder?: string
  hint?: string
  mono?: boolean
}) {
  return (
    <label className="block">
      <span className={labelClass}>{label}</span>
      <input
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        className={inputClass + ' mt-2' + (mono ? ' font-mono' : '')}
      />
      {hint ? (
        <span className="mt-2 block text-meta text-muted-foreground">{hint}</span>
      ) : null}
    </label>
  )
}

export function TextAreaField({
  label,
  value,
  onChange,
  rows = 4,
  hint,
}: {
  label: string
  value: string
  onChange: (next: string) => void
  rows?: number
  hint?: string
}) {
  return (
    <label className="block">
      <span className={labelClass}>{label}</span>
      <textarea
        rows={rows}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={inputClass + ' mt-2 resize-y'}
      />
      {hint ? (
        <span className="mt-2 block text-meta text-muted-foreground">{hint}</span>
      ) : null}
    </label>
  )
}

export function SelectField({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: string
  options: Array<{ value: string; label: string }>
  onChange: (next: string) => void
}) {
  return (
    <label className="block">
      <span className={labelClass}>{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={inputClass + ' mt-2'}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  )
}

export function MediaField({
  label,
  value,
  accept,
  onChange,
}: {
  label: string
  value: string
  accept: 'image' | 'video'
  onChange: (next: string) => void
}) {
  const [picking, setPicking] = useState(false)

  return (
    <div>
      <span className={labelClass}>{label}</span>
      <div className="mt-2 flex gap-2">
        <button
          type="button"
          onClick={() => setPicking(true)}
          title={value || undefined}
          className={
            inputClass +
            ' flex-1 cursor-pointer truncate text-left transition-colors duration-200 hover:border-ink ' +
            (value ? 'text-ink' : 'text-muted-foreground')
          }
        >
          {value ? '已选择（点击可更换）' : '尚未选择，点击挑选或上传'}
        </button>
        {value ? (
          <button type="button" className={buttonClass} onClick={() => onChange('')}>
            清除
          </button>
        ) : null}
      </div>
      {picking ? (
        <MediaPicker accept={accept} onSelect={onChange} onClose={() => setPicking(false)} />
      ) : null}
    </div>
  )
}

export function ChipsField({
  label,
  values,
  placeholder,
  onChange,
}: {
  label: string
  values: string[]
  placeholder: string
  onChange: (next: string[]) => void
}) {
  const [draft, setDraft] = useState('')

  const add = () => {
    const value = draft.trim()
    if (!value) return
    onChange([...values, value])
    setDraft('')
  }

  return (
    <div>
      <span className={labelClass}>{label}</span>
      {values.length > 0 ? (
        <ul className="mt-2 flex flex-wrap gap-2">
          {values.map((value, index) => (
            <li
              key={`${value}-${index}`}
              className="flex items-center gap-2 border border-line px-2.5 py-1 text-meta text-ink"
            >
              {value}
              <button
                type="button"
                aria-label={`移除 ${value}`}
                onClick={() => onChange(values.filter((_, i) => i !== index))}
                className="cursor-pointer text-muted-foreground transition-colors duration-200 hover:text-destructive"
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <div className="mt-2 flex gap-2">
        <input
          value={draft}
          placeholder={placeholder}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault()
              add()
            }
          }}
          className={inputClass + ' flex-1'}
        />
        <button type="button" onClick={add} className={buttonClass}>
          添加
        </button>
      </div>
    </div>
  )
}

/** 保存按钮 + 状态提示的统一排版 */
export function SaveBar({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-4 border-y border-line py-5">
      {children}
    </div>
  )
}
/** 列表内上下移动一项；越界时原样返回 */
export function moveItem<T>(list: T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length) return list
  const next = [...list]
  const [item] = next.splice(from, 1)
  next.splice(to, 0, item)
  return next
}