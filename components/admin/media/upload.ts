/**
 * 浏览器端的直传工具。
 *
 * 全部依赖 DOM API，因此只能在客户端组件里引用。
 * 上传走 XMLHttpRequest 而非 fetch：fetch 无法提供上传进度。
 */

export function uploadWithProgress(
  signedUrl: string,
  blob: Blob,
  contentType: string,
  onProgress: (percent: number) => void,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('PUT', signedUrl)
    xhr.setRequestHeader('content-type', contentType)
    xhr.setRequestHeader('x-upsert', 'true')

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        onProgress(Math.round((event.loaded / event.total) * 100))
      }
    }
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve()
        return
      }
      // Storage 可能把 413 包在 HTTP 400 的 JSON 错误内。
      if (xhr.status === 413 || /EntityTooLarge|Payload too large|"statusCode"\s*:\s*"?413\b/i.test(xhr.responseText)) {
        reject(new Error('云存储拒收了这个过大的文件。请降低码率或缩小文件后再上传。'))
        return
      }
      reject(new Error(`上传失败（HTTP ${xhr.status}）：${xhr.responseText.slice(0, 160)}`))
    }
    xhr.onerror = () => reject(new Error('网络中断，上传失败'))
    xhr.onabort = () => reject(new Error('上传已取消'))
    xhr.send(blob)
  })
}

export async function readImageSize(
  file: File,
): Promise<{ width: number; height: number } | null> {
  try {
    const bitmap = await createImageBitmap(file)
    const size = { width: bitmap.width, height: bitmap.height }
    bitmap.close()
    return size
  } catch {
    return null
  }
}

export type VideoMeta = {
  width: number
  height: number
  durationMs: number
  poster: Blob | null
}

/**
 * 读取视频尺寸、时长，并抽出封面帧。
 *
 * 封面帧是刻意的：前台用 <video poster> 才不会出现黑屏和空白加载。
 * 抽帧在浏览器本地完成，不占用服务端资源。
 */
export async function readVideoMeta(file: File): Promise<VideoMeta> {
  return new Promise((resolve) => {
    const video = document.createElement('video')
    video.preload = 'metadata'
    video.muted = true
    video.playsInline = true

    const objectUrl = URL.createObjectURL(file)
    let settled = false

    const finish = (meta: VideoMeta) => {
      if (settled) return
      settled = true
      URL.revokeObjectURL(objectUrl)
      resolve(meta)
    }

    video.onloadedmetadata = () => {
      // 取 0.1 秒处，避开片头可能存在的全黑帧
      const target = Math.min(0.1, (video.duration || 1) / 10)
      try {
        video.currentTime = target
      } catch {
        finish({ width: video.videoWidth, height: video.videoHeight, durationMs: Math.round((video.duration || 0) * 1000), poster: null })
      }
    }

    video.onseeked = () => {
      const width = video.videoWidth
      const height = video.videoHeight
      const durationMs = Math.round((video.duration || 0) * 1000)
      if (!width || !height) {
        finish({ width, height, durationMs, poster: null })
        return
      }
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const context = canvas.getContext('2d')
      if (!context) {
        finish({ width, height, durationMs, poster: null })
        return
      }
      context.drawImage(video, 0, 0, width, height)
      canvas.toBlob(
        (blob) => finish({ width, height, durationMs, poster: blob }),
        'image/jpeg',
        0.85,
      )
    }

    video.onerror = () =>
      finish({ width: 0, height: 0, durationMs: 0, poster: null })

    video.src = objectUrl
  })
}
