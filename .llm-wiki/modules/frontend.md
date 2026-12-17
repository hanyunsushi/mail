---
title: 前端组件
updated: 2026-12-17
sources:
  - frontend/src/design/panel.js
  - frontend/src/design/MailSelect.vue
  - frontend/src/design/MailPanel.vue
  - frontend/src/design/RowActions.vue
  - frontend/src/design/MailPagination.vue
  - frontend/src/views/Header.vue
---

# 前端组件

[项目索引](../_index.md)

顶栏沿用原权限、语言、版本、深色模式和徽标管理入口。认证视图在宽屏用左右分区，窄屏保留表单与菜单。样式由 theme.js 和 mail.css 共同提供。正文 Inter 与 IBM Plex Sans SC，标题 Fraunces 与改名后的思源宋体界面字集。原许可随字体分发。功能图标沿用上游，品牌与空状态采用 Kreeper 资产。

MailPanel、MailSelect 通过 usePanel 按触发器和可视视口定位，默认下方居中，边缘对齐或上翻，保留 8px 净距。面板按需挂载到顶层，关闭时释放观察器。下拉文字和纯文本按钮字重 400，实心强调按钮为 500。

MailSelect 保留分组对象、过滤、多选标签和翻页滚动。MailPagination 传递页码、页大小与业务插槽。RowActions 只渲染行上可用的动作，确认与接口仍在页面所有者中。
