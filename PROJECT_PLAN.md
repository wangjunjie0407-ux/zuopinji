# Portfolio Studio — 项目规划

> 融合 `portfolio-ui` skill（电影感个人作品集设计规范）与「公开作品集前台 + 私人管理后台 CMS」的完整架构规划。

**文档状态**：待评审（本阶段只做规划，不写应用代码）
**项目根目录**：`D:\ZUOPINJI`
**创建日期**：2026-09-11
**最近更新**：2026-09-11 — **Phase 0–6 均已完成**。前台正式页面全部上线并在真实数据下验证。剩余：Phase 7 打磨与上线（响应式逐断点检查、Lighthouse、部署到 Vercel）。已知未接线项：`allow_resume_download` 开关已存储但尚未接上签名下载链接。

---

## 1. 需求分析

### 1.1 一句话定位

一个**自己就能维护**的电影感 AI 视觉创作作品集：访客看到的是高级、克制、以作品为绝对主角的展示站；你看到的是一个叫 **Portfolio Studio** 的专业后台，不需要改一行代码就能更新所有内容。

### 1.2 功能需求拆解

| # | 需求 | 归属 | 负责模块 |
|---|---|---|---|
| 1 | 展示 AI 视频 / AI 漫剧 / 分镜 / 角色设计 / 场景设计 / AI 工作流 | 前台 | 作品列表、作品详情、Block 渲染器 |
| 2 | 展示个人介绍 / 技能 / 简历 / 联系方式 | 前台 | About 页、Resume 页、Contact 区块 |
| 3 | 后台入口 `/admin` | 后台 | Admin 路由 + middleware |
| 4 | 仅密码登录，无账号/邮箱/注册 | 后台 | 认证模块 |
| 5 | 密码必须服务端验证，不能出现在前端 | 后台 | 认证模块 + `server-only` |
| 6 | 图片/视频上传 | 后台 | Media 库 + 直传通道 |
| 7 | 文字修改、新增/编辑/删除作品 | 后台 | Projects CRUD |
| 8 | 隐藏/发布、调整顺序、设置首页精选 | 后台 | Projects + Homepage |
| 9 | 修改个人介绍、技能、联系方式 | 后台 | About / Skills / Contact |
| 10 | 上传和更换简历 PDF | 后台 | Resume |
| 11 | 作品详情页模块化编辑（9 类以上模块，可增删改排序） | 后台 + 前台 | Block 系统 |
| 12 | 内容全部来自数据库，不写死在代码里 | 全栈 | Supabase Postgres |
| 13 | 指定技术栈 | 全栈 | Next.js + TS + Tailwind + shadcn/ui + Supabase |
| 14 | 前台风格：黑色极简 / 电影感 / 大字号 / 作品优先 / 微动效 | 前台 | 设计系统 |
| 15 | 后台是专业 Portfolio Studio（9 个模块） | 后台 | Admin 布局 |

### 1.3 非功能需求

| 维度 | 要求 |
|---|---|
| 安全 | 密码只存在于服务端；数据库密钥绝不进入浏览器；草稿作品不可被公网枚举 |
| 性能 | 首屏不加载全部视频；图片懒加载；内容读取走缓存 + 主动失效 |
| 可维护 | 内容零代码修改；新增一个作品 = 后台表单操作 |
| 可扩展 | 新增一种内容模块（Block）只需注册一次类型，前台自动能渲染 |
| 响应式 | 1440 / 1024 / 768 / 390 四个断点都要单独设计层级，不能只是等比缩小 |
| 无障碍 | 语义化标题、键盘可操作、可见 focus、`prefers-reduced-motion` |
| SEO | 每个作品页有独立 title / description / OG image，URL 使用语义 slug |

### 1.4 明确的非目标（YAGNI）

以下内容**本期不做**，避免范围膨胀：

- 多用户协作、角色权限体系（只有一个管理员）
- 评论、点赞、访客登录
- 站内搜索（作品量级不足以需要）
- 多语言 i18n（已确认：纯中文，不做双语）
- 访问统计报表（可用现成第三方，不必自建）
- 在线视频转码 / HLS 切片（除非确认需要私密客户项目）
- 任何形式的下载功能（已确认：全站仅预览）

---

### 1.5 已确认决策

以下六项由项目方确认，作为后续设计与实现的硬约束：

| # | 决策 | 影响 |
|---|---|---|
| D1 | **纯中文**，不做双语 | 内容模型保持单语言，`categories` 去掉 `name_en`；URL slug 由中文标题自动转拼音生成 |
| D2 | **部署到 Vercel** | 函数请求体上限约 4.5MB，媒体必须走签名直传；不在服务端做 PDF 转图；需注意 Vercel 图片优化配额与函数区域选择 |
| D3 | **全站仅预览，不可下载** | 站内不出现任何下载入口；简历 PDF 文件不得交付到浏览器；媒体只提供优化后的展示变体 |
| D4 | **视频不设大小要求** | 上传通道必须支持大文件；保留可调的安全天花板而非业务限制（见 6.3）；断点续传从「可选增强」升级为重点议题（见 6.7） |
| D5 | **草稿素材不需要保密** | 媒体库保持单一公开 bucket，不为草稿单独做私有桶与签名 URL，Phase 3 工作量不变 |
| D6 | **Supabase 项目尚未创建** | 本方案需交付完整、可一键执行的建表 SQL，由你在 Supabase 控制台执行；Phase 1 需要你先建好项目 |

关于 D3 的边界，必须在动手前对齐：

> 浏览器能渲染的东西，理论上就能被截图或被有技术手段的人提取。因此「不可下载」的目标是**不提供入口、不暴露原始文件、提高提取门槛**，而不是密码学意义上的禁止。可以真正保证的是：站内不存在任何下载链接；简历 PDF 文件本身永不发送给访客；媒体只输出优化后的展示尺寸。截图与录屏无法防御，这一点在需求上默认接受。

---

## 2. 系统架构

### 2.1 总体架构

```
                        ┌──────────────────────────────────────┐
   访客 ──────────────▶ │  Next.js (App Router, RSC)           │
                        │                                      │
   管理员 ───────────▶ │  /(site)  前台  ──┐                  │
                        │  /admin   后台  ──┤                  │
                        │  middleware.ts    │                  │
                        └───────────────────┼──────────────────┘
                                            │
                    ┌───────────────────────┴────────────────────┐
                    │  server/queries  只读（带 cache tag）        │
                    │  server/actions  写入（Server Actions）      │
                    │  lib/auth        requireAdmin() 守卫         │
                    └───────────────────────┬────────────────────┘
                                            │ 仅服务端，service_role key
                                            ▼
                    ┌────────────────────────────────────────────┐
                    │  Supabase                                  │
                    │   ├─ Postgres（内容真源，RLS 全表开启）      │
                    │   └─ Storage（media bucket，公开读）         │
                    └────────────────────────────────────────────┘

   浏览器直传大文件（绕过 Next.js 请求体限制）：
   后台页面 ──① 申请签名 ──▶ server action ──▶ Supabase 签名上传地址
          └──② 直传文件 ─────────────────────▶ Supabase Storage
          └──③ 登记素材 ──▶ server action ──▶ media 表
```

### 2.2 技术栈

| 层 | 选型 | 说明 |
|---|---|---|
| 框架 | Next.js 16（App Router + Turbopack） | RSC 默认服务端渲染，天然适合「内容站 + 后台」 |
| 包管理器 | pnpm | 本机未安装 npm/npx，使用 pnpm 11（见 ledger 裁定 R9） |
| 语言 | TypeScript（strict） | Block 系统靠判别联合类型保证安全 |
| 样式 | Tailwind CSS v4 | 配合设计 token |
| 组件 | shadcn/ui | **只用于后台**（表格、表单、对话框）；前台视觉自己写 |
| 数据库 | Supabase Postgres | 内容真源 |
| 存储 | Supabase Storage | 图片 / 视频 / PDF |
| 校验 | Zod | 所有写入路径统一校验，前后端共用同一套 schema |
| 会话 | jose（JWT）+ httpOnly Cookie | 无账号体系下最轻的方案 |
| 密码哈希 | argon2id（`@node-rs/argon2`） | 比 bcrypt 更现代，服务端原生 |
| 动效 | Motion（Framer Motion 后继） | 微动效，尊重 reduced-motion |
| 拖拽排序 | dnd-kit | 作品排序 / Block 排序 / 媒体库排序 |
| 上传 | supabase-js `uploadToSignedUrl` | 直传，带进度 |

> 关键约定：**shadcn/ui 不做前台视觉基础**。前台是自定义排版与版式，shadcn 只服务后台效率。

### 2.3 目录结构规划

```
ZUOPINJI/
├─ app/
│  ├─ (site)/                    # 前台：独立 layout，无后台痕迹
│  │  ├─ layout.tsx              # 字体、Header/Footer、OG 基础
│  │  ├─ page.tsx                # 首页
│  │  ├─ work/
│  │  │  ├─ page.tsx             # 作品列表（分类筛选）
│  │  │  └─ [slug]/page.tsx      # 作品详情（Block 渲染）
│  │  ├─ about/page.tsx
│  │  ├─ resume/page.tsx
│  │  └─ contact/page.tsx
│  ├─ admin/                     # 后台：Portfolio Studio
│  │  ├─ layout.tsx              # AdminShell（侧边导航）
│  │  ├─ login/page.tsx
│  │  ├─ page.tsx                # Dashboard
│  │  ├─ projects/
│  │  │  ├─ page.tsx             # 列表 + 排序 + 发布/精选开关
│  │  │  └─ [id]/page.tsx        # 编辑器（Block Builder）
│  │  ├─ media/page.tsx
│  │  ├─ homepage/page.tsx
│  │  ├─ about/page.tsx
│  │  ├─ skills/page.tsx
│  │  ├─ resume/page.tsx
│  │  ├─ contact/page.tsx
│  │  └─ settings/page.tsx
│  ├─ layout.tsx                 # 根 layout
│  ├─ globals.css                # 设计 token（颜色/字号/间距）
│  ├─ sitemap.ts
│  └─ robots.ts
├─ components/
│  ├─ site/                      # Hero, ProjectCard, ProjectGrid, SectionTitle,
│  │                             # Workflow, AboutIntro, Contact, SiteHeader
│  ├─ blocks/                    # 每种内容模块一个渲染组件
│  ├─ admin/                     # AdminShell, SortableList, MediaPicker,
│  │                             # UploadDropzone, PublishToggle, BlockEditor
│  └─ ui/                        # shadcn/ui 生成物
├─ lib/
│  ├─ supabase/
│  │  ├─ admin.ts                # service_role 客户端（server-only）
│  │  └─ storage.ts              # 桶名、路径规则、URL 拼接
│  ├─ auth/
│  │  ├─ session.ts              # JWT 签发/校验
│  │  ├─ guard.ts                # requireAdmin() 守卫
│  │  └─ password.ts             # 哈希与比对
│  ├─ blocks/
│  │  ├─ types.ts                # Block 判别联合类型
│  │  ├─ schema.ts               # Zod 校验
│  │  └─ registry.ts             # type → 渲染组件 / 编辑组件的注册表
│  ├─ schemas/                   # project / site / skill / contact 等 Zod schema
│  ├─ cache/tags.ts              # revalidateTag 用的 tag 常量
│  └─ utils.ts
├─ server/
│  ├─ queries/                   # 前台只读查询（带 cache tag）
│  └─ actions/                   # 后台写入（Server Actions，全部经 requireAdmin）
├─ supabase/
│  ├─ migrations/                # 按序号排列的 SQL 迁移
│  └─ seed.sql                   # 初始内容（含 portfolio-ui 示例作品）
├─ public/
├─ docs/
├─ middleware.ts                 # /admin 路由守卫
├─ .env.example
├─ AGENTS.md                     # 协作规则
├─ CODEBASE.md                   # 代码导航地图（增量更新）
└─ PROJECT_PLAN.md               # 本文档
```

### 2.4 数据流

**读路径（访客）**

```
浏览器 → RSC 页面 → server/queries/getXxx() → Supabase(service_role) → 返回
                          ↑ 包一层 unstable_cache + tag
管理员保存内容 → server/actions → revalidateTag('projects') → 下次访问重新取数
```

- 前台页面默认**服务端渲染**，不把 Supabase 客户端暴露给浏览器。
- 公开数据缓存并打 tag，写入时精准失效，兼顾速度与即时性。
- 任何查询都强制带 `published = true` 条件（草稿只允许后台读）。

**写路径（管理员）**

```
表单提交 → Server Action → requireAdmin() → Zod 校验 → 写 Supabase → revalidateTag → 返回结果
```

所有写操作都必须经过 `requireAdmin()`，**不能只依赖 middleware**（middleware 只做页面级拦截，Server Action 可被直接调用）。

### 2.5 环境变量

| 变量 | 作用域 | 说明 |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | 公开 | Supabase 项目 URL |
| `SUPABASE_SERVICE_ROLE_KEY` | **仅服务端** | 数据读写密钥，禁止加 `NEXT_PUBLIC_` 前缀 |
| `ADMIN_SESSION_SECRET` | **仅服务端** | JWT 签名密钥，≥ 32 字节随机串 |
| `ADMIN_PASSWORD` | **仅服务端** | 仅用于首次初始化管理员密码；初始化完成后可从部署平台移除 |
| `SUPABASE_MEDIA_BUCKET` | 仅服务端 | 默认 `media` |

安全铁律：

1. 任何密钥不得带 `NEXT_PUBLIC_` 前缀。
2. `lib/supabase/admin.ts` 与 `lib/auth/*` 顶部必须 `import 'server-only'`，一旦被客户端引用会直接构建失败。
3. `.env*.local` 必须进 `.gitignore`。

---

## 3. 页面结构

### 3.1 前台路由

| 路由 | 页面 | 主要内容 |
|---|---|---|
| `/` | 首页 | Hero → Selected Works → AI Workflow → About 预览 → Skills → Contact |
| `/work` | 作品列表 | 分类筛选（AI 视频 / AI 漫剧 / 分镜 / 角色 / 场景 / 工作流）、大卡片编辑式布局 |
| `/work/[slug]` | 作品详情 | 封面 → 元信息（角色/工具/年份/类型）→ 模块化内容 → 上一个/下一个作品 |
| `/about` | 关于 | 长文介绍 + 技能矩阵 + 经历/获奖 |
| `/resume` | 简历 | 内嵌 PDF 预览 + 下载按钮 |
| `/contact` | 联系 | 强收尾文案 + 各联系渠道（含二维码） |
| `/sitemap.xml`、`/robots.txt` | SEO | 自动生成 |

首页结构由数据库 `homepage_sections` 控制顺序与显示隐藏，不写死在代码里。

**Hero 文案结构**（遵循 portfolio-ui 规范，不用长段落）

```
<姓名>
AI 视觉创作者
电影 × AI × 叙事
[查看作品]  [关于我]
```

### 3.2 后台路由（Portfolio Studio）

| 路由 | 模块 | 能做什么 |
|---|---|---|
| `/admin/login` | 登录 | 只输密码，服务端校验 |
| `/admin` | Dashboard | 作品总数/已发布/草稿、素材数量与占用、最近更新、快捷入口 |
| `/admin/projects` | Projects | 列表、搜索、筛选、拖拽排序、发布/隐藏开关、精选开关、删除 |
| `/admin/projects/[id]` | Project Editor | 基础信息 + Block 模块化编辑器（增删改排序）+ 预览 |
| `/admin/media` | Media | 上传（拖拽/多选）、网格浏览、进度、复制 URL、替换、删除、引用检查 |
| `/admin/homepage` | Homepage | Hero 配置、区块顺序与显隐、精选作品指定 |
| `/admin/about` | About | 标题、长文（Markdown）、头像、地点、可约状态 |
| `/admin/skills` | Skills | 技能与工具分组、排序、显隐 |
| `/admin/resume` | Resume | 上传/替换 PDF、查看历史版本、设为当前版本 |
| `/admin/contact` | Contact | 渠道增删改排序（邮箱/微信/电话/链接/二维码） |
| `/admin/settings` | Settings | 站点标题/副标题、SEO 与 OG、主题强调色、修改管理员密码 |

后台整体布局：左侧固定导航（9 项）+ 顶部面包屑/保存状态 + 内容区。深色主题，与前台同一套 token，保持专业一致。

---

## 4. 数据库结构

### 4.1 表清单

| 表 | 类型 | 用途 |
|---|---|---|
| `site_settings` | 单行 | 站点全局设置、Hero、SEO |
| `admin_credentials` | 单行 | 管理员密码哈希 + session 版本 |
| `admin_login_attempts` | 日志 | 登录限流记录 |
| `categories` | 主表 | 作品分类 |
| `projects` | 主表 | 作品主体 |
| `project_blocks` | 子表 | 作品详情页的模块化内容 |
| `media` | 主表 | 素材库（图片/视频/PDF） |
| `skills` | 主表 | 技能与工具 |
| `about_profile` | 单行 | 个人介绍 |
| `homepage_sections` | 主表 | 首页区块顺序与显隐 |
| `workflow_steps` | 主表 | AI 工作流步骤 |
| `contact_channels` | 主表 | 联系方式 |
| `resume_files` | 主表 | 简历 PDF 版本历史 |
| `awards` | 主表（可选） | 获奖/经历 |
| `admin_audit_log` | 日志（可选） | 后台操作留痕 |

### 4.2 字段设计

**site_settings（单行，`id = 1`）**

```
id                int PK  default 1  check (id = 1)
site_title        text
site_subtitle     text
hero_name         text
hero_role         text
hero_tagline      text
hero_media_url    text
hero_media_type   text     -- 'image' | 'video'
hero_poster_url   text
seo_title         text
seo_description   text
og_image_url      text
accent_color      text     -- 单一克制的强调色，默认暖白系
allow_resume_download boolean not null default false   -- 已确认默认关闭（全站仅预览）
updated_at        timestamptz default now()
```

**admin_credentials（单行，`id = 1`）**

```
id             int PK default 1 check (id = 1)
password_hash  text not null        -- argon2id
session_version int not null default 1   -- 改密码后 +1，使旧会话全部失效
updated_at     timestamptz default now()
```

**admin_login_attempts**

```
id           bigserial PK
ip_hash      text            -- 对 IP 做哈希后存储，不存明文
success      boolean
attempted_at timestamptz default now()
-- index (ip_hash, attempted_at desc)
```

**categories**

```
id          uuid PK default gen_random_uuid()
slug        text unique not null     -- 'ai-video'
name        text not null            -- 'AI 视频'
sort_order  int  not null default 0
created_at  timestamptz default now()
```

**projects**

```
id              uuid PK default gen_random_uuid()
slug            text unique not null      -- 英文 slug，URL 友好
title           text not null
subtitle        text
year            text                      -- 兼容 '2025' / '2024–2025'
category_id     uuid references categories(id) on delete set null
role            text[] default '{}'        -- 我的角色
tools           text[] default '{}'        -- 使用工具
client          text
cover_image_url text
cover_video_url text                       -- 卡片 hover 预览视频（可选）
poster_url      text
summary         text                       -- 卡片摘要 + 详情页开头
published       boolean not null default false
featured        boolean not null default false
sort_order      int not null default 0
published_at    timestamptz
created_at      timestamptz default now()
updated_at      timestamptz default now()
-- index (published, sort_order), (featured, sort_order), (category_id)
```

> `published = false` 的作品只允许后台读取，前台查询一律带 `published = true`。

**project_blocks**（核心：模块化编辑）

```
id          uuid PK default gen_random_uuid()
project_id  uuid not null references projects(id) on delete cascade
type        text not null     -- 见 4.3
sort_order  int  not null default 0
data        jsonb not null default '{}'::jsonb   -- 各类型自己的负载
visible     boolean not null default true
created_at  timestamptz default now()
updated_at  timestamptz default now()
-- index (project_id, sort_order)
```

设计取舍：**不为每种模块建一张表**。14 种模块建 14 张表会带来大量 join、迁移和类型样板，而模块结构差异只体现在负载字段上。统一用 `type` + `data(jsonb)`，正确性由共享的 Zod schema 保证（写入前校验、读取时也校验并降级容错）。

**media**

```
id           uuid PK default gen_random_uuid()
storage_path text unique not null     -- bucket 内路径
public_url   text not null
kind         text not null            -- 'image' | 'video' | 'pdf'
mime_type    text
file_name    text
size_bytes   bigint
width        int
height       int
duration_ms  int
poster_url   text                     -- 视频封面帧
alt          text
folder       text                     -- 逻辑分组，如 'projects/<id>'
created_at   timestamptz default now()
-- index (kind, created_at desc)
```

**skills**

```
id          uuid PK
kind        text not null       -- 'skill' | 'tool'
group_name  text                -- '视频生成' / '分镜' / '设计' / '工程'
name        text not null
note        text
level       int                 -- 0–5，可空（不强制度量）
sort_order  int not null default 0
published   boolean not null default true
```

**about_profile（单行）**

```
id            int PK default 1 check (id = 1)
headline      text
intro_md      text        -- Markdown 长文
portrait_url  text
location      text
availability  text        -- 如 '接受 2026 Q1 项目'
updated_at    timestamptz default now()
```

**homepage_sections**

```
id          uuid PK
key         text unique not null   -- 'hero' | 'selected_works' | 'workflow' | 'about_preview' | 'skills' | 'contact'
title       text
subtitle    text
visible     boolean not null default true
sort_order  int not null default 0
config      jsonb not null default '{}'::jsonb
```

**workflow_steps**

```
id           uuid PK
title        text not null
description  text
media_url    text
icon         text
sort_order   int not null default 0
published    boolean not null default true
```

**contact_channels**

```
id           uuid PK
type         text not null   -- 'email' | 'wechat' | 'phone' | 'link' | 'qr' | 'social'
label        text not null
value        text
url          text
qr_media_url text
sort_order   int not null default 0
published    boolean not null default true
```

**resume_files**

```
id            uuid PK
original_path text                  -- 原始 PDF，存于【私有 bucket】，公网无任何路径可达
file_name     text
size_bytes    bigint
page_count    int
page_images   jsonb not null default '[]'::jsonb   -- 逐页图片 URL 数组，前台只读这个
is_active     boolean not null default false
uploaded_at   timestamptz default now()
-- unique index on (is_active) where is_active = true  → 保证同时只有一个当前版本
```

> 保留历史版本是为了「换错了还能退回」。原始 PDF 存私有 bucket 仅供后台回滚，前台永远只读取 `page_images`（见 6.8）。

### 4.3 内容模块类型（Block）

| `type` | 中文名 | `data` 负载 |
|---|---|---|
| `heading` | 标题 | `{ text, level }` |
| `text` | 文本 | `{ body }`（Markdown） |
| `image` | 单张图片 | `{ url, alt, caption, ratio }` |
| `gallery` | 多图 | `{ items: [{url, alt, caption}], columns }` |
| `video` | 视频 | `{ url, poster, caption, autoplay, loop }` |
| `image_text` | 图片 + 文字 | `{ image, imageSide, title, body }` |
| `storyboard` | 分镜展示 | `{ items: [{image, shotNo, description, duration}], layout }` |
| `character_design` | 角色设计 | `{ items: [{name, image, description, turnaround: string[]}] }` |
| `scene_design` | 场景设计 | `{ items: [{name, image, description, mood}] }` |
| `ai_workflow` | AI Workflow | `{ steps: [{step, tool, prompt, image, note}] }` |
| `before_after` | 前后对比 | `{ before, after, label }` |
| `quote` | 引言/创作理念 | `{ text, cite }` |
| `stats` | 数据/成果 | `{ items: [{label, value}] }` |
| `divider` | 分隔 | `{ style }` |

TypeScript 侧用判别联合（`type` 作为判别字段），编辑器与渲染器都从 `lib/blocks/registry.ts` 注册表取组件——**以后新增一种模块只改注册表，不碰页面代码**。

### 4.4 行级安全（RLS）

策略：**全表开启 RLS，且不给 anon / authenticated 任何 policy**。

- 效果：即使 `anon` key 泄漏，也读不到、写不了任何一行。
- 所有数据访问只发生在 Next.js 服务端，使用 `service_role`（绕过 RLS）。
- Storage `media` bucket：公开读（前台需要直链图片/视频），写/删仅服务端。

同时保留 `anon` key 不暴露给前端的做法——前台完全不需要它。

---

## 5. 登录认证方案

### 5.1 设计目标

无账号、无邮箱、无注册，只有密码；但**密码绝不能出现在前端代码、前端请求包或环境变量前缀里**。

### 5.2 流程

```
① 管理员打开 /admin/login，提交密码
② Server Action loginAction(password)  ── 服务端执行 ──▶
    a. 限流检查：同 IP 15 分钟内失败 ≥ 5 次 → 拒绝并返回冷却时间
    b. 读取 admin_credentials.password_hash（argon2id）
    c. argon2.verify(hash, password)
    d. 失败 → 写入 admin_login_attempts，返回统一错误文案（不区分「密码错误」与「账号不存在」）
③ 成功 ──▶ jose 签发 JWT { sub:'admin', sv: session_version, iat, exp }
         ──▶ Set-Cookie: portfolio_admin_session=...
             HttpOnly + Secure + SameSite=Lax + Path=/  （有效期 7 天）
④ 之后访问 /admin/* ──▶ middleware 校验 JWT 签名与过期时间
⑤ 所有 Server Action 内部再执行一次 requireAdmin()
```

### 5.3 关键点

| 关注点 | 做法 |
|---|---|
| 密码首次设定 | 环境变量 `ADMIN_PASSWORD` 只在 `admin_credentials` 为空时用于初始化，写入前立即 argon2 哈希；初始化后建议从部署平台删除该变量 |
| 不落明文 | 数据库只存哈希；日志不打印密码；错误文案不泄露细节 |
| 客户端零暴露 | 前端只知道「有个密码框」；哈希比对、密钥、JWT 全在服务端；`lib/auth/*` 加 `server-only` |
| 双重守卫 | middleware 管页面跳转，`requireAdmin()` 管数据写入——缺一不可 |
| 修改密码 | `/admin/settings` 需先验当前密码 → 写新哈希 → `session_version + 1` → 所有旧会话立即失效 |
| 会话时长 | 7 天；可选滑动续期（每次有效请求刷新 exp） |
| 限流 | 基于 `ip_hash` 的失败计数，超出则冷却；同时给登录接口加固定延迟，削弱暴力破解 |
| CSRF | Server Actions 自带 Origin 校验；若使用 Route Handler 则手动校验 `Origin`；Cookie 用 `SameSite=Lax` |
| 暴力破解兜底 | 冷却时间指数增长（5 次 → 1 分钟，10 次 → 15 分钟） |

### 5.4 明确的取舍

- **不用 Supabase Auth**：引入了用户/邮箱/魔法链接的概念，与「一个密码就够」的需求不匹配。
- **不做多用户**：没有角色、没有邀请、没有权限矩阵。
- **不做找回密码**：忘记密码时，通过重新初始化（删除 `admin_credentials` 行 + 重新设置 `ADMIN_PASSWORD`）恢复。这是单管理员场景下最简单可靠的方案。

---

## 6. 图片 / 视频上传方案

### 6.1 为什么不能「上传到 Next.js 再转发」

Vercel/Node 函数请求体默认上限约 4.5MB，而视频动辄几十到几百 MB。若走服务端转发，必然失败或需要额外中转层。

### 6.2 直传三步流程

```
① 申请票据（Server Action）
   后台客户端 → createUploadTicket({ fileName, mimeType, sizeBytes, kind, folder })
   服务端：
     - requireAdmin()
     - 校验 MIME 白名单 + 体积上限
     - 生成路径：<folder>/<uuid>.<ext>   （uuid 保证不可枚举、天然去重）
     - supabase.storage.from('media').createSignedUploadUrl(path)
   返回 → { path, token, publicUrl }

② 直传（浏览器 ↔ Supabase，不经过 Next.js）
   客户端 → uploadToSignedUrl(path, token, file, { onUploadProgress })
   界面 → 进度条、取消、失败重试

③ 登记（Server Action）
   客户端读出图片 width/height、视频 duration（本地解析后一并提交）
   → registerMedia({ path, width, height, durationMs, alt })
   服务端写入 media 表，返回可直接使用的 public_url
```

### 6.3 校验规则

| 类型 | 允许 MIME | 单文件上限 |
|---|---|---|
| 图片 | `image/jpeg` `image/png` `image/webp` `image/avif` `image/gif` | 20 MB |
| 视频 | `video/mp4` `video/webm` `video/quicktime` | 不设业务上限；默认安全天花板 2 GB，后台 `max_upload_mb` 可调 |
| 简历 | `application/pdf` | 20 MB |

超限或类型不符 → 服务端直接拒绝签发票据（前端提示只是体验，安全边界在服务端）。

关于「视频不设大小要求」的落实方式，关键不在放宽限制，而在于认清一件事：**签名直传本身就没有大小上限**。浏览器拿签名 URL 直接 PUT 到 Supabase Storage，全程不经过 Vercel 函数，所以那个 4.5MB 的函数请求体上限根本不适用。默认保留 2GB 天花板纯粹是为了防止票据被滥用（例如密钥泄漏后被拿来当免费网盘），可在后台调高或取消。

### 6.4 视频封面帧

浏览器端自动生成：`<video>` 加载后 seek 到 0.1s → `<canvas>` 取帧 → `toBlob('image/jpeg', 0.85)` → 走同一上传流程 → 写入 `poster_url`。管理员可在媒体库手动替换。

这样前台 `<video>` 有 poster，不会出现黑屏或大片空白加载。

### 6.5 素材删除的引用检查

删除 `media` 前，先查询该 URL 是否仍被 `projects`（封面/预览）或 `project_blocks.data`（jsonb 内）引用：

- 被引用 → 阻止删除并提示「该素材正在被 N 个作品使用」
- 未被引用 → 先删数据库行，再删 Storage 对象（顺序反过来会产生悬空记录）

### 6.6 展示侧性能

- 图片用 `next/image` + `remotePatterns` 白名单 Supabase 域名；若项目开通 Image Transformation，则改用自定义 loader 输出 `?width=` 变体。
- 视频：`preload="metadata"`、`playsInline`、`poster`、首屏不自动播放多路视频；列表页只有 hover 时才加载预览视频。
- 首屏 Hero 视频：静音自动播放、`loop`、带 poster，且必须能被 `prefers-reduced-motion` 关闭。

### 6.7 断点续传与后续增强

**断点续传（因 D4「视频不设大小要求」而升级为重点议题）**

- **主通道**：签名 URL 单次 PUT。无大小限制，实现简单，是 Phase 3 的交付内容。
- **主要缺点**：网络中断后需要从头重传。上次传 1.5GB 到 90% 断线，就得再来一遍。上传期间浏览器标签页也必须保持打开。
- **增强通道**（Phase 7 可选，且必须实测验证）：Supabase 的 TUS 断点续传端点 `storage/v1/upload/resumable` 配合 `tus-js-client`，按 6MB 分片上传，断点可续。
- **这里有个坑，不能想当然直接接**：TUS 需要携带存储鉴权头，而本方案的 RLS 策略对 `anon` 关闭了全部存储权限（见 4.4）。因此启用 TUS 需要先单独设计授权方式（窄范围的签名上传令牌，或只针对某个前缀的临时策略），否则要么接不通，要么被迫把 service_role 密钥暴露到浏览器——后者绝对不做。
- **建议**：先用主通道跑一段时间，看实际失败率再决定要不要做 TUS。如果失败率高，更值得优先考虑的是下面的转码方案。

其他增强：

- **转码 / 自适应码率**：接入 Mux / Cloudflare Stream。如果视频体量确实很大，这比 TUS 更值得优先投入——它同时解决首屏加载慢的问题，而 TUS 只解决上传中断。
- 私密客户项目：改用私有 bucket + 签名 URL（D5 已确认当前不需要）。

### 6.8 简历 PDF「只预览、不可下载」实现方案

三种方案对比：

| 方案 | 做法 | 隐私强度 | Vercel 适配 | 结论 |
|---|---|---|---|---|
| A | PDF 存私有 bucket，服务端以 `Content-Disposition: inline` 流式返回，前端用 iframe 预览 | 低 | 好 | 否 |
| B | 上传时在**浏览器端**用 pdf.js 把每页渲染成图片，前台只展示页面图片 | 高 | 好 | **采用** |
| C | 服务端函数用 pdfjs 转图 | 高 | 差（吃函数内存与时长，Hobby 计划极易超时） | 否 |

方案 A 被否的原因：PDF 字节仍然完整到达浏览器，访客可以直接在 PDF 查看器里点下载，也能复制临时链接。那等于没做保护，与 D3 冲突。

**采用方案 B，完整流程：**

```
后台选择 PDF
  → 浏览器端 pdf.js 解析，逐页渲染到 canvas
  → canvas.toBlob('image/jpeg', 0.9)，生成页面图片（最长边约 2000px）
  → 逐页走已有的签名直传通道，存入 media bucket
  → 写入 resume_files.page_images = [url1, url2, ...]
  → 原始 PDF 存入【私有 bucket】portfolio-private（public = false），仅作后台回滚
  → 前台 /resume 只读取 page_images，渲染为纵向滚动的页面预览
```

关键点：

- 公网**没有任何路径**能拿到 PDF：私有 bucket 不签发任何 URL，只有服务端 `service_role` 能读。
- 前台简历页的观感就是「一页页翻文件」，不需要 PDF 插件，也不受各浏览器 PDF 查看器样式差异影响。
- 代价：简历文字不可选中、不可搜索。对「展示型作品集」这个场景可以接受。
- 后台 Settings 预留 `allow_resume_download`（默认 `false`）。默认严格预览；若哪天需要给招聘方下载，打开开关即可，不需要改代码。

### 6.9 图片与视频的预览保护

**传输层（真正起作用的部分）**

- 前台图片只输出优化后的展示变体（最长边约 2000px），原始大图永不通过公网 URL 提供。
- 视频使用 `controlsList="nodownload"`、`disablePictureInPicture`，界面不出现任何下载入口。
- 若后续个别客户项目需要更强保护，可把该作品视频切到私有 bucket + 短时效签名 URL（列为 Phase 7 可选增强）。

**界面层（提高门槛，不是安全边界）**

- 禁用图片右键菜单、`draggable="false"`、`-webkit-touch-callout: none`、透明遮罩层
- 抑制长按保存的系统提示
- 可选：作品图右下角叠加淡色水印（如 `© 姓名 · 仅供预览`），对客户比稿场景很有效

**必须诚实说明**：截图、开发者工具、录屏都无法防御。以上措施的作用是让访客「不会顺手就存下来」，不是「绝对无法获取」。

---

## 7. 视觉设计方向

### 7.1 设计原则（来自 portfolio-ui）

黑色极简 + 电影感 + 大字号排版 + 作品优先 + 克制动效。判断标准只有一条：**每一个视觉效果都要服务于层级或叙事，否则删掉。**

明确避免：过重的渐变、发光卡片、玻璃拟态、粒子特效、模板化的 SaaS 观感、把简历贴进网页的做法。

### 7.2 颜色 token

```css
--bg:        #0b0b0b;  /* 近黑 */
--surface:   #121212;  /* 卡片/面板 */
--surface-2: #171717;
--text:      #f2f0ea;  /* 暖白，不是纯白 */
--muted:     #969696;
--line:      rgba(242,240,234,0.12);
--accent:    /* 单一克制强调色，取自作品本身，可在后台调整 */
```

### 7.3 排版层级

| 用途 | 尺寸 |
|---|---|
| Hero 主标题 | `clamp(64px, 10vw, 180px)` |
| 区块标题 | `clamp(40px, 6vw, 96px)` |
| 作品标题 | `clamp(32px, 4vw, 72px)` |
| 正文 | 16–20px |
| 元信息 | 11–14px，uppercase 或 mono |

字体：一款 display（标题）+ 一款正文无衬线 + 可选 mono（元信息/标签）。**全站大写标签要少用**。

### 7.4 布局与栅格

- 桌面 12 栏，内容框 1280–1600px
- 大留白、强左右对齐、不对称编辑式构图、文字/媒体交替
- 作品卡片用大编辑式卡片，不用小方块等距网格
- 移动端 16–24px 边距，**重新设计层级**而不是等比缩放

### 7.5 动效

| 场景 | 时长 |
|---|---|
| 微交互 | 120–220ms |
| hover 过渡 | 200–350ms |
| 区块进场 | 500–900ms |
| Hero 入场 | 700–1200ms |

用受控的缓动，不用弹跳；禁止滚动劫持；所有 hover 交互必须有触屏替代方案；全部遵循 `prefers-reduced-motion`。

### 7.6 中文字体方案（纯中文站点专门处理）

中文大字号排版与英文策略不同，且中文字体子集极大，这是本站**最大的性能风险点**。

| 用途 | 建议 |
|---|---|
| 标题（display） | 衬线中文字体（思源宋体 / Noto Serif SC）。大字号配黑色极简，电影感最强 |
| 正文 | 无衬线中文（思源黑体 / Noto Sans SC），字形干净、正文可读性高 |
| 英文与数字点缀 | 一款西文字体（Space Grotesk / Inter），用于年份、元信息、section 编号 |

性能约束：

- **不使用 `next/font/google` 直接加载完整中文包**（单字重数 MB，会严重拖慢首屏）。
- 采用 `next/font/local` 自托管**按需子集**的 woff2（只包含站点实际用到的字符），或用 `unicode-range` 分片加载。
- `font-display: swap`，并配置中文系统字体兜底栈（`PingFang SC` / `Microsoft YaHei`），避免字体加载期间出现空白。
- 字体只用于标题与正文两处；元信息用系统字体，减少请求数。

---

## 8. 开发阶段

> 每个阶段独立可验收，上一阶段验收通过再进下一阶段。

### Phase 0 — 脚手架与设计系统

**交付物**
- Next.js 16 + TypeScript(strict) + Tailwind v4 项目初始化（已完成）
- `globals.css` 设计 token（颜色/字号/间距/圆角）
- 字体加载架构（display + body + mono），收敛到 `lib/fonts.ts` 单一模块
- 测试框架（Vitest + React Testing Library）
- `.env.example`、`.gitignore`
- Supabase 客户端 `lib/supabase/admin.ts`（带 `server-only`）
- git 仓库初始化（否则 AGENTS.md 第 9 条的 `git diff` 检查无法执行）

> shadcn/ui 初始化移至 Phase 3——它只服务后台，Phase 0 的前台不需要它。

**验收**：`pnpm run dev` 可启动；`/` 显示一个用 token 排版的占位 Hero；`pnpm run build` 与 `pnpm run test` 均通过；前端产物中检索不到任何密钥；`server-only` 能真正阻断客户端引用。

### Phase 1 — 数据库与数据结构

**交付物**
- `supabase/migrations/*.sql`：建表、索引、RLS、`updated_at` 触发器
- `supabase/seed.sql`：分类、示例作品（含 portfolio-ui 示例内容）
- `lib/blocks/types.ts` + `schema.ts` + `registry.ts`（14 种 Block 的类型与 Zod 校验）
- `lib/schemas/*`：project / site / skill / contact 等 schema

**验收**：迁移可在空 Supabase 项目上一键执行；seed 后能查到示例数据；Block 的 Zod 校验有单测覆盖合法/非法输入。

### Phase 2 — 认证

**交付物**
- `/admin/login` 页面与服务端密码校验
- `lib/auth/{password,session,guard}.ts`
- `middleware.ts` 保护 `/admin/*`
- 登录限流 + 首次初始化逻辑（`ADMIN_PASSWORD` → 哈希入库）
- `/admin/settings` 中的修改密码

**验收（安全验收）**
- 未登录访问 `/admin` → 跳转登录页
- 直接调用任意 Server Action 未登录 → 被拒
- 前端 bundle 中**搜不到**密码、哈希或密钥
- 连续 5 次错误密码 → 触发冷却
- 改密码后旧会话立即失效

### Phase 3 — 后台骨架与媒体库

**交付物**
- `AdminShell` 布局 + 9 项导航 + Dashboard 骨架
- `/admin/media`：拖拽上传、多选、进度、网格浏览、复制 URL、删除（含引用检查）
- 直传三步流程全部打通
- 视频封面帧自动生成
- Storage 桶规划落地：`media`（公开读，仅存放可公开的展示素材）+ `portfolio-private`（私有，存放简历原始 PDF 等不可公开文件）

**验收**：上传 100MB 视频成功且不经过 Next.js 请求体；刷新后素材仍在；删除被引用素材被正确阻止。

### Phase 4 — 作品管理

**交付物**
- `/admin/projects` 列表：搜索、筛选、拖拽排序、发布/隐藏、精选开关、删除
- `/admin/projects/[id]` 编辑器：基础信息 + Block 模块化编辑器（新增/删除/修改/拖拽排序/临时隐藏）
- 草稿预览

**验收**：能完整创建一个含至少 5 种不同 Block 的作品并保存；刷新后顺序一致；未发布作品在前台不可见。

### Phase 5 — 其余后台模块

**交付物**
- `/admin/homepage`（Hero、区块顺序与显隐、精选指定）
- `/admin/about`、`/admin/skills`、`/admin/resume`、`/admin/contact`
- `/admin/resume` 的「PDF → 逐页图片」转换流程与私有归档（见 6.8）
- `/admin/settings`（站点信息、SEO/OG、强调色、`allow_resume_download` 开关）

**验收**：在不改代码的前提下，能独立完成一次「换 Hero 视频 + 改个人介绍 + 加两项技能 + 替换简历 PDF + 改联系方式」；替换简历后前台预览立即更新为新版本，且**浏览器网络面板中不出现任何 PDF 请求**。

### Phase 6 — 前台

**交付物**
- 首页：Hero / Selected Works / AI Workflow / About 预览 / Skills / Contact
- `/work` 列表（分类筛选）+ `/work/[slug]` 详情（Block 渲染器 + 上/下一个作品）
- `/about`、`/resume`、`/contact`
- 微动效（Hero 入场、区块进场、卡片 hover、图片 clip reveal）
- 中文字体子集与系统字体兜底栈（见 7.6）
- 全站预览保护：无下载入口、右键与拖拽抑制、只输出展示变体图片、视频 `nodownload`
- SEO：动态 metadata、OG image、`sitemap.ts`、`robots.ts`

**验收**：前台完全由数据库驱动；后台改内容后前台立即反映；四种断点（1440/1024/768/390）逐一手工检查通过；站内全页检索不到任何 `<a download>` 或指向原始 PDF 的链接。

### Phase 7 — 打磨与上线

**交付物**
- 无障碍（语义化、键盘导航、focus 可见、alt、reduced-motion）
- 性能（图片尺寸、懒加载、字体加载、代码分割；Lighthouse 桌面 ≥ 90）
- 错误与空状态（无作品、无简历、加载失败）
- Vercel 部署：项目接入、环境变量配置（Production / Preview 分环境）、函数区域选择（贴近 Supabase 区域以降低延迟）、自定义域名与 HTTPS
- 上线前安全检查：构建产物中检索密钥、未登录访问 `/admin` 被拦截、Server Action 直调被拒
- 备份与恢复说明（Supabase 备份策略、内容导出方式、忘记管理员密码的恢复步骤）

**验收**：Lighthouse 性能/无障碍/最佳实践全项达标；断网与空数据场景有体面的兜底界面。

### 阶段依赖

```
Phase 0 ─▶ Phase 1 ─▶ Phase 2 ─▶ Phase 3 ─▶ Phase 4 ─▶ Phase 5 ─▶ Phase 6 ─▶ Phase 7
                          │            │
                          └────────────┴─ 前台开发（Phase 6）需要数据与素材就绪
```

Phase 3 与 Phase 4 之间可以插入一次「用真实素材试跑」，尽早暴露上传与显示问题。

---

## 9. 风险与待确认

### 9.1 决策清单（已全部确认）

| # | 问题 | 结论 | 对方案的影响 |
|---|---|---|---|
| 1 | 语言 | 纯中文 | 单语言内容模型；slug 用拼音 |
| 2 | 部署平台 | Vercel | 媒体必须签名直传；不在服务端做 PDF 转图 |
| 3 | 简历隐私 | 只预览不可下载（全站统一） | PDF 转页面图片；原始 PDF 进私有桶 |
| 4 | 视频体量 | 不做大小要求 | 上传通道按大文件设计；保留可调天花板 2GB；TUS 列为重点增强项 |
| 5 | 草稿素材保密 | 不需要 | 媒体库保持单一公开 bucket，Phase 3 不扩容 |
| 6 | Supabase 项目 | 尚未创建 | 需交付可直接执行的建表 SQL；Phase 1 前须先建好项目 |

**开工前置条件**：第 6 项是唯一的外部依赖。Phase 0（脚手架与设计系统）不需要数据库，可以立即开始；Phase 1 需要你先在 Supabase 建好项目，我交付迁移 SQL 后由你执行。

### 9.2 已识别风险与对策

| 风险 | 影响 | 对策 |
|---|---|---|
| jsonb Block 负载结构漂移 | 前台渲染报错 | 读写两侧都用 Zod 校验；渲染失败时降级跳过该模块而非整页崩 |
| 大视频拖慢首屏 | 体验崩塌 | 直传、poster、懒加载、列表页不预加载视频 |
| 密码方案被绕过 | 内容被篡改 | middleware + `requireAdmin()` 双重守卫；上线前做安全验收 |
| Storage 公开读导致草稿素材可访问 | 客户项目提前泄露 | D5 已确认不需要保密；对象以 UUID 命名，不可枚举。若将来需要，可升级为私有 bucket + 签名 URL |
| 「不可下载」被误解为绝对禁止 | 交付时产生预期落差 | 已在 1.5 与 6.9 明确写清边界：可达成的目标是不提供入口、不暴露原始文件 |
| 简历转图片后文字不可搜索 | 招聘方无法检索关键词 | 已确认为可接受代价；`allow_resume_download` 开关保留退路 |
| 中文字体体积拖慢首屏 | 首屏体验差 | 自托管按需子集 + 系统字体兜底（见 7.6） |
| Vercel 图片优化配额超限 | 上线后图片 402 或降级 | 关注配额；必要时改用 Supabase Image Transformation 自定义 loader |
| 大文件上传中途失败需整体重传 | 上传体验差，大视频尤其明显 | 主通道先上线并统计失败率；若失败率高，优先做转码而非 TUS（见 6.7） |
| Supabase 项目尚未创建 | 阻塞 Phase 1 | Phase 0 不依赖数据库可先做；Phase 1 前需建好项目并执行迁移 SQL |
| 忘记管理员密码 | 无法进入后台 | 提供初始化恢复流程并写入部署文档 |
| 无版本控制 | 误操作无法回退 | 建议 `git init`（见下） |

### 9.3 建议但尚未执行

- **`git init`**：`AGENTS.md` 第 9 条要求「修改完成后检查 git diff」，但当前 `D:\ZUOPINJI` 不是 git 仓库。建议初始化并做首次提交，否则该规则无法执行。**未经你同意我不会执行。**
- 把 `portfolio-ui.zip` 解压安装到 skills 目录，方便以后直接 `$portfolio-ui` 调用。同样等你确认。

---

## 10. 下一步

1. 六项决策已全部锁定，规划文档已同步更新（见 1.5 与 9.1）；
2. `portfolio-ui` skill 已解压安装到本地 skills 目录；
3. 我进入 writing-plans 流程，输出分阶段的详细实施计划；
4. 从 Phase 0 开始按阶段开发，每阶段结束交付并验收；
5. Phase 1 之前，你需要在 Supabase 创建一个项目，我提供建表 SQL 由你执行。
