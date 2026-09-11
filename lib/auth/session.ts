import { SignJWT, jwtVerify } from 'jose'

/**
 * 管理员会话（JWT）。
 *
 * 本文件刻意【不加】server-only：middleware 也要用它，而 middleware 运行在
 * 独立的运行时里。这里只做签名与校验，不碰数据库，因此可以安全地被两边共用。
 * 真正的数据级守卫在 lib/auth/guard.ts。
 */

export const SESSION_COOKIE = 'portfolio_admin_session'
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7 // 7 天

export type AdminSession = {
  sessionVersion: number
}

function getSecretKey(): Uint8Array {
  const secret = process.env.ADMIN_SESSION_SECRET
  if (!secret || secret.length < 32) {
    throw new Error('缺少 ADMIN_SESSION_SECRET（需要 32 字符以上）')
  }
  return new TextEncoder().encode(secret)
}

export async function signSession(sessionVersion: number): Promise<string> {
  return new SignJWT({ sv: sessionVersion })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject('admin')
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL_SECONDS}s`)
    .sign(getSecretKey())
}

export async function verifySessionToken(token: string): Promise<AdminSession | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey())
    if (payload.sub !== 'admin') return null

    const sessionVersion = payload.sv
    if (
      typeof sessionVersion !== 'number' ||
      !Number.isInteger(sessionVersion) ||
      sessionVersion < 1
    ) {
      return null
    }

    return { sessionVersion }
  } catch {
    // 签名错误、过期、结构异常一律按未登录处理
    return null
  }
}