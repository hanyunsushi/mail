---
title: 验证
updated: 2026-12-17
sources:
  - frontend/src/design/mail.test.js
  - frontend/scripts/job.test.mjs
  - frontend/scripts/release.mjs
---

# 验证

[项目索引](../_index.md)

- 在 frontend 执行 `pnpm index:build` 和 `pnpm test`。核对路由、控件定位、加载生命周期、选择器、语种、解析和内容安全测试。
- 用 `pnpm mail:release check` 完成索引、测试、生产构建和静态 Worker dry run。确认 API 地址和包版本，入口、分块、字体和品牌图均在清单内。
- 预览可用 `pnpm preview --host 127.0.0.1 --port 5186 --strictPort`。Chromium 与 WebKit 检查 390px 和 1280px、低高度上翻、键盘、换向、深浅色、错误与空列表。管理、邮件和域名选择用隔离数据。
- 公网检查详情见[部署回执](mail-release.json)。正式域名路由与 workers.dev 可以表现不同。Cloudflare 注入的请求级检测脚本只在命中特定位置和标记时剔除，其他 HTML 和静态资源仍校验摘要。
