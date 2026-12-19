/**
 * 已发布影片的横版剧照。用原始视频、自动封面这对素材标识匹配，
 * 这样换片、换封面或设置独立海报时都能立即回到后台选用的素材。
 */
const sets = [
  {
    video: '07161d55-fd1e-4612-b159-e756ee585956.mp4',
    poster: 'b320d42f-851b-4b96-bc95-0ab2437eaa5f.jpg',
    frames: ['dragon', 'dragon-close', 'council'],
  },
  {
    video: 'c185b82d-a441-4a7f-b8bc-0027b234d740.mp4',
    poster: 'e8b10d94-b321-4628-98da-74a3418da0bd.jpg',
    frames: ['sunset', 'snake', 'cage'],
  },
  {
    video: '9e6a267c-a1b1-4a0c-b092-5a7a6d1681d1.mp4',
    poster: '9c31e8f5-f258-421f-8644-0e7298b2bc33.jpg',
    frames: ['confrontation'],
  },
  {
    video: '54884622-234b-4cf5-ac6d-66b0fd98ac31.mp4',
    poster: '34438559-13d1-49ab-8428-46ac65df538f.jpg',
    frames: ['portrait'],
  },
]

export function getProjectStills(
  video: string | null, cover: string | null, poster: string | null,
): string[] {
  if (!video || !cover || cover !== poster) return []
  const match = sets.find((s) => video.endsWith('/' + s.video) && cover.endsWith('/' + s.poster))
  return match ? match.frames.map((frame) => `/portfolio/stills/${frame}.jpg`) : []
}
