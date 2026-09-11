-- ============================================================================
-- 0002_storage.sql — Supabase Storage 桶与访问策略
--
-- 注意：本文件只能在真实的 Supabase 项目上执行（依赖 storage schema），
-- 无法用本地 PGlite 验证。执行顺序必须在 0001_init.sql 之后。
--
-- 桶设计：
--   media            公开读。存放所有可公开的展示素材（图片 / 视频 / 简历页面图片）。
--                    对象以 UUID 命名，不可枚举。
--   portfolio-private 完全私有。存放简历原始 PDF，仅作后台回滚用，
--                    不创建任何策略 = 只有 service_role 能读，公网永远拿不到。
-- ============================================================================

insert into storage.buckets (id, name, public, allowed_mime_types)
values
  (
    'media',
    'media',
    true,
    array[
      'image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif',
      'video/mp4', 'video/webm', 'video/quicktime'
    ]
  ),
  (
    'portfolio-private',
    'portfolio-private',
    false,
    array['application/pdf']
  )
on conflict (id) do nothing;

-- 公开桶：允许匿名读取（前台需要直链图片与视频）
drop policy if exists "media is publicly readable" on storage.objects;
create policy "media is publicly readable"
  on storage.objects for select
  using (bucket_id = 'media');

-- 写入、更新、删除一律不建策略：
-- 因此只有服务端 service_role（绕过 RLS）能上传与删除素材。
-- portfolio-private 连 select 策略都没有，公网无任何路径可达。