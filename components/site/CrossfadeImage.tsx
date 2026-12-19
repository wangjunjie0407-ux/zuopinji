'use client'

import Image from 'next/image'
import { useState } from 'react'

type Props = {
  src: string
  alt: string
  sizes: string
  fetchPriority?: 'high' | 'auto'
}

export function CrossfadeImage({ src, alt, sizes, fetchPriority }: Props) {
  const [base, setBase] = useState(src)

  // 新图解码完成前保留原图。连续切换时只保留底图与最后一次请求的图。
  function reveal(image: HTMLImageElement) {
    if (!image.animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setBase(src)
      return
    }
    const fade = image.animate({ opacity: [0, 1] }, {
      duration: 400, easing: 'ease-in-out', fill: 'forwards',
    })
    fade.onfinish = () => {
      if (image.isConnected) setBase(src)
    }
  }

  return (src === base ? [base] : [base, src]).map((url) => (
    <Image
      key={url}
      alt={url === src ? alt : ''}
      src={url}
      fill
      loading="eager"
      fetchPriority={fetchPriority}
      sizes={sizes}
      className={url === base ? 'object-cover' : 'object-cover opacity-0'}
      draggable={false}
      onLoad={url === base ? undefined : (event) => reveal(event.currentTarget)}
      onError={url === base ? undefined : () => setBase(src)}
    />
  ))
}
