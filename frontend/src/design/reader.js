import { computed, ref, watch, onBeforeUnmount, onMounted } from 'vue'
import { useMediaQuery, useResizeObserver } from '@vueuse/core'
import { useContentWidth } from './content-width'
import { useIsMobile } from '@/utils/composables'

// 展示信息模块。分栏按正文可用宽度约束，方向变化不改写分栏的偏好值。
export function useReader(preference) {
  const viewportIsSmall = useIsMobile()
  // On a landscape phone two columns may fit, but the toolbar and the
  // message header can leave no readable body above the fold.
  const shortTouch = useMediaQuery('(pointer: coarse) and (max-height: 500px)')
  const pane = ref(null)
  const width = useContentWidth(pane)
  let layoutFrame
  function fitSplit() {
    const el = pane.value
    const split = el?.querySelector('.n-split')
    if (!split) return
    const top = Math.round(split.getBoundingClientRect().top + window.scrollY) + 'px'
    if (el.style.getPropertyValue('--reader-top') !== top) el.style.setProperty('--reader-top', top)
  }
  onMounted(fitSplit)
  // Measure the actual space used by tabs, address search and wrapping tools.
  // The document offset stays fixed while either pane or the page scrolls.
  useResizeObserver(() => [pane.value, pane.value?.closest('.mail-workspace')], () => {
    cancelAnimationFrame(layoutFrame)
    layoutFrame = requestAnimationFrame(fitSplit)
  })
  onBeforeUnmount(() => cancelAnimationFrame(layoutFrame))
  const compactTools = computed(() => viewportIsSmall.value || (width.value > 0 && width.value < 640))
  const isMobile = computed(() => compactTools.value || shortTouch.value)
  const range = computed(() => splitRange(width.value, preference.value))
  const curMail = ref(null)
  // 展示信息模块。切换邮件只重置正文，列表仅在选中行超出视区时滚动。
  watch([() => curMail.value?.id, isMobile], () => {
    if (isMobile.value || !pane.value) return
    const article = pane.value.querySelector('.mail-item')
    if (article) article.scrollTop = 0
    const list = pane.value.querySelector('.n-split .mail-list-scroll')
    const row = list?.querySelector('.n-list-item.overlay')
    if (!row) return
    const visible = list.getBoundingClientRect()
    const selected = row.getBoundingClientRect()
    if (selected.top < visible.top) list.scrollTop -= visible.top - selected.top
    else if (selected.bottom > visible.bottom) list.scrollTop += selected.bottom - visible.bottom
  }, { flush: 'post' })
  const requested = ref(false)
  const drawer = computed({
    get: () => isMobile.value && requested.value && !!curMail.value,
    set: value => { if (!value) curMail.value = null },
  })
  function read(mail) {
    requested.value = true
    curMail.value = mail
  }
  watch(curMail, mail => { if (!mail) requested.value = false }, { flush: 'sync' })
  return { pane, isMobile, compactTools, range, curMail, drawer, read }
}

export function splitRange(width, preference) {
  const available = Math.max(640, width)
  const min = Math.min(304, available - 376) / available
  const max = Math.min(.75, 1 - 368 / available)
  return { min, max, size: Math.max(min, Math.min(max, Number(preference) || min)) }
}
