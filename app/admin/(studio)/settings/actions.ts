'use server'

import { cookies } from 'next/headers'
import { requireAdmin } from '@/lib/auth/guard'
import { hashPassword, verifyPassword } from '@/lib/auth/password'
import { SESSION_COOKIE, SESSION_TTL_SECONDS, signSession } from '@/lib/auth/session'
import { getAdminClient } from '@/lib/supabase/admin'

export type ChangePasswordState = {
  error: string | null
  success: boolean
}

export const INITIAL_CHANGE_PASSWORD_STATE: ChangePasswordState = {
  error: null,
  success: false,
}

export async function changePasswordAction(
  _prevState: ChangePasswordState,
  formData: FormData,
): Promise<ChangePasswordState> {
  try {
    await requireAdmin()
  } catch {
    return { error: '会话已失效，请重新登录', success: false }
  }

  const currentPassword = String(formData.get('currentPassword') ?? '')
  const newPassword = String(formData.get('newPassword') ?? '')
  const confirmPassword = String(formData.get('confirmPassword') ?? '')

  if (newPassword.length < 8) {
    return { error: '新密码至少 8 位', success: false }
  }
  if (newPassword !== confirmPassword) {
    return { error: '两次输入的新密码不一致', success: false }
  }
  if (newPassword === currentPassword) {
    return { error: '新密码不能与当前密码相同', success: false }
  }

  const supabase = getAdminClient()
  const { data, error } = await supabase
    .from('admin_credentials')
    .select('password_hash, session_version')
    .eq('id', 1)
    .maybeSingle()

  if (error || !data) {
    return { error: '无法读取管理员凭据', success: false }
  }

  if (!(await verifyPassword(data.password_hash, currentPassword))) {
    return { error: '当前密码不正确', success: false }
  }

  const passwordHash = await hashPassword(newPassword)
  // 版本 +1：所有已签发的旧会话立即失效
  const sessionVersion = data.session_version + 1

  const { error: updateError } = await supabase
    .from('admin_credentials')
    .update({ password_hash: passwordHash, session_version: sessionVersion })
    .eq('id', 1)

  if (updateError) {
    return { error: '保存失败：' + updateError.message, success: false }
  }

  // 给当前浏览器补发新版本，避免改完密码把自己踢下线
  const token = await signSession(sessionVersion)
  const cookieStore = await cookies()
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_TTL_SECONDS,
  })

  return { error: null, success: true }
}