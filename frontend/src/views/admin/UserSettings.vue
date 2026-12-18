<script setup>
import MailSelect from '@/design/MailSelect.vue'
import { onMounted, ref } from 'vue';
import { useScopedI18n } from '@/i18n/app'

import { useGlobalState } from '../../store'
import { api } from '../../api'

const { loading } = useGlobalState()
const message = useMessage()

const { t } = useScopedI18n('views.admin.UserSettings')

const commonMail = [
    "gmail.com", "163.com", "126.com", "qq.com", "outlook.com", "hotmail.com",
    "icloud.com", "yahoo.com", "foxmail.com"
]

const mailAllowOptions = commonMail.map((item) => {
    return { label: item, value: item }
})

const userSettings = ref({
    enable: false,
    enableMailVerify: false,
    verifyMailSender: "",
    enableMailAllowList: false,
    mailAllowList: commonMail,
    maxAddressCount: 5,
    enableEmailCheckRegex: false,
    emailCheckRegex: "",
});

const fetchData = async () => {
    try {
        const res = await api.fetch(`/admin/user_settings`)
        Object.assign(userSettings.value, res)
    } catch (error) {
        message.error(error.message || "error");
    }
}

const save = async () => {
    try {
        await api.fetch(`/admin/user_settings`, {
            method: 'POST',
            body: JSON.stringify(userSettings.value)
        })
        message.success(t('successTip'))
    } catch (error) {
        message.error(error.message || "error");
    }
}


onMounted(async () => {
    await fetchData();
})
</script>

<template>
    <div class="center">
        <n-card :bordered="false" embedded style="max-width: 600px;">
            <n-flex justify="end">
                <n-button data-testid="admin-user-settings-save" class="mail-primary" @click="save" type="primary" :loading="loading">
                    {{ t('save') }}
                </n-button>
            </n-flex>
            <n-form :model="userSettings">
                <n-form-item-row :label="t('enableUserRegister')">
                    <n-switch data-testid="admin-user-settings-user-settings-enable" v-model:value="userSettings.enable" :round="false" />
                </n-form-item-row>
                <n-form-item-row :label="t('enableMailVerify')">
                    <div class="user-setting-controls">
                        <n-checkbox data-testid="admin-user-settings-user-settings-enable-mail-verify" v-model:checked="userSettings.enableMailVerify">
                            {{ t('enable') }}
                        </n-checkbox>
                        <n-input data-testid="admin-user-settings-user-settings-verify-mail-sender" v-model:value="userSettings.verifyMailSender" v-if="userSettings.enableMailVerify"
                            :placeholder="t('verifyMailSender')" />
                    </div>
                </n-form-item-row>
                <n-form-item-row :label="t('enableMailAllowList')">
                    <div class="user-setting-controls">
                        <n-checkbox data-testid="admin-user-settings-user-settings-enable-mail-allow-list" v-model:checked="userSettings.enableMailAllowList">
                            {{ t('enable') }}
                        </n-checkbox>
                        <MailSelect data-testid="admin-user-settings-user-settings-mail-allow-list" v-model:value="userSettings.mailAllowList" v-if="userSettings.enableMailAllowList"
                            filterable multiple tag :options="mailAllowOptions"
                            :placeholder="t('mailAllowList')">
                            <template #empty>
                                <n-text depth="3">
                                    {{ t('manualInputPrompt') }}
                                </n-text>
                            </template>
                        </MailSelect>
                    </div>
                </n-form-item-row>
                <n-form-item-row :label="t('maxAddressCount')">
                    <n-input-group>
                        <n-input-number data-testid="admin-user-settings-user-settings-max-address-count" v-model:value="userSettings.maxAddressCount"
                            :placeholder="t('maxAddressCount')" />
                    </n-input-group>
                </n-form-item-row>
                <n-form-item-row :label="t('enableEmailCheckRegex')">
                    <n-flex align="center" class="user-setting-controls">
                        <n-checkbox data-testid="admin-user-settings-user-settings-enable-email-check-regex" v-model:checked="userSettings.enableEmailCheckRegex" style="flex: 0 0 auto;">
                            {{ t('enable') }}
                        </n-checkbox>
                        <n-input data-testid="admin-user-settings-user-settings-email-check-regex" v-model:value="userSettings.emailCheckRegex"
                            v-show="userSettings.enableEmailCheckRegex"
                            :placeholder="t('emailCheckRegex')" />
                    </n-flex>
                </n-form-item-row>
            </n-form>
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
/* 表单。开关说明不参与输入框的宽度压缩。 */
.user-setting-controls { display:flex; align-items:center; flex-wrap:wrap; width:100%; gap:8px 16px; }
.user-setting-controls > :is(.n-input,.mail-select) { flex:1 1 240px; min-width:0; }
</style>
