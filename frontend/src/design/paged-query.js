import { onScopeDispose, ref, watch } from 'vue'

// 分页。旧版 Worker 只在第一页返回总数，其余页的 count 为 0。
export function usePagedRows({ fetchPage, parse, release, beginRequest, onError }) {
  const rows = ref([])
  const count = ref(0)
  const page = ref(1)
  const pageSize = ref(20)
  const fetched = ref(false)
  const pending = ref(false)
  let loaded = { number: 1, size: 20 }
  let active
  let disposed = false
  const matches = target => target?.number === page.value && target.size === pageSize.value

  watch([page, pageSize], () => {
    if (matches(active)) return
    if (matches(loaded)) {
      active = undefined
      pending.value = false
    } else {
      void refresh()
    }
  })

  async function refresh() {
    if (disposed) return false
    const request = { number: page.value, size: pageSize.value }
    active = request
    pending.value = true
    const current = () => active === request && matches(request)
    const finish = beginRequest?.()
    const { size } = request
    let number = request.number
    try {
      let result = await fetchPage(size, (number - 1) * size)
      if (!current()) return false
      let total = number === 1 || result.count > 0 ? result.count ?? 0 : count.value
      if (number > 1 && !result.results.length) {
        // A concurrent deletion can invalidate the requested page. Recount
        // once and reuse that response when only a single page remains.
        const first = await fetchPage(size, 0)
        if (!current()) return false
        total = first.count ?? 0
        number = Math.max(1, Math.min(number - 1, Math.ceil(total / size)))
        result = number === 1 ? first : await fetchPage(size, (number - 1) * size)
        if (!current()) return false
      }
      const parsed = parse ? await Promise.all(result.results.map(parse)) : result.results
      if (!current()) {
        if (release) parsed.forEach(release)
        return false
      }
      if (release) rows.value.forEach(release)
      rows.value = parsed
      count.value = total
      loaded = { number, size }
      page.value = number
      fetched.value = true
      return true
    } catch (error) {
      if (current()) {
        page.value = loaded.number
        pageSize.value = loaded.size
        onError(error)
      }
      return false
    } finally {
      if (active === request) {
        active = undefined
        pending.value = false
      }
      finish?.()
    }
  }

  function remove(ids) {
    if (!ids.size || disposed) return
    const removed = rows.value.filter(row => ids.has(row.id))
    if (release) removed.forEach(release)
    rows.value = rows.value.filter(row => !ids.has(row.id))
    count.value = Math.max(0, count.value - ids.size)
    const lastPage = Math.max(1, Math.ceil(count.value / pageSize.value))
    if (page.value > lastPage) {
      page.value = lastPage
      loaded.number = Math.min(loaded.number, lastPage)
    }
  }

  function reset() {
    active = undefined
    loaded = { number: 1, size: pageSize.value }
    page.value = 1
    count.value = 0
    if (release) rows.value.forEach(release)
    rows.value = []
    return refresh()
  }

  onScopeDispose(() => {
    disposed = true
    active = undefined
    if (release) rows.value.forEach(release)
  }, true)
  return { rows, count, page, pageSize, fetched, pending, refresh, remove, reset }
}

// 表格分页。翻页使用已提交的查询条件，不读取输入框中的未提交内容。
export function usePagedQuery(read, onError) {
  let applied = {}
  function fetchPage(limit, offset) {
    const params = new URLSearchParams({ limit: String(limit), offset: String(offset) })
    for (const [name, value] of Object.entries(applied)) {
      if (value) params.set(name, value)
    }
    return read(params)
  }
  const { rows: data, count, page, pageSize, refresh: fetchData, reset } = usePagedRows({ fetchPage, onError })
  function search(fields) {
    applied = fields
    return reset()
  }
  return { data, count, page, pageSize, fetchData, search }
}
