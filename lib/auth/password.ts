import 'server-only'

import { hash, verify } from '@node-rs/argon2'
import { getAdminClient } from '@/lib/supabase/admin'

type Argon2Options = NonNullable<Parameters<typeof hash>[1]>

/**
 * 密码哈希与校验。
 *
 * 采用 argon2id —— 当前公认最稳妥的密码哈希算法，抗 GPU 暴力破解。
 * 本模块只允许在服务端运行：顶部的 server-only 会让任何客户端引用直接构建失败，
 * 因此哈希算法参数与数据库查询都不可能进入浏览器包。
 */

/**
 * @node-rs/argon2 把 Algorithm 声明为 ambient const enum，在 isolatedModules
 * 下无法引用其成员，因此这里用数值写法并显式标注类型（Argon2id = 2）。
 * tests/auth.test.ts 会断言产出的哈希前缀是 $argon2id$，防止写错数值。
 */
const ARGON2_OPTIONS: Argon2Options = {
  algorithm: 2 as Argon2Options['algorithm'],
  memoryCost: 19456, // 19 MiB，OWASP 建议的最低档
  timeCost: 2,
  parallelism: 1,
}

export async function hashPassword(plain: string): Promise<string> {
  return hash(plain, ARGON2_OPTIONS)
}

export async function verifyPassword(
  passwordHash: string,
  plain: string,
): Promise<boolean> {
  try {
    return await verify(passwordHash, plain)
  } catch {
    // 哈希格式损坏时按校验失败处理，不要把内部细节暴露给调用方
    return false
  }
}

export type InitResult =
  | { status: 'already-initialized' }
  | { status: 'missing-env' }
  | { status: 'initialized' }
  | { status: 'error'; message: string }

/**
 * 首次初始化管理员密码。
 *
 * 设计（PROJECT_PLAN 5.3）：ADMIN_PASSWORD 只在 admin_credentials 为空时被使用，
 * 写入前立即哈希。初始化完成后该环境变量可以从部署平台删除，
 * 因此它不会成为长期存在的攻击面。
 */
export async function ensureAdminInitialized(): Promise<InitResult> {
  const supabase = getAdminClient()

  const { data, error } = await supabase
    .from('admin_credentials')
    .select('id')
    .limit(1)
  if (error) return { status: 'error', message: error.message }
  if (data && data.length > 0) return { status: 'already-initialized' }

  const plain = process.env.ADMIN_PASSWORD
  if (!plain) return { status: 'missing-env' }

  const passwordHash = await hashPassword(plain)
  const { error: insertError } = await supabase
    .from('admin_credentials')
    .insert({ id: 1, password_hash: passwordHash })
  if (insertError) return { status: 'error', message: insertError.message }

  return { status: 'initialized' }
}