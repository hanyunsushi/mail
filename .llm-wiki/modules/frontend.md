---
title: 前端组件
updated: 2026-12-19
sources:
  - frontend/src/design/components/SfIcon.vue
  - frontend/src/design/components/RefreshButton.vue
  - frontend/src/design/utils/interface-symbols.ts
  - frontend/src/design/reference/svg/sf-symbols.json
  - frontend/src/design/WorkspaceNav.vue
  - frontend/src/design/components/BranchedMenu.vue
  - frontend/src/design/styles/branched-menu.css
  - frontend/src/views/Admin.vue
  - frontend/src/design/tabs.js
  - frontend/src/design/reader.js
  - frontend/src/design/content-width.js
  - frontend/src/design/paged-query.js
  - frontend/src/components/MailBox.vue
  - frontend/src/components/SendBox.vue
  - frontend/src/utils/index.ts
  - frontend/src/utils/email-parser.js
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

顶栏沿用原权限、语言、版本、深色模式和徽标管理入口。认证视图在宽屏用左右分区，窄屏保留表单与菜单。样式由 theme.js 和 mail.css 共同提供。正文 Inter 与 IBM Plex Sans SC，标题 Fraunces 与改名后的思源宋体界面字集。原许可随字体分发。功能图标按第一设计系统的 SVG 规范选择，品牌与空状态采用 Kreeper 资产。

MailPanel、MailSelect 通过 usePanel 按触发器和可视视口定位，默认下方居中，边缘对齐或上翻，保留 8px 净距。面板按需挂载到顶层，关闭时释放观察器。下拉文字和纯文本按钮字重 400，实心强调按钮为 500。

MailSelect 保留分组对象、过滤、多选标签和翻页滚动。MailPagination 传递页码、页大小与业务插槽。RowActions 只渲染行上可用的动作，确认与接口仍在页面所有者中。

## 响应式交互

- useWorkspaceTabs 在公开配置就绪后检查当前页签。功能关闭或旧值无效时回到本区默认页。上下布局用水平页签，由 visibleTab 处理键盘和滚动边缘。左右布局使用 WorkspaceNav 的二级侧边栏。
- 表格只在自身范围横向滚动。邮箱、用户、发件权限及已绑定地址的行菜单固定在右侧。打开和解绑先核对目标地址。分页器按可用空间切换页码或输入框，改变每页条数时将页码限制在新范围内。
- 阅读器按实际正文宽度限制分栏比例。桌面自动预览不触发手机抽屉，手动打开的邮件切换方向后保留。操作区不足 336px 时把转发放入更多菜单。弹层的 DOM 留在最近的抽屉或对话框内，避免焦点被抢回。原生 popover 负责最上层绘制。
- 写信的格式切换、草稿预览及富文本编辑器跟随深浅主题。窄屏与写信页的返回顶部入口移至页尾，避开发送和保存按钮。Telegram 读信复用 MailContentRenderer 的正文净化、远程资源策略和附件处理。

## 二级侧边栏

- 顶栏仍负责邮箱、用户中心、管理后台之间的跳转。WorkspaceNav 在页面内部复用同一份可见菜单和业务状态。桌面侧栏从顶栏下方开始，最大宽度 240px，与正文相距 22px，过长时在菜单内滚动。900px 及以下把侧向导航收进当前分区标题，按触发区宽度挂载自定义浮层，初始高度按完整菜单行收口，展开不推移正文。选中或按 Escape 后回到标题，不改变原布局偏好。
- 管理页分组只控制展开，子项使用分组与页面组成的键，避免同名配置串页。外部行操作可直达收件箱和发件箱。侧栏展开、语言切换与屏幕旋转不得重建业务页。目录来自真实功能开关，后台负责鉴权。
- BranchedMenu 取自 Kreeper 第一设计系统的用户附件和配套 scoped CSS。只增加业务行定位属性，保留原 SVG 路径、标记测量、展开动画和可选图标接口。@hugeicons/vue 1.0.8 仅支持该接口，默认菜单不渲染额外图标。来源记录未提供附件的独立上游许可。预编译 CSS 保留 Tailwind 的 MIT 声明。
- 阅读器在可用宽度不足时改用抽屉，切换到另一封邮件时仅将正文回到开头，选中行在列表内滚动到可见范围。收件人、摘要、标题和时间分开显示，不用整封邮件充当列表摘要。

## 阅读与查询

- 分组展开后校正可见范围，独立入口和收起的当前组也有选中标记。从长表格行操作进入页内分区时恢复页面起始位置。管理页邮件子项用 sessionStorage 的 adminMailView 记住分区，不保存管理员查询的邮箱地址。
- useContentWidth 按实际宽度决定列布局，在下一帧应用变化，避免 WebKit 的高度回写循环。分栏高度随工具区与实际顶部偏移变化。触摸屏可视高度不超过 500px 时阅读使用抽屉，宽度足够仍可多选和切换每页条数。
- 收发件箱和管理表格共用 usePagedRows，只接收最后一次有效请求。旧版 Worker 只在首页提供总数，空末页需要重新确认范围。翻页失败恢复上次加载成功的页码和每页条数，已删除的邮件先从本地列表移除。过时的解析结果也要释放附件链接。
- 过滤当前页支持收件地址，翻阅匹配邮件不跨页。自动刷新留在当前页，手动刷新收件箱仍回到第一页。数据库时间先规范为带 UTC 时区的 ISO 时间，再按用户设置显示。
- 纯 HTML 邮件的列表摘要只取前 4096 个字符参与净化，保留块级分隔，最后输出最多 640 个纯文本字符。原信与纯文本备选内容不变。

## 功能图标

- SfIcon 通过 interfaceSymbols 从固定版本的 SF Symbols Regular 选取 38 对真实轮廓。项目只保存所用路径、原始 viewBox、导出名和逐项来源摘要，[来源说明](../../frontend/src/design/reference/svg/THIRD_PARTY_NOTICES.md)区分封装和图形本身的许可。无需加载外部图标字体。
- 顶栏按实际路由和菜单展开状态切换 Fill。主题等命令只在按下时切换。功能按钮内的 Fill 单独使用 Apple 蓝，文字和方向箭头继承原前景。刷新使用 RefreshButton，真实请求期间禁用并切换填充，尊重减少动态效果设置。
- 保留品牌、OAuth 提供商、方向箭头、二级侧栏原分支线及第三方控件内部图形。不要给分支菜单追加图标列。功能 SVG 本身默认不参与键盘交互，按钮负责可读名称。

## 长列表与窄屏尺寸更新

`MailSelect.vue` 在多选模式按值索引首个选项，保留标签顺序、自定义值、对象匹配和禁用语义。`WorkspaceNav.vue` 展开前同步测量触发区，展开期间合并窗口和元素尺寸通知，在下一帧更新菜单宽度并重新容纳完整行。关闭或卸载时取消旧帧。
