---
title: 验证
updated: 2026-12-17
sources:
  - frontend/src/design/workspace.test.js
  - frontend/src/utils/__tests__/fingerprint.test.ts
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

## 交互回归

- 使用隔离响应覆盖六种语言，分别检查浅色、深色和慢请求。观察顶栏、长邮箱地址、表格固定列和加载指示器，确认页面无横向溢出。
- 在管理员邮箱行选择查看发件箱，确认请求保留加号地址。修改每页条数后不能跳到无效页。会员打开和解绑的取消路径不应触发写入。用键盘切换页签、语言、页大小和菜单。
- 将桌面多选切换到窄屏，打开邮件，检查更多菜单、详情、Escape、旋转恢复与筛选空态。极简模式检查每次操作只产生一次列表请求。检查写信的文本、HTML 预览和富文本切换及底部发送按钮的可点击范围。
- 用模拟错误检查站点、管理员、邮箱和用户登录的重复提交、可读错误及验证码倒计时。分别提供旧版六项统计与新版趋势响应，检查 Webhook 过滤器随能力变化。真实邮件、第三方授权和管理写入不在这组模拟验收范围。
