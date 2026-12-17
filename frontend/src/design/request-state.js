import { computed, ref } from 'vue'

// 加载反馈。每次请求只释放自己的等待，保留上游手动加载状态。
export function createRequestState() {
  const manual = ref(false)
  const pending = ref(0)
  const loading = computed({
    get: () => manual.value || pending.value > 0,
    set: value => { manual.value = value },
  })
  function beginRequest() {
    pending.value++
    let done = false
    return () => {
      if (done) return
      done = true
      pending.value--
    }
  }
  return { loading, beginRequest }
}

// Share concurrent reads only. A later refresh must see new settings.
export function shareRead(read) {
  let pending
  return (...args) => {
    pending ??= read(...args).finally(() => { pending = undefined })
    return pending
  }
}
