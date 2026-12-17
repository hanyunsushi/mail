<script setup lang="ts">
import MailSelect from '@/design/MailSelect.vue'
import { onMounted, ref } from 'vue'
import { useScopedI18n } from '@/i18n/app'

// @ts-ignore
import { useGlobalState } from '../../store'
// @ts-ignore
import { api } from '../../api'
// @ts-ignore
const message = useMessage()

const { t } = useScopedI18n('views.admin.Telegram')

const status = ref({
    fetched: false,
})

const fetchStatus = async () => {
    try {
        const res = await api.fetch(`/admin/telegram/status`)
        Object.assign(status.value, res)
        status.value.fetched = true
    } catch (error) {
        message.error((error as Error).message || "error");
    }
}

const init = async () => {
    try {
        await api.fetch(`/admin/telegram/init`, {
            method: 'POST',
        })
        message.success(t('successTip'))
    } catch (error) {
        message.error((error as Error).message || "error");
    }
}

class TelegramSettings {
    enableAllowList: boolean;
    allowList: string[];
    miniAppUrl: string;
    enableGlobalMailPush: boolean;
    globalMailPushList: string[];

    constructor(
        enableAllowList: boolean, allowList: string[], miniAppUrl: string,
        enableGlobalMailPush: boolean, globalMailPushList: string[]
    ) {
        this.enableAllowList = enableAllowList;
        this.allowList = allowList;
        this.miniAppUrl = miniAppUrl;
        this.enableGlobalMailPush = enableGlobalMailPush;
        this.globalMailPushList = globalMailPushList;
    }
}

const settings = ref(new TelegramSettings(false, [], '', false, []))

const getSettings = async () => {
    try {
        const res = await api.fetch(`/admin/telegram/settings`)
        Object.assign(settings.value, res)
    } catch (error) {
        message.error((error as Error).message || "error");
    }
}

const saveSettings = async () => {
    try {
        await api.fetch(`/admin/telegram/settings`, {
            method: 'POST',
            body: JSON.stringify(settings.value),
        })
        message.success(t('successTip'))
    } catch (error) {
        message.error((error as Error).message || "error");
    }
}

onMounted(async () => {
    await getSettings();
})
</script>

<template>
    <div class="center">
        <n-card :bordered="false" embedded style="max-width: 800px; overflow: auto;">
            <n-flex justify="end">
                <n-button data-testid="admin-telegram-fetch-status" @click="fetchStatus" secondary>
                    {{ t('status') }}
                </n-button>
                <n-button data-testid="admin-telegram-init" @click="init" type="primary">
                    {{ t('init') }}
                </n-button>
                <n-button data-testid="admin-telegram-save-settings" class="mail-primary" @click="saveSettings" type="primary">
                    {{ t('save') }}
                </n-button>
            </n-flex>
            <div class="telegram-fields">
                <n-form-item-row :label="t('enableTelegramAllowList')">
                    <div class="telegram-list">
                        <n-checkbox data-testid="admin-telegram-settings-enable-allow-list" v-model:checked="settings.enableAllowList">
                            {{ t('enable') }}
                        </n-checkbox>
                        <MailSelect data-testid="admin-telegram-settings-allow-list" v-model:value="settings.allowList" filterable multiple tag
                            :placeholder="t('telegramAllowList')">
                            <template #empty>
                                <n-text depth="3">
                                    {{ t('manualInputPrompt') }}
                                </n-text>
                            </template>
                        </MailSelect>
                    </div>
                </n-form-item-row>
                <n-form-item-row :label="t('enableGlobalMailPush')">
                    <div class="telegram-list">
                        <n-checkbox data-testid="admin-telegram-settings-enable-global-mail-push" v-model:checked="settings.enableGlobalMailPush">
                            {{ t('enable') }}
                        </n-checkbox>
                        <MailSelect data-testid="admin-telegram-settings-global-mail-push-list" v-model:value="settings.globalMailPushList" filterable multiple tag
                            :placeholder="t('globalMailPushList')">
                            <template #empty>
                                <n-text depth="3">
                                    {{ t('manualInputPrompt') }}
                                </n-text>
                            </template>
                        </MailSelect>
                    </div>
                    <template #feedback>
                        <n-text depth="3">
                            {{ t('globalMailPushListTip') }}
                        </n-text>
                    </template>
                </n-form-item-row>
                <n-form-item-row :label="t('miniAppUrl')">
                    <n-input data-testid="admin-telegram-settings-mini-app-url" v-model:value="settings.miniAppUrl"></n-input>
                </n-form-item-row>
            </div>
            <pre v-if="status.fetched">{{ JSON.stringify(status, null, 2) }}</pre>
        </n-card>
    </div>
</template>

<style scoped>
.center {
    display: flex;
    text-align: left;
    place-items: center;
    justify-content: center;
}
.telegram-fields { margin-block-start: 16px; }
.telegram-list { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 16px; width: 100%; }
.telegram-list .mail-select { flex: 1 1 230px; min-width: 0; }
pre { white-space: pre-wrap; overflow-wrap: anywhere; }
</style>
