<script setup>
import { ref } from 'vue'
import { useScopedI18n } from '@/i18n/app'

import { useGlobalState } from '../../store'
import { api } from '../../api'
import SendBox from '../../components/SendBox.vue';

const { adminSendBoxTabAddress } = useGlobalState()

const { t } = useScopedI18n('views.admin.SendBox')

const mailBoxKey = ref(0)
const appliedAddress = ref(adminSendBoxTabAddress.value?.trim() || '')

function queryMail() {
    appliedAddress.value = adminSendBoxTabAddress.value?.trim() || ''
    mailBoxKey.value++
}

const fetchData = async (limit, offset) => {
    return await api.fetch(
        `/admin/sendbox?limit=${limit}&offset=${offset}`
        + (appliedAddress.value ? `&address=${encodeURIComponent(appliedAddress.value)}` : '')
    );
}

const deleteSenboxMail = async (curMailId) => {
    await api.fetch(`/admin/sendbox/${curMailId}`, { method: 'DELETE' });
};
</script>

<template>
    <div>
        <n-input-group class="mail-address-query">
            <n-input data-testid="admin-send-box-admin-send-box-tab-address" v-model:value="adminSendBoxTabAddress" :placeholder="t('queryTip')" @keydown.enter="queryMail" clearable />
            <n-button data-testid="admin-send-box-fetch-data" @click="queryMail" type="primary" tertiary>
                {{ t('query') }}
            </n-button>
        </n-input-group>
        <SendBox :key="mailBoxKey" :enableUserDeleteEmail="true" :deleteMail="deleteSenboxMail"
            :fetchMailData="fetchData" :showEMailFrom="true" />
    </div>
</template>
