---
title: 加载与定位
updated: 2026-12-17
sources:
  - frontend/src/design/request-state.js
  - frontend/src/design/DotMatrix.vue
  - frontend/scripts/locator-index.mjs
---

# 加载与定位

[项目索引](../_index.md)

createRequestState 同时保留手动忙碌状态和请求计数。请求通过 beginRequest 取得独立释放函数，在 finally 中执行。后台静默请求沿用 showLoading 配置。shareRead 仅合并等待中的公开配置读取，失败后允许重试。

全局点阵固定在顶栏下方的可视正文中央。局部加载保留各自区域。空列表在读取成功后才显示圆形 K。回归检查覆盖并发、重复释放、失败和空数据。

pnpm index:build 读取 Vue 模板、常用渲染函数和路由声明。data-design-id 定位区域，data-testid 定位交互，data-row-id 标识业务行。索引不包含运行时输入。新增渲染技术时同步补充扫描规则。
