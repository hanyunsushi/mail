<script setup>
import { computed, nextTick, ref, useId, watch } from 'vue'
import { useElementSize, useEventListener, useMediaQuery, useResizeObserver } from '@vueuse/core'
import { usePanel } from './panel'
import BranchedMenu from './components/BranchedMenu.vue'

const props = defineProps({
  items: { type: Array, required: true },
  placement: { type: String, required: true },
  label: { type: String, required: true },
})
const selected = defineModel({ type: String, required: true })
const side = computed(() => ['left', 'right'].includes(props.placement))
const narrow = useMediaQuery('(max-width: 900px)')
const compact = computed(() => side.value && narrow.value)
const menuId = useId()
const toggleButton = ref(null)
// Measure the trigger before mounting the menu. The SVG marker uses the
// heading's initial offset, including any lines wrapped at first layout.
const { width: triggerWidth } = useElementSize(toggleButton, undefined, { box: 'border-box' })
const menuWidth = ref(0)
const panel = ref(null)
const rail = ref(null)
const layout = ref(null)
const expanded = ref(false)
const current = computed(() => props.items.find(group => group.value === selected.value
  || group.children?.some(child => child.value === selected.value)))
const currentLabel = computed(() => current.value?.children?.find(item => item.value === selected.value)?.label
  ?? current.value?.label)
const signature = computed(() => props.items.map(item => [item.value, ...(item.children ?? []).map(c => c.value)].join(',')).join('|'))
const revision = ref(0)
let menuSelection
const opened = ref(new Set())
const openIndexes = computed(() => props.items.flatMap((item, i) => opened.value.has(item.value) ? [i] : []))

function toggleGroup(index, open) {
  const key = props.items[index].value
  if (open) opened.value.add(key)
  else opened.value.delete(key)
  nextTick(() => revealGroup(rail.value?.querySelectorAll('nav > div > button')[index]))
}

// Keep the heading and as many complete children as fit in the same viewport.
// A folding group reaches its final size after Vue has already flushed.
function revealGroup(button) {
  if (!button || !rail.value) return
  if (button.getAttribute('aria-expanded') !== 'true') return reveal(button)
  const items = button.parentElement.querySelectorAll('button[tabindex="0"]')
  const top = button.getBoundingClientRect().top
  const last = [...items].reverse().find(item => item.getBoundingClientRect().bottom - top <= rail.value.clientHeight)
  reveal(button, last)
}

function onFold(event) {
  if (event.propertyName !== 'grid-template-rows') return
  const button = event.target.previousElementSibling
  if (button?.getAttribute('aria-expanded') === 'true') revealGroup(button)
}

function reveal(button, end = button) {
  const el = rail.value
  if (!el || !button || !el.clientHeight) return
  const box = el.getBoundingClientRect()
  const top = button.getBoundingClientRect().top
  const bottom = end.getBoundingClientRect().bottom
  if (top < box.top) el.scrollTop -= box.top - top
  else if (bottom > box.bottom) el.scrollTop += bottom - box.bottom
}

function revealActive() {
  const active = rail.value?.querySelector('nav button[aria-current=true]')
  reveal(active?.tabIndex === -1 ? active.closest('nav > div')?.firstElementChild : active)
}

// Limit the initial popover to whole rows. Translated headings can wrap
// and the SVG branches have their own padding, so a row count is insufficient.
function fitMenu() {
  const el = rail.value
  if (!compact.value || !el) return
  el.style.removeProperty('--nav-limit')
  const start = el.getBoundingClientRect().top - el.scrollTop
  const rows = [...el.querySelectorAll('button:not([tabindex="-1"])')]
  const end = rows.map(button => button.getBoundingClientRect().bottom - start)
    .filter(bottom => bottom <= el.clientHeight + 0.5).at(-1)
  if (end > 0 && el.scrollHeight > el.clientHeight) {
    el.style.setProperty('--nav-limit', Math.ceil(end) + 'px')
  }
  revealActive()
}
usePanel(toggleButton, panel, () => { expanded.value = false }, () => true, fitMenu)
// 二级侧边栏：WebKit 在同轮尺寸回调里修改浮层宽度会再次触发观察器。
// 窗口与触发器同时变化时只排一次，关闭或卸载后取消。
let resizeFrame = 0
function scheduleMenuFit() {
  if (!expanded.value || resizeFrame) return
  resizeFrame = requestAnimationFrame(() => {
    resizeFrame = 0
    if (!expanded.value) return
    menuWidth.value = toggleButton.value?.getBoundingClientRect().width ?? 0
    nextTick(fitMenu)
  })
}
watch(triggerWidth, scheduleMenuFit)
useEventListener(window, 'resize', scheduleMenuFit)
watch(expanded, (open, _, cleanup) => {
  if (open) cleanup(() => {
    if (resizeFrame) cancelAnimationFrame(resizeFrame)
    resizeFrame = 0
  })
}, { flush: 'sync' })
// WebKit pointer clicks can leave focus on the document rather than a button.
useEventListener(document, 'keydown', event => {
  if (expanded.value && event.key === 'Escape' && !event.defaultPrevented) {
    event.preventDefault()
    close()
  }
})
useResizeObserver(rail, ([entry]) => {
  if (entry.contentRect.height && rail.value?.scrollHeight > rail.value?.clientHeight) {
    const focused = document.activeElement
    if (rail.value.contains(focused)) reveal(focused)
    else revealActive()
  }
})

watch([selected, signature, side], ([value, keys, vertical], [previous, oldKeys, oldVertical]) => {
  if (value !== menuSelection || keys !== oldKeys || vertical !== oldVertical) {
    if (current.value?.children) opened.value.add(current.value.value)
    revision.value++
  }
  menuSelection = undefined
  nextTick(revealActive)
  if (previous !== undefined && previous !== value) nextTick(revealPage)
}, { immediate: true })
watch(compact, () => { expanded.value = false; nextTick(revealActive) })

function close() {
  expanded.value = false
  toggleButton.value?.focus({ preventScroll: true })
}
function toggleMenu() {
  toggleButton.value?.focus({ preventScroll: true })
  if (!expanded.value) menuWidth.value = toggleButton.value?.getBoundingClientRect().width ?? 0
  expanded.value = !expanded.value
}
function select(value) {
  if (compact.value) close()
  if (selected.value === value) return
  if (side.value) menuSelection = value
  selected.value = value
}
// Includes navigation originating from a row action deep in a long table.
function revealPage() {
  const top = layout.value?.getBoundingClientRect().top
  const header = document.querySelector('.mail-header')?.getBoundingClientRect().bottom ?? 0
  if (top < header - 1) window.scrollBy({ top: top - header - 12, behavior: 'instant' })
}
function selectGroup(key) {
  const item = props.items.find(item => item.value === key)
  if (item) select(item.selected || item.children?.[0]?.value || item.value)
}

function onKey(event) {
  if (event.key === 'Escape' && compact.value) {
    event.preventDefault()
    close()
    return
  }
  if (event.altKey || event.ctrlKey || event.metaKey) return
  const buttons = [...rail.value.querySelectorAll('button:not([tabindex="-1"])')]
  const i = buttons.indexOf(event.target)
  if (i < 0) return
  const offsets = { ArrowDown: (i + 1) % buttons.length, ArrowUp: (i + buttons.length - 1) % buttons.length,
    Home: 0, End: buttons.length - 1 }
  let next = buttons[offsets[event.key]]
  const expanded = buttons[i].getAttribute('aria-expanded')
  if (event.key === 'ArrowLeft' && buttons[i].matches('nav button[tabindex="0"]')) {
    next = buttons.slice(0, i).reverse().find(b => b.hasAttribute('aria-expanded'))
  } else if (event.key === 'ArrowRight' && expanded === 'true') {
    next = buttons[i + 1]
  } else if ((event.key === 'ArrowLeft' && expanded === 'true') || (event.key === 'ArrowRight' && expanded === 'false')) {
    event.preventDefault()
    buttons[i].click()
  }
  if (!next) return
  event.preventDefault()
  next.focus({ preventScroll: true })
  reveal(next)
}
</script>

<template>
  <div ref="layout" class="workspace-layout" :data-placement="placement" data-design-id="workspace-layout">
    <!-- 二级侧边栏。导航仅控制当前页面分区，展开组不触发业务加载。 -->
    <aside v-if="side" :aria-label="label" class="section-nav" data-design-id="workspace-sidebar">
      <h1 class="section-heading">
        <button v-if="compact" ref="toggleButton" class="section-toggle" type="button" data-testid="section-toggle"
          :aria-controls="menuId" :aria-expanded="expanded" @click="toggleMenu" @keydown.esc="close">
          <span>{{ label }}</span>
          <strong>{{ currentLabel }}</strong>
          <i aria-hidden="true" />
        </button>
        <template v-else>{{ label }}</template>
      </h1>
      <!-- 窄屏导航使用锚定菜单，开合不改变正文位置。 -->
      <div v-if="!compact || expanded" :id="menuId" :key="String(compact)" ref="panel"
        :style="compact && menuWidth ? { width: menuWidth + 'px' } : undefined"
        :class="compact ? 'mail-panel section-popover' : 'section-track'">
        <div ref="rail" class="section-scroll" @keydown="onKey" @transitionend="onFold">
          <slot name="extra" />
          <BranchedMenu :key="revision" :items="items" :default-active="selected" :default-open="openIndexes"
            :aria-label="label" color="var(--ink)" line-color="var(--line)"
            @toggle="toggleGroup" @select="select" />
        </div>
      </div>
    </aside>
    <!-- 路由切换组件。上、下布局保留水平导航及原页签的键盘操作。 -->
    <n-tabs v-else v-visible-tab type="card" :value="current?.value" @update:value="selectGroup"
      :placement="placement" class="workspace-tabs">
      <template v-if="$slots.extra" #prefix><slot name="extra" /></template>
      <n-tab v-for="item in items" :key="item.value" :name="item.value" :tab="item.label" />
    </n-tabs>
    <div class="section-body" data-design-id="workspace-body">
      <n-tabs v-if="!side && current?.children" v-visible-tab :key="current.value" type="bar"
        :value="selected" @update:value="select" class="workspace-subtabs">
        <n-tab v-for="item in current.children" :key="item.value" :name="item.value" :tab="item.label" />
      </n-tabs>
      <slot />
    </div>
  </div>
</template>

<style scoped>
/* 二级侧边栏。独立滚动，短屏限制外轨，切换正文时不随内容高度伸缩。 */
.workspace-layout { display:grid; grid-template-columns:minmax(0,1fr); align-items:start; gap:20px; }
.section-body,.workspace-tabs { min-width:0; }
.workspace-layout[data-placement=bottom] > .workspace-tabs { grid-row:2; }
.workspace-subtabs { margin-bottom:16px; }
.section-nav {
  --nav-top:calc(var(--bar) + 20px);
  position:sticky; top:var(--nav-top); min-width:0; max-width:240px; text-align:start;
  display:flex; flex-direction:column; max-height:calc(100dvh - var(--nav-top) - 20px - env(safe-area-inset-bottom));
}
.section-heading { margin:0 0 12px; color:var(--ink); font:600 18px/34px var(--body); overflow-wrap:anywhere; }
.section-track,.section-popover { display:flex; flex-direction:column; min-height:0; }
.section-popover { width:calc(100vw - var(--gap) * 2); overflow:hidden; padding:10px 12px; }
.section-scroll {
  min-height:0; overflow-anchor:none;
  overflow-y:auto; overscroll-behavior:contain; scrollbar-width:thin; scrollbar-color:var(--line) transparent;
}
.section-scroll :deep(nav) { --accent:var(--ink); --svg-accent:#0088ff; width:100%; }
.section-scroll :deep(nav button) { min-height:36px; color:var(--muted); }
.section-scroll :deep(nav button:is(:hover,:focus-visible,[aria-current=true])),
.section-scroll :deep(nav button[aria-expanded]:has(+ div [aria-current=true])) { color:var(--ink); }
.section-scroll :deep(nav button[tabindex="-1"]) { visibility:hidden; pointer-events:none; }
.section-scroll :deep(nav > div > button) { position:relative; }
.section-scroll :deep(nav > div > button[aria-current=true]::before),
.section-scroll :deep(nav button[aria-expanded=false]:has(+ div [aria-current=true])::before) {
  content:''; position:absolute; left:-.875rem; top:50%; transform:translateY(-50%);
  height:1rem; width:.125rem; border-radius:1px; background:var(--ink);
}
.section-scroll :deep(nav button[aria-expanded]) { display:flex; align-items:center; gap:10px; justify-content:space-between; }
.section-scroll :deep(nav button[aria-expanded]::after),.section-toggle i {
  content:''; width:6px; height:6px; border-right:1.5px solid currentColor; border-bottom:1.5px solid currentColor;
  margin-right:6px; flex:none; transform:rotate(-45deg); transition:transform .25s var(--curve);
}
.section-scroll :deep(nav button[aria-expanded=true]::after),.section-toggle[aria-expanded=true] i { transform:rotate(45deg) }
.section-scroll :deep(nav button[aria-current=true]) { font-weight:500; }
.section-scroll :deep(nav button span) { white-space:normal; overflow-wrap:anywhere; }
.section-scroll :deep(nav button:focus-visible) { text-decoration:underline; text-underline-offset:4px; }
@media (min-width:901px) {
  .workspace-layout[data-placement=left] { grid-template-columns:fit-content(240px) minmax(0,1fr); gap:22px; }
  .workspace-layout[data-placement=right] { grid-template-columns:minmax(0,1fr) fit-content(240px); gap:22px; }
  .workspace-layout[data-placement=right] .section-nav { grid-column:2; grid-row:1; }
  .workspace-layout[data-placement=right] .section-body { grid-column:1; grid-row:1; }
  .section-nav { min-width:min(14vw,176px); }
  .section-scroll { scrollbar-gutter:stable; }
}
@media (max-width:900px) {
  .workspace-layout:has(.section-nav) { gap:12px; }
  .section-nav { top:var(--bar); z-index:6; width:100%; max-width:none; background:var(--paper); border-bottom:1px solid var(--line); }
  .section-heading { margin:0; }
  .section-toggle {
    display:flex; gap:12px; align-items:center; width:100%; min-height:44px; padding:6px 4px;
    border:0; background:none; font:400 14px/1.45 var(--body); color:var(--muted); cursor:pointer;
  }
  .section-toggle:focus-visible { outline:2px solid var(--ink); outline-offset:-2px; border-radius:8px; }
  .section-toggle span { flex:none; max-width:44%; text-align:start; overflow-wrap:anywhere; }
  .section-toggle strong { flex:1; min-width:0; text-align:start; font-weight:500; color:var(--ink); overflow-wrap:anywhere; }
  .section-scroll { box-sizing:border-box; max-height:min(46dvh,420px,var(--nav-limit,420px)); }
  .section-scroll :deep(nav) { max-width:100%; }
}
@media (prefers-reduced-motion:reduce) {
  .section-toggle i,.section-scroll :deep(nav button[aria-expanded]::after) { transition:none; }
}
</style>
