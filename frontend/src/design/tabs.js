import { computed, watchEffect } from 'vue'
import { useMediaQuery } from '@vueuse/core'

// 路由切换组件。仅在公开配置返回后校验记忆的页签，窄屏临时横排，不覆盖用户偏好。
export function useWorkspaceTabs(tab, placement, settings, fallback, options) {
  const narrow = useMediaQuery('(max-width: 860px)')
  watchEffect(() => {
    if (!settings.value.fetched) return
    const key = tab.value
    if (!Object.hasOwn(options, key) || !options[key](settings.value)) tab.value = fallback
  })
  return computed(() => {
    if (!['left', 'right', 'top', 'bottom'].includes(placement.value)) return 'top'
    return narrow.value && ['left', 'right'].includes(placement.value) ? 'top' : placement.value
  })
}

const cleanup = new WeakMap()
export const visibleTab = {
  mounted(root) {
    const nav = root.querySelector(':scope > .n-tabs-nav')
    if (!nav) return
    let frame
    let last
    const scroll = () => nav.querySelector('.v-x-scroll')
    const tabs = () => [...nav.querySelectorAll('.n-tabs-tab:not(.n-tabs-tab--disabled)')]
    const vertical = () => nav.matches('.n-tabs-nav--left,.n-tabs-nav--right')
    const edge = () => {
      const area = scroll()
      if (!area) return
      const { scrollLeft, clientWidth, scrollWidth } = area
      area.toggleAttribute('data-more-before', scrollLeft > 1)
      area.toggleAttribute('data-more-after', scrollLeft + clientWidth < scrollWidth - 1)
    }
    function reveal(item) {
      const area = scroll()
      if (!area || !item || vertical()) return
      const box = area.getBoundingClientRect()
      const rect = item.getBoundingClientRect()
      if (rect.left < box.left + 8 || rect.right > box.right - 8) {
        area.scrollLeft += (rect.left + rect.right - box.left - box.right) / 2
      }
      edge()
    }
    function update() {
      const items = tabs()
      const active = items.find(item => item.classList.contains('n-tabs-tab--active')) ?? items[0]
      const group = nav.querySelector('.n-tabs-wrapper')
      group?.setAttribute('role', 'tablist')
      group?.setAttribute('aria-orientation', vertical() ? 'vertical' : 'horizontal')
      for (const item of items) {
        item.setAttribute('role', 'tab')
        item.setAttribute('aria-selected', String(item === active))
        item.tabIndex = item === active ? 0 : -1
      }
      if (last !== active) {
        last = active
        reveal(active)
      }
      edge()
    }
    function key(event) {
      const item = event.target.closest('.n-tabs-tab')
      if (!item || event.altKey || event.ctrlKey || event.metaKey) return
      const items = tabs()
      const i = items.indexOf(item)
      if (i < 0) return
      const keys = vertical() ? ['ArrowUp', 'ArrowDown'] : ['ArrowLeft', 'ArrowRight']
      const index = { [keys[0]]: (i - 1 + items.length) % items.length,
        [keys[1]]: (i + 1) % items.length, Home: 0, End: items.length - 1, Enter: i, ' ': i }[event.key]
      if (index == null) return
      event.preventDefault()
      const next = items[index]
      next.click()
      next.focus({ preventScroll: true })
      reveal(next)
    }
    const resize = new ResizeObserver(() => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => { update(); reveal(last) })
    })
    const changes = new MutationObserver(update)
    changes.observe(nav, { subtree: true, attributes: true, attributeFilter: ['class'], childList: true })
    resize.observe(nav)
    if (scroll()) resize.observe(scroll())
    nav.addEventListener('scroll', edge, true)
    nav.addEventListener('keydown', key)
    update()
    cleanup.set(root, () => {
      changes.disconnect()
      resize.disconnect()
      cancelAnimationFrame(frame)
      nav.removeEventListener('scroll', edge, true)
      nav.removeEventListener('keydown', key)
    })
  },
  unmounted(root) { cleanup.get(root)?.(); cleanup.delete(root) },
}
