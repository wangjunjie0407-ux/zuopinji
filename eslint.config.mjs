import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // 静态资源不是源码：public/ 下含 pdf.js 的压缩 worker（1.2MB），
    // 不排除的话它会被当成源码扫描，产生上千条无意义告警。
    "public/**",
  ]),
]);

export default eslintConfig;
