import { ArrowRight, ArrowUpRight } from 'lucide-react'
import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import type { ContactChannel } from '@/lib/site/types'
import { getAboutProfile, getSiteSettings, listContactChannels } from '@/server/queries/site'
import { CopyContact } from './CopyContact'
import styles from './contact.module.css'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings()
  return { title: `联系 · ${settings.siteTitle}` }
}

function contactHref({ type, value, url }: ContactChannel) {
  const link = url || (type === 'link' || type === 'social' ? value : null)
  const parsed = link && URL.parse(link)
  if (parsed && ['https:', 'http:', 'mailto:', 'tel:'].includes(parsed.protocol)) return parsed.href
  if (type === 'email' && value && /^[^\s?@]+@[^\s?@]+$/.test(value)) return 'mailto:' + value
  if (type === 'phone' && value && /^\+?[\d ()-]+$/.test(value)) return 'tel:' + value.replace(/\s/g, '')
  return null
}

function publicContact(channel: ContactChannel) {
  if (!channel.published) return []
  const { id, label, value } = channel
  const href = contactHref(channel)
  const qrMediaUrl = qrImage(channel.qrMediaUrl)
  if (!value && !href && !qrMediaUrl) return []
  return [{ id, label, value, href, qrMediaUrl }]
}

// 只把本地图片或 Next Image 允许的公开素材传给图片组件。
function qrImage(src: string | null) {
  if (!src) return null
  if (/^\/[^/\\]/.test(src)) return src
  const image = URL.parse(src)
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL
  if (!base || !image || image.protocol !== 'https:') return null
  return image.origin === URL.parse(base)?.origin && image.pathname.startsWith('/storage/v1/object/public/')
    ? image.href
    : null
}

function Channel({ channel }: { channel: ReturnType<typeof publicContact>[number] }) {
  const { label, value, href, qrMediaUrl } = channel
  const external = href?.startsWith('http')
  return (
    <li>
      {href ? (
        <a
          className={styles.line}
          href={href}
          target={external ? '_blank' : undefined}
          rel={external ? 'noreferrer' : undefined}
        >
          <span>{label}</span>
          <span className={styles.value}>{value || href}</span>
          <ArrowUpRight strokeWidth={1.6} aria-hidden />
        </a>
      ) : value ? (
        <CopyContact label={label} value={value} />
      ) : null}
      {qrMediaUrl && (
        <details className={styles.code}>
          <summary>查看{label}二维码</summary>
          <Image
            src={qrMediaUrl}
            width={224}
            height={224}
            draggable={false}
            alt={label + '二维码'}
          />
        </details>
      )}
    </li>
  )
}

export default async function ContactPage() {
  const [channels, about] = await Promise.all([listContactChannels(), getAboutProfile()])
  const contact = channels.flatMap(publicContact)

  return (
    <>
      <div className={styles.contact}>
        <div>
          <h1>
            一起做点
            <br />
            值得记住的东西。
          </h1>
          <p>有故事想拍，或有合适的岗位，欢迎联系我。</p>
        </div>
        {contact.length ? (
          <ul className={styles.channels}>
            {contact.map((channel) => <Channel key={channel.id} channel={channel} />)}
          </ul>
        ) : (
          <p>暂无公开的联系方式。</p>
        )}
      </div>
      <div className={styles.landscape}>
        <Image
          src="/portfolio/lake.webp"
          alt=""
          fill
          sizes="(max-width: 1516px) 94vw, 1430px"
          draggable={false}
          loading="eager"
        />
      </div>
      <div className={styles.caption}>
        <span>{about.location}</span>
        <Link href="/">返回首页 <ArrowRight size={18} strokeWidth={1.6} aria-hidden /></Link>
      </div>
    </>
  )
}
