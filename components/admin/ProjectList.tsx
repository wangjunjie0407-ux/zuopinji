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
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import type { AdminCategory, AdminProjectListItem } from '@/lib/projects/types'
import {
  createProject,
  deleteProject,
  reorderProjects,
  setProjectFeatured,
  setProjectPublished,
} from '@/server/actions/projects'

const actionClass =
  'cursor-pointer border border-line px-3 py-1.5 text-meta font-mono uppercase tracking-[0.18em] text-muted-foreground transition-colors duration-200 hover:border-ink hover:text-ink disabled:cursor-not-allowed disabled:opacity-50'

function SortableRow({
  project,
  onTogglePublish,
  onToggleFeatured,
  onDelete,
  busy,
  dragDisabled,
}: {
  project: AdminProjectListItem
  onTogglePublish: (project: AdminProjectListItem) => void
  onToggleFeatured: (project: AdminProjectListItem) => void
  onDelete: (project: AdminProjectListItem) => void
  busy: boolean
  dragDisabled: boolean
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: project.id, disabled: dragDisabled })

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={
        'flex items-center gap-5 border-b border-line py-5 ' +
        (isDragging ? 'relative z-10 bg-surface' : '')
      }
    >
      {/* 拖拽手柄：键盘也能操作（dnd-kit 的键盘传感器） */}
      <button
        type="button"
        {...attributes}
        {...listeners}
        disabled={dragDisabled}
        aria-label={`拖动以调整「${project.title}」的顺序`}
        className="cursor-grab touch-none px-1 text-muted-foreground transition-colors duration-200 hover:text-ink active:cursor-grabbing disabled:cursor-not-allowed disabled:opacity-30"
      >
        ⠿
      </button>

      <div className="relative h-14 w-24 shrink-0 overflow-hidden bg-surface">
        {project.coverImageUrl || project.posterUrl ? (
          <Image
            src={(project.coverImageUrl ?? project.posterUrl) as string}
            alt=""
            fill
            sizes="96px"
            className="object-cover"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-meta font-mono text-muted-foreground">
            无封面
          </div>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <p className="truncate font-display text-[21px] text-ink">{project.title}</p>
        <p className="mt-1.5 truncate text-meta font-mono text-muted-foreground">
          {project.slug}
          {' · '}
          {project.categoryName ?? '未分类'}
          {project.year ? ` · ${project.year}` : ''}
          {` · ${project.blockCount} 个模块`}
        </p>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <span
          className={
            'mr-1 text-meta font-mono uppercase tracking-[0.18em] ' +
            (project.published ? 'text-brand' : 'text-muted-foreground')
          }
        >
          {project.published ? '已发布' : '草稿'}
        </span>
        <button
          type="button"
          disabled={busy}
          onClick={() => onToggleFeatured(project)}
          title={
            project.published
              ? '在首页「精选作品」区块中展示'
              : '草稿不会出现在前台，先发布再设精选才有意义'
          }
          className={
            actionClass +
            (project.featured ? ' border-brand text-brand' : '') +
            (project.published ? '' : ' opacity-50')
          }
        >
          {project.featured ? '取消精选' : '设为精选'}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => onTogglePublish(project)}
          className={actionClass + (project.published ? ' border-brand text-brand' : '')}
        >
          {project.published ? '取消发布' : '发布'}
        </button>
        <Link href={`/admin/projects/${project.id}`} className={actionClass}>
          编辑
        </Link>
        <button type="button" disabled={busy} onClick={() => onDelete(project)} className={actionClass}>
          删除
        </button>
      </div>
    </li>
  )
}

export function ProjectList({
  projects,
  categories,
}: {
  projects: AdminProjectListItem[]
  categories: AdminCategory[]
}) {
  const router = useRouter()
  const [items, setItems] = useState(projects)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [notice, setNotice] = useState<{ tone: 'info' | 'error'; text: string } | null>(null)

  const [creating, setCreating] = useState(false)
  const [newTitle, setNewTitle] = useState('')
  const [newCategory, setNewCategory] = useState('')
  const [newYear, setNewYear] = useState('')
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all')
  const [categoryFilter, setCategoryFilter] = useState('')

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  async function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (!over || active.id === over.id) return

    const oldIndex = items.findIndex((item) => item.id === active.id)
    const newIndex = items.findIndex((item) => item.id === over.id)
    if (oldIndex < 0 || newIndex < 0) return

    const next = arrayMove(items, oldIndex, newIndex)
    setItems(next)

    const result = await reorderProjects(next.map((item) => item.id))
    if (!result.ok) {
      setNotice({ tone: 'error', text: result.error })
      setItems(items)
    }
  }

  async function handleTogglePublish(project: AdminProjectListItem) {
    setNotice(null)
    setBusyId(project.id)
    try {
      const result = await setProjectPublished(project.id, !project.published)
      if (result.ok) router.refresh()
      else setNotice({ tone: 'error', text: result.error })
    } finally {
      setBusyId(null)
    }
  }

  async function handleToggleFeatured(project: AdminProjectListItem) {
    setNotice(null)
    setBusyId(project.id)
    try {
      const result = await setProjectFeatured(project.id, !project.featured)
      if (result.ok) router.refresh()
      else setNotice({ tone: 'error', text: result.error })
    } finally {
      setBusyId(null)
    }
  }

  async function handleDelete(project: AdminProjectListItem) {
    const confirmed = window.confirm(
      `确定删除「${project.title}」吗？该作品的 ${project.blockCount} 个内容模块会一并删除，此操作不可撤销。`,
    )
    if (!confirmed) return

    setNotice(null)
    setBusyId(project.id)
    try {
      const result = await deleteProject(project.id)
      if (result.ok) {
        setItems((current) => current.filter((item) => item.id !== project.id))
        router.refresh()
      } else {
        setNotice({ tone: 'error', text: result.error })
      }
    } finally {
      setBusyId(null)
    }
  }

  async function handleCreate() {
    const title = newTitle.trim()
    if (!title) {
      setNotice({ tone: 'error', text: '请填写作品标题' })
      return
    }
    setNotice(null)
    const result = await createProject({
      title,
      categoryId: newCategory || null,
      year: newYear.trim() || null,
    })
    if (result.ok && result.id) {
      router.push(`/admin/projects/${result.id}`)
    } else if (!result.ok) {
      setNotice({ tone: 'error', text: result.error })
    }
  }

  const filtering =
    query.trim().length > 0 || statusFilter !== 'all' || categoryFilter !== ''

  const visible = items.filter((item) => {
    const needle = query.trim().toLowerCase()
    if (needle && !`${item.title} ${item.slug}`.toLowerCase().includes(needle)) {
      return false
    }
    if (statusFilter === 'published' && !item.published) return false
    if (statusFilter === 'draft' && item.published) return false
    if (categoryFilter && item.categoryId !== categoryFilter) return false
    return true
  })

  return (
    <div className="mt-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-meta font-mono text-muted-foreground">
          {filtering ? `${visible.length} / ${items.length} 件作品` : `共 ${items.length} 件作品`}
        </p>
        <button
          type="button"
          onClick={() => setCreating((value) => !value)}
          className="cursor-pointer bg-ink px-5 py-3 text-meta font-mono uppercase tracking-[0.24em] text-bg transition-colors duration-200 hover:bg-brand"
        >
          {creating ? '取消' : '新建作品'}
        </button>
      </div>

      {creating ? (
        <div className="mt-6 grid gap-4 border border-line bg-surface p-6 sm:grid-cols-3">
          <label className="flex flex-col gap-2 sm:col-span-3">
            <span className="text-meta font-mono uppercase tracking-[0.2em] text-muted-foreground">
              标题
            </span>
            <input
              value={newTitle}
              onChange={(event) => setNewTitle(event.target.value)}
              placeholder="例如：竹林追逐"
              className="border border-line bg-bg px-4 py-3 text-body text-ink outline-none focus:border-ink"
            />
            <span className="text-meta text-muted-foreground">
              地址（slug）会由标题自动生成，之后可以在编辑页修改。
            </span>
          </label>

          <label className="flex flex-col gap-2">
            <span className="text-meta font-mono uppercase tracking-[0.2em] text-muted-foreground">
              分类
            </span>
            <select
              value={newCategory}
              onChange={(event) => setNewCategory(event.target.value)}
              className="border border-line bg-bg px-4 py-3 text-body text-ink outline-none focus:border-ink"
            >
              <option value="">未分类</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-2">
            <span className="text-meta font-mono uppercase tracking-[0.2em] text-muted-foreground">
              年份
            </span>
            <input
              value={newYear}
              onChange={(event) => setNewYear(event.target.value)}
              placeholder="2025"
              className="border border-line bg-bg px-4 py-3 text-body text-ink outline-none focus:border-ink"
            />
          </label>

          <div className="flex items-end">
            <button
              type="button"
              onClick={() => void handleCreate()}
              className="w-full cursor-pointer border border-ink px-5 py-3 text-meta font-mono uppercase tracking-[0.24em] text-ink transition-colors duration-200 hover:bg-ink hover:text-bg"
            >
              创建并编辑
            </button>
          </div>
        </div>
      ) : null}

      {items.length > 0 ? (
        <div className="mt-6 grid gap-3 border border-line bg-surface p-4 sm:grid-cols-[1fr_auto_auto]">
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="搜索标题或地址"
            className="border border-line bg-bg px-4 py-2.5 text-body text-ink outline-none focus:border-ink"
          />
          <select
            value={statusFilter}
            onChange={(event) =>
              setStatusFilter(event.target.value as 'all' | 'published' | 'draft')
            }
            className="border border-line bg-bg px-4 py-2.5 text-body text-ink outline-none focus:border-ink"
          >
            <option value="all">全部状态</option>
            <option value="published">已发布</option>
            <option value="draft">草稿</option>
          </select>
          <select
            value={categoryFilter}
            onChange={(event) => setCategoryFilter(event.target.value)}
            className="border border-line bg-bg px-4 py-2.5 text-body text-ink outline-none focus:border-ink"
          >
            <option value="">全部分类</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </div>
      ) : null}

      {filtering ? (
        <p className="mt-4 text-meta text-muted-foreground">
          筛选状态下已暂停拖拽排序 —— 拖动可见子集会让真实顺序变得难以预料。清空筛选即可调整顺序。
        </p>
      ) : null}

      {notice ? (
        <p
          role="status"
          className={
            'mt-6 text-body ' +
            (notice.tone === 'error' ? 'text-destructive' : 'text-muted-foreground')
          }
        >
          {notice.text}
        </p>
      ) : null}

      {items.length === 0 ? (
        <p className="mt-10 text-body text-muted-foreground">
          还没有作品。点右上角「新建作品」开始吧。
        </p>
      ) : visible.length === 0 ? (
        <p className="mt-10 text-body text-muted-foreground">
          没有符合条件的作品。
        </p>
      ) : (
        <DndContext
          id="projects-dnd"
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext
            items={visible.map((item) => item.id)}
            strategy={verticalListSortingStrategy}
          >
            <ul className="mt-8 border-t border-line">
              {visible.map((project) => (
                <SortableRow
                  key={project.id}
                  project={project}
                  busy={busyId === project.id}
                  dragDisabled={filtering}
                  onTogglePublish={(item) => void handleTogglePublish(item)}
                  onToggleFeatured={(item) => void handleToggleFeatured(item)}
                  onDelete={(item) => void handleDelete(item)}
                />
              ))}
            </ul>
          </SortableContext>
        </DndContext>
      )}
    </div>
  )
}