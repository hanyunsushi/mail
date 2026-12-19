// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createApp, h, nextTick, ref } from 'vue'
import WorkspaceNav from './WorkspaceNav.vue'

const items = [
  { value: 'account', label: 'Accounts', children: [
    { value: 'account/list', label: 'List' },
    { value: 'account/settings', label: 'Settings' },
  ] },
  { value: 'mails', label: 'Mail', children: [
    { value: 'mails/list', label: 'Inbox' },
    { value: 'mails/sendBox', label: 'Sent' },
  ] },
  { value: 'appearance', label: 'Appearance' },
]

describe('Mail workspace sidebar', () => {
  let app
  beforeEach(() => {
    vi.stubGlobal('ResizeObserver', class {
      observe() {}
      disconnect() {}
    })
  })
  afterEach(() => {
    app?.unmount()
    document.body.replaceChildren()
    vi.unstubAllGlobals()
  })

  function mount(placement = 'left', mobile = false) {
    vi.stubGlobal('matchMedia', () => ({
      matches: mobile, addEventListener() {}, removeEventListener() {},
    }))
    const selected = ref('mails/list')
    const menu = ref(items)
    const update = vi.fn(value => { selected.value = value })
    app = createApp({
      render: () => h(WorkspaceNav, {
        items: menu.value, label: 'Admin', placement, modelValue: selected.value,
        'onUpdate:modelValue': update,
      }, { default: () => h('div', { id: 'screen' }, selected.value) }),
    })
    app.directive('visible-tab', {})
    app.component('NTabs', { render: () => null })
    app.component('NTab', { render: () => null })
    app.mount(document.body.appendChild(document.createElement('div')))
    const row = key => document.querySelector('[data-row-id="' + key + '"]')
    const key = async (item, name) => {
      item.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }))
      await nextTick()
    }
    return { selected, menu, update, row, key }
  }

  it.each(['left', 'right'])('opens the current branch and keeps disclosure separate from choosing a page (%s)', async placement => {
    const { selected, row, update } = mount(placement)
    const original = row('mails')
    expect(original.getAttribute('aria-expanded')).toBe('true')
    expect(row('account/list').tabIndex).toBe(-1)
    row('account').click()
    await nextTick()
    expect(update).not.toHaveBeenCalled()
    expect(row('mails')).toBe(original)
    expect(row('account/list').tabIndex).toBe(0)
    row('account/list').click()
    await nextTick()
    expect(selected.value).toBe('account/list')
    expect(row('mails')).toBe(original)
    expect(row('mails').getAttribute('aria-expanded')).toBe('true')
    expect(row('account/list').getAttribute('aria-current')).toBe('true')
    expect(row('mails/list').hasAttribute('aria-current')).toBe(false)
    row('account/list').click()
    expect(update).toHaveBeenCalledTimes(1)
  })

  it('reveals programmatic navigation after the branch was collapsed', async () => {
    const { row, selected } = mount()
    row('mails').click()
    await nextTick()
    expect(row('mails/sendBox').tabIndex).toBe(-1)
    selected.value = 'mails/sendBox'
    await nextTick()
    expect(row('mails').getAttribute('aria-expanded')).toBe('true')
    expect(row('mails/sendBox').getAttribute('aria-current')).toBe('true')
  })

  it('handles arrow keys without selecting or focusing hidden pages', async () => {
    const { row, selected, key } = mount()
    await key(row('account'), 'ArrowDown')
    expect(document.activeElement).toBe(row('mails'))
    await key(row('mails'), 'ArrowRight')
    expect(document.activeElement).toBe(row('mails/list'))
    await key(row('mails/list'), 'ArrowLeft')
    expect(document.activeElement).toBe(row('mails'))
    await key(row('mails'), 'ArrowLeft')
    await key(row('mails'), 'ArrowDown')
    expect(document.activeElement).toBe(row('appearance'))
    expect(selected.value).toBe('mails/list')
  })

  it('keeps translated labels and changing feature switches in sync with the correct branch', async () => {
    const { menu, row } = mount()
    row('account').click()
    menu.value = items.map(entry => ({ ...entry, label: entry.label + '!' }))
    await nextTick()
    expect(row('account').getAttribute('aria-expanded')).toBe('true')
    menu.value = menu.value.slice(1)
    await nextTick()
    expect(row('account')).toBeNull()
    expect(row('mails/list').getAttribute('aria-current')).toBe('true')
    expect(row('mails/list').tabIndex).toBe(0)
  })

  it('coalesces compact panel resizes and cancels pending work on close', async () => {
    const pending = new Map()
    let id = 0
    vi.stubGlobal('requestAnimationFrame', callback => {
      pending.set(++id, callback)
      return id
    })
    vi.stubGlobal('cancelAnimationFrame', id => pending.delete(id))
    const { key } = mount('left', true)
    const button = document.querySelector('.section-toggle')
    let width = 360
    button.getBoundingClientRect = () => ({ width, height: 44, top: 0, bottom: 44, left: 0, right: width })
    button.click()
    await nextTick()
    const panel = document.querySelector('.section-popover')
    expect(panel.style.width).toBe('360px')
    width = 343.5
    window.dispatchEvent(new Event('resize'))
    window.dispatchEvent(new Event('resize'))
    expect(panel.style.width).toBe('360px')
    expect(pending.size).toBe(1)
    const [frame, resize] = [...pending][0]
    pending.delete(frame)
    resize()
    await nextTick()
    expect(panel.style.width).toBe('343.5px')
    window.dispatchEvent(new Event('resize'))
    await key(button, 'Escape')
    expect(pending.size).toBe(0)
  })

  it('closes a compact menu after selection or Escape and restores focus', async () => {
    const { row, key, selected } = mount('right', true)
    const button = document.querySelector('[data-testid=section-toggle]')
    expect(button.getAttribute('aria-expanded')).toBe('false')
    button.click()
    await nextTick()
    expect(button.getAttribute('aria-expanded')).toBe('true')
    row('mails/sendBox').click()
    await nextTick()
    expect(selected.value).toBe('mails/sendBox')
    expect(button.getAttribute('aria-expanded')).toBe('false')
    expect(document.activeElement).toBe(button)
    button.click()
    await nextTick()
    await key(row('mails'), 'Escape')
    expect(button.getAttribute('aria-expanded')).toBe('false')
    expect(document.activeElement).toBe(button)
  })

  it('reveals children below a heading that already fits at the bottom of the rail', async () => {
    const { row } = mount()
    const rail = document.querySelector('.section-scroll')
    Object.defineProperty(rail, 'clientHeight', { value: 160 })
    rail.getBoundingClientRect = () => ({ top: 0, bottom: 160 })
    row('account').getBoundingClientRect = () => ({ top: 120, bottom: 156 })
    row('account/list').getBoundingClientRect = () => ({ top: 162, bottom: 198 })
    row('account/settings').getBoundingClientRect = () => ({ top: 198, bottom: 234 })
    row('account').click()
    await nextTick()
    await nextTick()
    expect(rail.scrollTop).toBe(74)
  })

  it('does not move from a standalone item into an unrelated branch on Left', async () => {
    const { row, key } = mount()
    row('appearance').focus()
    await key(row('appearance'), 'ArrowLeft')
    expect(document.activeElement).toBe(row('appearance'))
  })

  it('closes on Escape when a WebKit click leaves focus on the document', async () => {
    const { key } = mount('left', true)
    const button = document.querySelector('.section-toggle')
    button.click()
    await nextTick()
    button.blur()
    await key(document.body, 'Escape')
    expect(button.getAttribute('aria-expanded')).toBe('false')
    expect(document.activeElement).toBe(button)
  })
})
