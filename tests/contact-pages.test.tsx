// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import AboutPage from '@/app/(site)/about/page'
import ContactPage from '@/app/(site)/contact/page'
import type { ContactChannel } from '@/lib/site/types'
import { listContactChannels } from '@/server/queries/site'

vi.mock('@/server/queries/site', () => ({
  getAboutProfile: async () => ({
    headline: '分镜与叙事',
    location: '杭州',
    introMd: '公开介绍',
    portraitUrl: null,
  }),
  listContactChannels: vi.fn(),
  listWorkflowSteps: async () => [
    { id: '1', title: '准备中', published: false },
    { id: '2', title: '剪辑', published: true },
  ],
  listSkills: async () => [
    { id: '1', groupName: '设计', name: '场景设计', published: true },
    { id: '2', groupName: '设计', name: '未发布技能', published: false },
  ],
}))

const wechat: ContactChannel = {
  id: 'wechat', published: true, type: 'wechat', label: '微信',
  value: 'example_xyz', url: null, qrMediaUrl: null, sortOrder: 0,
}

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('联系页', () => {
  it('只展示已公开渠道，生成邮件和电话链接并忽略不安全的地址', async () => {
    vi.mocked(listContactChannels).mockResolvedValue([
      { ...wechat, id: 'email', type: 'email', label: '邮箱', value: 'hello@example.com' },
      { ...wechat, id: 'phone', type: 'phone', label: '电话', value: '+86 123' },
      { ...wechat, id: 'web', type: 'link', label: '主页', value: '作品集', url: 'https://example.com' },
      { ...wechat, id: 'unsafe', type: 'link', label: '无效', url: 'javascript:alert(1)', value: null },
      { ...wechat, published: false },
    ])
    render(await ContactPage())
    expect(screen.getByRole('link', { name: /邮箱/ })).toHaveAttribute('href', 'mailto:hello@example.com')
    expect(screen.getByRole('link', { name: /电话/ })).toHaveAttribute('href', 'tel:+86123')
    expect(screen.getByRole('link', { name: /主页/ })).toHaveAttribute('rel', 'noreferrer')
    expect(screen.queryByText('无效')).not.toBeInTheDocument()
    expect(screen.queryByText('example_xyz')).not.toBeInTheDocument()
  })

  it('可展开二维码，复制微信号并提供可读反馈', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal('navigator', { clipboard: { writeText } })
    vi.mocked(listContactChannels).mockResolvedValue([{ ...wechat, qrMediaUrl: '/qr.png' }])
    render(await ContactPage())
    fireEvent.click(screen.getByText('查看微信二维码'))
    expect(screen.getByRole('img', { name: '微信二维码' })).toHaveAttribute('draggable', 'false')
    fireEvent.click(screen.getByRole('button', { name: /复制微信/ }))
    expect(await screen.findByText('微信已复制')).toBeInTheDocument()
    expect(writeText).toHaveBeenCalledWith('example_xyz')
  })

  it('剪贴板不可用时，选中文字方便手动复制', async () => {
    vi.stubGlobal('navigator', {})
    vi.mocked(listContactChannels).mockResolvedValue([wechat])
    render(await ContactPage())
    fireEvent.click(screen.getByRole('button', { name: /复制微信/ }))
    expect(await screen.findByText('请手动复制微信')).toBeInTheDocument()
    expect(window.getSelection()?.toString()).toBe(wechat.value)
  })

  it('无公开内容时明确提示', async () => {
    vi.mocked(listContactChannels).mockResolvedValue([{ ...wechat, published: false }])
    render(await ContactPage())
    expect(screen.getByText('暂无公开的联系方式。')).toBeInTheDocument()
  })
})

it('关于页按后台内容显示标题、工作流和技能，保留首页跳转锚点', async () => {
  const { container } = render(await AboutPage())
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('分镜与叙事')
  expect(container.querySelector('#workflow')).toHaveTextContent('01剪辑')
  expect(container.querySelector('#skills')).toHaveTextContent('场景设计')
  expect(screen.queryByText('准备中')).not.toBeInTheDocument()
  expect(screen.queryByText('未发布技能')).not.toBeInTheDocument()
})
