# AGENTS.md

1. 修改已有功能前先定位相关模块。
2. 禁止默认扫描整个代码仓库。
3. 优先读取 CODEBASE.md 获取项目结构。
4. 已配置 Serena MCP 时，优先使用 Serena 查找 Symbol、references 和依赖关系。
5. 只读取与当前任务直接相关的代码。
6. 禁止无关重构。
7. 修改代码前确认影响范围。
8. 修改完成后运行相关测试。
9. 修改完成后检查 git diff。
10. 量化计算禁止未来函数和未来数据泄漏。
11. 回测必须注意 look-ahead bias、survivorship bias。
12. 不得为了通过测试而删除测试或降低测试标准。
13. 项目结构、核心模块、重要 Symbol 发生变化时，增量更新 CODEBASE.md。
14. CODEBASE.md 不得每次重新生成，只更新发生变化的部分。

---

## CODEBASE.md 更新触发条件

当本次代码修改导致以下内容发生变化时，必须**增量更新 CODEBASE.md**：

- 新增/删除模块
- 核心文件变化
- 核心 Class 变化
- 重要 Symbol 变化
- 主要调用关系变化

普通 Bug 修复或内部实现变化，如果不影响代码导航信息，不需要更新 CODEBASE.md。

**禁止为了更新 CODEBASE.md 再次扫描整个仓库。**

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
