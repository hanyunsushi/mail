---
title: 发布、恢复和清理
updated: 2026-12-17
sources:
  - frontend/scripts/release.mjs
  - frontend/scripts/job.mjs
  - frontend/wrangler.jsonc
---

# 发布、恢复和清理

[项目索引](../_index.md)

在 frontend 目录操作。以 GitHub 官方稳定标签为基线，main 跟踪官方，codex/mail-frontend 维护定制。发布前记录前端和后端各自的部署版本。核对正式路由、纯静态资产模式、无绑定、SPA 回退与兼容日期。不要执行仓库原有的 Pages 或 API 发布流程。

1. 用 `pnpm exec wrangler deployments list --name creeperxmailfrontend --json` 读取当前版本。对照已验证的回滚清单和静态摘要。
2. 用 `MAIL_EXPECTED_VERSION=<当前版本> pnpm mail:release upload` 运行检查并上传候选。比对版本标签、资产、绑定和部署前指针。候选不会自动接收流量。
3. 已授权发布且确认目标无漂移后，执行 `pnpm exec wrangler versions deploy <候选版本>@100 --name creeperxmailfrontend`。用 `MAIL_EXPECTED_VERSION=<候选版本> pnpm mail:release verify` 检查生产与本地同一产物。观察缓存切换和 API 版本。
4. 回退时用同一部署命令指定已核实的上一个版本，按对应静态包复验。禁止连带恢复邮件数据、密钥、域名和路由。
5. 本机仅登记当前及最多三个真实可用回滚，按版本 ID 绑定压缩包、摘要和恢复条件。Cloudflare 管理的平台历史独立于维护端回滚清单。核对新旧依赖、所有权和活动引用后再精确移除过期本地包。没有恢复证据就保护并单列。

发布脚本为每个作业创建独立暂存目录，退出核对目录身份、链接和挂载。异常退出先根据 Job 路径核对残留与占用。组件索引与依赖留作开发，dist 为可再生成产物。临时预览由启动者关闭，日志随本轮暂存清理。未启用 fork 的持续发布或自建日志服务。新增 CI 时使用独占工作目录、退出清理与明确的上传物过期时间。

## 切换后的资源检查

正式域名在切换期间可能对新分块路径短暂返回旧版 SPA 入口，HTTP 200 也可能是 HTML。若校验失败，核对部署指针、响应类型和旧入口摘要。传播完成后重新运行完整 verify，复查失败分块对应的浏览器页面。仍有不匹配时排查路由或回退到已核验版本，不跳过摘要检查。
