---
title: 应用边界
updated: 2026-12-17
sources:
  - frontend/src/App.vue
  - frontend/src/router/index.js
  - frontend/wrangler.jsonc
---

# 应用边界

[项目索引](../_index.md)

从官方 cloudflare_temp_email 的稳定标签派生 Vue 前端。静态 Worker 托管 Vite 的构建输出，使用 SPA 回退。浏览器直接访问独立 API Worker。权限、数据库和邮箱收发仍归后端。此部署不走 Pages 中间件。

App.vue 管理亮暗主题、顶栏、路由出口和整页加载。首页按邮箱会话、管理员授权以及公开开关渲染对应入口。受信任的 API 决定操作权限，菜单可见性仅用于展示。详见[请求流程](data-flow.md)。
