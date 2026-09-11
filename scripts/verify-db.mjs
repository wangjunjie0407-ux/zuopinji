/**
 * 数据库状态核对。
 *
 * 用途：确认迁移是否真的应用成功——表是否建出、能否访问、存储桶是否就位。
 * 运行：pnpm run check:db
 */
import { readFileSync } from 'node:fs'
import { createClient } from '@supabase/supabase-js'

const env = {}
for (const line of readFileSync(new URL('../.env.local', import.meta.url), 'utf8').split(/\r?\n/)) {
  const m = line.match(/^([A-Z0-9_]+)=(.*)$/)
  if (m) env[m[1]] = m[2].trim()
}

const url = env.NEXT_PUBLIC_SUPABASE_URL
const key = env.SUPABASE_SERVICE_ROLE_KEY

const EXPECTED_TABLES = [
  'site_settings', 'admin_credentials', 'admin_login_attempts', 'categories',
  'projects', 'project_blocks', 'media', 'skills', 'about_profile',
  'homepage_sections', 'workflow_steps', 'contact_channels', 'resume_files', 'awards',
]
const EXPECTED_BUCKETS = ['media', 'portfolio-private']

let failed = false
const ok = (m) => console.log('  ✓ ' + m)
const bad = (m) => { failed = true; console.log('  ✗ ' + m) }

const supabase = createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false },
})

console.log('\n[1] 数据表（共 ' + EXPECTED_TABLES.length + ' 张）')
let missing = 0
for (const table of EXPECTED_TABLES) {
  const { error, count } = await supabase
    .from(table)
    .select('*', { count: 'exact', head: true })
  if (error) { missing++; bad(table + ' —— ' + error.message) }
  else ok(table + '（' + (count ?? 0) + ' 行）')
}
missing === 0 ? null : bad('有 ' + missing + ' 张表缺失')

console.log('\n[2] 存储桶')
const { data: buckets, error: bucketError } = await supabase.storage.listBuckets()
if (bucketError) {
  bad('无法读取存储桶：' + bucketError.message)
} else {
  const names = (buckets ?? []).map((b) => b.name)
  for (const name of EXPECTED_BUCKETS) {
    const found = (buckets ?? []).find((b) => b.name === name)
    if (!found) bad('缺少存储桶 ' + name)
    else ok(name + '（public = ' + found.public + '）')
  }
  if (names.length !== EXPECTED_BUCKETS.length) {
    console.log('  · 现有桶：' + names.join(', '))
  }
}

console.log('\n[3] 匿名访问（不携带任何密钥，应被拒绝或返回 0 行）')
try {
  const res = await fetch(url + '/rest/v1/categories?select=*')
  if (res.status === 401 || res.status === 403) {
    ok('匿名请求被拒绝（HTTP ' + res.status + '）')
  } else if (res.ok) {
    const rows = await res.json()
    if (Array.isArray(rows) && rows.length === 0) ok('匿名请求返回 0 行（行级安全生效）')
    else bad('匿名请求拿到了 ' + rows.length + ' 行数据，行级安全可能未生效')
  } else {
    ok('匿名请求返回 HTTP ' + res.status)
  }
} catch (e) {
  console.log('  · 匿名检查跳过：' + (e?.message ?? String(e)))
}

console.log(failed ? '\n结果：数据库状态存在问题\n' : '\n结果：数据库状态正常\n')
process.exit(failed ? 1 : 0)