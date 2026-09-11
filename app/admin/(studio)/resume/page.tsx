import type { Metadata } from 'next'
import { PageHeader } from '@/components/admin/PageHeader'
import { ResumeManager } from '@/components/admin/ResumeManager'
import { listResumeFiles } from '@/server/queries/resume'

export const metadata: Metadata = {
  title: '简历 · 作品集后台',
  robots: { index: false, follow: false },
}

export default async function AdminResumePage() {
  const versions = await listResumeFiles()

  return (
    <div>
      <PageHeader
        eyebrow="Resume"
        title="简历"
        description="上传 PDF 后会逐页转成图片用于前台预览，原始 PDF 存进私有桶。"
      />
      <ResumeManager versions={versions} />
    </div>
  )
}