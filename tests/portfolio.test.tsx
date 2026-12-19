// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Hero } from '@/components/site/Hero'
import { ProjectCard } from '@/components/site/ProjectCard'
import { SiteHeader } from '@/components/site/SiteHeader'
import WorkPage from '@/app/(site)/work/page'
import { groupProjects } from '@/lib/site/project-groups'
import { getProjectStills } from '@/lib/site/project-stills'
import { listPublicProjects, type PublicProjectCard } from '@/server/queries/public'

vi.mock('next/navigation', () => ({ usePathname: () => '/work/fog' }))
vi.mock('@/server/queries/public', () => ({ listPublicProjects: vi.fn() }))

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

function project(slug: string, title: string, categoryName: string | null): PublicProjectCard {
  return {
    id: slug, slug, title, categoryName, featured: true, year: '2026',
    coverImageUrl: '/' + slug + '.webp', posterUrl: null, coverVideoUrl: null,
    role: [], tools: [], summary: null, subtitle: null,
  }
}
const fog = project('fog', '雾', '视频')
const lake = project('lake', '湖畔', '场景')
const sequel = project('fog-2', ' 雾 ', null)
const profile = { name: '创作者', role: '视觉设计', tagline: '个人介绍' }

describe('作品集导航与展示', () => {
  it('作品详情页仍高亮作品导航，姓名可返回首页', () => {
    render(<SiteHeader name="创作者" role="视觉设计" />)
    expect(screen.getByRole('link', { name: '作品' })).toHaveAttribute('aria-current', 'location')
    expect(screen.getByText('创作者').closest('a')).toHaveAttribute('href', '/')
  })

  it('轮播支持按钮和键盘循环切换，个人主视觉与项目链接分开', () => {
    render(<Hero {...profile} projects={[fog, lake]} mediaType="image" mediaUrl="/intro.jpg" />)
    expect(screen.getByRole('link', { name: '雾' })).toHaveAttribute('href', '/work/fog')
    fireEvent.click(screen.getByRole('button', { name: '下一个画面' }))
    expect(screen.getByRole('link', { name: '湖畔' })).toHaveAttribute('href', '/work/lake')
    const area = screen.getByRole('region', { name: '作品轮播' })
    fireEvent.keyDown(area, { key: 'ArrowRight' })
    expect(screen.getByText('个人介绍')).toBeVisible()
    expect(screen.getByRole('link')).toHaveAttribute('href', '/work')
    fireEvent.keyDown(area, { key: 'ArrowRight' })
    expect(screen.getByText('01 / 03')).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: '上一个画面' }))
    expect(screen.getByText('03 / 03')).toBeVisible()
  })

  it('独立主视觉与封面地址相同时不重复轮播', () => {
    render(<Hero {...profile} projects={[fog]} mediaType="image" mediaUrl={fog.coverImageUrl} />)
    expect(screen.queryByRole('button')).toBeNull()
    expect(screen.getByRole('link')).toHaveAttribute('href', '/work/fog')
  })

  it('连续换图保留原封面，取消过期画面，回到首张时清除过渡层', () => {
    const { container } = render(<Hero {...profile} projects={[fog, lake, sequel]} />)
    const first = container.querySelector('img')
    const next = screen.getByRole('button', { name: '下一个画面' })
    fireEvent.click(next)
    const second = container.querySelectorAll('img')[1]
    expect(second).toBeInTheDocument()
    fireEvent.click(next)
    expect(second).not.toBeInTheDocument()
    expect(container.querySelectorAll('img')).toHaveLength(2)
    expect(container.querySelector('img')).toBe(first)
    fireEvent.click(next)
    expect(container.querySelectorAll('img')).toHaveLength(1)
    expect(container.querySelector('img')).toBe(first)
  })

  it('预览在播放后显现，快速移回不中断视频，淡出完毕才释放', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: false }))
    const { container } = render(<ProjectCard project={{ ...fog, coverVideoUrl: '/fog.mp4' }} />)
    const card = screen.getByRole('link')
    fireEvent.pointerOver(card, { pointerType: 'mouse' })
    expect(container.querySelector('video')).toHaveAttribute('data-preview', 'loading')
    fireEvent.pointerOut(card)
    expect(container.querySelector('video')).toBeNull()

    fireEvent.pointerOver(card, { pointerType: 'mouse' })
    const video = container.querySelector('video')!
    let finish!: () => void
    const finished = new Promise<void>((resolve) => { finish = resolve })
    Object.defineProperty(video, 'getAnimations', { value: () => [{ finished }] })
    fireEvent.playing(video)
    expect(video).toHaveAttribute('data-preview', 'playing')
    fireEvent.pointerOut(card)
    expect(video).toHaveAttribute('data-preview', 'leaving')
    fireEvent.pointerOver(card, { pointerType: 'mouse' })
    await act(async () => { finish() })
    expect(container.querySelector('video')).toBe(video)
    expect(video).toHaveAttribute('data-preview', 'playing')
    await act(async () => { fireEvent.pointerOut(card) })
    expect(container.querySelector('video')).toBeNull()
  })

  it('触屏和减少动态效果模式不会自动请求预览视频', () => {
    const { container } = render(<ProjectCard project={{ ...fog, coverVideoUrl: '/fog.mp4' }} />)
    const card = screen.getByRole('link')
    vi.stubGlobal('matchMedia', () => ({ matches: false }))
    fireEvent.pointerOver(card, { pointerType: 'touch' })
    expect(container.querySelector('video')).toBeNull()
    vi.stubGlobal('matchMedia', () => ({ matches: true }))
    fireEvent.pointerOver(card, { pointerType: 'mouse' })
    expect(container.querySelector('video')).toBeNull()
  })

  it('按标题归组，保留排序与每个原始作品', () => {
    expect(groupProjects([fog, lake, sequel])).toEqual([[fog, sequel], [lake]])
    expect(groupProjects([])).toEqual([])
  })

  it('只在原视频和原自动封面同时匹配时使用横版剧照', () => {
    const video = '/media/07161d55-fd1e-4612-b159-e756ee585956.mp4'
    const poster = '/media/b320d42f-851b-4b96-bc95-0ab2437eaa5f.jpg'
    expect(getProjectStills(video, poster, poster)).toHaveLength(3)
    expect(getProjectStills('/new.mp4', poster, poster)).toEqual([])
    expect(getProjectStills(video, '/cover.jpg', poster)).toEqual([])
    expect(getProjectStills(video, poster, '/poster.jpg')).toEqual([])
    expect(getProjectStills(video, null, null)).toEqual([])
  })

  it('按分类筛选后仍给出完整系列数量，封面通向匹配的条目', async () => {
    vi.mocked(listPublicProjects).mockResolvedValue([sequel, lake, fog])
    render(await WorkPage({ searchParams: Promise.resolve({ category: '视频' }) }))
    expect(screen.getByText('视频 · 2 部')).toBeVisible()
    expect(screen.getByText('雾').closest('a')).toHaveAttribute('href', '/work/fog')
    expect(screen.queryByText('湖畔')).toBeNull()
  })
})
