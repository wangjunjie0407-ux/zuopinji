'use client'

import { useActionState } from 'react'
import { changePasswordAction } from './actions'
import { INITIAL_CHANGE_PASSWORD_STATE } from './state'

const inputClass =
  'mt-3 w-full border border-line bg-surface px-4 py-3 text-body text-ink outline-none focus:border-ink'

export function ChangePasswordForm() {
  const [state, formAction, pending] = useActionState(
    changePasswordAction,
    INITIAL_CHANGE_PASSWORD_STATE,
  )

  return (
    <form action={formAction} className="mt-10 max-w-md">
      <label htmlFor="currentPassword" className="block text-meta font-mono uppercase tracking-[0.2em] text-muted-foreground">
        当前密码
      </label>
      <input id="currentPassword" name="currentPassword" type="password" autoComplete="current-password" required className={inputClass} />

      <label htmlFor="newPassword" className="mt-8 block text-meta font-mono uppercase tracking-[0.2em] text-muted-foreground">
        新密码（至少 8 位）
      </label>
      <input id="newPassword" name="newPassword" type="password" autoComplete="new-password" required minLength={8} className={inputClass} />

      <label htmlFor="confirmPassword" className="mt-8 block text-meta font-mono uppercase tracking-[0.2em] text-muted-foreground">
        确认新密码
      </label>
      <input id="confirmPassword" name="confirmPassword" type="password" autoComplete="new-password" required minLength={8} className={inputClass} />

      {state.error ? (
        <p role="alert" className="mt-6 text-body text-red-400">
          {state.error}
        </p>
      ) : null}
      {state.success ? (
        <p role="status" className="mt-6 text-body text-ink">
          密码已更新。其他设备上的登录已全部失效。
        </p>
      ) : null}

      <button
        type="submit"
        disabled={pending}
        className="mt-10 border border-ink px-6 py-3 text-meta font-mono uppercase tracking-[0.2em] text-ink transition-colors duration-200 hover:bg-ink hover:text-bg disabled:opacity-50"
      >
        {pending ? '保存中…' : '修改密码'}
      </button>
    </form>
  )
}