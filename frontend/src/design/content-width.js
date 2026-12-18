import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useResizeObserver } from '@vueuse/core'

// 改变表格列宽、翻页控件或阅读模式也会改变容器高度。
// 只响应宽度变化，在 WebKit 完成本次尺寸通知后再更新布局。
export function useContentWidth(target) {
  const width = ref(0)
  let frame
  onMounted(() => { width.value = target.value?.clientWidth ?? 0 })
  useResizeObserver(target, ([entry]) => {
    const next = Math.round(entry.contentRect.width)
    cancelAnimationFrame(frame)
    if (next > 0 && next !== width.value) {
      frame = requestAnimationFrame(() => { width.value = next })
    }
  })
  onBeforeUnmount(() => cancelAnimationFrame(frame))
  return width
}
