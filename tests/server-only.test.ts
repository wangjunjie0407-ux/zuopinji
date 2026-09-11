import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const src = readFileSync(
  join(process.cwd(), 'lib', 'supabase', 'admin.ts'),
  'utf8',
)

describe('Supabase 服务端客户端', () => {
  it('必须声明 server-only，防止被打进客户端包', () => {
    expect(src).toContain("import 'server-only'")
  })

  it('必须从服务端环境变量读取密钥', () => {
    expect(src).toContain('SUPABASE_SERVICE_ROLE_KEY')
    expect(src).not.toContain('NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY')
  })
})