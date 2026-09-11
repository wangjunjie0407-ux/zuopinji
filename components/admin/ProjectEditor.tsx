'use client'

import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import type { DraftBlock } from '@/lib/blocks/schema'
import { BLOCK_LIST, BLOCK_REGISTRY } from '@/lib/blocks/registry'
import type { AdminCategory, AdminProjectDetail } from '@/lib/projects/types'
import {
  saveProjectBlocks,
  setProjectPublished,
  updateProjectMeta,
} from '@/server/actions/projects'
import { BlockDataForm } from './blocks/BlockDataForm'
import { MediaPicker } from './MediaPicker'

const labelClass =
  'block text-meta font-mono uppercase tracking-[0.2em] text-muted-foreground'
const inputClass =
  'w-full border border-line bg-bg px-3 py-2.5 text-body text-ink outline-none transition-colors duration-200 focus:border-ink'
const buttonClass =
  'cursor-pointer border border-line px-3 py-1.5 text-meta font-mono uppercase tracking-[0.18em] text-muted-foreground transition-colors duration-200 hover:border-ink hover:text-ink disabled:cursor-not-allowed disabled:opacity-40'

type MetaState = {
  title: string
  slug: string
  subtitle: string
  year: string
  categoryId: string
  role: string[]
  tools: string[]
  client: string
  summary: string
  coverImageUrl: string
  coverVideoUrl: string
  posterUrl: string
}

function metaFromProject(project: AdminProjectDetail): MetaState {
  return {
    title: project.title,
    slug: project.slug,
    subtitle: project.subtitle ?? '',
    year: project.year ?? '',
    categoryId: project.categoryId ?? '',
    role: project.role,
    tools: project.tools,
    client: project.client ?? '',
    summary: project.summary ?? '',
    coverImageUrl: project.coverImageUrl ?? '',
    coverVideoUrl: project.coverVideoUrl ?? '',
    posterUrl: project.posterUrl ?? '',
  }
}

function ChipsField({
  label,
  values,
  onChange,
  placeholder,
}: {
  label: string
  values: string[]
  onChange: (next: string[]) => void
  placeholder: string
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

function MediaRow({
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
        <input readOnly value={value} placeholder="未选择" className={inputClass + ' flex-1 truncate'} />
        <button type="button" className={buttonClass} onClick={() => setPicking(true)}>
          {value ? '更换' : '选择'}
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

function SortableBlock({
  block,
  index,
  total,
  expanded,
  onToggleExpand,
  onToggleVisible,
  onRemove,
  onDataChange,
}: {
  block: DraftBlock
  index: number
  total: number
  expanded: boolean
  onToggleExpand: () => void
  onToggleVisible: () => void
  onRemove: () => void
  onDataChange: (next: Record<string, unknown>) => void
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: block.id })
  const definition = BLOCK_REGISTRY[block.type]

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={
        'border border-line bg-surface ' + (isDragging ? 'relative z-10' : '')
      }
    >
      <div className="flex items-center gap-4 px-4 py-4">
        <button
          type="button"
          {...attributes}
          {...listeners}
          aria-label={`拖动以调整第 ${index + 1} 个模块的顺序`}
          className="cursor-grab touch-none px-1 text-muted-foreground transition-colors duration-200 hover:text-ink active:cursor-grabbing"
        >
          ⠿
        </button>

        <span className="w-8 shrink-0 text-meta font-mono text-muted-foreground">
          #{index + 1}
        </span>

        <button
          type="button"
          onClick={onToggleExpand}
          className="min-w-0 flex-1 cursor-pointer text-left"
        >
          <span
            className={
              'font-display text-[20px] ' + (block.visible ? 'text-ink' : 'text-muted-foreground line-through')
            }
          >
            {definition.label}
          </span>
          <span className="ml-3 text-meta font-mono text-muted-foreground">
            {definition.description}
          </span>
        </button>

        <div className="flex shrink-0 items-center gap-2">
          <button type="button" className={buttonClass} onClick={onToggleVisible}>
            {block.visible ? '显示中' : '已隐藏'}
          </button>
          <button type="button" className={buttonClass} onClick={onToggleExpand}>
            {expanded ? '收起' : '编辑'}
          </button>
          <button type="button" className={buttonClass} onClick={onRemove}>
            删除
          </button>
        </div>
      </div>

      {expanded ? (
        <div className="border-t border-line px-4 py-5">
          <BlockDataForm
            fields={definition.fields}
            data={(block.data ?? {}) as Record<string, unknown>}
            onChange={onDataChange}
          />
          <p className="mt-4 text-meta text-muted-foreground">
            共 {total} 个模块 · 改完记得点上方「保存」
          </p>
        </div>
      ) : null}
    </li>
  )
}

export function ProjectEditor({
  project,
  categories,
}: {
  project: AdminProjectDetail
  categories: AdminCategory[]
}) {
  const router = useRouter()
  const [meta, setMeta] = useState<MetaState>(() => metaFromProject(project))
  const [blocks, setBlocks] = useState<DraftBlock[]>(project.blocks)
  const [expanded, setExpanded] = useState<Set<string>>(new Set())
  const [adding, setAdding] = useState(false)
  const [saving, setSaving] = useState(false)
  const [publishing, setPublishing] = useState(false)
  const [notice, setNotice] = useState<{ tone: 'info' | 'error'; text: string } | null>(null)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  const patch = (next: Partial<MetaState>) => setMeta((current) => ({ ...current, ...next }))

  function addBlock(type: DraftBlock['type']) {
    const definition = BLOCK_REGISTRY[type]
    const block: DraftBlock = {
      id: crypto.randomUUID(),
      type,
      sortOrder: blocks.length * 10,
      visible: true,
      data: definition.createDefaultData() as Record<string, unknown>,
    }
    setBlocks((current) => [...current, block])
    setExpanded((current) => new Set(current).add(block.id))
    setAdding(false)
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (!over || active.id === over.id) return
    const oldIndex = blocks.findIndex((block) => block.id === active.id)
    const newIndex = blocks.findIndex((block) => block.id === over.id)
    if (oldIndex < 0 || newIndex < 0) return
    setBlocks(arrayMove(blocks, oldIndex, newIndex))
  }

  /** 保存基础信息与内容模块。发布前会先调它，避免「先保存再发布」的顺序陷阱。 */
  async function persist(): Promise<{ ok: boolean; error?: string }> {
    const metaResult = await updateProjectMeta(project.id, {
        title: meta.title,
        slug: meta.slug,
        subtitle: meta.subtitle,
        year: meta.year,
        categoryId: meta.categoryId || null,
        role: meta.role,
        tools: meta.tools,
        client: meta.client,
        summary: meta.summary,
        coverImageUrl: meta.coverImageUrl || null,
        coverVideoUrl: meta.coverVideoUrl || null,
        posterUrl: meta.posterUrl || null,
      })
    if (!metaResult.ok) return { ok: false, error: metaResult.error }

    const blocksResult = await saveProjectBlocks(project.id, blocks)
    if (!blocksResult.ok) return { ok: false, error: blocksResult.error }

    return { ok: true }
  }

  async function handleSave() {
    setNotice(null)
    setSaving(true)
    try {
      const result = await persist()
      if (!result.ok) {
        setNotice({ tone: 'error', text: result.error ?? '保存失败' })
        return
      }
      setNotice({ tone: 'info', text: '已保存' })
      router.refresh()
    } finally {
      setSaving(false)
    }
  }

  async function handleTogglePublish() {
    setNotice(null)
    setPublishing(true)
    try {
      // 发布前先保存：用户点「发布」的意图是「把我现在看到的内容发出去」，
      // 而不是「检查我已保存的内容」。少了这一步就会变成「先保存再发布」的隐形顺序要求。
      if (!project.published) {
        const saved = await persist()
        if (!saved.ok) {
          setNotice({ tone: 'error', text: saved.error ?? '保存失败' })
          return
        }
      }

      const result = await setProjectPublished(project.id, !project.published)
      if (result.ok) {
        setNotice({
          tone: 'info',
          text: project.published ? '已取消发布，前台不再显示' : '已发布，前台立刻可见',
        })
        router.refresh()
      } else {
        setNotice({ tone: 'error', text: result.error })
      }
    } finally {
      setPublishing(false)
    }
  }

  return (
    <div className="mt-12">
      <div className="flex flex-wrap items-center gap-3 border-y border-line py-5">
        <button
          type="button"
          onClick={() => void handleSave()}
          disabled={saving}
          className="cursor-pointer bg-ink px-5 py-3 text-meta font-mono uppercase tracking-[0.24em] text-bg transition-colors duration-200 hover:bg-brand disabled:opacity-60"
        >
          {saving ? '保存中…' : '保存'}
        </button>
        {/* 状态与动作分开写。原来按钮显示「已发布」而点击是取消发布，
            用户读到的字面意思与实际效果相反，是反复误操作的根源。 */}
        <span
          className={
            'text-meta font-mono uppercase tracking-[0.2em] ' +
            (project.published ? 'text-brand' : 'text-muted-foreground')
          }
        >
          当前状态：{project.published ? '已发布' : '草稿'}
        </span>

        <button
          type="button"
          onClick={() => void handleTogglePublish()}
          disabled={publishing}
          className={
            'cursor-pointer border px-5 py-3 text-meta font-mono uppercase tracking-[0.24em] transition-colors duration-200 disabled:opacity-60 ' +
            (project.published
              ? 'border-line text-muted-foreground hover:border-ink hover:text-ink'
              : 'border-brand text-brand hover:bg-brand hover:text-bg')
          }
        >
          {publishing ? '处理中…' : project.published ? '取消发布' : '发布'}
        </button>
        <span className="text-meta font-mono text-muted-foreground">
          /work/{meta.slug}
        </span>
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
      </div>

      <section className="mt-12">
        <h2 className="text-meta font-mono uppercase tracking-[0.24em] text-muted-foreground">
          基础信息
        </h2>

        <div className="mt-5 grid gap-5 lg:grid-cols-2">
          <label className="block">
            <span className={labelClass}>标题</span>
            <input value={meta.title} onChange={(e) => patch({ title: e.target.value })} className={inputClass + ' mt-2'} />
          </label>
          <label className="block">
            <span className={labelClass}>地址 slug</span>
            <input value={meta.slug} onChange={(e) => patch({ slug: e.target.value })} className={inputClass + ' mt-2 font-mono'} />
          </label>
          <label className="block">
            <span className={labelClass}>副标题</span>
            <input value={meta.subtitle} onChange={(e) => patch({ subtitle: e.target.value })} className={inputClass + ' mt-2'} />
          </label>
          <label className="block">
            <span className={labelClass}>年份</span>
            <input value={meta.year} onChange={(e) => patch({ year: e.target.value })} className={inputClass + ' mt-2'} />
          </label>
          <label className="block">
            <span className={labelClass}>分类</span>
            <select value={meta.categoryId} onChange={(e) => patch({ categoryId: e.target.value })} className={inputClass + ' mt-2'}>
              <option value="">未分类</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className={labelClass}>客户 / 委托方</span>
            <input value={meta.client} onChange={(e) => patch({ client: e.target.value })} className={inputClass + ' mt-2'} />
          </label>
        </div>

        <div className="mt-5 grid gap-5 lg:grid-cols-2">
          <ChipsField label="我的角色" values={meta.role} placeholder="例如：导演" onChange={(next) => patch({ role: next })} />
          <ChipsField label="使用工具" values={meta.tools} placeholder="例如：Midjourney" onChange={(next) => patch({ tools: next })} />
        </div>

        <label className="mt-5 block">
          <span className={labelClass}>摘要</span>
          <textarea rows={3} value={meta.summary} onChange={(e) => patch({ summary: e.target.value })} className={inputClass + ' mt-2 resize-y'} />
          <span className="mt-2 block text-meta text-muted-foreground">
            会出现在作品列表卡片上，也是详情页的开头一段。
          </span>
        </label>

        <div className="mt-5 grid gap-5 lg:grid-cols-3">
          <MediaRow label="封面图" accept="image" value={meta.coverImageUrl} onChange={(next) => patch({ coverImageUrl: next })} />
          <MediaRow label="卡片预览视频" accept="video" value={meta.coverVideoUrl} onChange={(next) => patch({ coverVideoUrl: next })} />
          <MediaRow label="封面帧" accept="image" value={meta.posterUrl} onChange={(next) => patch({ posterUrl: next })} />
        </div>
      </section>

      <section className="mt-16">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-meta font-mono uppercase tracking-[0.24em] text-muted-foreground">
            内容模块 · {blocks.length} 个
          </h2>
          <button
            type="button"
            onClick={() => setAdding((value) => !value)}
            className={buttonClass + ' px-5 py-3'}
          >
            {adding ? '取消' : '+ 添加模块'}
          </button>
        </div>

        {adding ? (
          <ul className="mt-5 grid gap-px border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
            {BLOCK_LIST.map((definition) => (
              <li key={definition.type}>
                <button
                  type="button"
                  onClick={() => addBlock(definition.type)}
                  className="h-full w-full cursor-pointer bg-bg px-5 py-4 text-left transition-colors duration-200 hover:bg-surface"
                >
                  <span className="block font-display text-[19px] text-ink">
                    {definition.label}
                  </span>
                  <span className="mt-1 block text-meta text-muted-foreground">
                    {definition.description}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : null}

        {blocks.length === 0 ? (
          <p className="mt-6 text-body text-muted-foreground">
            还没有内容模块。点「+ 添加模块」开始搭建作品详情页。
          </p>
        ) : (
          <DndContext
            id="blocks-dnd"
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={blocks.map((block) => block.id)}
              strategy={verticalListSortingStrategy}
            >
              <ul className="mt-5 space-y-4">
                {blocks.map((block, index) => (
                  <SortableBlock
                    key={block.id}
                    block={block}
                    index={index}
                    total={blocks.length}
                    expanded={expanded.has(block.id)}
                    onToggleExpand={() =>
                      setExpanded((current) => {
                        const next = new Set(current)
                        if (next.has(block.id)) next.delete(block.id)
                        else next.add(block.id)
                        return next
                      })
                    }
                    onToggleVisible={() =>
                      setBlocks((current) =>
                        current.map((entry) =>
                          entry.id === block.id ? { ...entry, visible: !entry.visible } : entry,
                        ),
                      )
                    }
                    onRemove={() => {
                      if (!window.confirm('删除这个模块？保存后生效。')) return
                      setBlocks((current) => current.filter((entry) => entry.id !== block.id))
                    }}
                    onDataChange={(next) =>
                      setBlocks((current) =>
                        current.map((entry) =>
                          entry.id === block.id ? { ...entry, data: next } : entry,
                        ),
                      )
                    }
                  />
                ))}
              </ul>
            </SortableContext>
          </DndContext>
        )}
      </section>
    </div>
  )
}