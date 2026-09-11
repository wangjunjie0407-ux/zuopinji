'use client'

import { useState } from 'react'
import type { FieldSpec } from '@/lib/blocks/fields'
import { MediaPicker } from '../MediaPicker'

type Data = Record<string, unknown>

const labelClass =
  'block text-meta font-mono uppercase tracking-[0.2em] text-muted-foreground'
const inputClass =
  'w-full border border-line bg-bg px-3 py-2.5 text-body text-ink outline-none transition-colors duration-200 focus:border-ink'
const smallButtonClass =
  'cursor-pointer border border-line px-2.5 py-1 text-meta font-mono text-muted-foreground transition-colors duration-200 hover:border-ink hover:text-ink disabled:cursor-not-allowed disabled:opacity-40'

function move<T>(list: T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length) return list
  const next = [...list]
  const [item] = next.splice(from, 1)
  next.splice(to, 0, item)
  return next
}

/** 新增列表项时按字段类型给出合理的空值 */
function createEmptyItem(fields: FieldSpec[]): Data {
  const item: Data = {}
  for (const field of fields) {
    if (field.kind === 'boolean') item[field.key] = false
    else if (field.kind === 'stringList') item[field.key] = []
    else if (field.kind === 'list') item[field.key] = [createEmptyItem(field.fields)]
    else item[field.key] = ''
  }
  return item
}

function MediaField({
  accept,
  value,
  onChange,
}: {
  accept: 'image' | 'video'
  value: string
  onChange: (next: string) => void
}) {
  const [picking, setPicking] = useState(false)

  return (
    <div className="flex gap-2">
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
        <button type="button" onClick={() => onChange('')} className={smallButtonClass}>
          清除
        </button>
      ) : null}
      {picking ? (
        <MediaPicker
          accept={accept}
          onSelect={onChange}
          onClose={() => setPicking(false)}
        />
      ) : null}
    </div>
  )
}

function Field({
  spec,
  value,
  onChange,
}: {
  spec: FieldSpec
  value: unknown
  onChange: (next: unknown) => void
}) {
  switch (spec.kind) {
    case 'text':
      return (
        <label className="block">
          <span className={labelClass}>{spec.label}</span>
          <input
            value={typeof value === 'string' ? value : ''}
            placeholder={spec.placeholder}
            onChange={(event) => onChange(event.target.value)}
            className={inputClass + ' mt-2'}
          />
        </label>
      )

    case 'textarea':
      return (
        <label className="block">
          <span className={labelClass}>{spec.label}</span>
          <textarea
            rows={spec.rows ?? 4}
            value={typeof value === 'string' ? value : ''}
            placeholder={spec.placeholder}
            onChange={(event) => onChange(event.target.value)}
            className={inputClass + ' mt-2 resize-y'}
          />
        </label>
      )

    case 'select': {
      const index = spec.options.findIndex((option) => option.value === value)
      return (
        <label className="block">
          <span className={labelClass}>{spec.label}</span>
          <select
            value={String(index)}
            onChange={(event) =>
              onChange(spec.options[Number(event.target.value)].value)
            }
            className={inputClass + ' mt-2'}
          >
            {index < 0 ? (
              <option value="-1" disabled>
                请选择
              </option>
            ) : null}
            {spec.options.map((option, optionIndex) => (
              <option key={option.label} value={String(optionIndex)}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
      )
    }

    case 'boolean':
      return (
        <label className="flex cursor-pointer items-center gap-3">
          <input
            type="checkbox"
            checked={value === true}
            onChange={(event) => onChange(event.target.checked)}
            className="h-4 w-4 accent-[var(--brand)]"
          />
          <span className="text-body text-ink">{spec.label}</span>
        </label>
      )

    case 'media':
      return (
        <div>
          <span className={labelClass}>{spec.label}</span>
          <div className="mt-2">
            <MediaField
              accept={spec.accept}
              value={typeof value === 'string' ? value : ''}
              onChange={onChange}
            />
          </div>
        </div>
      )

    case 'stringList': {
      const list = Array.isArray(value) ? (value as string[]) : []
      return (
        <div>
          <span className={labelClass}>{spec.label}</span>
          <ul className="mt-2 space-y-2">
            {list.map((entry, index) => (
              <li key={index} className="flex gap-2">
                <div className="flex-1">
                  <MediaField
                    accept="image"
                    value={entry}
                    onChange={(next) => {
                      const copy = [...list]
                      copy[index] = next
                      onChange(copy)
                    }}
                  />
                </div>
                <button
                  type="button"
                  className={smallButtonClass}
                  disabled={index === 0}
                  onClick={() => onChange(move(list, index, index - 1))}
                >
                  ↑
                </button>
                <button
                  type="button"
                  className={smallButtonClass}
                  disabled={index === list.length - 1}
                  onClick={() => onChange(move(list, index, index + 1))}
                >
                  ↓
                </button>
                <button
                  type="button"
                  className={smallButtonClass}
                  onClick={() => onChange(list.filter((_, i) => i !== index))}
                >
                  删除
                </button>
              </li>
            ))}
          </ul>
          <button
            type="button"
            className={smallButtonClass + ' mt-3'}
            onClick={() => onChange([...list, ''])}
          >
            + 添加{spec.itemLabel}
          </button>
        </div>
      )
    }

    case 'list': {
      const list = Array.isArray(value) ? (value as Data[]) : []
      return (
        <div>
          <div className="flex items-baseline justify-between">
            <span className={labelClass}>{spec.label}</span>
            <span className="text-meta text-muted-foreground">
              {list.length} {spec.itemLabel}
            </span>
          </div>

          <ul className="mt-3 space-y-4">
            {list.map((item, index) => (
              <li key={index} className="border border-line bg-bg p-4">
                <div className="flex items-center justify-between">
                  <span className="text-meta font-mono text-muted-foreground">
                    #{index + 1}
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      className={smallButtonClass}
                      disabled={index === 0}
                      onClick={() => onChange(move(list, index, index - 1))}
                    >
                      上移
                    </button>
                    <button
                      type="button"
                      className={smallButtonClass}
                      disabled={index === list.length - 1}
                      onClick={() => onChange(move(list, index, index + 1))}
                    >
                      下移
                    </button>
                    <button
                      type="button"
                      className={smallButtonClass}
                      onClick={() => onChange(list.filter((_, i) => i !== index))}
                    >
                      删除
                    </button>
                  </div>
                </div>

                <div className="mt-4 grid gap-4">
                  {spec.fields.map((child) => (
                    <Field
                      key={child.key}
                      spec={child}
                      value={item[child.key]}
                      onChange={(next) => {
                        const copy = [...list]
                        copy[index] = { ...item, [child.key]: next }
                        onChange(copy)
                      }}
                    />
                  ))}
                </div>
              </li>
            ))}
          </ul>

          <button
            type="button"
            className={smallButtonClass + ' mt-3'}
            onClick={() => onChange([...list, createEmptyItem(spec.fields)])}
          >
            + 添加{spec.itemLabel}
          </button>
        </div>
      )
    }

    default:
      return null
  }
}

/** 按字段描述渲染任意模块的编辑界面 */
export function BlockDataForm({
  fields,
  data,
  onChange,
}: {
  fields: FieldSpec[]
  data: Data
  onChange: (next: Data) => void
}) {
  return (
    <div className="grid gap-5">
      {fields.map((field) => (
        <Field
          key={field.key}
          spec={field}
          value={data[field.key]}
          onChange={(next) => onChange({ ...data, [field.key]: next })}
        />
      ))}
    </div>
  )
}