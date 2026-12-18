// @vitest-environment jsdom
import { createApp, h, nextTick, ref } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import SfIcon from './components/SfIcon.vue'
import RefreshButton from './components/RefreshButton.vue'
import { interfaceSymbols, resolveInterfaceSymbol } from './utils/interface-symbols'
import source from './reference/svg/sf-symbols.json'

describe('Mail SF Symbols', () => {
  let app
  afterEach(() => {
    app?.unmount()
    document.body.replaceChildren()
  })

  it('pairs every registered role with separate, traceable Regular outlines and fills', () => {
    const exports = new Set()
    for (const role of Object.keys(interfaceSymbols)) {
      const regular = resolveInterfaceSymbol(role)
      const filled = resolveInterfaceSymbol(role, true)
      expect(filled.name).toBe(regular.name + 'Fill')
      expect(regular.symbol.paths).not.toEqual(filled.symbol.paths)
      for (const { name, symbol } of [regular, filled]) {
        exports.add(name)
        expect(symbol.source).toBe(`https://github.com/${source.repository}/blob/${source.ref}/dist/module/sf${name}.js`)
        expect(symbol.sha256).toMatch(/^[a-f0-9]{64}$/)
        expect(symbol.viewBox.split(' ').map(Number).slice(2).every(n => n > 0)).toBe(true)
        for (const path of symbol.paths) {
          expect(path.d).toMatch(/^[Mm]/)
          expect(Object.keys(path).every(key => ['d', 'fill-opacity', 'fill-rule', 'clip-rule', 'opacity'].includes(key))).toBe(true)
        }
      }
    }
    expect(exports).toEqual(new Set(Object.keys(source.symbols)))
  })

  it('changes the actual menu path and restores it without changing the icon slot', async () => {
    const open = ref(false)
    app = createApp({ render: () => h(SfIcon, { name: 'more', filled: open.value }) })
    app.mount(document.body.appendChild(document.createElement('div')))
    const svg = document.querySelector('svg')
    const before = svg.querySelector('path').getAttribute('d')
    expect(svg.getAttribute('aria-hidden')).toBe('true')
    expect(svg.getAttribute('focusable')).toBe('false')
    expect(svg.dataset.iconWeight).toBe('Regular')
    expect(svg.dataset.iconExport).toBe('sfEllipsisMessage')
    open.value = true
    await nextTick()
    expect(svg.dataset.iconExport).toBe('sfEllipsisMessageFill')
    expect(svg.querySelector('path').getAttribute('d')).not.toBe(before)
    expect(svg.getAttribute('width')).toBe('16')
    open.value = false
    await nextTick()
    expect(svg.querySelector('path').getAttribute('d')).toBe(before)
    expect(document.querySelectorAll('svg')).toHaveLength(1)
  })

  it('keeps the refresh label and locator, blocks double activation and resets on completion', async () => {
    const loading = ref(false)
    const refresh = vi.fn(() => { loading.value = true })
    app = createApp({ render: () => h(RefreshButton, {
      'data-testid': 'reader-refresh', label: 'Refresh messages', loading: loading.value, onRefresh: refresh,
    }) })
    app.mount(document.body.appendChild(document.createElement('div')))
    const button = document.querySelector('[data-testid="reader-refresh"]')
    const symbol = button.querySelector('svg')
    expect(button.getAttribute('aria-label')).toBe('Refresh messages')
    button.click()
    await nextTick()
    button.click()
    expect(refresh).toHaveBeenCalledTimes(1)
    expect(button.getAttribute('aria-busy')).toBe('true')
    expect(symbol.dataset.iconExport).toBe('sfArrowClockwiseCircleFill')
    loading.value = false
    await nextTick()
    expect(button.disabled).toBe(false)
    expect(symbol.dataset.iconExport).toBe('sfArrowClockwiseCircle')
  })
})
