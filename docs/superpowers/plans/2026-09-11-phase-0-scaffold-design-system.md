# Phase 0：脚手架与设计系统 实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 搭出一个能跑、能构建、能部署的 Next.js 空壳，并把整站视觉基础（颜色、字号、间距、字体架构、动效降级）固化成一套设计 token，再配上一套测试框架。

**Architecture:** Next.js 15 App Router 单仓库，前台与后台通过路由组隔离（Phase 0 只建前台）。设计 token 写在 `app/globals.css` 的 Tailwind v4 `@theme` 里，作为全站唯一视觉真源。字体用系统兜底栈，但收敛到 `lib/fonts.ts` 一处，便于 Phase 6 换成自托管子集。Supabase 服务端客户端在本阶段只建立文件与安全约束，不真正连接数据库。

**Tech Stack:** Next.js 15 (App Router) · TypeScript (strict) · Tailwind CSS v4 · Vitest + React Testing Library · npm

**Spec:** `PROJECT_PLAN.md`（第 1.5、2、7 节为本计划的直接依据）

**前置依赖:** 无。Phase 0 不依赖 Supabase 项目，也不依赖任何外部素材。

---

## 全局约束

以下为 `PROJECT_PLAN.md` 的项目级要求，每个任务都隐含包含本节。数值均为原文照录。

- 语言：**纯中文**，不做双语。
- 部署目标：**Vercel**。
- **全站仅预览，不可下载**：任何页面不得出现下载入口。
- 前台视觉：高级、黑色极简、电影感、大字号排版、作品优先、微动效。
- 颜色 token：`--bg: #0b0b0b`、`--surface: #121212`、`--text: #f2f0ea`、`--muted: #969696`。
- 字号层级：Hero `clamp(64px, 10vw, 180px)`、区块标题 `clamp(40px, 6vw, 96px)`、作品标题 `clamp(32px, 4vw, 72px)`、正文 16–20px、元信息 11–14px。
- 动效时长：微交互 120–220ms、hover 200–350ms、区块进场 500–900ms、Hero 入场 700–1200ms；必须尊重 `prefers-reduced-motion`。
- 中文字体：**不得用 `next/font/google` 直接加载完整中文包**；字体定义收敛到单一模块。
- 密钥：任何密钥不得使用 `NEXT_PUBLIC_` 前缀；`lib/supabase/admin.ts` 必须 `import 'server-only'`。
- shadcn/ui **仅用于后台**，Phase 0 不安装；前台视觉不使用 shadcn 卡片。
- 目录结构：`app/` 位于仓库根目录（不使用 `src/`）。
- 包管理器：`npm`。

## 本计划的产出边界

Phase 0 只交付「空壳 + 设计系统 + 测试框架」。以下内容**明确不在本阶段**：

- 不建数据库、不写迁移（Phase 1）
- 不做登录（Phase 2）
- 不装 shadcn/ui（Phase 3）
- 不接任何真实内容（Phase 4 至 Phase 5）
- 不做完整视觉打磨与自托管字体子集（Phase 6）

## 后续阶段计划（各自单独成文）

按 writing-plans 规范，每个阶段在开工前单独出一份可独立交付、可独立测试的计划：

| 阶段 | 计划文件（届时创建） |
|---|---|
| Phase 1 数据库与数据结构 | `docs/superpowers/plans/YYYY-MM-DD-phase-1-database.md` |
| Phase 2 认证 | `docs/superpowers/plans/YYYY-MM-DD-phase-2-auth.md` |
| Phase 3 后台骨架与媒体库 | `docs/superpowers/plans/YYYY-MM-DD-phase-3-admin-media.md` |
| Phase 4 作品管理 | `docs/superpowers/plans/YYYY-MM-DD-phase-4-projects.md` |
| Phase 5 其余后台模块 | `docs/superpowers/plans/YYYY-MM-DD-phase-5-admin-modules.md` |
| Phase 6 前台 | `docs/superpowers/plans/YYYY-MM-DD-phase-6-site.md` |
| Phase 7 打磨与上线 | `docs/superpowers/plans/YYYY-MM-DD-phase-7-polish-deploy.md` |

---

## 文件结构

本阶段创建或修改的文件，以及各自职责：

| 文件 | 职责 |
|---|---|
| `package.json` | 依赖与脚本（`dev` / `build` / `start` / `lint` / `test`） |
| `tsconfig.json` | TypeScript strict 配置与 `@/*` 路径别名 |
| `next.config.ts` | Next.js 配置（Phase 0 只预留 Supabase 图片域名注释位） |
| `postcss.config.mjs` | Tailwind v4 的 PostCSS 插件 |
| `app/layout.tsx` | 根布局：`<html lang="zh-CN">`、字体类、metadata |
| `app/page.tsx` | 首页占位：只渲染一个用真实 token 排版的 Hero |
| `app/globals.css` | **全站设计 token 唯一真源**（颜色、字号、间距、动效降级） |
| `lib/fonts.ts` | 字体唯一收敛点：系统兜底栈 + 未来子集字体的接入位 |
| `lib/supabase/admin.ts` | 服务端 Supabase 客户端（`server-only`），Phase 0 只建约束 |
| `components/site/Hero.tsx` | 占位 Hero 组件，用于验证 token 真的生效 |
| `components/site/SectionTitle.tsx` | 区块标题组件，验证第二级字号层级 |
| `vitest.config.ts` | Vitest 配置（jsdom + 路径别名） |
| `tests/setup.ts` | 测试环境初始化（jest-dom 匹配器） |
| `tests/design-tokens.test.ts` | 断言 token 值符合规范 |
| `tests/hero.test.tsx` | 断言 Hero 渲染层级与文案 |
| `tests/no-secrets-in-bundle.test.ts` | 断言构建产物中不含密钥字样 |
| `.env.example` | 环境变量样例（只有键，没有值） |
| `.gitignore` | 忽略 `node_modules`、`.next`、`.env*.local` |

---

## 关于联网

本阶段所有 `npm` 命令都需要联网，在当前沙箱下会被拒绝。执行到这些步骤时会再次向你请求授权，这是预期行为，不是故障。

## 推荐执行顺序

任务编号按内容归类，但存在两处依赖，实际按下面的顺序执行：

```
Task 0 → Task 1 → Task 4 → Task 3 → Task 2 → Task 5 → Task 6 → Task 7
```

原因：Task 2 与 Task 3 的测试都要靠 Task 4 建立的测试框架才能运行；而 Task 4 的冒烟测试中有一条用例需要 `lib/fonts.ts`（Task 3 的产出），因此 Task 4 跑完时该条用例会暂时失败，属于预期，Task 3 完成后即转绿。

---

## Task 0：初始化 git 仓库

`AGENTS.md` 第 9 条要求「修改完成后检查 git diff」，而当前 `D:\ZUOPINJI` 不是 git 仓库，该规则目前无法执行。本计划包含大量提交步骤，因此必须先建仓库。

**Files:**

- Create: `.gitignore`

**Interfaces:**

- Consumes: 无
- Produces: 一个可提交的 git 仓库，供后续所有任务的提交步骤使用

- [ ] **Step 1: 确认当前目录确实不是 git 仓库**

Run: `git rev-parse --is-inside-work-tree`

Expected: 输出 `fatal: not a git repository (...)`，退出码非 0

- [ ] **Step 2: 写 `.gitignore`**

```gitignore
# 依赖
/node_modules

# Next.js
/.next
/out
/build
next-env.d.ts

# 环境变量（绝不提交）
.env
.env.local
.env*.local

# 日志
npm-debug.log*
yarn-error.log*

# 编辑器与系统
.DS_Store
Thumbs.db
.idea
.vscode/*
!.vscode/extensions.json

# 测试与覆盖率
/coverage
```

- [ ] **Step 3: 初始化仓库并做首次提交**

```powershell
git init
git add .gitignore AGENTS.md CODEBASE.md PROJECT_PLAN.md docs
git commit -m "chore: init repo with project docs"
```

Expected: 提交成功，`git status` 显示工作区干净

- [ ] **Step 4: 验证仓库可用**

Run: `git log --oneline -1`

Expected: 输出刚才的提交记录

---

## Task 1：Next.js + TypeScript + Tailwind v4 脚手架

**Files:**

- Create: `package.json`、`tsconfig.json`、`next.config.ts`、`postcss.config.mjs`、`app/layout.tsx`、`app/page.tsx`、`app/globals.css`、`eslint.config.mjs`
- Modify: `.gitignore`（脚手架会追加内容）
- Test: `npm run build`

**Interfaces:**

- Consumes: Task 0 的 git 仓库
- Produces: `npm run dev` 与 `npm run build` 可用的项目骨架；`@/*` 别名指向仓库根目录

- [ ] **Step 1: 把已有文档临时移出，避免脚手架冲突**

`create-next-app` 在非空目录下会拒绝执行，而这三个 `.md` 不在它的白名单里，所以先搬走。

```powershell
$stash = Join-Path $env:TEMP "zuopinji-docs-stash"
New-Item -ItemType Directory -Path $stash -Force | Out-Null
Move-Item -LiteralPath "D:\ZUOPINJI\AGENTS.md", "D:\ZUOPINJI\CODEBASE.md", "D:\ZUOPINJI\PROJECT_PLAN.md" -Destination $stash -Force
Move-Item -LiteralPath "D:\ZUOPINJI\docs" -Destination $stash -Force
Get-ChildItem -Force "D:\ZUOPINJI"
```

Expected: 只剩 `.git`、`.gitignore`

- [ ] **Step 2: 运行脚手架**

```powershell
npx --yes create-next-app@latest "D:\ZUOPINJI" --ts --tailwind --app --no-src-dir --import-alias "@/*" --eslint --use-npm --yes
```

Expected: 安装完成并输出 `Success! Created ...`

- [ ] **Step 3: 恢复文档**

```powershell
$stash = Join-Path $env:TEMP "zuopinji-docs-stash"
Move-Item -LiteralPath "$stash\AGENTS.md", "$stash\CODEBASE.md", "$stash\PROJECT_PLAN.md" -Destination "D:\ZUOPINJI" -Force
New-Item -ItemType Directory -Path "D:\ZUOPINJI\docs" -Force | Out-Null
Move-Item -LiteralPath "$stash\docs\superpowers" -Destination "D:\ZUOPINJI\docs" -Force
Remove-Item -LiteralPath $stash -Recurse -Force
Get-ChildItem -Force "D:\ZUOPINJI"
```

Expected: 三个 `.md` 与 `docs\` 都回到根目录，且 `app/`、`package.json` 等同时存在

> 注意：`Remove-Item` 的目标由 `$stash` 变量拼出，执行前先 `Get-ChildItem $stash` 确认里面只剩已搬空的目录。

- [ ] **Step 4: 确认 Tailwind 是 v4**

Run: `npm ls tailwindcss`

Expected: 版本号形如 `tailwindcss@4.x.x`

若脚手架给的是 v3，则执行 `npm install tailwindcss@latest @tailwindcss/postcss@latest`，并把 `app/globals.css` 首行改成 `@import "tailwindcss";`、`postcss.config.mjs` 改为使用 `@tailwindcss/postcss`。

- [ ] **Step 5: 确认 TypeScript 为 strict**

打开 `tsconfig.json`，确认 `compilerOptions.strict` 为 `true`。若缺失则补上。

- [ ] **Step 6: 构建验证**

Run: `npm run build`

Expected: 构建成功，输出路由列表

- [ ] **Step 7: 提交**

```powershell
git add -A
git commit -m "chore: scaffold Next.js 15 + TypeScript + Tailwind v4"
```

---

## Task 2：设计 token 与 Tailwind 主题映射

本任务把 `PROJECT_PLAN.md` 第 7.2 与 7.3 节的数值固化成代码。这是全站视觉的唯一真源：后续所有组件只允许引用 token，不允许写死颜色或字号。

**Files:**

- Modify: `app/globals.css`（整体重写）
- Test: `tests/design-tokens.test.ts`

**Interfaces:**

- Consumes: Task 1 的 Tailwind v4 环境
- Produces: 可在任意组件中使用的工具类 `bg-bg`、`bg-surface`、`bg-surface-2`、`text-ink`、`text-muted`、`border-line`、`text-accent`、`font-display`、`font-body`、`font-mono`、`text-hero`、`text-section`、`text-project`、`text-body`、`text-meta`、`py-section`、`py-section-sm`

- [ ] **Step 1: 写失败测试**

创建 `tests/design-tokens.test.ts`：

```ts
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const css = readFileSync(join(process.cwd(), 'app', 'globals.css'), 'utf8')

describe('设计 token', () => {
  it('包含规范要求的四个基础颜色', () => {
    expect(css).toContain('--color-bg: #0b0b0b')
    expect(css).toContain('--color-surface: #121212')
    expect(css).toContain('--color-ink: #f2f0ea')
    expect(css).toContain('--color-muted: #969696')
  })

  it('包含三级大字号层级', () => {
    expect(css).toContain('--text-hero: clamp(64px, 10vw, 180px)')
    expect(css).toContain('--text-section: clamp(40px, 6vw, 96px)')
    expect(css).toContain('--text-project: clamp(32px, 4vw, 72px)')
  })

  it('包含动效时长 token', () => {
    expect(css).toContain('--duration-micro: 160ms')
    expect(css).toContain('--duration-hover: 280ms')
    expect(css).toContain('--duration-reveal: 700ms')
    expect(css).toContain('--duration-hero: 1000ms')
  })

  it('尊重 prefers-reduced-motion', () => {
    expect(css).toContain('prefers-reduced-motion: reduce')
  })
})
```

> 该测试依赖 Task 4 建立的测试框架。若 Task 4 尚未完成，可先跳到 Task 4 再回来执行本任务的测试步骤。

- [ ] **Step 2: 运行测试确认失败**

Run: `npx vitest run tests/design-tokens.test.ts`

Expected: FAIL，报告 token 未找到

- [ ] **Step 3: 重写 `app/globals.css`**

```css
@import "tailwindcss";

@theme {
  /* 颜色：近黑基底 + 暖白文字 */
  --color-bg: #0b0b0b;
  --color-surface: #121212;
  --color-surface-2: #171717;
  --color-ink: #f2f0ea;
  --color-muted: #969696;
  --color-line: rgba(242, 240, 234, 0.12);
  --color-accent: #c8a24a;

  /* 字体：全部走变量，Phase 6 换子集字体时只改这里 */
  --font-display: var(--font-display-stack);
  --font-body: var(--font-body-stack);
  --font-mono: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;

  /* 字号层级（PROJECT_PLAN 7.3） */
  --text-hero: clamp(64px, 10vw, 180px);
  --text-hero--line-height: 0.92;
  --text-hero--letter-spacing: -0.02em;

  --text-section: clamp(40px, 6vw, 96px);
  --text-section--line-height: 1;
  --text-section--letter-spacing: -0.01em;

  --text-project: clamp(32px, 4vw, 72px);
  --text-project--line-height: 1.05;

  --text-body: 18px;
  --text-body--line-height: 1.7;

  --text-meta: 12px;
  --text-meta--line-height: 1.4;
  --text-meta--letter-spacing: 0.08em;

  /* 间距节奏：桌面 96–180px，移动 64–96px */
  --spacing-section: clamp(96px, 12vw, 180px);
  --spacing-section-sm: clamp(64px, 8vw, 96px);

  /* 动效时长（PROJECT_PLAN 7.5） */
  --duration-micro: 160ms;
  --duration-hover: 280ms;
  --duration-reveal: 700ms;
  --duration-hero: 1000ms;
  --ease-cinematic: cubic-bezier(0.22, 1, 0.36, 1);
}

:root {
  --font-display-stack: "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei",
    "Noto Sans SC", system-ui, sans-serif;
  --font-body-stack: "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei",
    "Noto Sans SC", system-ui, sans-serif;

  color-scheme: dark;
}

html {
  background-color: var(--color-bg);
}

body {
  background-color: var(--color-bg);
  color: var(--color-ink);
  font-family: var(--font-body);
  font-size: var(--text-body);
  -webkit-font-smoothing: antialiased;
  text-rendering: optimizeLegibility;
}

*:focus-visible {
  outline: 2px solid var(--color-ink);
  outline-offset: 3px;
}

@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```

> 说明：`--color-accent` 暂用暖金色 `#c8a24a` 占位。它是 token 而非硬编码，Phase 5 会由后台写入数据库并由根布局注入覆盖，因此这里可以安全地先给默认值。

- [ ] **Step 4: 运行测试确认通过**

Run: `npx vitest run tests/design-tokens.test.ts`

Expected: PASS，4 个用例全绿

- [ ] **Step 5: 用构建验证 Tailwind 真的认识这些 token**

在 `app/page.tsx` 里临时写一个使用 `bg-surface text-hero font-display` 的元素，然后运行 `npm run build`。

Expected: 构建成功且无 unknown utility 警告

- [ ] **Step 6: 提交**

```powershell
git add app/globals.css tests/design-tokens.test.ts
git commit -m "feat: add design tokens for cinematic dark theme"
```

---

## Task 3：字体架构收敛点

中文字体是本站最大的性能风险点（`PROJECT_PLAN.md` 7.6）。本任务先把「字体从哪里来」收敛到一个模块，Phase 6 做视觉打磨时只改这个文件。

**Files:**

- Create: `lib/fonts.ts`
- Modify: `app/layout.tsx`
- Test: `tests/fonts.test.ts`

**Interfaces:**

- Consumes: Task 2 的 `--font-display` 与 `--font-body` 变量
- Produces: `FONT_STACKS`（含 `display`、`body`、`mono` 三个字符串常量）与 `FONT_CLASS`（字符串，挂到 `<html>` 上）

- [ ] **Step 1: 写失败测试**

创建 `tests/fonts.test.ts`：

```ts
import { describe, expect, it } from 'vitest'
import { FONT_CLASS, FONT_STACKS } from '@/lib/fonts'

describe('字体架构', () => {
  it('提供 display 与 body 两套栈', () => {
    expect(FONT_STACKS.display).toContain('Microsoft YaHei')
    expect(FONT_STACKS.body).toContain('Microsoft YaHei')
  })

  it('包含中文系统字体兜底', () => {
    expect(FONT_STACKS.display).toContain('PingFang SC')
    expect(FONT_STACKS.body).toContain('PingFang SC')
  })

  it('不直接依赖完整中文 Web 字体包', () => {
    expect(FONT_STACKS.display).not.toContain('Noto Serif SC')
    expect(FONT_CLASS).toBeTypeOf('string')
  })
})
```

- [ ] **Step 2: 运行测试确认失败**

Run: `npx vitest run tests/fonts.test.ts`

Expected: FAIL，找不到模块 `@/lib/fonts`

- [ ] **Step 3: 创建 `lib/fonts.ts`**

```ts
/**
 * 全站字体的唯一收敛点。
 *
 * Phase 0 使用系统字体栈，理由是：
 * 1. 中文字体完整包体积可达数 MB，直接加载会严重拖慢首屏；
 * 2. 自托管子集需要先确定站点实际使用的字符集，那是 Phase 6 视觉打磨阶段的工作；
 * 3. 现阶段把「字体定义在哪」固定下来，比提前选字体更重要。
 *
 * Phase 6 更换为自托管子集字体时，只修改本文件：
 * 用 next/font/local 引入 public/fonts/ 下的 woff2，并把它接到下面的常量上。
 */

export const FONT_STACKS = {
  display:
    '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans SC", system-ui, sans-serif',
  body: '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans SC", system-ui, sans-serif',
  mono: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
} as const

/** 挂到 html 元素上的类名。Phase 6 接入 next/font/local 后，这里换成字体变量类。 */
export const FONT_CLASS = ''
```

- [ ] **Step 4: 在根布局应用字体**

`app/layout.tsx` 改为：

```tsx
import type { Metadata } from 'next'
import { FONT_CLASS } from '@/lib/fonts'
import './globals.css'

export const metadata: Metadata = {
  title: '作品集',
  description: 'AI 视觉创作作品集',
}

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN" className={FONT_CLASS}>
      <body>{children}</body>
    </html>
  )
}
```

`lang="zh-CN"` 是纯中文站点的硬要求，也影响系统字体选择与屏幕阅读器读音。

- [ ] **Step 5: 运行测试确认通过**

Run: `npx vitest run tests/fonts.test.ts`

Expected: PASS

- [ ] **Step 6: 提交**

```powershell
git add lib/fonts.ts app/layout.tsx tests/fonts.test.ts
git commit -m "feat: centralize font stacks in single module"
```

---

## Task 4：测试框架

后续所有阶段都要靠它做 TDD，必须先建好。

**Files:**

- Modify: `package.json`（新增 `test` 脚本）
- Create: `vitest.config.ts`、`tests/setup.ts`
- Test: `tests/smoke.test.ts`

**Interfaces:**

- Consumes: Task 1 的项目骨架
- Produces: `npm run test` 命令；`@/*` 别名在测试中可用；jsdom 环境下可渲染 React 组件

- [ ] **Step 1: 安装依赖**

```powershell
npm install -D vitest @vitejs/plugin-react jsdom @testing-library/react @testing-library/dom @testing-library/jest-dom vite-tsconfig-paths
```

Expected: 依赖安装成功

- [ ] **Step 2: 创建 `vitest.config.ts`**

```ts
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tsconfigPaths from 'vite-tsconfig-paths'

export default defineConfig({
  plugins: [react(), tsconfigPaths()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./tests/setup.ts'],
    include: ['tests/**/*.test.ts', 'tests/**/*.test.tsx'],
  },
})
```

- [ ] **Step 3: 创建 `tests/setup.ts`**

```ts
import '@testing-library/jest-dom/vitest'
```

- [ ] **Step 4: 在 `package.json` 加入脚本**

```json
{
  "scripts": {
    "test": "vitest run",
    "test:watch": "vitest"
  }
}
```

保留脚手架原有的 `dev`、`build`、`start`、`lint`，不要覆盖。

- [ ] **Step 5: 写冒烟测试**

创建 `tests/smoke.test.ts`：

```ts
import { describe, expect, it } from 'vitest'

describe('测试框架', () => {
  it('可以运行', () => {
    expect(1 + 1).toBe(2)
  })

  it('可以解析 at 路径别名', async () => {
    const { FONT_STACKS } = await import('@/lib/fonts')
    expect(FONT_STACKS.body).toBeTruthy()
  })
})
```

> 该用例依赖 Task 3 已创建 `lib/fonts.ts`。若顺序调整，先完成 Task 3。

- [ ] **Step 6: 运行测试**

Run: `npm run test`

Expected: 全部通过

- [ ] **Step 7: 提交**

```powershell
git add package.json package-lock.json vitest.config.ts tests/setup.ts tests/smoke.test.ts
git commit -m "test: add vitest with jsdom and path alias support"
```

---

## Task 5：Supabase 服务端客户端骨架

本阶段不连数据库，但要把「密钥只能待在服务端」这条约束变成**编译期就会失败的机制**。

**Files:**

- Create: `lib/supabase/admin.ts`、`.env.example`
- Modify: `package.json`（新增依赖）
- Test: `tests/server-only.test.ts`

**Interfaces:**

- Consumes: 无
- Produces: `getAdminClient()`，返回 Supabase 客户端单例；任何客户端组件引用它都会导致构建失败

- [ ] **Step 1: 安装依赖**

```powershell
npm install @supabase/supabase-js server-only
```

Expected: 依赖安装成功

- [ ] **Step 2: 写失败测试**

创建 `tests/server-only.test.ts`：

```ts
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const src = readFileSync(
  join(process.cwd(), 'lib', 'supabase', 'admin.ts'),
  'utf8',
)

describe('Supabase 服务端客户端', () => {
  it('必须声明 server-only，防止被打进客户端包', () => {
    expect(src).toContain("import 'server-only'")
  })

  it('必须从服务端环境变量读取密钥', () => {
    expect(src).toContain('SUPABASE_SERVICE_ROLE_KEY')
    expect(src).not.toContain('NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY')
  })
})
```

- [ ] **Step 3: 运行测试确认失败**

Run: `npx vitest run tests/server-only.test.ts`

Expected: FAIL，文件不存在

- [ ] **Step 4: 创建 `lib/supabase/admin.ts`**

```ts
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
```

- [ ] **Step 5: 创建 `.env.example`**

```dotenv
# Supabase 项目地址（可公开）
NEXT_PUBLIC_SUPABASE_URL=

# 服务端密钥：绝不加 NEXT_PUBLIC_ 前缀，绝不提交真实值
SUPABASE_SERVICE_ROLE_KEY=

# 管理员会话签名密钥：32 字节以上随机串
ADMIN_SESSION_SECRET=

# 仅用于首次初始化管理员密码
ADMIN_PASSWORD=

# 媒体存储桶名
SUPABASE_MEDIA_BUCKET=media
```

- [ ] **Step 6: 运行测试确认通过**

Run: `npx vitest run tests/server-only.test.ts`

Expected: PASS

- [ ] **Step 7: 验证 server-only 真的会阻断客户端引用**

临时在 `app/page.tsx`（服务端组件）中引用 `getAdminClient`，`npm run build` 应通过。

再临时在文件顶部加 `'use client'`，`npm run build` 应**失败**，并提示无法在客户端组件中导入 `server-only`。

验证完删除临时改动，确认 `git diff` 为空。

- [ ] **Step 8: 提交**

```powershell
git add lib/supabase/admin.ts .env.example package.json package-lock.json tests/server-only.test.ts
git commit -m "feat: add server-only Supabase admin client"
```

---

## Task 6：占位首页 Hero 与区块标题

本任务的目的是**验证设计 token 真的生效**，不是做设计。所以只做两个最小组件，用真实 token 排版，Phase 6 会整体重做。

**Files:**

- Create: `components/site/Hero.tsx`、`components/site/SectionTitle.tsx`
- Modify: `app/page.tsx`
- Test: `tests/hero.test.tsx`

**Interfaces:**

- Consumes: Task 2 的 token 工具类
- Produces: `<Hero name role tagline />` 与 `<SectionTitle index title />`

- [ ] **Step 1: 写失败测试**

创建 `tests/hero.test.tsx`：

```tsx
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Hero } from '@/components/site/Hero'
import { SectionTitle } from '@/components/site/SectionTitle'

describe('Hero', () => {
  it('渲染姓名、角色与定位语', () => {
    render(<Hero name="张三" role="AI 视觉创作者" tagline="电影 x AI x 叙事" />)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('张三')
    expect(screen.getByText('AI 视觉创作者')).toBeInTheDocument()
    expect(screen.getByText('电影 x AI x 叙事')).toBeInTheDocument()
  })

  it('使用 token 类名而不是写死样式', () => {
    const { container } = render(
      <Hero name="张三" role="AI 视觉创作者" tagline="电影 x AI x 叙事" />,
    )
    expect(container.innerHTML).toContain('text-hero')
    expect(container.innerHTML).toContain('font-display')
  })
})

describe('SectionTitle', () => {
  it('渲染为二级标题并带区块序号', () => {
    render(<SectionTitle index="01" title="精选作品" />)
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('精选作品')
    expect(screen.getByText('01')).toBeInTheDocument()
  })
})
```

- [ ] **Step 2: 运行测试确认失败**

Run: `npx vitest run tests/hero.test.tsx`

Expected: FAIL，模块不存在

- [ ] **Step 3: 创建 `components/site/Hero.tsx`**

```tsx
type HeroProps = {
  name: string
  role: string
  tagline: string
}

export function Hero({ name, role, tagline }: HeroProps) {
  return (
    <section className="flex min-h-screen flex-col justify-end px-6 pb-16 md:px-10 md:pb-24">
      <p className="text-meta font-mono uppercase tracking-[0.2em] text-muted">
        {role}
      </p>
      <h1 className="mt-6 font-display text-hero text-ink">{name}</h1>
      <p className="mt-6 max-w-2xl text-body text-muted">{tagline}</p>
    </section>
  )
}
```

- [ ] **Step 4: 创建 `components/site/SectionTitle.tsx`**

```tsx
type SectionTitleProps = {
  index: string
  title: string
}

export function SectionTitle({ index, title }: SectionTitleProps) {
  return (
    <div className="flex items-baseline gap-6">
      <span className="text-meta font-mono text-muted">{index}</span>
      <h2 className="font-display text-section text-ink">{title}</h2>
    </div>
  )
}
```

- [ ] **Step 5: 改写 `app/page.tsx`**

```tsx
import { Hero } from '@/components/site/Hero'
import { SectionTitle } from '@/components/site/SectionTitle'

export default function HomePage() {
  return (
    <main>
      <Hero name="你的名字" role="AI 视觉创作者" tagline="电影 x AI x 叙事" />
      <section className="px-6 py-section md:px-10">
        <SectionTitle index="01" title="精选作品" />
        <p className="mt-8 text-body text-muted">
          Phase 6 将在此渲染来自数据库的精选作品。当前为占位内容。
        </p>
      </section>
    </main>
  )
}
```

- [ ] **Step 6: 运行测试确认通过**

Run: `npx vitest run tests/hero.test.tsx`

Expected: PASS

- [ ] **Step 7: 构建并人工检查**

Run: `npm run build`，然后 `npm run dev`，在浏览器打开 `http://localhost:3000`。

Expected:

- 背景近黑，文字暖白，不是纯白
- 姓名极大，占据视野主要位置
- 元信息是小字号、字距拉开
- 缩放窗口时字号平滑变化（clamp 生效）
- 系统开启「减少动态效果」后无动画

- [ ] **Step 8: 提交**

```powershell
git add components/site app/page.tsx tests/hero.test.tsx
git commit -m "feat: add placeholder hero and section title using design tokens"
```

---

## Task 7：构建产物安全检查与阶段收尾

把 Phase 2 的安全验收提前建立成自动化习惯：密钥一旦泄漏进前端 bundle，立刻失败。

**Files:**

- Create: `tests/no-secrets-in-bundle.test.ts`
- Modify: `CODEBASE.md`（按 `AGENTS.md` 第 13 条增量更新）

**Interfaces:**

- Consumes: Task 1 至 Task 6 的全部产出
- Produces: 一条可重复运行的密钥泄漏防线

- [ ] **Step 1: 写测试**

创建 `tests/no-secrets-in-bundle.test.ts`：

```ts
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

function collectFiles(dir: string): string[] {
  if (!existsSync(dir)) return []
  return readdirSync(dir).flatMap((entry) => {
    const full = join(dir, entry)
    return statSync(full).isDirectory() ? collectFiles(full) : [full]
  })
}

describe('构建产物安全', () => {
  it('客户端静态产物中不得出现服务端密钥名', () => {
    const files = collectFiles(join(process.cwd(), '.next', 'static'))
    const hits = files.filter((file) => {
      const content = readFileSync(file, 'utf8')
      return (
        content.includes('SUPABASE_SERVICE_ROLE_KEY') ||
        content.includes('ADMIN_SESSION_SECRET') ||
        content.includes('ADMIN_PASSWORD')
      )
    })
    expect(hits).toEqual([])
  })
})
```

> 该测试要求先执行过 `npm run build`。`.next/static` 不存在时返回空数组即视为通过，属于可接受的弱断言；Phase 2 会升级为「构建后必定存在产物」的强断言。

- [ ] **Step 2: 构建**

Run: `npm run build`

Expected: 构建成功

- [ ] **Step 3: 运行全部测试**

Run: `npm run test`

Expected: 全部通过

- [ ] **Step 4: 检查 lint**

Run: `npm run lint`

Expected: 无错误

- [ ] **Step 5: 检查 git diff**

Run: `git status` 与 `git diff HEAD`

Expected: 工作区干净，或只有本任务的预期改动

- [ ] **Step 6: 增量更新 `CODEBASE.md`**

按 `AGENTS.md` 第 13、14 条，只改动发生变化的部分，不重写文件：

- 「当前阶段」改为 `Phase 0 已完成`
- 第 3 节把已实现条目的标记从 `[规划]` 改为 `[实现]`：`app/`、`app/layout.tsx`、`app/page.tsx`、`app/globals.css`、`components/site/`、`lib/fonts.ts`、`lib/supabase/admin.ts`、`.env.example`、`vitest.config.ts`、`tests/`
- 第 5 节 Symbol 索引补上实际路径：`getAdminClient()` 位于 `lib/supabase/admin.ts`；`FONT_STACKS` 与 `FONT_CLASS` 位于 `lib/fonts.ts`；`Hero` 与 `SectionTitle` 位于 `components/site/`
- 第 8 节更新日志追加一行记录本阶段
- 补上测试命令：`npm run test`

Expected: `git diff CODEBASE.md` 只显示上述增量变化

- [ ] **Step 7: 提交**

```powershell
git add tests/no-secrets-in-bundle.test.ts CODEBASE.md
git commit -m "test: guard against server secrets leaking into client bundle"
```

---

## 阶段验收清单

Phase 0 完成的判定标准（对应 `PROJECT_PLAN.md` 的 Phase 0 验收要求）：

- [ ] `npm run dev` 可启动，首页显示用真实 token 排版的占位 Hero
- [ ] `npm run build` 通过
- [ ] `npm run test` 全部通过
- [ ] `npm run lint` 无错误
- [ ] 前端产物中检索不到任何密钥字样
- [ ] `lib/supabase/admin.ts` 被客户端组件引用时构建会失败
- [ ] 浏览器开启减少动态效果后，页面无动画
- [ ] `lang="zh-CN"` 已设置
- [ ] `CODEBASE.md` 已按增量原则更新，且没有重新生成整个文件
- [ ] 没有任何前台组件使用 shadcn/ui

## 本计划的已知取舍

| 取舍 | 原因 | 何时回补 |
|---|---|---|
| 使用系统字体而非自托管中文字体子集 | 子集需要先确定实际字符集，且体积风险大 | Phase 6 |
| `--color-accent` 用占位暖金色 | 强调色应由作品与后台决定 | Phase 5 |
| 不安装 shadcn/ui | 前台不需要，后台在 Phase 3 才出现 | Phase 3 |
| 密钥泄漏测试为弱断言 | `.next/static` 可能不存在 | Phase 2 升级为强断言 |
| 不做任何视觉打磨 | 先保证地基正确，再谈美感 | Phase 6 |
