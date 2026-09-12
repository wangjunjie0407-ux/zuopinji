import type { Metadata } from 'next'
import Image from 'next/image'
import { listResumeFiles } from '@/server/queries/public-content'
import { getSiteSettings } from '@/server/queries/public-content'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings()
  return { title: `简历 · ${settings.siteTitle}` }
}

export default async function ResumePage() {
  const versions = await listResumeFiles()
  const active = versions.find((version) => version.isActive) ?? null

  return (
    <div className="mx-auto max-w-4xl px-6 py-section-sm md:px-10">
      <p className="text-meta font-mono uppercase tracking-[0.3em] text-brand">Resume</p>
      <h1 className="mt-5 font-display text-section leading-[1.08] text-ink">简历</h1>

      {!active ? (
        <p className="mt-16 text-body text-muted-foreground">简历尚未上传。</p>
      ) : (
        <>
          <p className="mt-6 text-meta font-mono uppercase tracking-[0.24em] text-muted-foreground">
            {active.pageCount ?? active.pageImages.length} 页 · 仅供浏览
          </p>

          <ul className="mt-14 space-y-10">
            {active.pageImages.map((url, index) => (
              <li
                key={url}
                className="relative aspect-[1/1.414] w-full overflow-hidden border border-line bg-surface"
              >
                <Image
                  src={url}
                  alt={`简历第 ${index + 1} 页`}
                  fill
                  sizes="(max-width: 896px) 100vw, 896px"
                  className="object-contain"
                  draggable={false}
                />
              </li>
            ))}
          </ul>

          <p className="mt-12 text-meta text-muted-foreground/80">
            简历以页面图片形式展示，站内不提供文件下载。需要完整文件请通过联系页面与我联系。
          </p>
        </>
      )}
    </div>
  )
}