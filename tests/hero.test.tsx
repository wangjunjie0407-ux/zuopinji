// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Hero } from '@/components/site/Hero'
import { SectionTitle } from '@/components/site/SectionTitle'

describe('Hero', () => {
  it('渲染姓名、角色与定位语', () => {
    render(<Hero name="张三" role="AI 视觉创作者" tagline="电影 x AI x 叙事" />)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('张三')
    expect(screen.getByText('AI 视觉创作者')).toBeInTheDocument()
    expect(screen.getByText('电影 x AI x 叙事')).toBeInTheDocument()
  })

  it('使用 token 类名而不是写死样式', () => {
    const { container } = render(
      <Hero name="张三" role="AI 视觉创作者" tagline="电影 x AI x 叙事" />,
    )
    expect(container.innerHTML).toContain('text-hero')
    expect(container.innerHTML).toContain('font-display')
  })
})

describe('SectionTitle', () => {
  it('渲染为二级标题并带区块序号', () => {
    render(<SectionTitle index="01" title="精选作品" />)
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('精选作品')
    expect(screen.getByText('01')).toBeInTheDocument()
  })
})