<script setup>
import { useScopedI18n } from '@/i18n/app'

import { useIsMobile } from '../../utils/composables'
import { useGlobalState } from '../../store'
const props = defineProps({
    showUseSimpleIndex: {
        type: Boolean,
        default: false
    }
})

const {
    mailboxSplitSize, mailListView, mailListPreviewLineClamp, useIframeShowMail, preferShowTextMail, configAutoRefreshInterval,
    globalTabplacement, useSideMargin, useUTCDate, useSimpleIndex, autoLoadRemoteImages
} = useGlobalState()
const isMobile = useIsMobile()

const { t } = useScopedI18n('views.common.Appearance')
</script>

<template>
    <div class="center">
        <n-card :bordered="false" embedded>
            <n-form-item-row v-if="!isMobile" :label="t('mailboxSplitSize')">
                <n-slider data-testid="common-appearance-mailbox-split-size" v-model:value="mailboxSplitSize" :min="0" :max="0.75" :step="0.01" :marks="{
                    0: '0',
                    0.25: '0.25',
                    0.5: '0.5',
                    0.75: '0.75'
                }" />
            </n-form-item-row>
            <label v-if="!isMobile" class="appearance-toggle">
                <span>{{ t('mailListView') }}</span>
                <n-switch :aria-label="t('mailListView')" data-testid="common-appearance-mail-list-view" v-model:value="mailListView" :round="false" />
            </label>
            <n-form-item-row :label="t('mailListPreviewLineClamp')">
                <n-slider data-testid="common-appearance-mail-list-preview-line-clamp" v-model:value="mailListPreviewLineClamp" :min="0" :max="5" :step="1" :marks="{
                    0: t('off'),
                    1: '1',
                    2: '2',
                    3: '3',
                    4: '4',
                    5: '5'
                }" />
            </n-form-item-row>
            <n-form-item-row :label="t('autoRefreshInterval')">
                <n-slider data-testid="common-appearance-config-auto-refresh-interval" v-model:value="configAutoRefreshInterval" :min="30" :max="300" :step="1" :marks="{
                    60: '60', 120: '120', 180: '180', 240: '240'
                }" />
            </n-form-item-row>
            <label v-if="props.showUseSimpleIndex" class="appearance-toggle">
                <span>{{ t('useSimpleIndex') }}</span>
                <n-switch :aria-label="t('useSimpleIndex')" data-testid="common-appearance-use-simple-index" v-model:value="useSimpleIndex" :round="false" />
            </label>
            <label class="appearance-toggle">
                <span>{{ t('preferShowTextMail') }}</span>
                <n-switch :aria-label="t('preferShowTextMail')" data-testid="common-appearance-prefer-show-text-mail" v-model:value="preferShowTextMail" :round="false" />
            </label>
            <label class="appearance-toggle">
                <span>{{ t('useIframeShowMail') }}</span>
                <n-switch :aria-label="t('useIframeShowMail')" data-testid="common-appearance-use-iframe-show-mail" v-model:value="useIframeShowMail" :round="false" />
            </label>
            <label class="appearance-toggle">
                <span>{{ t('useUTCDate') }}</span>
                <n-switch :aria-label="t('useUTCDate')" data-testid="common-appearance-use-utcdate" v-model:value="useUTCDate" :round="false" />
            </label>
            <label class="appearance-toggle">
                <span>{{ t('autoLoadRemoteImages') }}</span>
                <n-switch :aria-label="t('autoLoadRemoteImages')" data-testid="common-appearance-auto-load-remote-images" v-model:value="autoLoadRemoteImages" :round="false" />
            </label>
            <label v-if="!isMobile" class="appearance-toggle">
                <span>{{ t('useSideMargin') }}</span>
                <n-switch :aria-label="t('useSideMargin')" data-testid="common-appearance-use-side-margin" v-model:value="useSideMargin" :round="false" />
            </label>
            <n-form-item-row class="tabs-placement" :label="t('globalTabplacement')">
                <n-radio-group v-model:value="globalTabplacement">
                    <n-radio-button data-testid="common-appearance-n-radio-button" value="top" :label="t('top')" />
                    <n-radio-button data-testid="common-appearance-n-radio-button-2" value="left" :label="t('left')" />
                    <n-radio-button data-testid="common-appearance-n-radio-button-3" value="right" :label="t('right')" />
                    <n-radio-button data-testid="common-appearance-n-radio-button-4" value="bottom" :label="t('bottom')" />
                </n-radio-group>
            </n-form-item-row>
        </n-card>
    </div>
</template>

<style scoped>
.center {
    display: flex;
    justify-content: center;
}


.n-card {
    max-width: 800px;
    text-align: left;
}
.appearance-toggle {
    display:flex;
    align-items:center;
    justify-content:space-between;
    gap:12px;
    min-height:52px;
    border-top:1px solid var(--line);
    cursor:pointer;
}
.appearance-toggle .n-switch {margin:0}
.n-card :deep(.n-slider) {margin-inline:12px;width:calc(100% - 24px)}
.tabs-placement {margin-top:18px}
.tabs-placement :deep(.n-radio-group) {display:flex;flex-wrap:wrap;gap:4px;height:auto}
.tabs-placement :deep(.n-radio-button) {border:0;border-radius:10px;min-height:var(--hit);line-height:var(--hit)}
.tabs-placement :deep(.n-radio-button__state-border),.tabs-placement :deep(.n-radio-group__splitor) {display:none}
.tabs-placement :deep(.n-radio-button:has(:focus-visible)) {outline:2px solid var(--ink);outline-offset:1px}
</style>
