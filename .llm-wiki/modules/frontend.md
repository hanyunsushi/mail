---
title: 前端组件
updated: 2026-12-17
sources:
  - frontend/src/design/tabs.js
  - frontend/src/design/reader.js
  - frontend/src/components/SentSummary.vue
  - frontend/src/components/MailContentRenderer.vue
  - frontend/src/views/common/Appearance.vue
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

## 响应式交互

- useWorkspaceTabs 在公开配置就绪后检查当前页签。功能关闭或旧值无效时回到本区默认页。窄屏临时将侧向页签改为横排，保留存储偏好。visibleTab 处理方向键、Home、End、焦点和可滚动边缘提示。
- 表格只在自身范围横向滚动。邮箱、用户及已绑定地址的行菜单固定在右侧。打开和解绑先核对目标地址。分页器按可用空间切换页码或输入框，改变每页条数时将页码限制在新范围内。
- 阅读器按实际正文宽度限制分栏比例。桌面自动预览不触发手机抽屉，手动打开的邮件切换方向后保留。操作区不足 336px 时把转发放入更多菜单。弹层的 DOM 留在最近的抽屉或对话框内，避免焦点被抢回。原生 popover 负责最上层绘制。
- 写信的格式切换、草稿预览及富文本编辑器跟随深浅主题。窄屏与写信页的返回顶部入口移至页尾，避开发送和保存按钮。Telegram 读信复用 MailContentRenderer 的正文净化、远程资源策略和附件处理。
