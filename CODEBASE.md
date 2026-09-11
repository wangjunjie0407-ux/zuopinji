# CODEBASE.md

> 本文件是项目的**代码导航地图**，用于在不扫描整个仓库的前提下快速定位模块、Symbol 与调用关系。
>
> **使用方式**：修改任何功能前，先读本文件定位相关模块，再只读取相关文件。
>
> **维护方式**：增量更新，不整体重写。仅当「新增/删除模块、核心文件变化、核心 Class 变化、重要 Symbol 变化、主要调用关系变化」时追加或修改对应条目。禁止为了更新本文件重新扫描仓库。普通 Bug 修复或内部实现调整，不影响导航信息时无需更新。

---

## 1. 项目概览

| 项 | 值 |
|---|---|
| 项目名 | ZUOPINJI — Portfolio Studio |
| 定位 | 公开作品集前台 + 私人管理后台 CMS |
| 技术栈 | Next.js 15 (App Router) · TypeScript · Tailwind CSS v4 · shadcn/ui · Supabase (Postgres + Storage) |
| 后台入口 | `/admin`（仅密码登录，服务端校验） |
| 规划文档 | `PROJECT_PLAN.md` |
| 协作规则 | `AGENTS.md` |
| 当前阶段 | **Phase 0 未开始** — 仓库中尚无应用代码 |

---

## 2. 当前仓库实际文件

```
ZUOPINJI/
├─ AGENTS.md          # 协作规则
├─ CODEBASE.md        # 本文件：代码导航地图
└─ PROJECT_PLAN.md    # 架构规划与开发阶段
```

**说明**：应用代码（`app/`、`components/`、`lib/`、`server/`、`supabase/`）尚未创建。下方第 3 至第 6 节为**规划中的结构**，模块实现后需把状态标记从 `规划` 改为实际路径，并补全 Symbol 与调用关系。

---

## 3. 目录结构

状态标记：`[规划]` 尚未创建 · `[实现]` 已存在（含实际路径）

```
ZUOPINJI/
├─ app/
│  ├─ (site)/                 [规划] 前台路由组：独立 layout
│  │  ├─ layout.tsx           [规划] 前台根布局（字体、Header/Footer）
│  │  ├─ page.tsx             [规划] 首页
│  │  ├─ work/page.tsx        [规划] 作品列表 + 分类筛选
│  │  ├─ work/[slug]/page.tsx [规划] 作品详情（Block 渲染）
│  │  ├─ about/page.tsx       [规划]
│  │  ├─ resume/page.tsx      [规划]
│  │  └─ contact/page.tsx     [规划]
│  ├─ admin/                  [规划] 后台 Portfolio Studio
│  │  ├─ layout.tsx           [规划] AdminShell（左侧 9 项导航）
│  │  ├─ login/page.tsx       [规划]
│  │  ├─ page.tsx             [规划] Dashboard
│  │  ├─ projects/            [规划] 列表 + [id] 编辑器
│  │  ├─ media/page.tsx       [规划]
│  │  ├─ homepage/page.tsx    [规划]
│  │  ├─ about/page.tsx       [规划]
│  │  ├─ skills/page.tsx      [规划]
│  │  ├─ resume/page.tsx      [规划]
│  │  ├─ contact/page.tsx     [规划]
│  │  └─ settings/page.tsx    [规划]
│  ├─ layout.tsx              [规划] 根布局
│  ├─ globals.css             [规划] 设计 token
│  ├─ sitemap.ts              [规划]
│  └─ robots.ts               [规划]
├─ components/
│  ├─ site/                   [规划] 前台展示组件
│  ├─ blocks/                 [规划] 每种内容模块的渲染组件
│  ├─ admin/                  [规划] 后台组件（Shell/SortableList/MediaPicker）
│  └─ ui/                     [规划] shadcn/ui 生成物（仅后台使用）
├─ lib/
│  ├─ supabase/admin.ts       [规划] service_role 客户端（server-only）
│  ├─ supabase/storage.ts     [规划] bucket 名与路径规则
│  ├─ auth/session.ts         [规划] JWT 签发与校验
│  ├─ auth/guard.ts           [规划] requireAdmin()
│  ├─ auth/password.ts        [规划] argon2id 哈希与比对
│  ├─ blocks/types.ts         [规划] Block 判别联合类型
│  ├─ blocks/schema.ts        [规划] Block Zod 校验
│  ├─ blocks/registry.ts      [规划] Block 注册表（新增模块只改这里）
│  ├─ schemas/                [规划] 各实体 Zod schema
│  ├─ cache/tags.ts           [规划] revalidateTag 常量
│  └─ utils.ts                [规划]
├─ server/
│  ├─ queries/                [规划] 前台只读查询（带 cache tag）
│  └─ actions/                [规划] 后台写操作（Server Actions）
├─ supabase/
│  ├─ migrations/             [规划] SQL 迁移
│  └─ seed.sql                [规划] 初始内容
├─ middleware.ts              [规划] /admin 路由守卫
├─ .env.example               [规划]
├─ AGENTS.md                  [实现]
├─ CODEBASE.md                [实现]
└─ PROJECT_PLAN.md            [实现]
```

---

## 4. 核心模块与职责

| 模块 | 路径 | 职责 | 状态 |
|---|---|---|---|
| 认证 | `lib/auth/*` | 密码哈希比对、JWT 会话、`requireAdmin()` 守卫 | 规划 |
| 守卫中间件 | `middleware.ts` | 拦截 `/admin/*`，未登录跳转登录页 | 规划 |
| 数据访问 | `lib/supabase/admin.ts` | 唯一数据入口，`server-only`，禁止客户端引用 | 规划 |
| 读取层 | `server/queries/*` | 前台只读查询，强制 `published = true`，带 cache tag | 规划 |
| 写入层 | `server/actions/*` | 后台全部写操作，先 `requireAdmin()` 再 Zod 校验 | 规划 |
| Block 系统 | `lib/blocks/*` | 模块类型定义、校验、渲染与编辑组件注册 | 规划 |
| 上传 | `server/actions/upload.ts` + `components/admin/UploadDropzone` | 签名直传三步流程 | 规划 |
| 前台展示 | `components/site/*` + `app/(site)/*` | Hero、作品卡片、Workflow、About、Contact | 规划 |
| 后台界面 | `app/admin/*` + `components/admin/*` | 9 个管理模块 | 规划 |

---

## 5. 重要 Symbol 索引

格式：`Symbol — 文件路径 — 说明`。以下为核心 Symbol 的预期清单，实现后补全实际路径与签名。

| Symbol | 预期路径 | 说明 |
|---|---|---|
| `requireAdmin()` | `lib/auth/guard.ts` | 每个 Server Action 的第一道数据守卫 |
| `getAdminClient()` | `lib/supabase/admin.ts` | service_role 客户端单例 |
| `signSession()` / `verifySession()` | `lib/auth/session.ts` | JWT 签发与校验 |
| `BlockSchema` | `lib/blocks/schema.ts` | Block 判别联合的 Zod schema |
| `BLOCK_REGISTRY` | `lib/blocks/registry.ts` | `type` 到渲染与编辑组件的映射 |
| `createUploadTicket()` | `server/actions/upload.ts` | 签署直传地址 |
| `registerMedia()` | `server/actions/upload.ts` | 上传完成后登记素材 |
| `getPublishedProjects()` | `server/queries/projects.ts` | 前台作品列表 |
| `getProjectBySlug()` | `server/queries/projects.ts` | 前台作品详情 |

---

## 6. 关键调用关系

前台读取：

```
浏览器 → app/(site)/** → server/queries/** → lib/supabase/admin.ts → Supabase
                              ↑ lib/cache/tags.ts 打 cache tag
```

后台写入：

```
表单提交 → server/actions/** → requireAdmin() → Zod 校验 → Supabase → revalidateTag → 返回结果
```

媒体上传：

```
客户端 → createUploadTicket() → Supabase 签名上传地址
客户端 ──直传──▶ Supabase Storage（不经过 Next.js）
客户端 → registerMedia() → media 表
```

权限守卫：

```
请求 /admin/* → middleware.ts → verifySession()
Server Action 调用 → requireAdmin()（不依赖 middleware，必须独立校验）
```

---

## 7. 环境变量

| 变量 | 作用域 | 说明 |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | 公开 | Supabase 项目 URL |
| `SUPABASE_SERVICE_ROLE_KEY` | 仅服务端 | 数据密钥，禁止 `NEXT_PUBLIC_` 前缀 |
| `ADMIN_SESSION_SECRET` | 仅服务端 | JWT 签名密钥 |
| `ADMIN_PASSWORD` | 仅服务端 | 仅用于首次初始化管理员密码 |
| `SUPABASE_MEDIA_BUCKET` | 仅服务端 | 默认 `media` |

---

## 8. 更新日志

只追加与本次变化相关的条目，不重写历史。

| 日期 | 变化类型 | 内容 |
|---|---|---|
| 2026-09-11 | 初始化 | 创建 CODEBASE.md 骨架。仓库尚无应用代码，第 3 至第 6 节为规划结构。同批新增 `PROJECT_PLAN.md`（架构规划）与 `AGENTS.md`（协作规则）。 |
