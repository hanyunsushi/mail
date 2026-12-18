---
title: Mail 文档同步范围
updated: 2026-12-18
base_commit: 7145d48eecbba2d54dbff9f2eec1065ca381c93a
head_commit: b3552e4203f4d18faa58fd4d67cecbb7a6451449
---

[项目索引](_index.md)

| 区域 | 责任页 | 检查 |
| --- | --- | --- |
| 项目、交互与请求 | architecture、modules、concepts、apis | Vue 解析、测试与浏览器采样 |
| 发信与授权 | [接口边界](apis/mail.md)、[本机运维文档](../agent.md) | 按后端版本核对域名、生产绑定、公开开关及授权，隔离模拟发信，不含实际投递 |
| 本机、构建和线上 | guides | 静态清单、前后端版本、路由、资源和清理 |
| 规则与索引 | AGENTS.md、_schema.md | 相对链接、两跳覆盖、源码路径与本机权威入口 |

功能图标、侧栏、阅读区、表格分页和窄屏表单的正式构建来自该提交。前端版本与验证范围见[发布回执](guides/mail-release.json)。
