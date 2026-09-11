import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

function collectFiles(dir: string): string[] {
  if (!existsSync(dir)) return []
  return readdirSync(dir).flatMap((entry) => {
    const full = join(dir, entry)
    return statSync(full).isDirectory() ? collectFiles(full) : [full]
  })
}

describe('构建产物安全', () => {
  it('客户端静态产物中不得出现服务端密钥名', () => {
    const files = collectFiles(join(process.cwd(), '.next', 'static'))
    const hits = files.filter((file) => {
      const content = readFileSync(file, 'utf8')
      return (
        content.includes('SUPABASE_SERVICE_ROLE_KEY') ||
        content.includes('ADMIN_SESSION_SECRET') ||
        content.includes('ADMIN_PASSWORD')
      )
    })
    expect(hits).toEqual([])
  })
})