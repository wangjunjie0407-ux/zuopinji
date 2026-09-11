/**
 * server-only 的测试替身。
 *
 * 真实包在非 React Server Component 环境下会在模块加载时直接抛错，
 * 导致带 `import 'server-only'` 的业务模块无法被单测导入。
 * vitest.config.mts 把 'server-only' 别名到这里，仅在测试环境生效。
 */
export {}