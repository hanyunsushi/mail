import { computed, ref, watch } from 'vue'
import { useElementSize } from '@vueuse/core'
import { useIsMobile } from '@/utils/composables'

// 展示信息模块。分栏按正文可用宽度约束，方向变化不改写分栏的偏好值。
export function useReader(preference) {
  const viewportIsSmall = useIsMobile()
  const pane = ref(null)
  const { width } = useElementSize(pane)
  const isMobile = computed(() => viewportIsSmall.value || (width.value > 0 && width.value < 640))
  const range = computed(() => splitRange(width.value, preference.value))
  const curMail = ref(null)
  const requested = ref(false)
  const drawer = computed({
    get: () => isMobile.value && requested.value && !!curMail.value,
    set: value => { if (!value) curMail.value = null },
  })
  function read(mail) {
    requested.value = true
    curMail.value = mail
  }
  watch(curMail, mail => { if (!mail) requested.value = false }, { flush: 'sync' })
  return { pane, isMobile, range, curMail, drawer, read }
}

export function splitRange(width, preference) {
  const available = Math.max(640, width)
  const min = 232 / available
  const max = Math.min(.75, 1 - 368 / available)
  return { min, max, size: Math.max(min, Math.min(max, Number(preference) || min)) }
}
