// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import ResumePage from '@/app/(site)/resume/page'
import { ResumeViewer } from '@/app/(site)/resume/ResumeViewer'
import { listResumeFiles } from '@/server/queries/resume'

vi.mock('@/server/queries/resume', () => ({ listResumeFiles: vi.fn() }))
vi.mock('@/server/queries/site', () => ({
  getAboutProfile: async () => ({ introMd: '数字媒体技术专业。后续说明。' }),
}))

afterEach(cleanup)

const pages = ['/one.jpg', '/two.jpg']

describe('简历阅读', () => {
  it('只展示激活版本的页面图片，简介取自个人介绍，保留联系入口', async () => {
    const file = {
      id: 'active', isActive: true, fileName: 'private.pdf', sizeBytes: null,
      uploadedAt: '2026-12-01', pageCount: 2, pageImages: pages,
    }
    vi.mocked(listResumeFiles).mockResolvedValueOnce([
      { ...file, id: 'inactive', isActive: false, pageImages: ['/hidden.jpg'] },
      file,
    ])
    const { container } = render(await ResumePage())
    expect(screen.getByText('数字媒体技术专业。')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '联系我获取完整版' })).toHaveAttribute('href', '/contact')
    expect(screen.getByRole('img')).toHaveAttribute('draggable', 'false')
    expect(screen.getByRole('img').getAttribute('src')).toContain('one.jpg')
    expect(container.innerHTML).not.toMatch(/hidden\.jpg|private\.pdf|download=/)
  })

  it('未发布时不提供无效操作，加载失败后仍可翻页', () => {
    const { rerender } = render(<ResumeViewer pages={[]} />)
    expect(screen.getByText('简历尚未上传。')).toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
    rerender(<ResumeViewer pages={pages} />)
    fireEvent.error(screen.getByRole('img'))
    expect(screen.getByText(/此页加载失败/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '下一页' }))
    expect(screen.getByAltText('简历第 2 页')).toBeInTheDocument()
  })

  it('翻页保留缩放比例，不能越过首尾页或缩放边界', () => {
    render(<ResumeViewer pages={pages} />)
    const increase = screen.getByRole('button', { name: '放大' })
    const decrease = screen.getByRole('button', { name: '缩小' })
    const previous = screen.getByRole('button', { name: '上一页' })
    const next = screen.getByRole('button', { name: '下一页' })
    expect(previous).toBeDisabled()
    fireEvent.click(decrease)
    expect(decrease).toBeDisabled()
    expect(screen.getByText('75%')).toBeInTheDocument()
    for (let click = 0; click < 5; click++) fireEvent.click(increase)
    expect(increase).toBeDisabled()
    fireEvent.click(next)
    expect(screen.getByText('200%')).toBeInTheDocument()
    expect(screen.getByAltText('简历第 2 页').parentElement?.style.width).toContain('200%')
    expect(next).toBeDisabled()
    fireEvent.click(previous)
    expect(screen.getByText('1 / 2')).toBeInTheDocument()
  })

  it('全屏保留页码，退出按钮和浏览器原生关闭均可返回', () => {
    const { container } = render(<ResumeViewer pages={pages} />)
    const dialog = container.querySelector('dialog')!
    // jsdom 没有实现原生 dialog 方法。浏览器按 Esc 时同样会触发 close 事件。
    dialog.showModal = () => { dialog.open = true }
    dialog.close = () => {
      dialog.open = false
      fireEvent(dialog, new Event('close'))
    }
    fireEvent.click(screen.getByRole('button', { name: '下一页' }))
    const expand = screen.getByRole('button', { name: '全屏阅读' })
    fireEvent.click(expand)
    expect(dialog.open).toBe(true)
    expect(within(dialog).getByText('2 / 2')).toBeInTheDocument()
    fireEvent.click(within(dialog).getByRole('button', { name: '缩小' }))
    fireEvent.click(within(dialog).getByRole('button', { name: '退出全屏' }))
    expect(dialog.open).toBe(false)
    expect(screen.getByText('75%')).toBeInTheDocument()
    fireEvent.click(expand)
    dialog.open = false
    fireEvent(dialog, new Event('close'))
    expect(within(dialog).queryByText('2 / 2')).not.toBeInTheDocument()
  })
})
