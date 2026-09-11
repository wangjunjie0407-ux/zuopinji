'use client'

import { useActionState } from 'react'
import { loginAction } from './actions'
import { INITIAL_LOGIN_STATE } from './state'

export function LoginForm({ next }: { next: string }) {
  const [state, formAction, pending] = useActionState(loginAction, INITIAL_LOGIN_STATE)

  return (
    <form action={formAction} className="w-full">
      <input type="hidden" name="next" value={next} />

      <label
        htmlFor="password"
        className="block text-meta font-mono uppercase tracking-[0.3em] text-muted-foreground"
      >
        管理密码
      </label>

      {/* 只要下划线，不要方框：编辑式排版里输入框不需要边框 */}
      <input
        id="password"
        name="password"
        type="password"
        autoComplete="current-password"
        autoFocus
        required
        className="mt-5 w-full border-0 border-b border-line bg-transparent pb-4 font-display text-[30px] leading-none tracking-[0.25em] text-ink outline-none transition-colors duration-200 focus:border-ink"
      />

      {state.error ? (
        <p role="alert" className="mt-5 text-body text-destructive">
          {state.error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={pending}
        className="mt-12 w-full cursor-pointer bg-ink px-6 py-5 text-meta font-mono uppercase tracking-[0.3em] text-bg transition-colors duration-200 hover:bg-brand disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending ? '验证中…' : '进入后台'}
      </button>
    </form>
  )
}