import { autoUpdate, computePosition, flip, hide, offset, shift, size } from '@floating-ui/dom'
import { watch } from 'vue'

// Keep teleported content inside the active dialog's focus trap. The native
// popover still renders in the top layer outside the scrolling container.
export function panelTarget(anchor) {
  return anchor?.closest('.n-drawer, .n-modal, .n-dialog') ?? 'body'
}

// 悬浮下拉菜单。优先居中，空间不足时同侧对齐、上翻并收进可见视口。
export function usePanel(anchor, panel, close, matchWidth = () => false, onReady) {
  watch([anchor, panel], ([trigger, el], _, onCleanup) => {
    if (!trigger || !el) return
    if (el.showPopover) {
      el.popover = 'manual'
      el.showPopover()
    }
    let placed = false
    let sequence = 0
    function outside(event) {
      const path = event.composedPath()
      if (!path.includes(el) && !path.includes(trigger)) close()
    }
    const stop = autoUpdate(trigger, el, async () => {
      const ticket = ++sequence
      const { x, y, placement, middlewareData } = await computePosition(trigger, el, {
        strategy: 'fixed',
        placement: 'bottom',
        middleware: [
          hide(), offset(8),
          flip({ padding: 8, fallbackPlacements: ['bottom-start', 'bottom-end', 'top', 'top-start', 'top-end'] }),
          shift({ padding: 8 }),
          size({ padding: 8, apply({ availableHeight, availableWidth, rects }) {
            if (ticket !== sequence) return
            const max = Math.max(0, availableWidth)
            el.style.minWidth = matchWidth() ? Math.min(rects.reference.width, max) + 'px' : ''
            el.style.maxWidth = max + 'px'
            el.style.maxHeight = Math.max(0, availableHeight) + 'px'
          } }),
        ],
      })
      if (ticket !== sequence) return
      if (middlewareData.hide?.referenceHidden) return close()
      el.dataset.side = placement.split('-')[0]
      Object.assign(el.style, { left: x + 'px', top: y + 'px', visibility: 'visible' })
      if (!placed) {
        placed = true
        onReady?.(el)
      }
    })
    document.addEventListener('pointerdown', outside, true)
    document.addEventListener('focusin', outside, true)
    onCleanup(() => {
      sequence++
      stop()
      if (el.isConnected && el.hidePopover) el.hidePopover()
      document.removeEventListener('pointerdown', outside, true)
      document.removeEventListener('focusin', outside, true)
    })
  }, { flush: 'post' })
}
