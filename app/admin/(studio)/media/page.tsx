import type { Metadata } from 'next'
import { MediaLibrary } from '@/components/admin/MediaLibrary'
import { PageHeader } from '@/components/admin/PageHeader'
import { listMedia } from '@/server/queries/media'

export const metadata: Metadata = {
  title: '媒体 · 作品集后台',
  robots: { index: false, follow: false },
}

export default async function AdminMediaPage() {
  const items = await listMedia()

  return (
    <div>
      <PageHeader
        eyebrow="Media"
        title="媒体"
        description="上传并管理站内使用的图片与视频。视频会自动抽取封面帧。"
      />
      <MediaLibrary items={items} />
    </div>
  )
}