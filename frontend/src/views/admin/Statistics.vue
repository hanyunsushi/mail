<script setup>
import MailPanel from '@/design/MailPanel.vue'
import { computed, defineAsyncComponent, ref, useId, watch } from 'vue'
import { useAsyncState } from '@vueuse/core'
import { useThemeVars } from 'naive-ui'
import { DateRangeOutlined, KeyboardArrowDownOutlined, RefreshOutlined } from '@vicons/material'
import { useScopedI18n } from '@/i18n/app'
import { dashboardData, totalMetrics } from './statistics-data'
import { api } from '../../api'
const StatisticsTrend = defineAsyncComponent(() => import('./StatisticsTrend.vue'))
const chartGroup = `statistics-${useId()}`

const DAY = 86400000
const presets = [{ days: 1, label: 'today' }, { days: 7, label: 'days7' }, { days: 30, label: 'days30' }]
const { t, locale } = useScopedI18n('views.admin.Statistics')
const numberFormat = computed(() => new Intl.NumberFormat(locale.value))
const format = value => numberFormat.value.format(value)
const theme = useThemeVars()
const utcDay = () => new Date().toISOString().slice(0, 10)
const presetRange = (days, today = utcDay()) => [new Date(Date.parse(today) - (days - 1) * DAY).toISOString().slice(0, 10), today]
const range = ref(presetRange(7))
const preset = ref(presets[1])
const showTime = ref(false)
const draftRange = ref([...range.value])
const from = computed(() => range.value[0])
const to = computed(() => range.value[1])
const validRange = dates => {
    if (!dates) return false
    const duration = Date.parse(dates[1]) - Date.parse(dates[0])
    return duration >= 0 && duration < 30 * DAY
}
const draftError = computed(() => validRange(draftRange.value) ? '' : t('rangeLimit'))
const rangeLabel = computed(() => preset.value ? t(preset.value.label) : range.value.join(' – '))
const panels = computed(() => [
    { metric: 'mailCount', title: t('received'), color: theme.value.primaryColor },
    { metric: 'sendMailCount', title: t('sent'), color: theme.value.warningColorPressed },
    { metric: 'userCount', title: t('newUsers'), color: theme.value.textColor2 },
    { metric: 'addressCount', title: t('newAddresses'), color: theme.value.infoColor },
])
const colors = computed(() => ({
    '--text': theme.value.textColor1, '--line': theme.value.borderColor,
}))

const fetchDashboard = async (params, previousTotals) => {
    const data = await api.fetch(`/admin/statistics?${new URLSearchParams(params)}`, { showLoading: false })
    return dashboardData(data, params, previousTotals, t('loadError'))
}
const { state: statistics, isLoading: loading, error, executeImmediate: loadStatistics } = useAsyncState(
    fetchDashboard, null, { immediate: false, resetOnExecute: false, onError: () => {} },
)
const totals = computed(() => statistics.value?.totals)
const visibleMetrics = computed(() => totalMetrics.filter(key => !totals.value || totals.value[key] != null))
const wideTotals = computed(() => totals.value && visibleMetrics.value.some(key => format(totals.value[key]).length > 9))
const fetchStatistics = (refresh = false) => {
    const endDay = new Date(Date.parse(to.value) + DAY).toISOString().slice(0, 10)
    const params = { from: `${from.value} 00:00:00`, to: `${endDay} 00:00:00`, granularity: 'day' }
    if (refresh || !totals.value) params.includeTotals = 'true'
    return loadStatistics(params, totals.value)
}
const loadError = computed(() => error.value ? error.value.message || t('loadError') : '')
const syncPresetRange = () => {
    const today = utcDay()
    if (!preset.value || to.value === today) return false
    range.value = presetRange(preset.value.days, today)
    return true
}
const refreshVersion = ref(0)
const refresh = () => {
    syncPresetRange()
    refreshVersion.value++
}
const selectPreset = option => {
    preset.value = option
    range.value = presetRange(option.days)
    showTime.value = false
}
const applyRange = (_, dates) => {
    if (!validRange(dates)) return
    showTime.value = false
    if (dates[0] === from.value && dates[1] === to.value) return
    preset.value = null
    range.value = dates
}
watch(showTime, value => { if (value) draftRange.value = [...range.value] })
watch([from, to, refreshVersion], ([, , version], [, , previousVersion] = []) => {
    if (!syncPresetRange()) fetchStatistics(version !== previousVersion)
}, { immediate: true })
</script>

<template>
    <section class="dashboard" :style="colors" :aria-busy="loading">
        <div class="filters">
            <div class="toolbar-actions">
                <MailPanel v-if="statistics?.supportsTrends" v-model:show="showTime">
                    <template #trigger>
                        <n-button data-testid="admin-statistics-n-button" :disabled="loading" :aria-label="t('dateRange')" :aria-expanded="showTime" aria-haspopup="dialog" :title="`${from} – ${to}`">
                            <template #icon><n-icon :component="DateRangeOutlined" /></template>
                            {{ rangeLabel }}<n-icon :component="KeyboardArrowDownOutlined" />
                        </n-button>
                    </template>
                    <div class="time-panel" role="dialog" :aria-label="t('dateRange')" @keydown.esc="showTime = false">
                        <n-scrollbar style="max-height: 60vh">
                            <div class="quick-ranges">
                                <n-button data-testid="admin-statistics-select-preset" v-for="option in presets" :key="option.days" size="small" :type="preset?.days === option.days ? 'primary' : 'default'"
                                    :secondary="preset?.days === option.days" @click="selectPreset(option)">{{ t(option.label) }}</n-button>
                                <n-tag size="small" :bordered="false">UTC</n-tag>
                            </div>
                            <n-date-picker data-testid="admin-statistics-draft-range" v-model:formatted-value="draftRange" value-format="yyyy-MM-dd" panel type="daterange" :actions="['confirm']"
                                :is-date-disabled="timestamp => timestamp > new Date(`${utcDay()}T00:00:00`).getTime()" @confirm="applyRange">
                                <template #footer><span class="range-help">{{ draftError || t('rangeHelp') }}</span></template>
                                <template #confirm="{ onConfirm, disabled }"><n-button data-testid="admin-statistics-on-confirm" class="mail-primary" size="small" type="primary" :disabled="disabled || !!draftError" @click="onConfirm">{{ t('applyRange') }}</n-button></template>
                            </n-date-picker>
                        </n-scrollbar>
                    </div>
                </MailPanel>
                <n-button data-testid="admin-statistics-refresh" secondary :loading="loading" :disabled="loading" @click="refresh">
                    <template #icon><n-icon :component="RefreshOutlined" /></template>{{ t('refresh') }}
                </n-button>
            </div>
        </div>
        <n-alert v-if="loadError" type="error" class="error">{{ loadError }}</n-alert>
        <div class="totals" :class="{ legacy: statistics?.supportsTrends === false, wide: wideTotals }">
            <n-card v-for="key in visibleMetrics" :key="key" size="small">
                <n-statistic :label="t(key)" :value="totals?.[key] != null ? format(totals[key]) : undefined" tabular-nums>
                    <template v-if="totals?.[key] == null" #default><n-skeleton v-if="loading" height="30px" width="70%" /><span v-else>—</span></template>
                </n-statistic>
            </n-card>
        </div>
        <div v-if="loading && statistics?.supportsTrends" class="charts"><n-skeleton v-for="panel in panels" :key="panel.metric" height="322px" /></div>
        <div v-else-if="!loadError && statistics?.daily.length" class="charts">
            <StatisticsTrend v-for="panel in panels" :key="panel.metric" v-bind="panel" :points="statistics.daily" :group="chartGroup" />
        </div>
    </section>
</template>

<style scoped>
.dashboard { color: var(--text); font-variant-numeric: tabular-nums; text-align: left; }
.filters { padding-bottom: 22px; border-bottom: 1px solid var(--line); margin-bottom: 22px; }
.toolbar-actions { display: flex; align-items: center; justify-content: flex-end; flex-wrap: wrap; gap: 10px; }
.time-panel { max-width: calc(100vw - 24px); }
.time-panel :deep(.n-scrollbar-container) { overscroll-behavior: contain; }
.quick-ranges { display: flex; flex-wrap: wrap; gap: 8px; padding: 14px 16px; border-bottom: 1px solid var(--n-divider-color); }
.range-help { font-size: 12px; }
.charts { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 20px; }
.totals { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 20px; margin-bottom: 20px; }
.totals :deep(.n-statistic) { container-type: inline-size; }
.totals :deep(.n-statistic-value) { font-size: clamp(16px, 19cqi, 26px); }
.totals :deep(.n-statistic-value__content) { white-space: nowrap; font-size: inherit; }
.error { margin-bottom: 20px; }
@media (min-width: 651px) {
    .totals.legacy { grid-template-columns: repeat(3, minmax(0, 1fr)); }
}
@media (max-width: 1024px) {
    .totals { gap: 12px; }
}
@media (max-width: 650px) {
    .charts { grid-template-columns: 1fr; gap: 16px; }
    .totals { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
    .totals.wide { grid-template-columns: 1fr; }
    .time-panel :deep(.n-date-panel--daterange) { grid-template-areas: "left-calendar" "right-calendar" "footer" "action"; }
    .time-panel :deep(.n-date-panel__vertical-divider) { display: none; }
}
</style>
