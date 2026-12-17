---
title: 本地启动
updated: 2026-12-17
sources:
  - frontend/package.json
  - frontend/vite.config.js
---

# 本地启动

[项目索引](../_index.md)

从仓库根进入 frontend，使用 Node.js 24 与 pnpm 10.10.0。执行 `pnpm install --frozen-lockfile`。按 .env.example 在 .env.local 设置隔离 API 地址和界面语言。VITE_ 值对浏览器公开，禁止放入密钥。开发版本使用 `pnpm dev --host 127.0.0.1`。生产构建使用 prod 模式，可使用已忽略的 .env.prod.local。

用 `pnpm index:build` 建立 .frontend-index。仓库根用 `codegraph init -i` 初始化，后续 `codegraph sync`。本机 agent.md 为维护机入口，公开克隆无需包含私人路径。开发后按[验证](testing.md)执行。
