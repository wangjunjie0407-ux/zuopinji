// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import ProjectDetailPage from '@/app/(site)/work/[slug]/page'
import { getPublicProjectBySlug, listPublicProjects, type PublicProjectDetail } from '@/server/queries/public'

vi.mock('@/server/queries/public', () => ({
  getPublicProjectBySlug: vi.fn(),
  listPublicProjects: vi.fn(),
}))

const project: PublicProjectDetail = {
  featured: true,
  id: 'one', title: '雪山', slug: 'mountain', year: '2026', categoryName: '视频',
  coverImageUrl: '/cover.jpg', posterUrl: '/cover.jpg', coverVideoUrl: '/preview.mp4',
  role: ['导演', '剪辑'], tools: [], client: null, subtitle: null, summary: null,
  blocks: [
    { id: 'film', sortOrder: 0, type: 'video', visible: true,
      data: { url: '/movie.mp4', poster: '/poster.jpg', loop: true, autoplay: true, caption: '正片' } },
    { id: 'notes', sortOrder: 1, type: 'text', visible: true, data: { body: '创作笔记' } },
    { id: 'photo', sortOrder: 2, type: 'image', visible: true,
      data: { url: '/frame.jpg', ratio: 'auto', caption: '分镜' } },
  ],
}

async function renderDetail(data = project, items = [data]) {
  vi.mocked(getPublicProjectBySlug).mockResolvedValue(data)
  vi.mocked(listPublicProjects).mockResolvedValue(items)
  return render(await ProjectDetailPage({ params: Promise.resolve({ slug: data.slug }) }))
}

function episode(label: string, order: number): PublicProjectDetail['blocks'][number] {
  return {
    id: String(order), sortOrder: order, type: 'video', visible: true,
    data: { url: `/ep${order}.mp4`, poster: `/ep${order}.jpg`, loop: false, autoplay: false, caption: label },
  }
}

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.clearAllMocks()
})

describe('作品详情', () => {
  it('按实际集号切换同一项目的两集，暂停旧视频并恢复新封面', async () => {
    const play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue()
    const pause = vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {})
    const { container } = await renderDetail({
      ...project,
      blocks: [episode('第 01 集', 0), project.blocks[1], episode('第 08 集', 2)],
    })
    const choices = within(screen.getByRole('group', { name: '选集' }))
    const first = choices.getByRole('button', { name: '第 01 集' })
    const second = choices.getByRole('button', { name: '第 08 集' })
    expect(first).toHaveAttribute('aria-pressed', 'true')
    expect(second).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByText('创作笔记')).toBeInTheDocument()
    expect(container.querySelectorAll('video')).toHaveLength(1)
    expect(container.querySelector('video')).toHaveAttribute('src', '/ep0.mp4')
    expect(screen.getByRole('img')).toHaveAttribute('src', expect.stringContaining('ep0.jpg'))
    fireEvent.click(screen.getByRole('button', { name: '播放《雪山》第 01 集' }))
    fireEvent.click(first)
    expect(pause).not.toHaveBeenCalled()
    fireEvent.click(second)
    expect(pause).toHaveBeenCalledOnce()
    expect(first).toHaveAttribute('aria-pressed', 'false')
    expect(second).toHaveAttribute('aria-pressed', 'true')
    expect(container.querySelectorAll('video')).toHaveLength(1)
    expect(container.querySelector('video')).toHaveAttribute('src', '/ep2.mp4')
    expect(container.querySelector('video')).not.toHaveAttribute('controls')
    expect(screen.getByRole('img')).toHaveAttribute('src', expect.stringContaining('ep2.jpg'))
    expect(play).toHaveBeenCalledOnce()
    fireEvent.click(screen.getByRole('button', { name: '播放《雪山》第 08 集' }))
    expect(play).toHaveBeenCalledTimes(2)
    fireEvent.click(first)
    expect(container.querySelector('video')).toHaveAttribute('src', '/ep0.mp4')
  })

  it('单集竖片使用实际画幅，不创建额外选集按钮', async () => {
    const { container } = await renderDetail({ ...project, blocks: [episode('第 08 集', 0)] })
    const video = container.querySelector('video')!
    Object.defineProperties(video, { videoWidth: { value: 864 }, videoHeight: { value: 1536 } })
    fireEvent.loadedMetadata(video)
    expect(video.parentElement).toHaveAttribute('data-portrait', 'true')
    expect(screen.queryByRole('group', { name: '选集' })).toBeNull()
    expect(screen.getByText('第 08 集')).toBeVisible()
  })

  it('正片后的视频花絮仍按原有模块展示', async () => {
    const { container } = await renderDetail({
      ...project, blocks: [episode('第 05 集', 0), episode('创作花絮', 1)],
    })
    expect(container.querySelectorAll('video')).toHaveLength(2)
    expect(screen.getByText('创作花絮')).toBeVisible()
    expect(screen.queryByRole('group', { name: '选集' })).toBeNull()
  })

  it('用正片代替封面短视频，保留说明和其他模块，播放后能切换回剧照', async () => {
    const play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue()
    const pause = vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {})
    const { container } = await renderDetail()
    expect(container.querySelectorAll('video')).toHaveLength(1)
    const video = container.querySelector('video')
    expect(video).toHaveAttribute('src', '/movie.mp4')
    expect(video).toHaveAttribute('controlslist', 'nodownload')
    expect(video).not.toHaveAttribute('autoplay')
    expect(screen.getByText('正片')).toBeInTheDocument()
    expect(screen.getByText('创作笔记')).toBeInTheDocument()
    expect(screen.getByText('分镜')).toBeInTheDocument()
    expect(screen.getByText('导演、剪辑')).toBeInTheDocument()

    const stills = screen.getByRole('group', { name: '画面预览' })
    expect(within(stills).getAllByRole('button')).toHaveLength(3)
    fireEvent.click(screen.getByRole('button', { name: '播放《雪山》' }))
    expect(play).toHaveBeenCalledOnce()
    expect(video).toHaveAttribute('controls')
    fireEvent.click(screen.getByRole('button', { name: '查看画面 2' }))
    expect(pause).toHaveBeenCalledOnce()
    expect(screen.getByRole('img', { name: '雪山 · 画面 2' })).toHaveAttribute('draggable', 'false')
    expect(video).not.toHaveAttribute('controls')
  })

  it('同名作品仍可直接切换，上下作品跳过同组项目', async () => {
    await renderDetail(project, [
      { ...project, id: 'a', title: '草原', slug: 'meadow' },
      project,
      { ...project, id: 'b', title: '湖泊', slug: 'lake' },
      { ...project, id: 'c', title: '雪山 ', slug: 'mountain-2' },
    ])
    expect(screen.getByRole('link', { name: '作品 01' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: '作品 02' })).toHaveAttribute('href', '/work/mountain-2')
    expect(screen.getByRole('link', { name: /上一个作品/ })).toHaveAttribute('href', '/work/meadow')
    expect(screen.getByRole('link', { name: /下一个作品/ })).toHaveAttribute('href', '/work/lake')
    expect(listPublicProjects).toHaveBeenCalledOnce()
  })

  it('仅有一张封面时不绘制空播放器、剧照条或无效导航', async () => {
    await renderDetail({ ...project, blocks: [], coverVideoUrl: null })
    expect(screen.getByRole('img')).toHaveAttribute('draggable', 'false')
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: '全部作品' })).toHaveAttribute('href', '/work')
  })

  it('没有正片时回退到封面视频，播放失败后允许重试', async () => {
    const play = vi.spyOn(HTMLMediaElement.prototype, 'play')
      .mockRejectedValueOnce(new Error('加载失败'))
      .mockResolvedValueOnce()
    const { container } = await renderDetail({ ...project, blocks: [] })
    expect(container.querySelector('video')).toHaveAttribute('src', '/preview.mp4')
    fireEvent.click(screen.getByRole('button', { name: '播放《雪山》' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('视频暂时无法播放')
    fireEvent.click(screen.getByRole('button', { name: '播放《雪山》' }))
    expect(play).toHaveBeenCalledTimes(2)
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('缩略图去重并限制为三张，原图集仍保留全部画面和说明', async () => {
    const items = ['/cover.jpg', '/2.jpg', '/3.jpg', '/4.jpg'].map((url, i) => ({
      url, caption: `原图说明 ${i + 1}`,
    }))
    await renderDetail({
      ...project, coverVideoUrl: null,
      blocks: [{
        id: 'stills', type: 'gallery', sortOrder: 0, visible: true, data: { columns: 2, items },
      }],
    })
    expect(screen.getAllByRole('button')).toHaveLength(3)
    expect(screen.getAllByText(/原图说明/)).toHaveLength(4)
    expect(screen.getAllByRole('listitem')).toHaveLength(4)
  })
})
