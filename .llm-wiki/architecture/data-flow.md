---
title: 请求流程
updated: 2026-12-17
sources:
  - frontend/src/main.js
  - frontend/src/api/index.js
  - frontend/src/store/index.js
  - frontend/src/components/MailBox.vue
  - frontend/src/components/SendBox.vue
---

# 请求流程

[项目索引](../_index.md)

1. main.js 安装 router、i18n 和 head。路由守卫归一化语言前缀并移除已消费的分享参数。
2. Header 与 Login 通过 getOpenSettings 共用进行中的公开配置请求。已完成的结果不阻止再次刷新。
3. 用户信息由 getUserSettings 读取。邮件会话由 getSettings 校验，旧会话响应不能回写到新会话。
4. MailBox 和 SendBox 由各页面注入查询和操作。邮件正文沿用上游清理、远程内容策略和独立渲染边界。

[接口边界](../apis/mail.md) 说明哪些操作必须隔离。
