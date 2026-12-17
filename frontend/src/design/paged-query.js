import { ref, watch } from 'vue'

// Keep the query shown in the input separate from the one used for pagination.
export function usePagedQuery(read, onError) {
  const data = ref([])
  const count = ref(0)
  const page = ref(1)
  const pageSize = ref(20)
  let applied = {}
  let generation = 0

  async function fetchData() {
    const request = ++generation
    const params = new URLSearchParams({
      limit: String(pageSize.value),
      offset: String((page.value - 1) * pageSize.value),
    })
    for (const [name, value] of Object.entries(applied)) {
      if (value) params.set(name, value)
    }
    try {
      const result = await read(params)
      if (generation !== request) return
      data.value = result.results
      // Some endpoints omit the count or return zero on later pages.
      if (page.value === 1 || result.count > 0) count.value = result.count ?? 0
    } catch (error) {
      if (generation !== request) return
      data.value = []
      onError(error)
    }
  }
  function search(fields) {
    applied = fields
    if (page.value === 1) return fetchData()
    page.value = 1
  }
  watch([page, pageSize], fetchData)
  return { data, count, page, pageSize, fetchData, search }
}
