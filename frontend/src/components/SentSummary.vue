<script setup>
import { useScopedI18n } from '@/i18n/app'
import { utcToLocalDate } from '../utils'
import { useGlobalState } from '../store'

defineProps({ mail: { type: Object, required: true }, showSender: Boolean, detail: Boolean })
const { useUTCDate } = useGlobalState()
const { t } = useScopedI18n('components.MailContentRenderer')
</script>

<template>
  <!-- 展示信息模块。发件箱保留邮件编号、时间、发件人与收件人。 -->
  <div class="sent-summary" :class="{ 'sent-detail': detail }">
    <strong v-if="!detail">{{ mail.subject || '—' }}</strong>
    <div class="sent-meta">
      <span>ID {{ mail.id }}</span>
      <time>{{ utcToLocalDate(mail.created_at, useUTCDate) }}</time>
    </div>
    <div v-if="showSender">{{ t('from') }} · {{ mail.address }}</div>
    <div>{{ t('to') }} · {{ mail.to_mail }}</div>
  </div>
</template>

<style scoped>
.sent-summary {display:grid;gap:4px;min-width:0;text-align:left;font-size:13px;line-height:1.55;color:var(--muted);overflow-wrap:anywhere}
.sent-summary strong {color:var(--ink);font-size:14px;font-weight:500}
.sent-meta {display:flex;gap:4px 12px;flex-wrap:wrap;justify-content:space-between;font-size:12px}
.sent-summary:not(.sent-detail) > :not(.sent-meta) {display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.sent-detail {padding-bottom:12px;margin-bottom:8px;border-bottom:1px solid var(--line)}
</style>
