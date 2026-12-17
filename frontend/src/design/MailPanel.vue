<script setup>
import { ref, nextTick, useId } from 'vue'
import { panelTarget, usePanel } from './panel'

const props = defineProps({ options: Array, selected: [Number, String], label: String })
const emit = defineEmits(['select'])
const open = defineModel('show', { type: Boolean, default: false })
const anchor = ref(null)
const panel = ref(null)
const id = useId()
function close(restore = false) {
  open.value = false
  if (restore) anchor.value?.querySelector('button, a')?.focus({ preventScroll: true })
}
let firstFocus = 0
usePanel(anchor, panel, close, undefined, el => {
  const items = el.querySelectorAll('button:not(:disabled),a[href]')
  const selected = el.querySelector('[aria-checked=true]')
  const target = firstFocus < 0 ? items[items.length - 1] : selected || items[0]
  target?.focus({ preventScroll: true })
  firstFocus = 0
})
function move(event) {
  const keys = ['ArrowDown', 'ArrowUp', 'Home', 'End']
  if (!keys.includes(event.key)) return
  if (!props.options && panel.value?.querySelector('[role=dialog]')) return
  event.preventDefault()
  if (!open.value) {
    firstFocus = ['End', 'ArrowUp'].includes(event.key) ? -1 : 0
    open.value = true
    return
  }
  nextTick(() => {
    const items = [...(panel.value?.querySelectorAll('button:not(:disabled),a[href]') || [])]
    const i = items.indexOf(document.activeElement)
    const j = event.key === 'Home' ? 0 : event.key === 'End' ? -1 :
      event.key === 'ArrowDown' ? (i + 1) % items.length : i <= 0 ? -1 : i - 1
    items.at(j)?.focus()
  })
}
function toggle() {
  if (open.value) return close()
  open.value = true
}
function select(key) {
  close(true)
  emit('select', key)
}
</script>

<template>
  <!-- 悬浮下拉菜单。保留按钮键盘入口和选项焦点。 -->
  <span data-testid="design-mail-panel-toggle" ref="anchor" class="mail-trigger" @click="toggle" @keydown="move" @keydown.esc.stop="close(true)">
    <slot name="trigger" :expanded="open" :controls="id" />
  </span>
  <Teleport v-if="open" :to="panelTarget(anchor)">
    <div :id="id" ref="panel" class="mail-panel" :role="options ? 'menu' : undefined"
      :aria-label="label" @keydown.esc.stop.prevent="close(true)" @keydown="move">
      <template v-if="options">
        <button v-for="option in options" :key="option.key" class="mail-option" :class="{ 'mail-danger': option.danger }"
          :disabled="option.disabled" type="button" :role="selected != null ? 'menuitemradio' : 'menuitem'"
          :aria-checked="selected != null ? option.key === selected : undefined"
          data-testid="menu-option" :data-row-id="option.key" @click="select(option.key)">
          {{ option.label }}
        </button>
      </template>
      <slot v-else :close="close" />
    </div>
  </Teleport>
</template>
