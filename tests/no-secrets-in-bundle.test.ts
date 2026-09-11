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

const SECRET_NAMES = [
  'SUPABASE_SERVICE_ROLE_KEY',
  'ADMIN_SESSION_SECRET',
  'ADMIN_PASSWORD',
]

describe('构建产物安全', () => {
  it('客户端静态产物中不得出现服务端密钥名', () => {
    const files = collectFiles(join(process.cwd(), '.next', 'static'))
    const hits = files.filter((file) => {
      const content = readFileSync(file, 'utf8')
      return SECRET_NAMES.some((name) => content.includes(name))
    })
    expect(hits).toEqual([])
  })

  it('客户端静态产物中不得出现 .env.local 里的真实密钥值', () => {
    const envPath = join(process.cwd(), '.env.local')
    if (!existsSync(envPath)) return // 没有本地配置时跳过（例如 CI）

    const secrets = readFileSync(envPath, 'utf8')
      .split(/\r?\n/)
      .map((line) => line.match(/^([A-Z0-9_]+)=(.*)$/))
      .filter((m): m is RegExpMatchArray => m !== null)
      .filter(([, key, value]) => !key.startsWith('NEXT_PUBLIC_') && value.length >= 16)
      .map(([, , value]) => value)

    expect(secrets.length).toBeGreaterThan(0)

    const files = collectFiles(join(process.cwd(), '.next', 'static'))
    const hits: string[] = []
    for (const file of files) {
      const content = readFileSync(file, 'utf8')
      for (const secret of secrets) {
        if (content.includes(secret)) hits.push(file)
      }
    }
    expect(hits).toEqual([])
  })
})