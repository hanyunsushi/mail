<script setup>
import SfIcon from '@/design/components/SfIcon.vue'
import { computed } from 'vue'
import MailPanel from './MailPanel.vue'
defineOptions({ inheritAttrs: false })
const props = defineProps({ label: String, actions: Array })
const available = computed(() => props.actions.filter(item => item.show !== false))
function run(key) {
  available.value.find(item => item.key === key)?.run()
}
</script>
<template>
  <!-- 纯文本按钮 / 悬浮下拉菜单。行操作仅渲染业务层确认可用的选项。 -->
  <MailPanel :options="available" :label="label" @select="run">
    <template #trigger="{ expanded, controls }">
      <n-button text class="mail-row-action" :aria-label="label" :title="label" v-bind="$attrs" data-testid="row-actions" aria-haspopup="menu" :aria-expanded="expanded" :aria-controls="controls">
        <template #icon><n-icon><SfIcon name="menu" :filled="expanded" /></n-icon></template>
        <span class="mail-action-name">{{ label }}</span>
      </n-button>
    </template>
  </MailPanel>
</template>
