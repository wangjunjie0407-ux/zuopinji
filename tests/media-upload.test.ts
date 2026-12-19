import { afterEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_MAX_VIDEO_BYTES, maxBytesFor } from '@/lib/media/constants'
import { getAdminClient } from '@/lib/supabase/admin'
import * as actions from '@/server/actions/media'
import * as compression from '@/components/admin/media/compress-video'
import * as transport from '@/components/admin/media/upload'
import { uploadMediaFile } from '@/components/admin/media/upload-one'

vi.mock('@/lib/auth/guard', () => ({ requireAdmin: vi.fn() }))
vi.mock('@/lib/supabase/admin', () => ({ getAdminClient: vi.fn() }))

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

function video(size: number) {
  const file = new File([], 'EP06.mp4', { type: 'video/mp4' })
  return Object.defineProperty(file, 'size', { value: size }) as File
}

describe('媒体上传体积限制', () => {
  it('服务端拒绝超限视频，未向存储请求签名，原有图片和文档阈值不变', async () => {
    const result = await actions.createUploadTicket({
      fileName: 'EP06.mp4', mimeType: 'video/mp4', sizeBytes: 50_000_001,
    })
    expect(result).toEqual({ ok: false, error: expect.stringContaining('50MB') })
    expect(getAdminClient).not.toHaveBeenCalled()
    expect(maxBytesFor('image')).toBe(20 * 1024 * 1024)
    expect(maxBytesFor('pdf')).toBe(20 * 1024 * 1024)
  })

  it('按时长与音频码率分配视频预算，竖屏保持方向和比例', () => {
    const profile = compression.videoProfile(1080, 1920, 160, 192_000.5)
    expect(profile).toMatchObject({ width: 720, height: 1280 })
    expect(Number.isInteger(profile.bitrate)).toBe(true)
    expect((profile.bitrate + 192_000.5) * 160 / 8).toBeLessThan(DEFAULT_MAX_VIDEO_BYTES)
    expect(compression.videoProfile(640, 360, 75, 0)).toMatchObject({ width: 640, height: 360 })
    expect(() => compression.videoProfile(1920, 1080, Infinity, 0)).toThrow()
  })

  it.each([50_000_000, 75_000_000])('仅超限时压缩，签名、上传与登记同一版本（%i 字节）', async (size) => {
    const source = video(size)
    const web = new File(['data'], 'EP06-web.mp4', { type: 'video/mp4' })
    const expected = size > DEFAULT_MAX_VIDEO_BYTES ? web : source
    const compress = vi.spyOn(compression, 'compressVideo').mockResolvedValue(web)
    const meta = vi.spyOn(transport, 'readVideoMeta').mockResolvedValue({
      width: 720, height: 1280, durationMs: 75000, poster: null,
    })
    const ticket = vi.spyOn(actions, 'createUploadTicket').mockResolvedValue({
      ok: true, kind: 'video', storagePath: 'library/a.mp4', publicUrl: '/a.mp4',
      signedUrl: '/upload', token: 'local',
    })
    const put = vi.spyOn(transport, 'uploadWithProgress').mockResolvedValue()
    const register = vi.spyOn(actions, 'registerMedia').mockResolvedValue({
      ok: true, item: {
        id: 'a', kind: 'video', storagePath: 'library/a.mp4', publicUrl: '/a.mp4',
        mimeType: 'video/mp4', fileName: expected.name, sizeBytes: expected.size,
        width: 720, height: 1280, durationMs: 75000, posterUrl: null, alt: null, createdAt: '',
      },
    })
    await uploadMediaFile(source)
    expect(compress).toHaveBeenCalledTimes(expected === source ? 0 : 1)
    expect(meta.mock.calls[0][0]).toBe(expected)
    expect(put.mock.calls[0][1]).toBe(expected)
    for (const action of [ticket, register]) {
      expect(action.mock.calls[0][0]).toMatchObject({ fileName: expected.name, sizeBytes: expected.size })
    }
  })

  it('压缩失败时不申请上传凭证，给出手动导出建议', async () => {
    vi.spyOn(compression, 'compressVideo').mockRejectedValue(new Error('unsupported codec'))
    const ticket = vi.spyOn(actions, 'createUploadTicket')
    await expect(uploadMediaFile(video(80_000_000))).rejects.toThrow(/50 MB.*H.264/)
    expect(ticket).not.toHaveBeenCalled()
  })

  it.each([
    [413, 'Request too large'],
    [400, '{"statusCode":"413","error":"Payload too large","code":"EntityTooLarge"}'],
    [400, '{"statusCode":413}'],
  ])('识别直传失败 HTTP %i，将存储错误转为可操作的提示', async (status, responseText) => {
    vi.stubGlobal('XMLHttpRequest', class {
      upload = {}
      status = status
      responseText = responseText
      onload!: () => void
      open() {}
      setRequestHeader() {}
      send() { this.onload() }
    })
    const upload = transport.uploadWithProgress('/local', video(10), 'video/mp4', vi.fn())
    await expect(upload).rejects.toThrow(/云存储.*缩小文件/)
  })
})
