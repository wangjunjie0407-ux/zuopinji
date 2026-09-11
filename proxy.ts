import { NextResponse, type NextRequest } from 'next/server'
import { SESSION_COOKIE, verifySessionToken } from '@/lib/auth/session'

/**
 * 页面级守卫（Next 16 起，原 middleware 文件约定已改名为 proxy）。
 *
 *
 * 这里只做两件事：有没有会话 cookie、签名是否有效。它很快，但**不是安全边界**——
 * Server Action 可以被直接调用而绕过 middleware，所以每个写操作还要在
 * lib/auth/guard.ts 里再校验一次，并比对数据库中的会话版本。
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  // 登录页本身放行，否则会无限重定向
  if (pathname === '/admin/login') {
    return NextResponse.next()
  }

  const token = request.cookies.get(SESSION_COOKIE)?.value
  const session = token ? await verifySessionToken(token) : null
  if (session) {
    return NextResponse.next()
  }

  const loginUrl = request.nextUrl.clone()
  loginUrl.pathname = '/admin/login'
  loginUrl.search = ''
  if (pathname !== '/admin') {
    loginUrl.searchParams.set('next', pathname)
  }
  return NextResponse.redirect(loginUrl)
}

export const config = {
  matcher: ['/admin/:path*'],
}