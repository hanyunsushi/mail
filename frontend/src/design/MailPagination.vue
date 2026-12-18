<script setup>
import { computed, ref, watch } from 'vue'
import { useContentWidth } from './content-width'
import { useMediaQuery } from '@vueuse/core'
import { useI18n } from 'vue-i18n'
import { getNaiveLocaleConfig } from '@/i18n/naive-locale'
import MailSelect from './MailSelect.vue'

const page = defineModel('page', { type: Number, required: true })
const size = defineModel('pageSize', { type: Number, required: true })
const props = defineProps({ itemCount: Number, pageSizes: Array, simple: Boolean })
const { locale, t } = useI18n({ useScope: 'global' })
const suffix = computed(() => getNaiveLocaleConfig(locale.value).locale.Pagination.selectionSuffix)
const options = computed(() => (props.pageSizes ?? []).map(value => ({ value, label: value + ' / ' + suffix.value })))
const pages = computed(() => Math.max(1, Math.ceil((props.itemCount || 0) / size.value)))
const track = ref(null)
const width = useContentWidth(track)
const touch = useMediaQuery('(pointer: coarse)')
// 分页。按实际页码区宽度决定是否使用可编辑的页码，避免总数、操作和选择器争抢空间。
const capacity = computed(() => Math.floor(width.value / (touch.value ? 48 : 36)) - 2)
const compact = computed(() => props.simple || capacity.value < Math.min(pages.value, 5))
const slots = computed(() => Math.max(5, Math.min(9, capacity.value)))
function resize(value) {
  size.value = value
  page.value = Math.min(page.value, Math.max(1, Math.ceil((props.itemCount || 0) / value)))
}
function onKey(event) {
  if (!['Enter', ' '].includes(event.key) || !event.target.matches('.n-pagination-item[tabindex="0"]')) return
  event.preventDefault()
  event.target.click()
}
// Naive UI 提供翻页行为，保留分页模型并补全键盘焦点和可读名称。
watch([track, page, pages, size, compact, slots, locale], () => {
  if (!track.value) return
  const buttons = track.value.querySelectorAll('.n-pagination-item')
  for (const [i, el] of buttons.entries()) {
    const disabled = el.classList.contains('n-pagination-item--disabled')
    el.tabIndex = disabled ? -1 : 0
    el.setAttribute('role', 'button')
    el.setAttribute('aria-disabled', String(disabled))
    el.setAttribute('aria-label', i === 0 ? t('views.index.SimpleIndex.prevPage') :
      i === buttons.length - 1 ? t('views.index.SimpleIndex.nextPage') : el.textContent.trim() || '…')
    if (el.classList.contains('n-pagination-item--active')) el.setAttribute('aria-current', 'page')
    else el.removeAttribute('aria-current')
  }
  track.value.querySelector('input')?.setAttribute('aria-label', suffix.value)
}, { flush: 'post' })
</script>

<template>
  <div class="mail-pages" :class="{ 'mail-pages--simple': simple }" data-design-id="mail-pagination">
    <span v-if="$slots.prefix" class="mail-pages-count"><slot name="prefix" :item-count="itemCount" /></span>
    <div ref="track" class="mail-pages-track" @keydown="onKey">
      <n-pagination v-model:page="page" :page-size="size" :item-count="itemCount" :simple="compact" :page-slot="slots" />
    </div>
    <MailSelect v-if="options.length" class="mail-page-size" data-testid="page-size" :value="size" :options="options"
      :aria-label="suffix" @update:value="resize" />
    <slot name="suffix" :item-count="itemCount" />
  </div>
</template>

<style scoped>
.mail-pages {display:flex;align-items:center;justify-content:center;gap:8px 12px;flex-wrap:wrap;min-width:0;max-width:100%;margin-block:14px}
.mail-pages-count {color:var(--muted);font-size:13px;white-space:nowrap}
.mail-pages-track {min-width:min(100%,180px);flex:1 1 180px;max-width:416px;display:flex;justify-content:center}
.mail-pages--simple {display:inline-flex;margin:0;flex:none}
.mail-pages--simple .mail-pages-track {min-width:0;flex:none}
.mail-pages :deep(.n-pagination) {gap:4px;align-items:center}
.mail-pages :deep(.n-pagination-item) {min-width:var(--hit);min-height:var(--hit);margin:0;border-radius:8px;border:0}
.mail-pages :deep(.n-pagination-item:focus-visible) {outline:2px solid var(--ink);outline-offset:1px}
.mail-pages :deep(.n-pagination-item--active:hover) {background:var(--raised);color:var(--paper)}
.mail-pages :deep(.n-pagination-quick-jumper) {margin:0;white-space:nowrap}
.mail-pages :deep(.n-input) {--n-height:var(--hit)!important;--n-border-radius:8px!important}
.mail-pages :deep(.n-input input) {text-align:center}
.mail-pages .mail-page-size {width:116px;flex-shrink:0}
@media (width < 600px) {
  .mail-pages:not(.mail-pages--simple) {justify-content:space-between;gap:8px}
  .mail-pages:not(.mail-pages--simple) .mail-pages-track {order:2;flex-basis:100%}
}
</style>
