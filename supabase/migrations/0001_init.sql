-- ============================================================================
-- 0001_init.sql — 作品集站点初始结构
--
-- 设计约定（来自 PROJECT_PLAN.md 第 4 节）：
--   1) 所有表启用 RLS，且不创建任何 anon / authenticated 策略。
--      效果：即使公开密钥泄漏，也读不到、写不了任何一行。
--   2) 所有数据访问只发生在 Next.js 服务端，使用 service_role（绕过 RLS）。
--   3) 内容型表由触发器自动维护 updated_at。
--   4) gen_random_uuid() 使用 PostgreSQL 13+ 内核函数，无需 pgcrypto 扩展。
--
-- 本文件可通过 PGlite 在本地真实执行验证（见 tests/sql-migration.test.ts）。
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 通用：updated_at 维护
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- 站点设置（单行）
-- ---------------------------------------------------------------------------
create table public.site_settings (
  id                    integer primary key default 1 check (id = 1),
  site_title            text not null default '作品集',
  site_subtitle         text,
  hero_name             text not null default '',
  hero_role             text,
  hero_tagline          text,
  hero_media_url        text,
  hero_media_type       text check (hero_media_type is null or hero_media_type in ('image', 'video')),
  hero_poster_url       text,
  seo_title             text,
  seo_description       text,
  og_image_url          text,
  accent_color          text not null default '#c8a24a',
  allow_resume_download boolean not null default false,
  max_upload_mb         integer not null default 2048 check (max_upload_mb > 0),
  updated_at            timestamptz not null default now()
);

create trigger site_settings_set_updated_at
  before update on public.site_settings
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 管理员凭据（单行，只存 argon2id 哈希）
-- ---------------------------------------------------------------------------
create table public.admin_credentials (
  id              integer primary key default 1 check (id = 1),
  password_hash   text not null,
  session_version integer not null default 1,
  updated_at      timestamptz not null default now()
);

create trigger admin_credentials_set_updated_at
  before update on public.admin_credentials
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 登录尝试记录（用于限流，只存 IP 哈希，不存明文）
-- ---------------------------------------------------------------------------
create table public.admin_login_attempts (
  id           bigserial primary key,
  ip_hash      text not null,
  success      boolean not null default false,
  attempted_at timestamptz not null default now()
);

create index admin_login_attempts_ip_time_idx
  on public.admin_login_attempts (ip_hash, attempted_at desc);

-- ---------------------------------------------------------------------------
-- 作品分类
-- ---------------------------------------------------------------------------
create table public.categories (
  id         uuid primary key default gen_random_uuid(),
  slug       text not null unique,
  name       text not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 作品
-- ---------------------------------------------------------------------------
create table public.projects (
  id              uuid primary key default gen_random_uuid(),
  slug            text not null unique,
  title           text not null,
  subtitle        text,
  year            text,
  category_id     uuid references public.categories(id) on delete set null,
  role            text[] not null default '{}',
  tools           text[] not null default '{}',
  client          text,
  cover_image_url text,
  cover_video_url text,
  poster_url      text,
  summary         text,
  published       boolean not null default false,
  featured        boolean not null default false,
  sort_order      integer not null default 0,
  published_at    timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create index projects_published_sort_idx on public.projects (published, sort_order);
create index projects_featured_sort_idx  on public.projects (featured, sort_order) where featured;
create index projects_category_idx       on public.projects (category_id);

create trigger projects_set_updated_at
  before update on public.projects
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 作品内容模块（模块化编辑的核心）
--
-- 不为每种模块建表：14 种模块的差异只体现在 data 负载上，统一用
-- type + data(jsonb)，正确性由 lib/blocks/schema.ts 的 Zod 判别联合保证。
-- type 上加 CHECK 是一道数据库级兜底：新增模块类型必须走迁移。
-- ---------------------------------------------------------------------------
create table public.project_blocks (
  id         uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  type       text not null check (type in (
    'heading', 'text', 'image', 'gallery', 'video', 'image_text',
    'storyboard', 'character_design', 'scene_design', 'ai_workflow',
    'before_after', 'quote', 'stats', 'divider'
  )),
  sort_order integer not null default 0,
  data       jsonb not null default '{}'::jsonb,
  visible    boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index project_blocks_project_sort_idx
  on public.project_blocks (project_id, sort_order);

create trigger project_blocks_set_updated_at
  before update on public.project_blocks
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 素材库
-- ---------------------------------------------------------------------------
create table public.media (
  id           uuid primary key default gen_random_uuid(),
  storage_path text not null unique,
  public_url   text not null,
  kind         text not null check (kind in ('image', 'video', 'pdf')),
  mime_type    text,
  file_name    text,
  size_bytes   bigint,
  width        integer,
  height       integer,
  duration_ms  integer,
  poster_url   text,
  alt          text,
  folder       text,
  created_at   timestamptz not null default now()
);

create index media_kind_created_idx on public.media (kind, created_at desc);

-- ---------------------------------------------------------------------------
-- 技能与工具
-- ---------------------------------------------------------------------------
create table public.skills (
  id         uuid primary key default gen_random_uuid(),
  kind       text not null check (kind in ('skill', 'tool')),
  group_name text,
  name       text not null,
  note       text,
  level      integer check (level is null or (level between 0 and 5)),
  sort_order integer not null default 0,
  published  boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index skills_kind_sort_idx on public.skills (kind, sort_order);

create trigger skills_set_updated_at
  before update on public.skills
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 个人介绍（单行）
-- ---------------------------------------------------------------------------
create table public.about_profile (
  id           integer primary key default 1 check (id = 1),
  headline     text,
  intro_md     text,
  portrait_url text,
  location     text,
  availability text,
  updated_at   timestamptz not null default now()
);

create trigger about_profile_set_updated_at
  before update on public.about_profile
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 首页区块顺序与显隐
-- ---------------------------------------------------------------------------
create table public.homepage_sections (
  id         uuid primary key default gen_random_uuid(),
  key        text not null unique,
  title      text,
  subtitle   text,
  visible    boolean not null default true,
  sort_order integer not null default 0,
  config     jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create trigger homepage_sections_set_updated_at
  before update on public.homepage_sections
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- AI 工作流步骤
-- ---------------------------------------------------------------------------
create table public.workflow_steps (
  id          uuid primary key default gen_random_uuid(),
  title       text not null,
  description text,
  media_url   text,
  icon        text,
  sort_order  integer not null default 0,
  published   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index workflow_steps_sort_idx on public.workflow_steps (sort_order);

create trigger workflow_steps_set_updated_at
  before update on public.workflow_steps
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 联系方式
-- ---------------------------------------------------------------------------
create table public.contact_channels (
  id           uuid primary key default gen_random_uuid(),
  type         text not null check (type in ('email', 'wechat', 'phone', 'link', 'qr', 'social')),
  label        text not null,
  value        text,
  url          text,
  qr_media_url text,
  sort_order   integer not null default 0,
  published    boolean not null default true,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index contact_channels_sort_idx on public.contact_channels (sort_order);

create trigger contact_channels_set_updated_at
  before update on public.contact_channels
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 简历版本
--
-- original_path 指向【私有 bucket】，公网无任何路径可达；
-- 前台只读取 page_images（逐页图片），因此 PDF 文件永不下发到浏览器。
-- ---------------------------------------------------------------------------
create table public.resume_files (
  id            uuid primary key default gen_random_uuid(),
  original_path text,
  file_name     text,
  size_bytes    bigint,
  page_count    integer,
  page_images   jsonb not null default '[]'::jsonb,
  is_active     boolean not null default false,
  uploaded_at   timestamptz not null default now()
);

-- 同时只允许一个当前版本
create unique index resume_files_single_active_idx
  on public.resume_files (is_active) where is_active;

-- ---------------------------------------------------------------------------
-- 获奖 / 经历
-- ---------------------------------------------------------------------------
create table public.awards (
  id          uuid primary key default gen_random_uuid(),
  title       text not null,
  org         text,
  year        text,
  description text,
  sort_order  integer not null default 0,
  published   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index awards_sort_idx on public.awards (sort_order);

create trigger awards_set_updated_at
  before update on public.awards
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- RLS：全表启用，且不创建任何策略
--
-- 这意味着 anon / authenticated 对以上所有表的读写全部被拒绝。
-- 唯一的访问路径是服务端 service_role（Next.js 中 lib/supabase/admin.ts）。
-- 这是刻意的：公开密钥即使泄漏也拿不到任何数据。
-- ---------------------------------------------------------------------------
alter table public.site_settings        enable row level security;
alter table public.admin_credentials    enable row level security;
alter table public.admin_login_attempts enable row level security;
alter table public.categories           enable row level security;
alter table public.projects             enable row level security;
alter table public.project_blocks       enable row level security;
alter table public.media                enable row level security;
alter table public.skills               enable row level security;
alter table public.about_profile        enable row level security;
alter table public.homepage_sections    enable row level security;
alter table public.workflow_steps       enable row level security;
alter table public.contact_channels     enable row level security;
alter table public.resume_files         enable row level security;
alter table public.awards               enable row level security;