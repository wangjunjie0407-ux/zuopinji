// @vitest-environment node
import { SignJWT } from 'jose'
import { beforeAll, describe, expect, it } from 'vitest'
import { LOCKOUT_THRESHOLD, LOCKOUT_WINDOW_MS, lockoutStatus } from '@/lib/auth/lockout'
import { hashPassword, verifyPassword } from '@/lib/auth/password'
import {
  SESSION_TTL_SECONDS,
  signSession,
  verifySessionToken,
} from '@/lib/auth/session'

const SECRET = 'test-secret-0123456789abcdefghijklmnopqrstuvwxyz'

beforeAll(() => {
  process.env.ADMIN_SESSION_SECRET = SECRET
})

const signWith = (payload: Record<string, unknown>, subject: string, secret: string) =>
  new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(subject)
    .setIssuedAt()
    .setExpirationTime('1h')
    .sign(new TextEncoder().encode(secret))

describe('密码哈希', () => {
  it('确实使用 argon2id 算法', async () => {
    const hashed = await hashPassword('correct horse battery staple')
    expect(hashed.startsWith('$argon2id$')).toBe(true)
  })

  it('正确密码通过校验，错误密码被拒绝', async () => {
    const hashed = await hashPassword('s3cret-password')
    expect(await verifyPassword(hashed, 's3cret-password')).toBe(true)
    expect(await verifyPassword(hashed, 's3cret-passwore')).toBe(false)
    expect(await verifyPassword(hashed, '')).toBe(false)
  })

  it('同一密码两次哈希结果不同，说明加了盐', async () => {
    const a = await hashPassword('same-password')
    const b = await hashPassword('same-password')
    expect(a).not.toBe(b)
  })

  it('哈希损坏时返回 false 而不是抛错', async () => {
    expect(await verifyPassword('not-a-hash', 'whatever')).toBe(false)
    expect(await verifyPassword('', 'whatever')).toBe(false)
  })
})

describe('会话令牌', () => {
  it('签发后可以校验通过，并带回会话版本', async () => {
    const token = await signSession(3)
    expect(await verifySessionToken(token)).toEqual({ sessionVersion: 3 })
  })

  it('被篡改的签名被拒绝', async () => {
    const token = await signSession(1)
    const [header, payload, signature] = token.split('.')

    // 改签名的第一个字符。签名是 HMAC-SHA256（32 字节）的 base64url，
    // 共 43 个字符：最后一个字符里有 2 个「未被使用的填充位」，
    // 改它有时会解出完全相同的字节，令牌依然有效 —— 那样测不出问题，
    // 之前的写法就是因此偶发失败的。第一个字符的 6 位全都有意义。
    const tamperedSignature = (signature[0] === 'A' ? 'B' : 'A') + signature.slice(1)
    expect(await verifySessionToken(`${header}.${payload}.${tamperedSignature}`)).toBeNull()
  })

  it('载荷被改写但签名未变的令牌被拒绝', async () => {
    const token = await signSession(1)
    const [header, payload, signature] = token.split('.')

    // 签名必须覆盖载荷：改动会话版本号而沿用原签名，一定要被拒。
    const claims = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'))
    claims.sv = 99
    const rewritten = Buffer.from(JSON.stringify(claims)).toString('base64url')
    expect(await verifySessionToken(`${header}.${rewritten}.${signature}`)).toBeNull()
  })

  it('过期令牌被拒绝', async () => {
    const past = Math.floor(Date.now() / 1000) - 7200
    const expired = await new SignJWT({ sv: 1 })
      .setProtectedHeader({ alg: 'HS256' })
      .setSubject('admin')
      .setIssuedAt(past)
      .setExpirationTime(past + 60)
      .sign(new TextEncoder().encode(SECRET))
    expect(await verifySessionToken(expired)).toBeNull()
  })

  it('非 admin 主体的令牌被拒绝', async () => {
    const token = await signWith({ sv: 1 }, 'user', SECRET)
    expect(await verifySessionToken(token)).toBeNull()
  })

  it('缺少会话版本的令牌被拒绝', async () => {
    const token = await signWith({}, 'admin', SECRET)
    expect(await verifySessionToken(token)).toBeNull()
  })

  it('会话版本非整数的令牌被拒绝', async () => {
    const token = await signWith({ sv: '1' }, 'admin', SECRET)
    expect(await verifySessionToken(token)).toBeNull()
  })

  it('用错误密钥签发的令牌被拒绝', async () => {
    const token = await signWith({ sv: 1 }, 'admin', 'a-completely-different-secret-value-32+')
    expect(await verifySessionToken(token)).toBeNull()
  })

  it('会话有效期为 7 天', () => {
    expect(SESSION_TTL_SECONDS).toBe(604800)
  })
})

describe('登录冷却', () => {
  const now = 1_700_000_000_000

  it('失败次数少于阈值时不锁定', () => {
    const status = lockoutStatus([now - 1000, now - 2000], now)
    expect(status.locked).toBe(false)
    expect(status.failures).toBe(2)
    expect(status.retryAfterMs).toBe(0)
  })

  it('达到阈值时锁定，并给出剩余等待时间', () => {
    const failedAt = Array.from({ length: LOCKOUT_THRESHOLD }, (_, i) => now - i * 1000)
    const status = lockoutStatus(failedAt, now)
    expect(status.locked).toBe(true)
    expect(status.failures).toBe(LOCKOUT_THRESHOLD)
    expect(status.retryAfterMs).toBe(LOCKOUT_WINDOW_MS - 4000)
  })

  it('窗口之外的旧失败记录被忽略', () => {
    const stale = Array.from(
      { length: 10 },
      (_, i) => now - LOCKOUT_WINDOW_MS - 1000 - i,
    )
    expect(lockoutStatus(stale, now).locked).toBe(false)
  })

  it('窗口滑动后自动解锁', () => {
    const failedAt = Array.from({ length: LOCKOUT_THRESHOLD }, () => now)
    expect(lockoutStatus(failedAt, now).locked).toBe(true)
    expect(lockoutStatus(failedAt, now + LOCKOUT_WINDOW_MS + 1).locked).toBe(false)
  })

  it('忽略未来时间戳，防止时钟漂移导致永久锁定', () => {
    const future = Array.from({ length: LOCKOUT_THRESHOLD }, () => now + 60_000)
    expect(lockoutStatus(future, now).locked).toBe(false)
  })
})