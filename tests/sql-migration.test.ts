// @vitest-environment node
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { PGlite } from '@electric-sql/pglite'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

const readSql = (...segments: string[]) =>
  readFileSync(join(process.cwd(), ...segments), 'utf8')

let db: PGlite

async function scalar<T>(sql: string): Promise<T> {
  const result = await db.query<Record<string, T>>(sql)
  return Object.values(result.rows[0])[0] as T
}

beforeAll(async () => {
  db = new PGlite()
  await db.exec(readSql('supabase', 'migrations', '0001_init.sql'))
  await db.exec(readSql('supabase', 'seed.sql'))
})

afterAll(async () => {
  await db.close()
})

describe('迁移 0001_init.sql', () => {
  it('在空库上可一键执行，建出全部 14 张表', async () => {
    const count = await scalar<number>(`
      select count(*)::int as n
      from information_schema.tables
      where table_schema = 'public' and table_type = 'BASE TABLE'
    `)
    expect(count).toBe(14)
  })

  it('所有表都启用了行级安全', async () => {
    const count = await scalar<number>(`
      select count(*)::int as n
      from pg_class c
      join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relkind = 'r' and c.relrowsecurity
    `)
    expect(count).toBe(14)
  })

  it('没有任何 anon / authenticated 可用的策略', async () => {
    const count = await scalar<number>(`
      select count(*)::int as n from pg_policies where schemaname = 'public'
    `)
    expect(count).toBe(0)
  })

  it('updated_at 由触发器自动刷新', async () => {
    await db.exec(`
      update public.site_settings set updated_at = '2000-01-01T00:00:00Z' where id = 1;
      update public.site_settings set site_title = '作品集' where id = 1;
    `)
    const refreshed = await scalar<boolean>(`
      select (updated_at > '2020-01-01T00:00:00Z') as refreshed
      from public.site_settings where id = 1
    `)
    expect(refreshed).toBe(true)
  })

  it('resume_files 同时只允许一个当前版本', async () => {
    await db.exec(`insert into public.resume_files (is_active) values (true)`)
    await expect(
      db.exec(`insert into public.resume_files (is_active) values (true)`),
    ).rejects.toThrow()
  })

  it('project_blocks 拒绝未知模块类型', async () => {
    await expect(
      db.exec(`
        insert into public.project_blocks (project_id, type)
        select id, 'unknown_block' from public.projects limit 1
      `),
    ).rejects.toThrow()
  })

  it('project_blocks 拒绝不存在的作品', async () => {
    await expect(
      db.exec(`
        insert into public.project_blocks (project_id, type)
        values (gen_random_uuid(), 'text')
      `),
    ).rejects.toThrow()
  })
})

describe('seed.sql', () => {
  it('写入 8 个作品分类', async () => {
    expect(await scalar<number>(`select count(*)::int as n from public.categories`)).toBe(8)
  })

  it('写入站点设置单行与个人介绍单行', async () => {
    expect(await scalar<number>(`select count(*)::int as n from public.site_settings`)).toBe(1)
    expect(await scalar<number>(`select count(*)::int as n from public.about_profile`)).toBe(1)
  })

  it('写入 6 个首页区块与 10 个工作流步骤', async () => {
    expect(await scalar<number>(`select count(*)::int as n from public.homepage_sections`)).toBe(6)
    expect(await scalar<number>(`select count(*)::int as n from public.workflow_steps`)).toBe(10)
  })

  it('示例作品已发布、已设精选，且带 5 个内容模块', async () => {
    const project = await db.query<{ id: string; published: boolean; featured: boolean }>(`
      select id, published, featured from public.projects where slug = 'sample-ai-film'
    `)
    expect(project.rows).toHaveLength(1)
    expect(project.rows[0].published).toBe(true)
    expect(project.rows[0].featured).toBe(true)
    expect(await scalar<number>(`select count(*)::int as n from public.project_blocks`)).toBe(5)
  })

  it('可以重复执行而不产生重复数据', async () => {
    const before = await scalar<number>(`select count(*)::int as n from public.categories`)
    const beforeSkills = await scalar<number>(`select count(*)::int as n from public.skills`)
    const beforeBlocks = await scalar<number>(`select count(*)::int as n from public.project_blocks`)

    await db.exec(readSql('supabase', 'seed.sql'))

    expect(await scalar<number>(`select count(*)::int as n from public.categories`)).toBe(before)
    expect(await scalar<number>(`select count(*)::int as n from public.skills`)).toBe(beforeSkills)
    expect(await scalar<number>(`select count(*)::int as n from public.project_blocks`)).toBe(beforeBlocks)
  })
})