import 'server-only'

import { createClient, type SupabaseClient } from '@supabase/supabase-js'

let cached: SupabaseClient | null = null

/**
 * 服务端 Supabase 客户端（service_role）。
 *
 * 绝不允许在客户端组件中引用本模块：
 * 文件顶部的 server-only 会让任何客户端引用直接导致构建失败。
 *
 * 密钥只从服务端环境变量读取，禁用 NEXT_PUBLIC_ 前缀，
 * 因此它永远不可能进入浏览器 bundle。
 */
export function getAdminClient(): SupabaseClient {
  if (cached) return cached

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!url) {
    throw new Error('缺少环境变量 NEXT_PUBLIC_SUPABASE_URL')
  }
  if (!serviceRoleKey) {
    throw new Error('缺少环境变量 SUPABASE_SERVICE_ROLE_KEY')
  }

  cached = createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
  return cached
}