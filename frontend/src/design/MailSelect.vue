<script setup>
import DotMatrix from './DotMatrix.vue'
import { computed, nextTick, ref, useAttrs, useId, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { panelTarget, usePanel } from './panel'

defineOptions({ inheritAttrs: false })
const props = defineProps({
  value: null, options: { type: Array, default: () => [] }, placeholder: String, size: String,
  multiple: Boolean, tag: Boolean, filterable: Boolean, clearable: Boolean, disabled: Boolean,
  loading: Boolean, displayValue: String, renderLabel: Function, inputProps: Object,
  consistentMenuWidth: { type: Boolean, default: true },
})
const emit = defineEmits(['update:value', 'scroll'])
const attrs = useAttrs()
const { locale } = useI18n({ useScope: 'global' })
const prompts = {
  zh: ['请选择', '无匹配项', '清除'], en: ['Select', 'No matches', 'Clear'],
  de: ['Auswählen', 'Keine Treffer', 'Löschen'], es: ['Seleccionar', 'Sin resultados', 'Borrar'],
  ja: ['選択', '該当なし', 'クリア'], 'pt-BR': ['Selecionar', 'Sem resultados', 'Limpar'],
}
const words = computed(() => prompts[locale.value] || prompts.en)
const id = useId()
const anchor = ref(null)
const field = ref(null)
const panel = ref(null)
const open = ref(false)
const search = ref('')
const active = ref(-1)
const editable = computed(() => props.filterable || props.tag)
const all = computed(() => props.options.flatMap(o =>
  o.children ? o.children.map(child => ({ ...child, group: o.label })) : [o]))
const values = computed(() => props.multiple ? (props.value || []) : props.value == null ? [] : [props.value])
// 选择下拉菜单：多选沿用输入顺序，重名值仍取第一项，单选不预建整表索引。
const byValue = computed(() => {
  const index = new Map()
  for (const option of all.value) {
    if (!index.has(option.value)) index.set(option.value, option)
  }
  return index
})
const selectedValues = computed(() => new Set(values.value))
function isSelected(value) {
  return typeof value === 'object' ? values.value.includes(value) : selectedValues.value.has(value)
}
const chosen = computed(() => values.value.map(value => {
  const match = props.multiple && !Number.isNaN(value)
    ? byValue.value.get(value)
    : all.value.find(o => o.value === value)
  return match || { value, label: typeof value === 'object' ? '' : String(value) }
}))
const Label = ({ option }) => props.renderLabel ? props.renderLabel(option) : option.label
const rows = computed(() => {
  const term = search.value.trim()
  if (!term) return all.value
  const query = term.toLowerCase()
  const list = all.value.filter(o => String(o.label).toLowerCase().includes(query))
  if (props.tag && term && !list.some(o => o.value === term)) list.unshift({ value: term, label: term })
  return list
})
const enabled = computed(() => rows.value.flatMap((o, i) => o.disabled ? [] : [i]))
function close() {
  open.value = false
  search.value = ''
}
usePanel(anchor, panel, close, () => props.consistentMenuWidth, () => revealActive())
function revealActive() {
  const el = panel.value?.querySelector('[data-active]')
  if (!el) return
  if (el.offsetTop < panel.value.scrollTop) panel.value.scrollTop = el.offsetTop
  else if (el.offsetTop + el.offsetHeight > panel.value.scrollTop + panel.value.clientHeight) {
    panel.value.scrollTop = el.offsetTop + el.offsetHeight - panel.value.clientHeight
  }
}
function focusOption(i) {
  active.value = i ?? -1
  nextTick(revealActive)
}
function toggle() {
  if (props.disabled) return
  field.value?.focus({ preventScroll: true })
  if (open.value && (!editable.value || !search.value)) close()
  else show()
}
function show(back = false) {
  if (props.disabled || open.value) return
  open.value = true
  const selected = enabled.value.find(i => isSelected(rows.value[i].value))
  focusOption(selected ?? enabled.value.at(back ? -1 : 0))
}
function remove(value) {
  if (props.disabled) return
  emit('update:value', props.multiple ? values.value.filter(v => v !== value) : null)
  field.value?.focus()
}
function choose(option) {
  if (!option || option.disabled || props.disabled) return
  if (props.multiple) {
    if (isSelected(option.value)) remove(option.value)
    else emit('update:value', [...values.value, option.value])
    search.value = ''
  } else {
    emit('update:value', option.value)
    close()
  }
  field.value?.focus({ preventScroll: true })
}
function keydown(e) {
  if (e.isComposing || props.disabled) return
  const key = e.key
  if (key === 'Tab') return close()
  if (key === 'Escape' && open.value) {
    e.preventDefault()
    e.stopPropagation()
    return close()
  }
  if (key === 'Backspace' && props.multiple && !search.value && values.value.length) return remove(values.value.at(-1))
  const confirm = key === 'Enter' || (key === ' ' && !editable.value)
  if (!confirm && !['ArrowUp', 'ArrowDown', 'Home', 'End'].includes(key)) return
  if (editable.value && search.value && ['Home', 'End'].includes(key)) return
  e.preventDefault()
  if (!open.value) return show(key === 'ArrowUp' || key === 'End')
  if (confirm) return choose(rows.value[active.value])
  const list = enabled.value
  if (!list.length) return
  const index = list.indexOf(active.value)
  focusOption(key === 'Home' ? list[0] : key === 'End' ? list.at(-1)
    : list[(index + (key === 'ArrowDown' ? 1 : -1) + list.length) % list.length])
}
watch(search, () => { if (open.value) focusOption(enabled.value[0]) })
watch(() => props.disabled, disabled => { if (disabled) close() })
watch(rows, () => { if (open.value && !enabled.value.includes(active.value)) focusOption(enabled.value[0]) })
</script>
<template>
  <!-- 选择下拉菜单。业务值留在内存，凭据和地址对象不写入 DOM 标识。 -->
  <div ref="anchor" class="mail-select" :class="attrs.class" :style="attrs.style"
    :data-testid="attrs['data-testid']" :data-disabled="disabled || undefined" :data-size="size"
    @click="toggle">
    <template v-if="multiple">
      <button v-for="(item, i) in chosen" :key="i" type="button" class="mail-chip"
        data-testid="remove-tag" :aria-label="words[2] + ' ' + item.label" :disabled="disabled" @click.stop="remove(item.value)">
        <Label :option="item" /> ×
      </button>
    </template>
    <span class="mail-select-input">
      <span v-if="!multiple && !search && (chosen.length || displayValue)" class="mail-value" :title="chosen[0]?.label || displayValue">
        <Label v-if="chosen.length" :option="chosen[0]" />
        <template v-else>{{ displayValue }}</template>
      </span>
      <input ref="field" v-model="search" v-bind="inputProps" type="text" autocomplete="off" role="combobox"
        data-testid="selector-input" :aria-label="attrs['aria-label'] || placeholder || words[0]"
        :aria-expanded="open" :aria-controls="open ? id : undefined"
        :aria-activedescendant="open && active >= 0 ? id + '-' + active : undefined"
        :disabled="disabled" :readonly="!editable" :placeholder="chosen.length || displayValue ? '' : (placeholder ?? words[0])"
        @keydown="keydown" @input="show()" />
    </span>
    <button v-if="clearable && chosen.length" class="mail-clear" type="button" data-testid="clear-choice"
      :aria-label="words[2]" :disabled="disabled" @click.stop="emit('update:value', multiple ? [] : null); close()">×</button>
    <DotMatrix v-else-if="loading" />
    <span v-else class="mail-chevron" aria-hidden="true" />
  </div>
  <Teleport v-if="open" :to="panelTarget(anchor)">
    <div :id="id" ref="panel" class="mail-panel" role="listbox" :aria-multiselectable="multiple"
      @mousedown.prevent @scroll="emit('scroll', $event)">
      <template v-for="(option, i) in rows" :key="i">
        <div v-if="option.group && option.group !== rows[i - 1]?.group" class="mail-group">{{ option.group }}</div>
        <div :id="id + '-' + i" class="mail-option" role="option" data-testid="selector-option"
          :aria-selected="isSelected(option.value)" :aria-disabled="!!option.disabled"
          :data-active="i === active || undefined" @mousemove="!option.disabled && (active = i)" @click="choose(option)">
          <Label :option="option" />
        </div>
      </template>
      <div v-if="!rows.length" class="mail-group" role="status">
        <DotMatrix v-if="loading" />
        <slot v-else name="empty">{{ words[1] }}</slot>
      </div>
    </div>
  </Teleport>
</template>
