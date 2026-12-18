import { afterEach, describe, expect, it, vi } from 'vitest'
import { effectScope, nextTick } from 'vue'
import { usePagedRows, usePagedQuery } from './paged-query'

describe('mail paging and reader state', () => {
  let scope
  function mount(params) {
    scope = effectScope()
    return scope.run(() => usePagedRows(params))
  }
  afterEach(() => scope?.stop())

  it('keeps the displayed rows, page and page size together when the request fails', async () => {
    const fetchPage = vi.fn().mockResolvedValueOnce({ count: 72, results: [{ id: 1 }] })
      .mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce({ count: 0, results: [{ id: 51 }] })
    const onError = vi.fn()
    const state = mount({ fetchPage, onError })
    await state.refresh()
    state.pageSize.value = 50
    state.page.value = 2
    expect(await state.refresh()).toBe(false)
    await nextTick()
    expect(state.rows.value[0].id).toBe(1)
    expect([state.page.value, state.pageSize.value, state.count.value]).toEqual([1, 20, 72])
    expect(onError).toHaveBeenCalledOnce()
    state.pageSize.value = 50
    state.page.value = 2
    await state.refresh()
    expect(state.rows.value[0].id).toBe(51)
    expect(fetchPage.mock.calls).toEqual([[20, 0], [50, 50], [50, 50]])
  })

  it('deletes the only remaining row on a later page and refreshes its predecessor once', async () => {
    const fetchPage = vi.fn().mockResolvedValueOnce({ count: 41, results: [{ id: 1 }] })
      .mockResolvedValueOnce({ count: 0, results: [{ id: 41 }] })
      .mockResolvedValueOnce({ count: 0, results: [{ id: 21 }] })
    const state = mount({ fetchPage, onError: vi.fn() })
    await state.refresh()
    state.page.value = 3
    await state.refresh()
    state.remove(new Set([41]))
    await state.refresh()
    expect(fetchPage.mock.calls).toEqual([[20, 0], [20, 40], [20, 20]])
    expect([state.page.value, state.count.value, state.rows.value[0].id]).toEqual([2, 40, 21])
  })

  it('recounts a page emptied elsewhere and reuses page one without an extra request', async () => {
    const read = vi.fn().mockResolvedValueOnce({ count: 25, results: [1] })
      .mockResolvedValueOnce({ count: 0, results: [] })
      .mockResolvedValueOnce({ count: 13, results: [7] })
    scope = effectScope()
    const state = scope.run(() => usePagedQuery(read, vi.fn()))
    await state.search({ query: 'team+design' })
    state.page.value = 2
    await state.fetchData()
    await nextTick()
    expect(state.page.value).toBe(1)
    expect(state.count.value).toBe(13)
    expect(state.data.value).toEqual([7])
    expect(read.mock.calls.map(([params]) => params.get('offset'))).toEqual(['0', '20', '0'])
    expect(read.mock.calls.every(([params]) => params.get('query') === 'team+design')).toBe(true)
  })

  it('ignores a delayed parse after returning to the loaded page and releases its attachments', async () => {
    const late = Promise.withResolvers()
    const release = vi.fn()
    const finish = vi.fn()
    const state = mount({
      fetchPage: async (_, offset) => ({ count: 42, results: [{ id: 1 + offset }] }),
      beginRequest: () => finish, release, onError: vi.fn(),
      parse: row => row.id === 21 ? late.promise : row,
    })
    await state.refresh()
    state.page.value = 2
    const second = state.refresh()
    await nextTick()
    state.page.value = 1
    await nextTick()
    late.resolve({ id: 21 })
    expect(await second).toBe(false)
    expect(state.rows.value[0].id).toBe(1)
    expect(state.pending.value).toBe(false)
    expect(release.mock.calls.map(([row]) => row.id)).toEqual([21])
    expect(finish).toHaveBeenCalledTimes(2)
    scope.stop()
    expect(release.mock.calls.map(([row]) => row.id)).toEqual([21, 1])
  })
})
