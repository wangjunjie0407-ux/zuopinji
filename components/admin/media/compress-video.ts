import {
  ALL_FORMATS, BlobSource, BufferTarget, Conversion, Input, Mp4OutputFormat, Output, Quality,
} from 'mediabunny'
import { DEFAULT_MAX_VIDEO_BYTES } from '@/lib/media/constants'

// 首次预留 15% 给码率波动与 MP4 封装，按时长留足音轨预算，再选择视频尺寸。
export function videoProfile(width: number, height: number, duration: number, audioRate: number, budget = 0.85) {
  if (![width, height, duration].every((n) => Number.isFinite(n) && n > 0)) {
    throw new Error('无法读取原片尺寸或时长')
  }
  const rate = Math.floor(DEFAULT_MAX_VIDEO_BYTES * 8 * budget / duration - audioRate)
  if (!Number.isFinite(rate) || rate < 250_000) throw new Error('视频太长，无法在上传限制内保证播放质量')
  const longEdge = rate >= 3_500_000 ? 1920 : rate >= 1_500_000 ? 1280 : rate >= 750_000 ? 960 : 640
  const scale = Math.min(1, longEdge / Math.max(width, height))
  const even = (n: number) => Math.max(2, Math.round(n * scale / 2) * 2)
  return { width: even(width), height: even(height), bitrate: Math.min(rate, 6_000_000) }
}

export async function compressVideo(file: File, report: (percent: number) => void): Promise<File> {
  const input = new Input({ formats: ALL_FORMATS, source: new BlobSource(file) })
  try {
    const video = await input.getPrimaryVideoTrack()
    if (!video) throw new Error('缺少视频轨道')
    const audio = await input.getPrimaryAudioTrack()
    const width = await video.getDisplayWidth()
    const height = await video.getDisplayHeight()
    const duration = await input.computeDuration()
    // 已编码的 AAC 音轨尽量原样保留，兼容没有 AAC 编码器的浏览器。
    const copyAac = audio && await audio.getCodec() === 'aac'
    const audioRate = copyAac ? (await audio.getAverageBitrate() ?? 256_000) : audio ? 128_000 : 0

    // 不同设备的视频编码器可能超出目标码率。若实际文件仍过大，只再压缩一次。
    for (const budget of [0.85, 0.6]) {
      const profile = videoProfile(width, height, duration, audioRate, budget)
      const target = new BufferTarget()
      const output = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target })
      const conversion = await Conversion.init({
        input, output, tracks: 'primary', tags: {}, showWarnings: false,
        video: {
          codec: 'avc', forceTranscode: true, allowTransformationMetadata: false,
          width: profile.width, height: profile.height, fit: 'contain',
          quality: new Quality({ bitrate: profile.bitrate }),
        },
        audio: copyAac ? { codec: 'aac' } : { codec: 'aac', quality: new Quality({ bitrate: 128_000 }) },
      })
      // 转码器允许丢弃不支持的轨道。这里禁止将有声原片静默降级为无声视频。
      if (!conversion.isValid || conversion.discardedTracks.length > 0) {
        throw new Error('设备无法完整处理音视频轨道')
      }
      let last = -1
      conversion.onProgress = (fraction) => {
        const percent = Math.floor(fraction * 100)
        if (percent !== last) report(percent)
        last = percent
      }
      await conversion.execute()
      if (target.buffer?.byteLength && target.buffer.byteLength <= DEFAULT_MAX_VIDEO_BYTES) {
        const name = file.name.replace(/\.[^.]+$/, '') + '-web.mp4'
        return new File([target.buffer], name, { type: 'video/mp4' })
      }
    }
    throw new Error('压缩后的文件仍然过大')
  } finally {
    input.dispose()
  }
}
