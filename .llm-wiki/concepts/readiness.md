---
title: 加载与定位
updated: 2026-12-17
sources:
  - frontend/src/design/form-action.js
  - frontend/src/design/paged-query.js
  - frontend/src/utils/email-parser.js
  - frontend/src/design/request-state.js
  - frontend/src/design/DotMatrix.vue
  - frontend/scripts/locator-index.mjs
---

# 加载与定位

[项目索引](../_index.md)

createRequestState 同时保留手动忙碌状态和请求计数。请求通过 beginRequest 取得独立释放函数，在 finally 中执行。后台静默请求沿用 showLoading 配置。shareRead 仅合并等待中的公开配置读取，失败后允许重试。

全局点阵固定在顶栏下方的可视正文中央。局部加载保留各自区域。空列表在读取成功后才显示圆形 K。回归检查覆盖并发、重复释放、失败和空数据。

pnpm index:build 读取 Vue 模板、常用渲染函数和路由声明。data-design-id 定位区域，data-testid 定位交互，data-row-id 标识业务行。索引不包含运行时输入。新增渲染技术时同步补充扫描规则。

useLoadingIndicator 仅在请求全部结束且连续两帧没有新的等待后隐藏。真实请求计数仍直接控制交互。表单在首个异步操作前加锁，错误留在当前表单，编辑字段或切换模式后清除。验证码从服务端返回有效期后立即开始倒计时，离开组件时释放定时器。

usePagedQuery 将提交条件与输入草稿分开，编码地址、忽略过期请求并重置空结果总数。邮件列表按请求顺序提交解析结果，淘汰旧列表、迟到的解析结果和卸载时释放附件临时 URL。原件及批量 ZIP 下载链接由创建它们的组件回收。
