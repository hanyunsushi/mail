<template>
  <!-- 普通按钮 / 悬浮效果：刷新只旋转SVG，蓝色原生图形，无额外外框或底面；loading单独反馈。 -->
  <button type="button" data-testid="mail-refresh" data-design-id="mail-refresh" class="kreeper-refresh" :disabled="disabled || loading" :aria-label="label" :title="label" :aria-busy="loading" @click="$emit('refresh')">
    <!-- 普通按钮 / 卡片SVG：SF刷新真实配对，loading切Fill；原400/800ms旋转保留。 -->
    <SfIcon name="refresh" :filled="loading" :size="16" class="kreeper-refresh-svg" :class="{ 'is-loading': loading }" />
  </button>
</template>
<script setup lang="ts">
import SfIcon from './SfIcon.vue'
withDefaults(defineProps<{ label?: string; loading?: boolean; disabled?: boolean }>(), { label: '立即刷新', loading: false, disabled: false })
defineEmits<{ refresh: [] }>()
</script>
<style scoped>
/* 普通按钮：透明无框刷新入口，鼠标32px、触摸44px，原生SF图形使用原蓝色 `--svg-accent`；SVG悬浮转180度并同速回转，不引入位移、缩放或彩色光晕。 */
.kreeper-refresh { display: inline-grid; place-items: center; width: var(--hit); height: var(--hit); padding: 0; flex: 0 0 auto; border-radius: 8px; border: 0; background: transparent; color: var(--svg-accent); cursor: pointer; }
.kreeper-refresh:focus-visible { outline: 2px solid var(--svg-accent); outline-offset: 3px; }
.kreeper-refresh:disabled { opacity: .5; cursor: not-allowed; }
.kreeper-refresh-svg { transform-origin: center; transform-box: view-box; transition: transform .4s linear; }
.kreeper-refresh:hover:not(:disabled) .kreeper-refresh-svg, .kreeper-refresh:focus-visible:not(:disabled) .kreeper-refresh-svg { transform: rotate(180deg); }
.kreeper-refresh-svg.is-loading { animation: kreeper-refresh-turn .8s linear infinite; }
@keyframes kreeper-refresh-turn { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) { .kreeper-refresh .kreeper-refresh-svg { animation: none !important; transition: none !important; transform: none !important; } }
</style>
