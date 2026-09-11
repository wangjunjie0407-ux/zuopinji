import { Hero } from '@/components/site/Hero'
import { SectionTitle } from '@/components/site/SectionTitle'

export default function HomePage() {
  return (
    <main>
      <Hero name="你的名字" role="AI 视觉创作者" tagline="电影 x AI x 叙事" />
      <section className="px-6 py-section md:px-10">
        <SectionTitle index="01" title="精选作品" />
        <p className="mt-8 text-body text-muted-foreground">
          Phase 6 将在此渲染来自数据库的精选作品。当前为占位内容。
        </p>
      </section>
    </main>
  )
}