import type { Metadata } from 'next'
import { ContactSection } from '@/components/site/SiteSections'
import { getSiteSettings, listContactChannels } from '@/server/queries/public-content'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings()
  return { title: `联系 · ${settings.siteTitle}` }
}

export default async function ContactPage() {
  const channels = await listContactChannels()
  const contact = channels.filter((channel) => channel.published)

  return (
    <div className="pt-20 md:pt-28">
      {contact.length === 0 ? (
        <div className="mx-auto max-w-[1600px] px-6 md:px-10">
          <p className="text-body text-muted-foreground">还没有填写联系方式。</p>
        </div>
      ) : (
        <ContactSection channels={contact} />
      )}
    </div>
  )
}