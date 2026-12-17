---
title: 接口边界
updated: 2026-12-17
sources:
  - frontend/src/views/admin/statistics-data.js
  - frontend/src/components/WebhookComponent.vue
  - frontend/src/views/user/UserOauth2Callback.vue
  - frontend/src/utils/fingerprint.ts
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

## 版本兼容

- /admin/statistics 存在两种契约。v1.12 的六项总数直接显示，隐藏日期和趋势。新版按 UTC 日构造序列，仅改变日期时复用已取总数。缺失必需字段时显示加载错误。
- 明确低于 v1.13 的 Worker 不显示 Webhook 过滤器和测试匹配入口，测试与保存普通配置不附带过滤表达式。已有 Webhook 功能开关不变。
- 管理员从邮箱行进入发件箱时，先选邮件主区和发件箱子页签，再按编码后的地址查询。用户中心收件箱按需追加绑定地址。
- OAuth 回调核对本次 state 和授权码，失败时提供同语言的用户中心入口。授权码和客户端标识不进入日志。后端仍执行实际身份核验。
- FingerprintJS 关闭可选安装统计。首次并发请求共用一次浏览器指纹计算，原请求头和本地缓存语义保留。
