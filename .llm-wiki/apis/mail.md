---
title: 接口边界
updated: 2026-12-17
sources:
  - frontend/src/config.ts
  - frontend/src/api/index.js
  - frontend/src/api/user-access-token-interceptor.js
---

# 接口边界

[项目索引](../_index.md)

APP_CONFIG 先读取 HTML 中的公开配置，缺失时回到 Vite 构建值。apiFetch 根据已有会话附加请求头并沿用原有鉴权错误处理。不得向调试日志、页面定位标记或索引输出凭据。

- 匿名验证仅访问 /open_api/settings、/user_api/open_settings。
- /api/settings 和 /api/mails 依赖邮箱会话。/user_api/ 与 /admin/ 按后端角色校验。
- 后端未开启的邮箱过期、兑换、AI 处理等功能由相应开关控制。前端更新不会执行数据库迁移。
- 收发、删信、创建地址、管理写入、Passkey 与 OAuth 完整流程需要隔离账号和单独验收。
