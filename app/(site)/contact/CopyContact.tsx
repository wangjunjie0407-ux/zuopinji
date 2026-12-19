'use client'

import { Check, Copy } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import styles from './contact.module.css'

export function CopyContact({ label, value }: { label: string; value: string }) {
  const [status, setStatus] = useState<'idle' | 'copied' | 'manual'>('idle')
  const text = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    if (status === 'idle') return
    const timer = setTimeout(() => setStatus('idle'), 3200)
    return () => clearTimeout(timer)
  }, [status])

  async function copy() {
    try {
      await navigator.clipboard.writeText(value)
      setStatus('copied')
    } catch {
      if (text.current) window.getSelection()?.selectAllChildren(text.current)
      setStatus('manual')
    }
  }

  return (
    <>
      <button type="button" className={styles.line} onClick={copy} aria-label={'复制' + label + ' ' + value}>
        <span>{label}</span>
        <span ref={text} className={styles.value}>{value}</span>
        {status === 'copied' ? <Check aria-hidden /> : <Copy strokeWidth={1.6} aria-hidden />}
      </button>
      <span role="status" className={styles.status}>
        {status === 'copied' && label + '已复制'}
        {status === 'manual' && '请手动复制' + label}
      </span>
    </>
  )
}
