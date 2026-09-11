# 部署手册（Netlify）

本文档记录本站的线上部署信息、重新部署方式与日常维护。

---

## 一、当前线上信息

| 项目 | 值 |
|---|---|
| 正式地址 | https://zuopinji04.netlify.app |
| Netlify 站点名 | `zuopinji04` |
| Site ID | `03d2a989-ec5c-4f52-97fc-5495d87317d8` |
| 管理后台 | https://zuopinji04.netlify.app/admin |
| Netlify 团队 | 作品集（`wangjunjie0407`） |
| 代码仓库 | https://github.com/wangjunjie0407-ux/zuopinji （私有） |
| 部署分支 | `main` |
| 数据库 / 存储 | Supabase（同一套，与本地开发共用） |

站点由 Netlify 的 **Git 集成**部署：**只要往 `main` 分支 push，Netlify 会自动构建并上线**，不需要手动执行部署命令。

---

## 二、环境变量（Netlify 站点配置里）

Site configuration → Environment variables，共 7 项，作用域为全部（builds / functions / runtime）：

| 变量名 | 说明 |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | `https://xxxx.supabase.co`，**不要带 `/rest/v1/`** |
| `SUPABASE_SERVICE_ROLE_KEY` | 服务端密钥（新界面叫 Secret key，`sb_secret_` 开头） |
| `ADMIN_SESSION_SECRET` | 32 位以上随机串，用于签名后台会话 |
| `ADMIN_PASSWORD` | 仅用于首次初始化管理员凭据；初始化完成后可删除 |
| `SUPABASE_MEDIA_BUCKET` | `media`（公开媒体桶） |
| `NEXT_PUBLIC_SITE_URL` | `https://zuopinji04.netlify.app`，用于 sitemap 与分享卡片 |
| `NODE_VERSION` | `22`（与 `netlify.toml` 中的声明一致） |

> **顺序很重要**：`NEXT_PUBLIC_SUPABASE_URL` 必须在**首次构建之前**就配好。
> `next.config.ts` 会在构建时读取它来生成 `next/image` 的远程域名白名单；
> 构建时若为空，白名单就是空的，部署出去后整站图片都加载不出来。

---

## 三、netlify.toml 的关键点

```toml
[build]
  command = "pnpm run build"
  publish = ".next"

[build.environment]
  NODE_VERSION = "22"

[[plugins]]
  package = "@netlify/plugin-nextjs"
```

`[[plugins]]` 这一节**不能删**。缺少 Next.js Runtime 时，Netlify 只会把 `.next` 目录当作静态文件发布：
`/BUILD_ID`、`/routes-manifest.json` 能打开，但 `/`、`/work`、`/admin` 全部返回 404。
本站的路由几乎都是动态渲染（`ƒ`），必须由 Runtime 打包成 Netlify Functions 才能响应。

---

## 四、首次上线时踩到的坑（记录备查）

1. **全站 404**：唯一一次失败部署的原因就是上面那条 —— `netlify.toml` 里没有声明 `@netlify/plugin-nextjs`。
   排查方法：访问 `/BUILD_ID`，如果它能返回内容而 `/` 返回 404，就说明产物被当静态文件发布了。
   修复方式：加上 `[[plugins]]` 并 push，构建后端 `plugin_state=success`、`functions>=1` 即为正常。
2. **Vercel 走不通**：Vercel 的设备授权与 CLI 安装在这台机器上反复被中断，已放弃，改为 Netlify。
3. **Netlify CLI 会回显环境变量的值**：`netlify env:list` / `env:set` 会把明文打出来，
   在共享屏幕或记录日志时要注意。

---

## 五、日常维护

**改作品、改文字、换图、换视频、换简历 —— 都不需要碰代码，也不需要重新部署。**
后台保存后前台立即生效，因为前台是动态渲染的（每次访问都查数据库）。

需要重新部署的情况只有：

- 升级依赖
- 修改样式或功能
- 升级 pdf.js 后需要重新复制 worker（见下）

### 手动触发一次部署

Netlify → 站点 → **Deploys → Trigger deploy → Clear cache and deploy site**。

或者命令行（本机已链接站点）：

```powershell
git add -A; git commit -m "chore: ..."; git push origin main
```

### 升级 pdf.js 时的注意事项

`public/pdfjs/pdf.worker.min.mjs` 是从 `node_modules` 复制过来的第三方文件，**必须用 legacy 构建那一份**（原因见「已知限制」）。升级 `pdfjs-dist` 后要重新复制，否则 worker 与主库版本不一致：

```powershell
Copy-Item node_modules\pdfjs-dist\legacy\build\pdf.worker.min.mjs public\pdfjs\pdf.worker.min.mjs -Force
```

---

## 六、本地开发常用命令

```powershell
pnpm run dev             # 开发服务器 http://localhost:3000
pnpm run build           # 生产构建
pnpm run start           # 本地跑生产版本
pnpm run test            # 单元测试
pnpm run lint            # 代码检查
pnpm run check:env       # 环境变量自检
pnpm run check:db        # 数据库自检
pnpm run check:preflight # 上线前安全检查
```

### 用 Netlify CLI 操作站点

本机已通过 `netlify link` 关联该站点（`.netlify/` 已加入 `.gitignore`）：

```powershell
pnpm --package=netlify-cli dlx netlify status
pnpm --package=netlify-cli dlx netlify env:list
pnpm --package=netlify-cli dlx netlify open:admin
```

---

## 七、上线前安全检查

```powershell
pnpm run check:preflight
```

它会实测四件事（都是无法靠读代码确认的）：

- 公开桶可读（前台图片依赖它）
- **私有桶不可公开访问**（简历原文绝不能泄漏）
- 匿名请求读不到任何数据（行级安全生效）
- 客户端产物中不含任何服务端密钥值

---

## 八、备份与恢复

### 数据库

内容量很小（十几张表、几百行），备份成本极低：

- **Supabase 免费版**：不支持自动备份。定期在 SQL Editor 里导出，或本地用 `pg_dump` 拉一份
- **Supabase 付费版**：自带每日自动备份，可恢复到某个时间点
- **最省事的方式**：后台所有内容都能在「作品」「媒体」等模块里看到，必要时手动重建

### 文件

Supabase Storage 里的图片与视频，由数据库里的 URL 引用，所以只要数据库在，就能知道该有哪些文件。
**注意**：`portfolio-private` 桶里的简历原文不参与前台展示，只作回滚用。

### 代码

GitHub 仓库即完整备份。

---

## 九、忘记管理员密码怎么办

后台没有找回密码功能（单管理员场景下刻意不做）。恢复方式：

1. 到 Supabase 的 SQL Editor 执行：`delete from public.admin_credentials;`
2. 在 Netlify 环境变量里确认 `ADMIN_PASSWORD` 是你要用的密码
3. 重新部署一次，然后访问 `/admin/login` 用新密码登录（首次登录会重新初始化）

---

## 十、密钥轮换

以下两个值曾经以明文出现在终端输出与会话记录里，属于需要轮换的对象：

| 变量 | 轮换方式 |
|---|---|
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Project Settings → API keys → 新建 Secret key，替换 Netlify 与本地 `.env.local` 后重新部署，最后在 Supabase 删除旧 key |
| `ADMIN_SESSION_SECRET` | 随便生成 32 位以上随机串（例如 `[Convert]::ToBase64String((1..32 | % { Get-Random -Max 256 }))`），替换 Netlify 与本地 `.env.local` 后重新部署。副作用只有「已登录的后台会话失效，需要重新登录」 |

---

## 十一、已知限制

| 限制 | 说明 |
|---|---|
| 「允许访客下载简历」开关未接线 | 开关会存进数据库，但还没接上签名下载链接。默认关闭状态下不影响使用（简历以逐页图片展示） |
| 简历最多渲染 30 页 | 超过部分不生成预览图片，后台会给出提示 |
| pdf.js 使用 legacy 构建 | pdf.js 6 依赖 `Uint8Array.prototype.toHex()` 等 2025 年才普及的新 API。非 legacy 构建在较旧浏览器上传**带 `/ID` 字段的真实 PDF** 时会报 `toHex is not a function`。legacy 构建自带兼容垫片 |
| 预览保护不是绝对防护 | 截图、录屏、开发者工具无法防御。能做的是不提供下载入口、不下发原始文件、只输出优化后的展示尺寸 |
| 字体文件约 10MB | 202 个 unicode-range 分片，浏览器只下载页面实际用到的那些；部署体积偏大但访问首屏不受影响 |
| 前台为动态渲染 | 每次访问都会查询数据库；访问量大时可改为 ISR。个人作品集无需处理 |
| Netlify 免费版构建额度 | 每月 300 构建分钟。日常改内容不消耗额度，只有 push 代码才构建 |