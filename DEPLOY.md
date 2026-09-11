# 部署手册

本文档记录把本站发布到 Vercel 的完整步骤，以及上线后的维护方式。

---

## 一、前置条件

- GitHub 账号（存放代码）
- Vercel 账号（部署，免费版足够）
- Supabase 项目（数据库与文件存储，已创建）

---

## 二、把代码推到 GitHub

在项目根目录：

```powershell
git remote add origin https://github.com/你的用户名/zuopinji.git
git branch -M main
git push -u origin main
```

> `.env.local` 已在 `.gitignore` 中，**不会被推上去**。推送前可以用 `git status` 确认它不在列表里。

---

## 三、在 Vercel 导入项目

1. 打开 [vercel.com/new](https://vercel.com/new)，用 GitHub 登录
2. 选择刚才推送的仓库，点 Import
3. Framework Preset 应自动识别为 **Next.js**；包管理器会自动识别为 **pnpm**（仓库里有 `pnpm-lock.yaml`）
4. **先不要点 Deploy** —— 环境变量必须在首次构建之前配好（原因见下）

### 为什么顺序很重要

`next.config.ts` 在**构建时**读取 `NEXT_PUBLIC_SUPABASE_URL`，用它生成 `next/image` 的远程域名白名单。
如果构建时这个变量还是空的，白名单就是空的，**部署出去的站点所有图片都会加载失败**。
这不是运行时问题，重新部署也修不好，必须配好变量后重新构建。

---

## 四、配置环境变量

在 Vercel 项目的 Settings → Environment Variables 里，为 **Production** 与 **Preview** 都加上：

| 变量名 | 值 | 说明 |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | 你的项目地址 | `https://xxxx.supabase.co`，**不要带 `/rest/v1/`** |
| `SUPABASE_SERVICE_ROLE_KEY` | 服务端密钥 | 新界面叫 Secret key（`sb_secret_` 开头），旧界面叫 `service_role` |
| `ADMIN_SESSION_SECRET` | 32 位以上随机串 | 与本地 `.env.local` 里的保持一致，否则已登录会话会失效 |
| `ADMIN_PASSWORD` | 你的后台密码 | 仅用于首次初始化；**初始化完成后建议删除该变量** |
| `SUPABASE_MEDIA_BUCKET` | `media` | 媒体桶名 |
| `NEXT_PUBLIC_SITE_URL` | 你的正式域名 | 如 `https://zuopinji.vercel.app`，用于 sitemap 与分享链接 |

配好后点 Deploy。

---

## 五、部署后要做的事

1. **设置 `NEXT_PUBLIC_SITE_URL` 后重新部署一次**，让 sitemap 与 robots 用上正确域名
2. 访问 `https://你的域名/admin`，应该跳转到登录页
3. 用 `ADMIN_PASSWORD` 里设定的密码登录一次（首次登录会初始化管理员凭据）
4. 登录后到「设置」页把密码改成你自己的
5. 改完密码后，回到 Vercel 删除 `ADMIN_PASSWORD` 环境变量 —— 它的使命已经完成，留着只是多一个泄漏面

---

## 六、上线前安全检查

本地运行：

```powershell
pnpm run check:preflight
```

它会实测四件事（都是无法靠读代码确认的）：

- 公开桶可读（前台图片依赖它）
- **私有桶不可公开访问**（简历原文绝不能泄漏）
- 匿名请求读不到任何数据（行级安全生效）
- 客户端产物中不含任何服务端密钥值

另外可随时运行：

```powershell
pnpm run check:env   # 环境变量形状与连通性
pnpm run check:db    # 数据库表、存储桶、行数
```

---

## 七、备份与恢复

### 数据库

内容量很小（十几张表、几百行），备份成本极低。三种方式，按需要选：

- **Supabase 免费版**：不支持自动备份。定期在 SQL Editor 里导出，或本地用 `pg_dump` 拉一份
- **Supabase 付费版**：自带每日自动备份，可恢复到某个时间点
- **最省事的方式**：后台所有内容都能在「作品」「媒体」等模块里看到，必要时手动重建

### 文件

Supabase Storage 里的图片与视频。它们由数据库里的 URL 引用，所以只要数据库在，就能知道该有哪些文件。
**注意**：`portfolio-private` 桶里的简历原文不参与前台展示，只作回滚用。

### 代码

GitHub 仓库即完整备份。

---

## 八、日常维护

**日常更新内容不需要碰代码，也不需要重新部署。** 在后台改完即生效，因为前台是动态渲染的。

需要重新部署的情况只有：

- 升级依赖
- 修改样式或功能
- 升级 pdf.js 后需要重新复制 worker（见下）

### 升级 pdf.js 时的注意事项

`public/pdfjs/pdf.worker.min.mjs` 是从 `node_modules` 复制过来的第三方文件，**必须用 legacy 构建那一份**（原因见下方「已知限制」）。升级 `pdfjs-dist` 后要重新复制，否则 worker 与主库版本不一致：

```powershell
Copy-Item node_modules\pdfjs-dist\legacy\build\pdf.worker.min.mjs public\pdfjs\pdf.worker.min.mjs -Force
```

---

## 九、已知限制

| 限制 | 说明 | 是否需要处理 |
|---|---|---|
| 「允许访客下载简历」开关未接线 | 开关会存进数据库，但还没有接上签名下载链接。默认关闭状态下不影响使用（简历以逐页图片展示） | 需要时再补 |
| 简历最多渲染 30 页 | 超过部分不生成预览图片，后台会给出提示 | 一般够用 |
| pdf.js 使用 legacy 构建 | pdf.js 6 依赖 `Uint8Array.prototype.toHex()` 等 2025 年才普及的新 API。用非 legacy 构建时，在较旧的浏览器上传**带 `/ID` 字段的真实 PDF**（Word 与各类导出工具生成的都属于此类）会直接报 `toHex is not a function`。legacy 构建自带兼容垫片 | 已修复，无需处理 |
| 预览保护不是绝对防护 | 截图、录屏、开发者工具无法防御。能做的是不提供下载入口、不下发原始文件、只输出优化后的展示尺寸 | 已按此设计 |
| 字体文件 10MB | 202 个 unicode-range 分片，浏览器只下载页面实际用到的那些；部署体积偏大但访问首屏不受影响 | 可选：做字符子集 |
| 前台为动态渲染 | 每次访问都会查询数据库；访问量大时可改为 ISR | 个人作品集无需处理 |

---

## 十、本地开发常用命令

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

---

## 十一、忘记管理员密码怎么办

后台没有找回密码功能（单管理员场景下刻意不做）。恢复方式：

1. 到 Supabase 的 SQL Editor 执行：`delete from public.admin_credentials;`
2. 在 Vercel 环境变量里重新设置 `ADMIN_PASSWORD`
3. 重新部署，然后访问 `/admin/login` 用新密码登录（首次登录会重新初始化）