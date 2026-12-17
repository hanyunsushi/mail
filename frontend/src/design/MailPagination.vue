<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { getNaiveLocaleConfig } from '@/i18n/naive-locale'
import MailSelect from './MailSelect.vue'
const page = defineModel('page', { type: Number, required: true })
const size = defineModel('pageSize', { type: Number, required: true })
const props = defineProps({ itemCount: Number, pageSizes: Array })
const { locale } = useI18n({ useScope: 'global' })
const suffix = computed(() => getNaiveLocaleConfig(locale.value).locale.Pagination.selectionSuffix)
const options = computed(() => props.pageSizes.map(value => ({ value, label: value + ' / ' + suffix.value })))
function resize(value) {
  size.value = value
  page.value = Math.min(page.value, Math.max(1, Math.ceil(props.itemCount / value)))
}
</script>

<template>
  <!-- 分页。保留页码、总数和业务操作插槽。 -->
  <n-pagination v-model:page="page" :page-size="size" :item-count="itemCount">
    <template v-if="$slots.prefix" #prefix="info"><slot name="prefix" v-bind="info" /></template>
    <template #suffix="info">
      <MailSelect class="mail-page-size" data-testid="page-size" :value="size" :options="options"
        :aria-label="suffix" @update:value="resize" />
      <slot name="suffix" v-bind="info" />
    </template>
  </n-pagination>
</template>
