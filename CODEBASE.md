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
| 技术栈 | Next.js 16 (App Router) · TypeScript (strict) · Tailwind CSS v4 · shadcn/ui（Phase 3 起，仅后台）· Supabase (Postgres + Storage) · pnpm |
| 后台入口 | `/admin`（仅密码登录，服务端校验，Phase 2 实现） |
| 常用命令 | `pnpm run dev` · `pnpm run build` · `pnpm run test` · `pnpm run lint` · `pnpm run check:env` · `pnpm run check:db` |
| 规划文档 | `PROJECT_PLAN.md` |
| 协作规则 | `AGENTS.md` |
| 当前阶段 | **Phase 6 已完成** — 前台正式页面全部上线（首页/作品列表/作品详情/关于/简历/联系 + SEO） |

---

## 2. 当前仓库实际文件

Phase 0 完成后，仓库已包含可运行的应用骨架。本节说明当前状态，第 3 节给出完整目录结构，第 4 节为模块职责，第 5 节为重要 Symbol。

---

## 3. 目录结构

以下条目均已实现并可运行：

```
ZUOPINJI/
├─ app/
│  ├─ (site)/                前台路由组：自己的 layout（页眉/页脚/媒体保护）
│  │  ├─ portfolio.css       仅公开页面的浅色主题、通用页宽、导航与首页页脚
│  │  ├─ page.tsx            首页：作品轮播、精选卡片及附加区块的页脚入口
│  │  ├─ work/page.tsx       作品分组与分类筛选
│  │  ├─ work/[slug]/        page.tsx 作品详情与组间导航，ProjectMedia.tsx 分集播放和剧照切换
│  │  ├─ about/              个人介绍、公开创作步骤 #workflow 及技能 #skills
│  │  ├─ resume/             ResumeViewer.tsx 读当前启用版本的预览图，支持翻页、缩放和全屏
│  │  ├─ contact/            公开联系方式与二维码，CopyContact.tsx 提供复制和手动选择
│  │  └─ not-found.tsx
│  ├─ sitemap.ts / robots.ts
│  ├─ globals.css            设计 token 唯一真源
│  ├─ layout.tsx             前台根布局：lang="zh-CN"、字体类、metadata
│  ├─ admin/
│  │  ├─ layout.tsx          后台根布局
│  │  ├─ login/              登录页（page.tsx 服务端读参数，LoginForm.tsx 客户端表单，actions.ts 校验）
│  │  └─ (studio)/           路由组：URL 仍是 /admin，但只有登录后才能进入
│  │     ├─ layout.tsx       后台外壳：桌面侧边栏 + 移动端横向导航 + 第二道会话守卫 + 退出登录
│  │     ├─ page.tsx         概览：真实统计（作品/素材/站点内容/最近更新）
│  │     ├─ actions.ts       logoutAction
│  │     ├─ settings/        修改管理员密码（版本号 +1 使旧会话失效）
│  │     └─ projects|media|homepage|about|skills|resume|contact/  模块页（media 已实现，其余为占位）
│  └─ favicon.ico
├─ public/media/video/        站点自托管的成品视频（随部署发布，由 CDN 直供）
├─ components/
│  ├─ blocks/                前台模块渲染：TextBlocks / MediaBlocks / DesignBlocks / ProcessBlocks / registry.tsx
│  ├─ site/                 SiteHeader / Hero / CrossfadeImage / SiteSections / ProjectCard / SiteFooter / SkipLink / MediaGuard / RouteProgress
│  ├─ admin/                AdminNav / PageHeader / ModulePlaceholder / MediaLibrary / MediaPicker / ProjectList / ProjectEditor
│  │  └─ media/             upload-one.ts 统一上传入口，compress-video.ts 按需压缩，upload.ts 直传与元数据
│  │  └─ blocks/BlockDataForm.tsx  按 FieldSpec 渲染任意模块的编辑界面（通用渲染器）
│  └─ ui/                   shadcn/ui 生成物（button.tsx），仅后台使用
├─ lib/
│  ├─ fonts.ts               FONT_STACKS / FONT_VARIABLES：字体唯一决策点，注入 <html>
│  ├─ auth/
│  │  ├─ password.ts         argon2id 哈希与校验 + ensureAdminInitialized()（server-only）
│  │  ├─ session.ts          JWT 签发与校验（不加 server-only，middleware 共用）
│  │  ├─ lockout.ts          登录冷却纯逻辑（可单测）
│  │  ├─ rate-limit.ts       限流读写：IP 哈希 + 尝试记录（server-only）
│  │  └─ guard.ts            getAdminSession() / requireAdmin()（server-only）
│  ├─ blocks/                Block 系统：schema.ts（唯一真源）/ types.ts / registry.ts
│  ├─ schemas/               common.ts / project.ts
│  ├─ supabase/admin.ts      getAdminClient()（server-only）
│  └─ media/                  constants.ts（MIME/体积限制）/ self-hosted.ts（成品视频 → 站点内路径映射）
├─ lib/site/                 types.ts 站点内容类型，project-groups.ts 同名归组，project-stills.ts 横版剧照映射
├─ server/
│  ├─ queries/dashboard.ts   getDashboardStats()：概览页真实统计
│  ├─ queries/media.ts       listMedia()：素材库列表
│  ├─ queries/site.ts        getSiteSettings / getAboutProfile / listSkills / listContactChannels / listHomepageSections / listWorkflowSteps / listFeaturedProjects
│  ├─ queries/resume.ts      listResumeFiles()：简历版本历史
│  ├─ queries/public.ts       前台读取层：只读已发布内容与可见模块，且只渲染通过严格校验的模块
│  ├─ actions/site.ts        updateSiteSettings / updateAboutProfile / 技能与联系的增删改排序 / 首页区块与工作流步骤 / 联系方式
│  ├─ actions/resume.ts      createPrivateUploadTicket / saveResumeVersion / activateResumeVersion / deleteResumeVersion
│  ├─ queries/projects.ts    listProjects / listCategories / getProjectDetail / takenSlugs
│  ├─ actions/projects.ts    createProject / updateProjectMeta / setProjectPublished / setProjectFeatured / reorderProjects / deleteProject / saveProjectBlocks
│  └─ actions/media.ts       createUploadTicket / registerMedia / deleteMedia（均经 requireAdmin）
├─ supabase/                 migrations（0001 初始化、0002 存储桶）/ seed.sql
├─ tests/                    11 个测试文件：设计 token、字体、密钥泄漏、SQL 迁移、Block、作品 schema、认证、守卫
├─ scripts/                  check-env.mjs（check:env）/ verify-db.mjs（check:db）
├─ proxy.ts                  页面级守卫（Next 16 起 middleware 改名 proxy）：拦截 /admin/*，只验签名不做查库
├─ 前台说明                  页面强制动态渲染；模块类型用发布态严格校验；媒体做预览保护（禁拖拽/无下载入口/只输出优化尺寸）
├─ components.json           shadcn/ui 配置
├─ vitest.config.mts         jsdom + 原生 tsconfigPaths + server-only 测试替身
├─ tsconfig.json / next.config.ts / postcss.config.mjs / eslint.config.mjs
├─ package.json              scripts: dev / build / start / lint / test / test:watch / check:env / check:db
├─ public/                   portfolio/ 分镜、湖景与 stills/ 作品预览图，pdfjs/pdf.worker.min.mjs 为简历解析 worker
├─ .env.example              环境变量样例（仅键，无真实值）
├─ netlify.toml             部署配置：Next.js Runtime 插件（缺它会被当静态目录发布，全站 404）
├─ DEPLOY.md                部署手册：站点信息、环境变量、密钥轮换、已知限制
├─ AGENTS.md / CODEBASE.md / PROJECT_PLAN.md
└─ docs/superpowers/plans/   各阶段实施计划
```

**尚未创建**（后续阶段）：`app/(site)/`（Phase 6）、`app/admin` 的其余八个模块（Phase 3–5）、`components/blocks/`、`components/admin/`、`components/ui/`（Phase 3）、`lib/cache/`、`server/queries/`、`server/actions/`（Phase 3）

---
## 4. 核心模块与职责

| 模块 | 路径 | 职责 | 状态 |
|---|---|---|---|
| 设计 token | `app/globals.css` | 颜色、字号、间距、动效时长、reduced-motion 降级 | 实现 |
| 字体收敛点 | `lib/fonts.ts` | 自托管中文可变字体（标题衬线 / 正文无衬线）+ 系统兜底栈；以 CSS 变量注入 `<html>` | 实现 |
| 数据访问 | `lib/supabase/admin.ts` | 唯一数据入口，`server-only`，禁止客户端引用 | 实现（骨架） |
| 前台展示 | `app/(site)/*`、`components/site/*` | 六个页面共用导航、媒体保护及浅色主题；工作流与技能移至关于页 | 已实现 |
| 测试 | `tests/*` + `vitest.config.mts` | 单元测试与构建产物安全检查 | 实现 |
| 认证 | `lib/auth/*` | argon2id 密码哈希、JWT 会话、登录冷却、`requireAdmin()` 守卫 | 实现（Phase 2） |
| 守卫中间件 | `middleware.ts` | 拦截 `/admin/*`，未登录跳转登录页 | 实现（Phase 2） |
| 读取层 | `server/queries/*` | 只读查询；`dashboard.ts` 已实现（概览统计），前台查询与 cache tag 待建 | 部分实现 |
| 写入层 | `server/actions/*` | 后台全部写操作，先 `requireAdmin()` 再 Zod 校验 | 规划（Phase 3） |
| 数据库迁移 | `supabase/migrations/*` + `supabase/seed.sql` | 建表、索引、触发器、RLS、种子内容 | 实现（Phase 1） |
| Block 系统 | `lib/blocks/*` | 模块类型定义、校验、注册表（渲染组件在 Phase 6 接入） | 实现（Phase 1） |
| 实体校验 | `lib/schemas/*` | 作品写入校验三档；其余实体随对应后台表单补齐 | 部分实现 |
| 上传 | `server/actions/media.ts` + `components/admin/media/upload-one.ts` | 素材库、素材选择器共用 uploadMediaFile；超过站点 50 MB 阈值的视频先在浏览器调用 compressVideo 制作播放版，再签名直传并登记 | 实现（Phase 3） |

| 后台界面 | `app/admin/*` + `components/admin/*` | 登录、外壳、Dashboard 占位、修改密码已实现；其余八个模块待建 | 部分实现 |

---
## 5. 重要 Symbol 索引

格式：`Symbol — 文件路径 — 说明`

| Symbol | 实际路径 | 说明 |
|---|---|---|
| `getAdminClient()` | `lib/supabase/admin.ts` | 服务端 Supabase 客户端单例（service_role）；文件含 `import 'server-only'`，客户端引用会导致构建失败 |
| `FONT_STACKS` | `lib/fonts.ts` | 字体栈常量，含 `display` / `body` / `mono` |
| `FONT_CLASS` | `lib/fonts.ts` | 挂到 `<html>` 的类名，Phase 6 接入 `next/font/local` 后替换 |
| `hashPassword()` / `verifyPassword()` | `lib/auth/password.ts` | argon2id 哈希与校验，只允许服务端调用 |
| `ensureAdminInitialized()` | `lib/auth/password.ts` | 首次用 ADMIN_PASSWORD 初始化凭据，之后该环境变量可删除 |
| `signSession()` / `verifySessionToken()` | `lib/auth/session.ts` | JWT 签发与校验，middleware 与服务器共用 |
| `getAdminSession()` / `requireAdmin()` | `lib/auth/guard.ts` | 会话守卫；比对数据库 session_version 使旧会话立即失效 |
| `lockoutStatus()` | `lib/auth/lockout.ts` | 登录冷却纯逻辑，15 分钟窗口内失败 5 次锁定 |
| `ADMIN_NAV` / `getNavItem()` / `isNavItemActive()` | `lib/admin/nav.ts` | 九项后台导航的单一来源，侧边栏与页面标题共用 |
| `getDashboardStats()` | `server/queries/dashboard.ts` | 概览页真实统计（作品/素材/站点内容/最近更新） |
| `formatBytes()` | `lib/format.ts` | 字节数可读化 |
| `toSelfHostedVideo()` | `lib/media/self-hosted.ts` | 把对象存储里的成品视频地址换成站点内路径（`/media/video/...`）。调用方：Hero、ProjectCard、ProjectMedia、VideoBlock。数据库仍保存原始地址 |
| `RouteProgress` | `components/site/RouteProgress.tsx` | 手机端跳转反馈：点击站内链接的瞬间显示顶部细进度条，路由变化即收起，30 秒超时兜底。`md:hidden`，电脑端不渲染 |

| `AdminNav` / `ModulePlaceholder` | `components/admin/*` | 后台导航与未开工模块占位 |
| `Hero`、`SelectedWorks` | `components/site/Hero.tsx`、`SiteSections.tsx` | 可键盘切换的轮播和精选卡片；独立主视觉与作品去重 |
| `CrossfadeImage` | `components/site/CrossfadeImage.tsx` | 首页轮播与详情剧照共用，图片加载完毕后淡入，系统减少动态效果时直接切换 |
| `ProjectCard` | `components/site/ProjectCard.tsx`、`Works.module.css` | 首页和作品页共用的卡片，鼠标悬停后按需预览视频 |
| `groupProjects()` | `lib/site/project-groups.ts` | 以去除首尾空格的标题归组，保留组内链接、排序及各自 slug |
| `getProjectStills()` | `lib/site/project-stills.ts` | 仅当视频、封面图及封面帧与原素材匹配时选用横版剧照 |
| `ProjectMedia` | `app/(site)/work/[slug]/ProjectMedia.tsx` | getShowcase 取首个可见正片，回退到封面视频。前两个可见视频的 caption 均为“第 01 集”格式且集号不同时，共用一个播放器并按集切换封面，其他内容交由 BlockRenderer |
| `ResumeViewer`、`CopyContact` | `app/(site)/resume/`、`app/(site)/contact/` | 逐页图片阅读器、联系方式复制 |
| `BLOCK_TYPES` | `lib/blocks/schema.ts` | 14 种模块类型的字面量元组，数据库 CHECK 约束与之逐字一致 |
| `BlockSchema` | `lib/blocks/schema.ts` | 发布态判别联合校验，要求内容完整 |
| `DraftBlockSchema` | `lib/blocks/schema.ts` | 草稿态校验，只校验结构，允许内容不完整 |
| `BLOCK_REGISTRY` | `lib/blocks/registry.ts` | 模块中文标签与默认数据，后台菜单与前台渲染共用 |
| `CreateProjectSchema` / `UpdateProjectSchema` / `PublishProjectSchema` | `lib/schemas/project.ts` | 作品写入的三档校验（草稿 / 局部更新 / 发布） |

**尚未实现**（后续阶段预期出现）：`requireAdmin()`（`lib/auth/guard.ts`）、`signSession()` / `verifySession()`（`lib/auth/session.ts`）、`BlockSchema`（`lib/blocks/schema.ts`）、`BLOCK_REGISTRY`（`lib/blocks/registry.ts`）、`createUploadTicket()` / `registerMedia()`（`server/actions/upload.ts`）、`getPublishedProjects()` / `getProjectBySlug()`（`server/queries/projects.ts`）

---
## 6. 关键调用关系

前台读取：

```
浏览器 → app/(site)/** → server/queries/** → lib/supabase/admin.ts → Supabase
首页 → getHomepageData → listPublicProjects → 精选优先 → groupProjects → 最多 6 组
作品列表和详情 → listPublicProjects → groupProjects → 分类筛选 / 组内直达 / 上一组和下一组
首页附加区块 → SiteFooter → 关于、创作流程、技能与联系；不再使用滚动揭示脚本
浏览器 → toSelfHostedVideo → 匹配的影片用站点 CDN，其余保留原媒体地址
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
| `NEXT_PUBLIC_SITE_URL` | 公开 | 站点正式地址：sitemap 与 robots |

---

## 8. 更新日志

只追加与本次变化相关的条目，不重写历史。

| 日期 | 变化类型 | 内容 |
|---|---|---|
| 2026-09-11 | 初始化 | 创建 CODEBASE.md 骨架。仓库尚无应用代码，第 3 至第 6 节为规划结构。同批新增 `PROJECT_PLAN.md`（架构规划）与 `AGENTS.md`（协作规则）。 |
| 2026-09-11 | Phase 0 完成 | 脚手架（Next.js 16 + TypeScript strict + Tailwind v4 + pnpm，包名 `zuopinji`）；设计 token 落地 `app/globals.css`；字体收敛到 `lib/fonts.ts`；Vitest + RTL 测试框架；Supabase 服务端客户端（经构建验证可阻断客户端引用）；占位 Hero。新增 Symbol：`FONT_STACKS`、`FONT_CLASS`、`getAdminClient`、`Hero`、`SectionTitle`。新增命令：`pnpm run test`。**注意：本机沙箱故障，全部命令需 sandbox_permissions: require_escalated；apply_patch 不可用，文件写入走提权 PowerShell。** |
| 2026-09-11 | Phase 1 完成 | 数据库迁移 `0001_init.sql`（14 表、索引、updated_at 触发器、RLS 全表启用且零策略）与 `0002_storage.sql`（media 公开读 / portfolio-private 私有）；`seed.sql` 幂等种子；Block 系统 `lib/blocks/{schema,types,registry}.ts`（14 种模块，草稿态与发布态两层校验）；`lib/schemas/{common,project}.ts`。新增测试：`sql-migration.test.ts`（PGlite 真实执行 SQL）、`blocks.test.ts`、`project-schema.test.ts`。新增依赖：zod、@electric-sql/pglite（dev）。**注意：迁移尚未在真实 Supabase 项目上执行；`0002_storage.sql` 依赖 storage schema，无法用 PGlite 验证。** |
| 2026-09-11 | Phase 1 真实环境验收 | 用户在 Supabase SQL Editor 执行 0001/0002/seed；`pnpm run check:db` 核对：14 表全部可访问、categories 8 行、projects 1 行、project_blocks 5 行、skills 9 行、workflow_steps 10 行、homepage_sections 6 行、site_settings/about_profile 各 1 行、contact_channels 2 行；media public=true、portfolio-private public=false；匿名请求 HTTP 401。新增维护脚本 `scripts/check-env.mjs` 与 `scripts/verify-db.mjs`（命令 check:env / check:db），二者均不打印密钥内容。 |
| 2026-09-11 | Phase 2 完成 | 认证打通：argon2id 密码哈希（测试断言哈希前缀为 $argon2id$）、jose JWT 会话（7 天）、middleware 页面级守卫、requireAdmin 数据级守卫、IP 哈希登录限流（15 分钟 5 次）、/admin/login 登录页、后台外壳与 Dashboard 占位、/admin/settings 修改密码（session_version+1 使旧会话立即失效）。实测：未登录访问 /admin 与 /admin/settings 均 307 跳转登录页；真实数据库完成密码初始化与校验闭环；构建产物中检索不到任何真实密钥值。测试 11 文件 74 用例。新增依赖：jose、@node-rs/argon2。 |
| 2026-09-11 | shadcn/ui 接入与主题对齐 | 运行 `shadcn init`（新增 components.json、components/ui/button.tsx、lib/utils.ts，依赖 class-variance-authority、shadcn、tw-animate-css）。**该命令改写了 globals.css 与 layout.tsx**：注入了浅色主题变量与 Google Geist 字体。已重构收尾：① 品牌色 `--color-accent` 改名 `--color-brand`、灰色正文 `--color-muted` 改名 `--color-muted-foreground`，避开 shadcn 的 accent（悬停底色）与 muted（浅色背景）语义冲突；② shadcn 全部语义变量映射到深色调色板；③ 撤回 layout.tsx 的 Geist 注入，保留中文字体架构。产物 CSS 中已无 `oklch(1 0 0)` 浅色默认值。测试 12 文件 77 用例。 |
| 2026-09-11 | Phase 3 后台外壳完成 | 新增 `lib/admin/nav.ts`（九项导航单一来源）、`components/admin/{AdminNav,ModulePlaceholder}.tsx`、`lib/format.ts`、`server/queries/dashboard.ts`；重写后台外壳（桌面侧边栏 + 移动端横向滚动导航 + 退出登录）与概览页（作品/素材/站点内容三组真实统计 + 最近更新列表）；补建七个模块页避免 404。实测：未登录九个模块全部 307 跳转；自签会话令牌后九个模块全部 200 且品牌与导航齐全；概览页渲染真实数据（含示例作品）；服务端日志无错误。 |
| 2026-09-11 | 字体层重做 + 登录页视觉 | 用户实测反馈「界面难看」。根因是中文使用 Windows 系统字体（微软雅黑）+ 登录页误用 96px 区块标题。接入 `@fontsource-variable/noto-serif-sc`（标题衬线）与 `@fontsource-variable/noto-sans-sc`（正文），自托管不依赖 Google Fonts；可变字体 6.1MB 对比静态 83MB。字体栈改为 TS 单一来源、以 CSS 变量注入 `<html>`，消除此前的 CSS/TS 重复。重做登录页：品牌页眉、衬线大标题、无边框下划线输入框、实心按钮、顶部径向光晕。产物含 202 个 woff2 分片与 unicode-range，CSS 215KB。 |
| 2026-09-11 | Phase 3 完成（媒体库与直传） | 新增 `lib/media/{constants,types}.ts`、`server/actions/media.ts`（createUploadTicket / registerMedia / deleteMedia）、`server/queries/media.ts`、`components/admin/{PageHeader,MediaLibrary}.tsx` 与 `components/admin/media/upload.ts`；`next.config.ts` 开放 Supabase Storage 域名给 next/image；后台外壳、概览页、占位页、设置页统一到同一套视觉语言。直传实测（真实数据库+真实存储）：签发 → 纯 PUT（不带任何密钥）→ 登记 → 被引用时拒绝删除并列出引用来源 → 取消引用后删除成功 → 数据库行与存储对象均清除；白名单外 MIME 与超限体积在票据阶段被拒。测试 12 文件 79 用例。 |
| 2026-09-11 | Phase 4 上半：作品数据层与列表页 | 新增 `lib/slug.ts`（中文标题经 pinyin-pro 转拼音 slug，含去重）、`lib/projects/types.ts`、`server/queries/projects.ts`（列表/分类/详情/已占 slug；模块读取走草稿态并在单个模块解析失败时降级跳过）、`server/actions/projects.ts`（七个写入动作，全部经 requireAdmin；发布走严格校验）、`components/admin/ProjectList.tsx`（dnd-kit 拖拽排序 + 键盘传感器、发布/精选开关、删除确认、新建后跳转编辑）。新增依赖：pinyin-pro、@dnd-kit/core、@dnd-kit/sortable、@dnd-kit/utilities。顺带清理：lint 0 警告，Vitest 默认环境改 node（仅组件测试用 jsdom），测试从 5.01s 降到 3.53s。测试 13 文件 88 用例。 |
| 2026-09-11 | Phase 4 完成 | 新增 `lib/blocks/fields.ts`（FieldSpec 字段描述体系）、`components/admin/blocks/BlockDataForm.tsx`（通用表单渲染器）、`components/admin/MediaPicker.tsx`、`components/admin/ProjectEditor.tsx`、`app/admin/(studio)/projects/[id]/page.tsx`；注册表中为 14 种模块声明编辑字段；作品列表补齐搜索与筛选（筛选时自动禁用拖拽）。端到端实测（真实数据库）：拼音 slug 自动生成、无封面时发布被拒、写入 5 种模块并读回顺序一致、倒序保存后顺序确实改变、模块隐藏状态持久化、补封面后发布成功、删除后查不到。测试 13 文件 88 用例，lint 0 警告。 |
| 2026-09-11 | Phase 5 完成 | 新增 `lib/site/types.ts`、`server/queries/{site,resume}.ts`、`server/actions/{site,resume}.ts`、`components/admin/{fields.jsx,AboutForm,SkillsManager,ContactManager,SiteSettingsForm,HomepageManager,ResumeManager}.tsx`；九个后台模块全部可用。简历模块在浏览器端用 pdf.js 把 PDF 逐页渲染成图片，原始 PDF 存进 portfolio-private 私有桶（公网无任何读取路径）。**同时修正 Next 16 的重大变更：middleware.ts 已弃用，迁移为 proxy.ts（导出函数改名 proxy），迁移后访问控制复测正常。** 新增依赖 pdfjs-dist 6.3.289。lint 0 警告 0 错误，测试 13 文件 88 用例。 |
| 2026-09-11 | Phase 6 完成（前台） | 新增 `server/queries/public.ts`（前台读取层）、`components/blocks/*`（14 种模块的前台渲染，各写各的版式）、`components/site/{SiteHeader,SiteFooter,MediaGuard,ProjectCard,SiteSections}.tsx`、重写 `Hero.tsx`、新增 `app/(site)/` 全部页面与 `app/{sitemap,robots}.ts`，删除旧占位首页与已无用的 SectionTitle。首页区块顺序与显隐完全由数据库驱动。实测：首页/作品列表/作品详情/关于/联系全部 200 且内容命中；sitemap 含作品地址；robots 禁止收录 /admin；预览保护在真实媒体下验证（首页卡片与详情页封面均 draggable=false、无 download 属性、图片经 next/image 优化而非原图直链）。测试 13 文件 87 用例，lint 0 警告。 |
| 2026-09-12 | 媒体改为同域转发（部署到 Netlify） | 站点上线 Netlify（`zuopinji04.netlify.app`），新增 `netlify.toml`（`@netlify/plugin-nextjs`，缺它会把 `.next` 当静态目录发布导致全站 404）与 `DEPLOY.md`。**本次根因**：手机端在非公司网络下两条作品视频都播不出来；服务端实测无问题（moov 前置、6 种 Range 形式全部 206、容器结构正常、封面仅 33KB），差异只在「手机到境外对象存储的通路」。新增 `lib/media/url.ts`（`toSiteMediaUrl` / `withSiteMediaUrls`）与 `server/queries/public-content.ts`（前台唯一出口），`app/(site)/**` 全部改为从 `public-content` 读取，后台仍用原始直链（改写会使上传登记与引用检查的字符串比对失效）；`app/layout.tsx` 增加 `metadataBase`。新增 `tests/media-url.test.ts`（8 用例，锁定私有桶与外部地址不得被改写）。测试 14 文件 95 用例，lint 0。 |
| 2026-09-12 | 首页精选作品改版（视觉 + 手机端自动播放） | 用户反馈「同为精选作品，两个卡片尺寸差一倍」。根因是 `SiteSections.tsx` 里的 `index % 3 === 0 ? 'md:col-span-2'` —— 每第三个作品横跨两列，2 个精选时第一个占满整行、第二个只占一半。改为**单列全宽**（实测两个卡片均 1360×765，画幅 16:9 = 源片原始比例，不再裁画面）；`ProjectCard` 画幅由 16:10 改 16:9，标题排版改为「编号 + 标题（左）/ 分类·年份（右）」一行。同时新增手机端预览视频的视口自动播放：无悬停能力的设备滑到屏幕中间自动静音播放、滑出即卸载（实测顶部分钟无 video 元素、中间 paused=false/Muted=true/进度推进、滑回顶部元素移除），并遵守 prefers-reduced-motion 与 navigator.connection.saveData。lint 0，测试 14 文件 95 用例，构建通过。 |
| 2026-09-12 | **撤销**媒体同域转发（性能事故） | 上午为绕开「手机直连境外对象存储慢」而把媒体改走 `本站域名/media/*` 转发。上线后用户实测反馈：站内跳转极慢、点击无反馈、鼠标悬停预览与作品页视频都播不动。根因：媒体与页面被放到同一域名后，大文件下载占满该域名的连接，页面导航请求被挤在后面（原先媒体在另一个域名，两者互不影响）。回滚范围：`netlify.toml` 删除 `[[redirects]]`、`app/(site)/**` 与 `app/layout.tsx` 恢复原样、删除 `lib/media/url.ts`、`server/queries/public-content.ts`、`tests/media-url.test.ts` 与临时诊断页 `public/diag.html`。**数据侧启发**：本机对该媒体的直连实测 2.5–3.8 MB/s，而经 Netlify 转发只有 40 KB/s；Netlify 自己的静态文件在同一条网络下也只有 34 KB/s，说明该数字取决于本机到 Netlify 的路由，不能用来判断用户侧。未解决项：非公司网络下手机播放作品视频仍然不可用，需另择托管方案。测试 13 文件 87 用例，lint 0。 |
| 2026-09-12 | 视频改站点自托管 + 手机端跳转反馈 | 承接上一条：非公司网络下手机播放作品视频仍不可用，而反向代理方案会造成跳转变慢。本次改法：把成品视频放进 `public/media/video/`（`qi-shi-yu-hei-long.mp4` 36.8MB、`xiao-xiao-ren.mp4` 7.5MB）随部署发布，由 CDN 直接提供（静态文件、支持分段、可缓存），新增 `lib/media/self-hosted.ts` 做文件名到站点路径的映射，接入 `Hero`、`ProjectCard`、`VideoBlock` 三处；`netlify.toml` 增加 `/media/video/*` 的缓存头。数据库与后台仍保存原始地址（上传登记与引用检查依赖字符串比对）。另新增 `RouteProgress`：手机端点击站内链接的瞬间显示顶部细进度条，路由变化即收起，30 秒超时兜底，`md:hidden` 只影响手机端。实测：首页与作品页视频地址已是 `/media/video/...`，`Range: bytes=0-1023` 返回 206 且带正确 Content-Range；手机端滑到中间自动播放（1878x1080 在播）；点击后 0.3 秒进度条出现（宽 98px 高 3px，顶部），5 秒后自动收起。lint 0，测试 13 文件 87 用例，构建通过。**遗留**：《小小人》那条是 H.265/HEVC，多数手机浏览器无法解码，需重新导出为 H.264。 |
