'use client'

import { useActionState } from 'react'
import { loginAction } from './actions'
import { INITIAL_LOGIN_STATE } from './state'

export function LoginForm({ next }: { next: string }) {
  const [state, formAction, pending] = useActionState(loginAction, INITIAL_LOGIN_STATE)

  return (
    <form action={formAction} className="w-full max-w-sm">
      <input type="hidden" name="next" value={next} />

      <label
        htmlFor="password"
        className="block text-meta font-mono uppercase tracking-[0.2em] text-muted-foreground"
      >
        管理密码
      </label>

      <input
        id="password"
        name="password"
        type="password"
        autoComplete="current-password"
        autoFocus
        required
        className="mt-4 w-full border border-line bg-surface px-4 py-3 text-body text-ink outline-none focus:border-ink"
      />

      {state.error ? (
        <p role="alert" className="mt-4 text-body text-red-400">
          {state.error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={pending}
        className="mt-8 w-full border border-ink px-4 py-3 text-meta font-mono uppercase tracking-[0.2em] text-ink transition-colors duration-200 hover:bg-ink hover:text-bg disabled:opacity-50"
      >
        {pending ? '验证中…' : '进入后台'}
      </button>
    </form>
  )
}