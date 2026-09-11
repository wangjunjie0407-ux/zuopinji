// @vitest-environment node
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * 回归防护：'use server' 文件只允许导出 async 函数。
 *
 * 起因：登录页面曾在运行时崩溃，报错
 *   A "use server" file can only export async functions, found object.
 * 原因是 actions.ts 里顺手导出了一个普通的常量对象。
 * 这个错误在构建时不会暴露，只有真正渲染页面时才炸——所以必须由测试兜住。
 */

const ROOT = process.cwd()
const SCAN_DIRS = ['app', 'lib']

function collectFiles(dir: string): string[] {
  const full = join(ROOT, dir)
  let entries: string[]
  try {
    entries = readdirSync(full)
  } catch {
    return []
  }
  return entries.flatMap((entry) => {
    const path = join(full, entry)
    if (statSync(path).isDirectory()) return collectFiles(join(dir, entry))
    return /\.(ts|tsx)$/.test(entry) ? [path] : []
  })
}

function hasUseServerDirective(source: string): boolean {
  const head = source.split(/\r?\n/).slice(0, 5).join('\n')
  return /^\s*['"]use server['"]\s*;?\s*$/m.test(head)
}

const serverFiles = SCAN_DIRS.flatMap(collectFiles).filter((file) =>
  hasUseServerDirective(readFileSync(file, 'utf8')),
)

describe("'use server' 文件导出约束", () => {
  it('确实扫描到了 use server 文件（否则本测试形同虚设）', () => {
    expect(serverFiles.length).toBeGreaterThan(0)
  })

  it('只导出 async 函数、类型与接口', () => {
    const offenders: string[] = []

    for (const file of serverFiles) {
      const lines = readFileSync(file, 'utf8').split(/\r?\n/)
      lines.forEach((line, index) => {
        const trimmed = line.trim()
        if (!trimmed.startsWith('export ')) return
        const allowed = /^export\s+(async\s+function|type|interface)\b/.test(trimmed)
        if (!allowed) {
          offenders.push(
            `${file.replace(ROOT + '\\', '')}:${index + 1}  ${trimmed.slice(0, 80)}`,
          )
        }
      })
    }

    expect(offenders, `这些导出会触发 invalid-use-server-value：\n${offenders.join('\n')}`).toEqual([])
  })
})