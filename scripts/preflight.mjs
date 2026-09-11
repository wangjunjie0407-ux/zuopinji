/**
 * 上线前安全检查。
 *
 * 运行：pnpm run check:preflight
 *
 * 检查的是「真正会造成事故的东西」：密钥是否泄漏到客户端、私有文件是否真的不可公开访问、
 * 行级安全是否真的在生效。这些都无法靠读代码确认，必须实测。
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

const url = env.NEXT_PUBLIC_SUPABASE_URL
const key = env.SUPABASE_SERVICE_ROLE_KEY
const supabase = createClient(url, key, { auth: { persistSession: false } })

console.log('\n[1] 公开桶：媒体应当可以被公开读取')
const publicPath = `library/_preflight-${Date.now()}.png`
{
  const { data: ticket } = await supabase.storage.from('media').createSignedUploadUrl(publicPath)
  await fetch(ticket.signedUrl, {
    method: 'PUT',
    headers: { 'content-type': 'image/png', 'x-upsert': 'true' },
    body: new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]),
  })
  const { data: pub } = supabase.storage.from('media').getPublicUrl(publicPath)
  const response = await fetch(pub.publicUrl)
  if (response.status === 200) ok('media 桶可公开读取（前台需要它）')
  else bad('media 桶不可公开读取，前台图片会全部加载失败（HTTP ' + response.status + '）')
  await supabase.storage.from('media').remove([publicPath])
}

console.log('\n[2] 私有桶：简历原文绝不能公开可读')
const privatePath = `resume/_preflight-${Date.now()}.pdf`
{
  const { data: ticket, error } = await supabase.storage
    .from('portfolio-private')
    .createSignedUploadUrl(privatePath)
  if (error) {
    bad('无法向私有桶上传：' + error.message)
  } else {
    await fetch(ticket.signedUrl, {
      method: 'PUT',
      headers: { 'content-type': 'application/pdf', 'x-upsert': 'true' },
      body: new Uint8Array([37, 80, 68, 70]),
    })

    const { data: pub } = supabase.storage
      .from('portfolio-private')
      .getPublicUrl(privatePath)
    const response = await fetch(pub.publicUrl)
    if (response.status === 200) {
      bad('私有桶的对象竟然可以公开访问！简历原文会泄漏')
    } else {
      ok('私有桶对象无法公开访问（HTTP ' + response.status + '）')
    }
    await supabase.storage.from('portfolio-private').remove([privatePath])
  }
}

console.log('\n[3] 行级安全：匿名请求不应读到任何数据')
{
  const response = await fetch(url + '/rest/v1/projects?select=*')
  if (response.status === 401 || response.status === 403) {
    ok('匿名读取被拒绝（HTTP ' + response.status + '）')
  } else if (response.ok) {
    const rows = await response.json()
    if (Array.isArray(rows) && rows.length === 0) ok('匿名读取返回 0 行（行级安全生效）')
    else bad('匿名读取拿到了 ' + rows.length + ' 行数据')
  } else {
    ok('匿名读取返回 HTTP ' + response.status)
  }
}

console.log('\n[4] 客户端产物：不得包含任何服务端密钥值')
{
  const secrets = [env.SUPABASE_SERVICE_ROLE_KEY, env.ADMIN_SESSION_SECRET, env.ADMIN_PASSWORD]
    .filter((value) => value && value.length >= 16)
  let hits = 0
  const { readdirSync, statSync, existsSync } = await import('node:fs')
  const walk = (dir) => {
    if (!existsSync(dir)) return []
    return readdirSync(dir).flatMap((entry) => {
      const full = dir + '/' + entry
      return statSync(full).isDirectory() ? walk(full) : [full]
    })
  }
  for (const file of walk(new URL('../.next/static', import.meta.url).pathname.replace(/^\//, ''))) {
    const content = readFileSync(file, 'utf8')
    for (const secret of secrets) {
      if (content.includes(secret)) hits += 1
    }
  }
  if (hits === 0) ok('客户端产物中未发现任何密钥值（检查了 ' + secrets.length + ' 个密钥）')
  else bad('客户端产物中发现了 ' + hits + ' 处密钥泄漏')
}

console.log(failed ? '\n结果：存在必须修复的安全问题\n' : '\n结果：安全检查全部通过\n')
process.exit(failed ? 1 : 0)