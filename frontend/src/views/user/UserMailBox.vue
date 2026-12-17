<script setup>
import MailSelect from '@/design/MailSelect.vue'
import { onMounted, ref, watch } from 'vue';
import { useScopedI18n } from '@/i18n/app'

import { api } from '../../api'
import { useGlobalState } from '../../store'
import MailBox from '../../components/MailBox.vue';

const message = useMessage()
const { openSettings } = useGlobalState()

const { t } = useScopedI18n('views.user.UserMailBox')

const mailBoxKey = ref(0)
const addressFilter = ref();
const addressFilterOptions = ref([]);

const queryMail = () => {
    addressFilter.value = addressFilter.value ? addressFilter.value.trim() : addressFilter.value;
    mailBoxKey.value++
}

const fetchMailData = async (limit, offset) => {
    return await api.fetch(
        `/user_api/mails`
        + `?limit=${limit}`
        + `&offset=${offset}`
        + (addressFilter.value ? `&address=${encodeURIComponent(addressFilter.value)}` : '')
    );
}

const addressLoading = ref(false)
const addressCount = ref(Infinity)
const fetchAddresses = async () => {
    if (addressLoading.value || addressFilterOptions.value.length >= addressCount.value) return
    addressLoading.value = true
    try {
        const offset = addressFilterOptions.value.length
        const { results, count } = await api.fetch(`/user_api/bind_address?limit=100&offset=${offset}`)
        addressFilterOptions.value.push(...results.map(({ name }) => ({ label: name, value: name })))
        if (offset === 0) addressCount.value = count ?? results.length
        if (!results.length) addressCount.value = offset
    } catch (error) {
        message.error(error.message || 'error')
    } finally {
        addressLoading.value = false
    }
}
function loadMore({ currentTarget }) {
    if (currentTarget.scrollTop + currentTarget.clientHeight >= currentTarget.scrollHeight - 24) fetchAddresses()
}

const deleteMail = async (curMailId) => {
    await api.fetch(`/user_api/mails/${curMailId}`, { method: 'DELETE' });
};

watch(addressFilter, queryMail)
onMounted(fetchAddresses)
</script>

<template>
    <div style="margin-top: 10px;">
        <n-input-group>
            <MailSelect data-testid="user-user-mail-box-address-filter" class="mail-address-select" :loading="addressLoading" @scroll="loadMore" v-model:value="addressFilter" :options="addressFilterOptions" clearable
                :placeholder="t('addressQueryTip')" />
            <n-button data-testid="user-user-mail-box-query-mail" @click="queryMail" type="primary" tertiary>
                {{ t('query') }}
            </n-button>
        </n-input-group>
        <div style="margin-top: 10px;"></div>
        <MailBox :key="mailBoxKey" :enableUserDeleteEmail="openSettings.enableUserDeleteEmail" :fetchMailData="fetchMailData"
            :deleteMail="deleteMail" :showFilterInput="true" />
    </div>
</template>
