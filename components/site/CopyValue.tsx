'use client'

import { useEffect, useState } from 'react'

/**
 * 点击复制。用于微信号这类没有通用链接协议的联系方式：
 * 访客不用手动长按选中，点一下就进剪贴板。
 *
 * 复制结果通过 aria-live 播报，读屏用户也能知道是否成功。
 */
function legacyCopy(text: string): boolean {
  const textarea = document.createElement('textarea')
  textarea.value = text
  textarea.setAttribute('readonly', '')
  textarea.style.position = 'fixed'
  textarea.style.opacity = '0'
  document.body.appendChild(textarea)
  textarea.select()
  try {
    return document.execCommand('copy')
  } catch {
    return false
  } finally {
    textarea.remove()
  }
}

export function CopyValue({ value, label }: { value: string; label: string }) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle')

  useEffect(() => {
    if (state === 'idle') return
    const timer = setTimeout(() => setState('idle'), 2000)
    return () => clearTimeout(timer)
  }, [state])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value)
      setState('copied')
    } catch {
      // 微信内置浏览器、非 HTTPS 等环境下 Clipboard API 不可用，退回旧式复制
      setState(legacyCopy(value) ? 'copied' : 'failed')
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      aria-label={`复制${label}：${value}`}
      className="group mt-4 flex w-full cursor-pointer items-baseline justify-between gap-4 text-left"
    >
      <span className="break-all font-display text-[clamp(18px,1.6vw,24px)] text-ink transition-colors duration-200 group-hover:text-brand">
        {value}
      </span>
      <span
        aria-live="polite"
        className="shrink-0 text-meta font-mono uppercase tracking-[0.2em] text-muted-foreground transition-colors duration-200 group-hover:text-ink"
      >
        {state === 'copied' ? '已复制' : state === 'failed' ? '请手动复制' : '复制'}
      </span>
    </button>
  )
}
