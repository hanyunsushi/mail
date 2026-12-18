---
title: 接口边界
updated: 2026-12-18
sources:
  - frontend/src/views/Index.vue
  - frontend/src/views/User.vue
  - frontend/src/views/admin/SendMail.vue
  - worker/src/common.ts
  - worker/src/admin_api/send_mail.ts
  - worker/src/mails_api/send_mail_api.ts
  - worker/src/mails_api/send_balance.ts
  - worker/src/user_api/user_send_mail_api.ts
  - worker/src/redeem_api/redeem_code.ts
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

## 邮件发送

- v1.12.0 的 `/open_api/settings` 通过 `isAnySendMailEnabled` 计算 `enableSendMail`。只要有一个域配置了 Resend 密钥、SMTP 或适用的 SEND_MAIL 绑定就会开启。该开关不检查服务商凭据有效性、DNS 验证或单个邮箱权限。
- 管理界面“发送邮件”调用 `/admin/send_mail`。通过管理员鉴权后，`sendMailbyAdmin` 将完整发件地址交给 `sendMail`，在服务端指定管理员身份。管理员豁免单地址余额，仍受发件域、收件限制及站点配额约束。
- 普通邮箱及用户中心可根据全站开关显示写信入口。`getSendBalanceState` 检查免额度角色、地址例外和已启用的余额。仅管理员发信时，保持默认余额为零，核实没有上述例外、正额度授权和有效发信额度兑换码。默认余额为零时，普通邮箱申请只产生未启用的记录。
- 先核实后端当前版本和绑定、发信域验证状态及供应商收件限制，再核实目标邮箱的发件权限和额度。域名专用 Resend 密钥以 RESEND_TOKEN_ 为前缀，域名转大写并将点换成下划线。凭据只放在 API Worker 的 Secret。使用 Cloudflare 时分别检查 [Email Sending 收件限制](https://developers.cloudflare.com/email-service/platform/limits/)和[子域名配置](https://developers.cloudflare.com/email-service/configuration/subdomains/)。
- 验收分开记录公开能力开关、目标地址授权、服务商接受和真实收件结果。只查询公开配置时不宣称外发已可用。
