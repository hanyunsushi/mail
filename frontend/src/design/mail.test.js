// @vitest-environment jsdom
import { createApp, h, nextTick, ref } from 'vue'
import { createI18n } from 'vue-i18n'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createRequestState, shareRead } from './request-state'
import MailSelect from './MailSelect.vue'
import { mailTheme } from './theme'

describe('page readiness', () => {
  it('does not finish another concurrent request or erase manual work', () => {
    const { loading, beginRequest } = createRequestState()
    const a = beginRequest(), b = beginRequest()
    a()
    a()
    loading.value = false
    expect(loading.value).toBe(true)
    loading.value = true
    b()
    expect(loading.value).toBe(true)
    loading.value = false
    expect(loading.value).toBe(false)
  })
  it('shares only an in-flight settings request and allows retry after failure', async () => {
    const read = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce('ok')
    const fetch = shareRead(read)
    const first = fetch()
    expect(fetch()).toBe(first)
    await expect(first).rejects.toThrow('offline')
    expect(await fetch()).toBe('ok')
    expect(read).toHaveBeenCalledTimes(2)
  })
  it('uses neutral controls in both themes', () => {
    expect(mailTheme(false).common.primaryColor).toBe('#000')
    expect(mailTheme(true).common.primaryColor).toBe('#fff')
  })
})

vi.mock('./panel', async importOriginal => ({ ...await importOriginal(), usePanel: () => {} }))
describe('mail selector', () => {
  let app
  afterEach(() => {
    app?.unmount()
    vi.restoreAllMocks()
    document.body.replaceChildren()
  })
  function mount(options, initial = null) {
    const value = ref(initial)
    const el = document.body.appendChild(document.createElement('div'))
    app = createApp({ render: () => h(MailSelect, { ...options, value: value.value, 'onUpdate:value': v => { value.value = v } }) })
    app.use(createI18n({ legacy: false, locale: 'en' }))
    app.mount(el)
    const input = el.querySelector('input')
    const key = async key => {
      input.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }))
      await nextTick()
    }
    return { input, key, value }
  }
  it('navigates groups, skips disabled items and does not serialize address tokens', async () => {
    const saved = { scope: 'local', payload: 'private-test-payload' }
    const { key, value } = mount({ options: [{ label: 'local', children: [
      { value: 0, disabled: true, label: 'disabled' }, { value: saved, label: 'address' },
    ] }] })
    await key('ArrowDown')
    expect(document.body.innerHTML).not.toContain(saved.payload)
    await key('Enter')
    expect(value.value).toEqual(saved)
    expect(document.querySelector('[role=listbox]')).toBeNull()
  })
  it('indexes long multi-selects without losing duplicate precedence, zero or missing tags', async () => {
    const options = Array.from({ length: 500 }, (_, value) => ({ value, label: 'Item ' + value }))
    options.push({ value: 0, label: 'duplicate' })
    const { input, value } = mount({ multiple: true, filterable: true, options }, [499, 0, 'tag'])
    const chips = () => [...document.querySelectorAll('.mail-chip')].map(el => el.textContent.trim())
    expect(chips()).toEqual(['Item 499 ×', 'Item 0 ×', 'tag ×'])
    input.value = 'ITEM 499'
    input.dispatchEvent(new Event('input'))
    await nextTick()
    const option = document.querySelector('[role=option]')
    expect(option.getAttribute('aria-selected')).toBe('true')
    option.click()
    await nextTick()
    expect(value.value).toEqual([0, 'tag'])
    expect(chips()).toEqual(['Item 0 ×', 'tag ×'])
  })
  it('supports multiple tags, input filtering, keyboard deletion and escape', async () => {
    const { input, key, value } = mount({ multiple: true, tag: true, filterable: true }, ['one'])
    input.value = 'two'
    input.dispatchEvent(new Event('input'))
    await nextTick()
    await key('Enter')
    expect(value.value).toEqual(['one', 'two'])
    await key('Backspace')
    expect(value.value).toEqual(['one'])
    await key('Escape')
    expect(input.getAttribute('aria-expanded')).toBe('false')
  })
  it('toggles a selected field, goes to the last enabled option and preserves focus', async () => {
    const { input, key, value } = mount({ options: [
      { value: 20, label: '20' }, { value: 50, label: '50' }, { value: 100, label: '100', disabled: true },
    ] }, 20)
    input.click()
    await nextTick()
    expect(input.getAttribute('aria-expanded')).toBe('true')
    input.click()
    await nextTick()
    expect(input.getAttribute('aria-expanded')).toBe('false')
    await key('ArrowDown')
    await key('End')
    await key('Enter')
    expect(value.value).toBe(50)
    expect(document.activeElement).toBe(input)
  })
  it('keeps numeric zero, handles clearing and leaves disabled choices unchanged', async () => {
    const { input, value } = mount({ clearable: true, options: [{ value: 0, label: 'zero' }, { value: 1, label: 'one', disabled: true }] }, 0)
    input.click()
    await nextTick()
    document.querySelector('[aria-disabled=true]').click()
    expect(value.value).toBe(0)
    document.querySelector('[data-testid=clear-choice]').click()
    expect(value.value).toBeNull()
  })
})
