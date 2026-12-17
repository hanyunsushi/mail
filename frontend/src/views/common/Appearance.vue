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
            <n-form-item-row v-if="!isMobile" :label="t('mailListView')">
                <n-switch data-testid="common-appearance-mail-list-view" v-model:value="mailListView" :round="false" />
            </n-form-item-row>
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
            <n-form-item-row v-if="props.showUseSimpleIndex" :label="t('useSimpleIndex')">
                <n-switch data-testid="common-appearance-use-simple-index" v-model:value="useSimpleIndex" :round="false" />
            </n-form-item-row>
            <n-form-item-row :label="t('preferShowTextMail')">
                <n-switch data-testid="common-appearance-prefer-show-text-mail" v-model:value="preferShowTextMail" :round="false" />
            </n-form-item-row>
            <n-form-item-row :label="t('useIframeShowMail')">
                <n-switch data-testid="common-appearance-use-iframe-show-mail" v-model:value="useIframeShowMail" :round="false" />
            </n-form-item-row>
            <n-form-item-row :label="t('useUTCDate')">
                <n-switch data-testid="common-appearance-use-utcdate" v-model:value="useUTCDate" :round="false" />
            </n-form-item-row>
            <n-form-item-row :label="t('autoLoadRemoteImages')">
                <n-switch data-testid="common-appearance-auto-load-remote-images" v-model:value="autoLoadRemoteImages" :round="false" />
            </n-form-item-row>
            <n-form-item-row v-if="!isMobile" :label="t('useSideMargin')">
                <n-switch data-testid="common-appearance-use-side-margin" v-model:value="useSideMargin" :round="false" />
            </n-form-item-row>
            <n-form-item-row :label="t('globalTabplacement')">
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
</style>
