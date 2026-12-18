// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest'
import { computed, effectScope, nextTick, ref } from 'vue'
import { useFormAction } from './form-action'
import { usePagedQuery } from './paged-query'
import { useLoadingIndicator } from './request-state'
import { splitRange } from './reader'
import { useWorkspaceTabs } from './tabs'
import { panelTarget } from './panel'
import { dashboardData } from '../views/admin/statistics-data'
import { mailPreview, releaseAttachments } from '../utils/email-parser'

describe('mail workspace', () => {
  it('keeps one indicator through the handover to a nested request without delaying business state', () => {
    const scope = effectScope()
    const frames = new Set()
    vi.stubGlobal('requestAnimationFrame', callback => { frames.add(callback); return callback })
    vi.stubGlobal('cancelAnimationFrame', callback => frames.delete(callback))
    const tick = () => [...frames].forEach(callback => { frames.delete(callback); callback() })
    try {
      const loading = ref(false)
      const visible = scope.run(() => useLoadingIndicator(loading))
      loading.value = true
      loading.value = false
      expect(loading.value).toBe(false)
      tick()
      expect(visible.value).toBe(true)
      loading.value = true
      tick()
      expect(visible.value).toBe(true)
      loading.value = false
      tick()
      tick()
      expect(visible.value).toBe(false)
      expect(frames.size).toBe(0)
    } finally {
      scope.stop()
      vi.unstubAllGlobals()
    }
  })

  it('keeps the list and reading pane usable for either stored split extreme', () => {
    for (const width of [640, 790, 1120, 1920]) {
      for (const preference of [-1, 0, .01, .9, 1, 'broken']) {
        const { size } = splitRange(width, preference)
        expect(Math.round(width * size)).toBeGreaterThanOrEqual(232)
        expect(Math.round(width * (1 - size))).toBeGreaterThanOrEqual(368)
      }
    }
  })
  it('waits for settings and rechecks the selected tab when a feature is disabled', async () => {
    const scope = effectScope()
    const tab = ref('sent')
    const settings = ref({ fetched: false })
    const placement = ref('bad')
    const items = computed(() => settings.value.enableSendMail
      ? [{ value: 'inbox' }, { value: 'sent' }] : [{ value: 'inbox' }])
    const result = scope.run(() => useWorkspaceTabs(tab, placement, settings, 'inbox', items))
    expect(tab.value).toBe('sent')
    expect(result.value).toBe('top')
    expect(placement.value).toBe('bad')
    settings.value = { fetched: true, enableSendMail: true }
    await nextTick()
    expect(tab.value).toBe('sent')
    settings.value.enableSendMail = false
    await nextTick()
    expect(tab.value).toBe('inbox')
    tab.value = 'toString'
    await nextTick()
    expect(tab.value).toBe('inbox')
    scope.stop()
  })
  it('places keyboard menus in the innermost focus trap', () => {
    const root = document.createElement('div')
    root.innerHTML = '<div class="n-drawer"><div class="n-modal"><button></button></div></div>'
    expect(panelTarget(root.querySelector('button'))).toBe(root.querySelector('.n-modal'))
    expect(panelTarget(root)).toBe('body')
  })
  it('separates adjacent HTML blocks in previews while retaining supplied text and inline words', () => {
    const mail = { bodyFormat: 'html', text: 'HeadingBody', message:
      '<style>p{color:red}</style><h2>Heading</h2><p>Bo<b>dy</b><br>More &amp; more</p>' }
    expect(mailPreview(mail)).toBe('Heading Body More & more')
    expect(mailPreview({ ...mail, bodyFormat: 'both', text: 'Plain text' })).toBe('Plain text')
    expect(mailPreview({ bodyFormat: 'text', text: 'x'.repeat(900) })).toHaveLength(640)
    expect(mail.text).toBe('HeadingBody')
  })
  it('only releases attachment object URLs owned by the message', () => {
    const revoke = vi.fn()
    vi.stubGlobal('URL', { revokeObjectURL: revoke })
    try {
      releaseAttachments({ attachments: [
        { url: 'blob:mine', blob: new Blob() }, { url: 'blob:other' }, { url: 'https://example.test' },
      ] })
      expect(revoke.mock.calls).toEqual([['blob:mine']])
    } finally {
      vi.unstubAllGlobals()
    }
  })
})

describe('authentication forms', () => {
  it('locks before awaiting, allows retries, and clears errors on edit', async () => {
    const email = ref('')
    const { submit, pending, formError } = useFormAction([email])
    const request = vi.fn().mockRejectedValue(new Error('failed'))
    const refresh = vi.fn()
    const first = submit(request, refresh)
    expect(pending.value).toBe(true)
    await Promise.all([first, submit(request, refresh)])
    expect(request).toHaveBeenCalledOnce()
    expect(refresh).toHaveBeenCalledOnce()
    expect(pending.value).toBe(false)
    expect(formError.value).toBe('failed')
    email.value = 'updated'
    expect(formError.value).toBe('')
    await submit(request)
    expect(request).toHaveBeenCalledTimes(2)
  })
  it('does not leak a late error into the next form mode', async () => {
    const mode = ref('signin')
    const { submit, formError } = useFormAction([mode])
    const first = submit(() => Promise.reject(new Error('old')))
    mode.value = 'register'
    await first
    expect(formError.value).toBe('')
  })
})

describe('table queries', () => {
  it('encodes plus addresses, starts searches on page one and resets a stale total', async () => {
    const read = vi.fn().mockResolvedValueOnce({ results: [1], count: 80 })
      .mockResolvedValueOnce({ results: [21], count: 0 })
      .mockResolvedValue({ results: [], count: 0 })
    const table = usePagedQuery(read, vi.fn())
    await table.fetchData()
    table.page.value = 2
    await nextTick()
    await nextTick()
    expect(table.count.value).toBe(80)
    table.search({ query: 'team+sales@example.test', sort_by: '' })
    await nextTick()
    await nextTick()
    expect(String(read.mock.calls.at(-1)[0])).toBe('limit=20&offset=0&query=team%2Bsales%40example.test')
    expect(table.count.value).toBe(0)
  })
  it('ignores late rows and late failures from earlier searches', async () => {
    const first = Promise.withResolvers()
    const second = Promise.withResolvers()
    const read = vi.fn().mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise)
      .mockResolvedValue({ results: [3], count: 1 })
    const error = vi.fn()
    const table = usePagedQuery(read, error)
    const old = [table.search({ query: 'one' }), table.search({ query: 'two' })]
    await table.search({ query: 'three' })
    first.resolve({ results: [1], count: 9 })
    second.reject(new Error('late'))
    await Promise.all(old)
    expect(table.data.value).toEqual([3])
    expect(table.count.value).toBe(1)
    expect(error).not.toHaveBeenCalled()
  })
})

describe('statistics API compatibility', () => {
  const params = { from: '2026-12-01 00:00:00', to: '2026-12-03 00:00:00' }
  const legacy = { mailCount: 11, addressCount: 4, activeAddressCount7days: 0,
    activeAddressCount30days: 2, userCount: 1, sendMailCount: 0 }
  const totals = { ...legacy, activeUserCount7days: 1, activeUserCount30days: 2 }
  const trends = { mailCount: [{ day: '2026-12-02', count: 7 }], addressCount: [], userCount: [], sendMailCount: [] }
  it('shows only the six actual counters for a legacy Worker', () => {
    expect(dashboardData(legacy, params)).toEqual({ supportsTrends: false, daily: [], totals: legacy })
  })
  it('keeps modern totals when requesting only a date range and fills missing UTC days', () => {
    const first = dashboardData({ totals, trends }, params)
    const next = dashboardData({ trends }, params, first.totals)
    expect(next.supportsTrends).toBe(true)
    expect(next.totals).toEqual(totals)
    expect(next.daily.map(row => [row.day, row.mailCount])).toEqual([['2026-12-01', 0], ['2026-12-02', 7]])
  })
  it.each([null, {}, { mailCount: 0 }, { totals, trends: {} }])('reports malformed responses to the view', value => {
    expect(() => dashboardData(value, params, undefined, 'localized error')).toThrow('localized error')
  })
})
