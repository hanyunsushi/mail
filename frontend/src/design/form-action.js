import { ref, watch } from 'vue'

// A form can submit via a button or Enter. Lock both paths before the first await.
export function useFormAction(fields) {
  const pending = ref(false)
  const formError = ref('')
  let revision = 0
  watch(fields, () => {
    revision++
    formError.value = ''
  }, { flush: 'sync' })

  async function submit(action, onError) {
    if (pending.value) return
    const start = revision
    pending.value = true
    formError.value = ''
    try {
      await action()
    } catch (error) {
      if (start === revision) formError.value = error.message || String(error)
      onError?.()
    } finally {
      pending.value = false
    }
  }
  return { pending, formError, submit }
}
