<template>
  <!-- 卡片SVG：Apple SF Symbols默认/Fill真实配对；按钮负责语义/状态，图形保持原槽位。 -->
  <svg :viewBox="current.symbol.viewBox" :width="size" :height="size" fill="currentColor" stroke="none" preserveAspectRatio="xMidYMid meet"
    :role="label ? 'img' : undefined" :aria-label="label || undefined" :aria-hidden="label ? undefined : true" focusable="false"
    data-icon-library="SF Symbols" :data-icon-export="`sf${current.name}`" data-icon-weight="Regular"
    :data-icon-variant="filled ? 'filled' : 'outline'" :data-symbol="current.name" :data-symbol-role="name">
    <path v-for="(path,index) in current.symbol.paths" :key="index" v-bind="path" fill="currentColor" />
  </svg>
</template>
<script setup lang="ts">
import { computed } from 'vue'
import { resolveInterfaceSymbol, type InterfaceSymbolName } from '../utils/interface-symbols'
const props=withDefaults(defineProps<{name:InterfaceSymbolName;filled?:boolean;size?:number;label?:string}>(),{filled:false,size:16,label:''})
const current=computed(()=>resolveInterfaceSymbol(props.name,props.filled))
</script>
<style scoped>
/* 卡片SVG：图形盒与命中区分离，不添加stroke、缩放、弹跳或交叉淡变。 */
svg{display:block;flex:none;max-width:100%}
</style>
