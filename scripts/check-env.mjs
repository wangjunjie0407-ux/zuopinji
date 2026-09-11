/**
 * 环境配置自检。
 *
 * 用途：确认 .env.local 里的 Supabase 配置形状正确、密钥权限正确、并且真的能连通。
 * 刻意不打印任何密钥内容，只打印形状与长度，避免密钥进入终端记录或对话。
 *
 * 运行：pnpm run check:env
 */
import { readFileSync } from 'node:fs'
import { createClient } from '@supabase/supabase-js'

const env = {}
for (const line of readFileSync(new URL('../.env.local', import.meta.url), 'utf8').split(/\r?\n/)) {
  const match = line.match(/^([A-Z0-9_]+)=(.*)$/)
  if (match) env[match[1]] = match[2].trim()
}

let failed = false
function ok(message) {
  console.log('  ✓ ' + message)
}
function bad(message) {
  failed = true
  console.log('  ✗ ' + message)
}
function shape(value) {
  return value ? value.slice(0, 9) + '…（' + value.length + ' 字符）' : '未填写'
}

console.log('\n[1] 变量是否填写')
const url = env.NEXT_PUBLIC_SUPABASE_URL
const key = env.SUPABASE_SERVICE_ROLE_KEY
const sessionSecret = env.ADMIN_SESSION_SECRET
const adminPassword = env.ADMIN_PASSWORD

if (url) ok('NEXT_PUBLIC_SUPABASE_URL = ' + url)
else bad('NEXT_PUBLIC_SUPABASE_URL 未填写')

if (key) ok('SUPABASE_SERVICE_ROLE_KEY = ' + shape(key))
else bad('SUPABASE_SERVICE_ROLE_KEY 未填写')

if (sessionSecret && sessionSecret.length >= 32) ok('ADMIN_SESSION_SECRET = ' + sessionSecret.length + ' 字符')
else bad('ADMIN_SESSION_SECRET 缺失或过短（需要 32 字符以上）')

if (adminPassword && adminPassword.length >= 8) ok('ADMIN_PASSWORD = ' + adminPassword.length + ' 字符')
else bad('ADMIN_PASSWORD 缺失或过短（建议 8 字符以上）—— 这是后台登录密码，仅用于首次初始化')

console.log('\n[2] 地址格式')
const urlOk = Boolean(url && /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url))
if (urlOk) ok('Project URL 格式正确')
else bad('Project URL 应为 https://xxxx.supabase.co，不要带 /rest/v1/ 或结尾斜杠')

console.log('\n[3] 密钥类型（关键：必须是服务端密钥，不是 anon / publishable）')
let keyOk = false
if (key && key.startsWith('sb_secret_')) {
  keyOk = true
  ok('识别为新版 Secret key（sb_secret_ 开头），具备服务端权限')
} else if (key && key.startsWith('sb_publishable_')) {
  bad('这是 publishable key，权限不足。请改用 Secret key（sb_secret_ 开头）')
} else if (key && key.startsWith('eyJ')) {
  try {
    const payload = JSON.parse(Buffer.from(key.split('.')[1], 'base64').toString('utf8'))
    if (payload.role === 'service_role') {
      keyOk = true
      ok('识别为旧版 JWT，role = service_role，权限正确')
    } else {
      bad('识别为旧版 JWT，但 role = ' + payload.role + '。请改用 service_role 那一行')
    }
  } catch {
    bad('密钥像是 JWT 但无法解析，可能复制不完整')
  }
} else if (key) {
  bad('密钥格式无法识别，请确认复制的是 Secret key 或 service_role')
}

// 连通性只依赖 URL 与密钥，与后台密码无关
console.log('\n[4] 实际连通性')
if (urlOk && keyOk) {
  const supabase = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  })

  try {
    const { error } = await supabase.auth.admin.listUsers({ page: 1, perPage: 1 })
    if (error) bad('调用 Auth 管理接口失败：' + error.message)
    else ok('Auth 管理接口可用，地址与密钥都正确且具备管理权限')
  } catch (error) {
    bad('连接失败：' + (error?.message ?? String(error)))
  }

  try {
    const { data: buckets, error } = await supabase.storage.listBuckets()
    if (error) bad('Storage 不可用：' + error.message)
    else if (!buckets || buckets.length === 0) ok('Storage 可用，但还没有任何桶（0002_storage.sql 尚未执行）')
    else ok('Storage 可用，现有桶：' + buckets.map((bucket) => bucket.name).join(', '))
  } catch (error) {
    bad('Storage 检查失败：' + (error?.message ?? String(error)))
  }
} else {
  console.log('  – URL 或密钥有问题，跳过连通性测试')
}

console.log(failed ? '\n结果：存在问题，请按上面的 ✗ 修正\n' : '\n结果：配置正确，可以继续\n')
process.exit(failed ? 1 : 0)