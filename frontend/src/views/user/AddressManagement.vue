<script setup>
import { usePagedQuery } from '@/design/paged-query'
import { useContentWidth } from '@/design/content-width'
import MailPagination from '@/design/MailPagination.vue'
import { computed, ref, h, onMounted } from 'vue';
import { useScopedI18n } from '@/i18n/app'
import { getNaiveLocaleConfig } from '@/i18n/naive-locale'
import { useRouter } from 'vue-router';
import RowActions from '@/design/RowActions.vue'
import { NBadge } from 'naive-ui'

import { useGlobalState } from '../../store'
import { api } from '../../api'
import { getRouterPathWithLang, utcToLocalDate } from '../../utils'
import { renderAddressExpiryCell, useNowMs } from '../../utils/address-expiry-cell'
import AddressCredentialModal from '../../components/AddressCredentialModal.vue'

import Login from '../common/Login.vue';

const { jwt, openSettings, loading, useUTCDate } = useGlobalState()
const message = useMessage()
const router = useRouter()

const { locale, t } = useScopedI18n('views.user.AddressManagement')
const { t: credentialT } = useScopedI18n('components.AddressCredentialModal')
const nowMs = useNowMs()

const addressQuery = ref('')
const showTranferAddress = ref(false)
const currentAddress = ref("")
const currentAddressId = ref(0)
const targetUserEmail = ref('')
const showAddressCredential = ref(false)
const currentAddressCredential = ref('')
const credentialAddress = ref('')

const showCredential = async (row) => {
    try {
        const { jwt: addressCredential } = await api.fetch(`/user_api/bind_address_jwt/${row.id}`)
        currentAddressCredential.value = addressCredential
        credentialAddress.value = row.name
        showAddressCredential.value = true
    } catch (error) {
        message.error(error.message || "error")
    }
}

const changeMailAddress = async (address_id) => {
    try {
        const res = await api.fetch(`/user_api/bind_address_jwt/${address_id}`);
        if (!res.jwt) {
            message.error("jwt not found");
            return;
        }
        jwt.value = res.jwt;
        await router.push(getRouterPathWithLang("/", locale.value))
        location.reload();
    } catch (error) {
        console.log(error)
        message.error(error.message || "error");
    }
}

const unbindAddress = async (address_id) => {
    try {
        const res = await api.fetch(`/user_api/unbind_address`, {
            method: 'POST',
            body: JSON.stringify({ address_id })
        });
        message.success(t('unbindAddress') + " " + t('success'));
        if (page.value === 1) {
            await fetchData();
        } else {
            page.value = 1;
        }
    } catch (error) {
        console.log(error)
        message.error(error.message || "error");
    }
}

const transferAddress = async () => {
    if (!targetUserEmail.value) {
        message.error("targetUserEmail is required");
        return;
    }
    if (!currentAddressId.value) {
        message.error("currentAddressId is required");
        return;
    }
    try {
        const res = await api.fetch(`/user_api/transfer_address`, {
            method: 'POST',
            body: JSON.stringify({
                address_id: currentAddressId.value,
                target_user_email: targetUserEmail.value
            })
        });
        message.success(t('transferAddress') + " " + t('success'));
        if (page.value === 1) {
            await fetchData();
        } else {
            page.value = 1;
        }
        showTranferAddress.value = false;
        currentAddressId.value = 0;
        currentAddress.value = "";
        targetUserEmail.value = "";
    } catch (error) {
        console.log(error)
        message.error(error.message || "error");
    }
}

const { data, count, page, pageSize, fetchData, search } = usePagedQuery(
    params => api.fetch(`/user_api/bind_address?${params}`),
    error => message.error(error.message || 'error'),
)

const searchData = () => {
    const query = addressQuery.value.trim();
    if (query.length > 100 || /[%_]/.test(query)) {
        message.error(t('invalidQuery'));
        return;
    }
    addressQuery.value = query;
    search({ query })
}

const cancelLabel = computed(() => getNaiveLocaleConfig(locale.value).locale.Popconfirm.negativeText)
const confirmAction = ref(null)
async function confirmAddress() {
    if (loading.value || !confirmAction.value) return
    const { row, unbind } = confirmAction.value
    confirmAction.value = null
    if (unbind) await unbindAddress(row.id)
    else await changeMailAddress(row.id)
}

const tableRegion = ref(null)
const resultsWidth = useContentWidth(tableRegion)
const narrowTable = computed(() => resultsWidth.value > 0 && resultsWidth.value < 640)
const actionWidth = computed(() => narrowTable.value ? 64 : 100)
const columns = computed(() => [
    {
        title: t('emailAddress'),
        key: "name", width: narrowTable.value ? Math.max(152, resultsWidth.value - actionWidth.value) : 240
    },
    {
        title: t('mail_count'),
        key: "mail_count", width: 108,
        render(row) {
            return h(NBadge, {
                value: row.mail_count,
                'show-zero': true,
                max: 99,
                type: "success"
            })
        }
    },
    {
        title: t('send_count'),
        key: "send_count", width: 114,
        render(row) {
            return h(NBadge, {
                value: row.send_count,
                'show-zero': true,
                max: 99,
                type: "success"
            })
        }
    },
    ...(openSettings.value.enableAddressExpiry ? [{
        title: t('expires_at'),
        key: "expires_at", width: 180,
        render(row) {
            return renderAddressExpiryCell(row.expires_at, useUTCDate.value, t, nowMs.value);
        }
    }] : []),
    {
        title: t('actions'),
        key: 'actions', width: actionWidth.value, fixed: 'right',
        render(row) {
            return h(RowActions, {
                'data-row-id': row.id,
                label: t('actions'),
                actions: [
                    { key: 'credential', label: credentialT(openSettings.value.addressPasswordLoginOnly ? 'sessionToken' : 'addressCredential'), run: () => showCredential(row) },
                    { key: 'open', label: t('openMailbox'), run: () => confirmAction.value = { row, unbind: false } },
                    { key: 'transfer', label: t('transferAddress'), run: () => {
                        currentAddressId.value = row.id
                        currentAddress.value = row.name
                        showTranferAddress.value = true
                    } },
                    { key: 'unbind', label: t('unbindAddress'), danger: true, run: () => confirmAction.value = { row, unbind: true } },
                ],
            })
        }
    }
])
// 展示信息模块。宽度与实际可见列同步，避免可选列挤压地址和操作。
const tableWidth = computed(() => columns.value.reduce((sum, column) => sum + column.width, 0))

onMounted(async () => {
    await fetchData()
})

</script>

<template>
    <div>
        <n-modal :show="!!confirmAction" preset="dialog" :show-icon="false"
            :title="confirmAction?.unbind ? t('unbindAddress') : t('openMailbox')"
            @update:show="value => { if (!value) confirmAction = null }">
            <template v-if="confirmAction">
                <p>{{ confirmAction.row.name }}</p>
                <p v-if="confirmAction.unbind">{{ t(openSettings.addressPasswordLoginOnly ? 'unbindPasswordTip' : 'unbindAddressTip') }}</p>
            </template>
            <template #action>
                <n-button data-testid="cancel-address-action" @click="confirmAction = null">{{ cancelLabel }}</n-button>
                <n-button data-testid="confirm-address-action" :disabled="loading" @click="confirmAddress"
                    :class="{ 'mail-primary': !confirmAction?.unbind }" :type="confirmAction?.unbind ? 'error' : 'primary'">
                    {{ confirmAction?.unbind ? t('unbindAddress') : t('openMailbox') }}
                </n-button>
            </template>
        </n-modal>
        <AddressCredentialModal v-model:show="showAddressCredential" :address="credentialAddress"
            :jwt="currentAddressCredential" />
        <n-modal v-model:show="showTranferAddress" preset="dialog" :title="t('transferAddress')">
            <span>
                <p>{{ t("transferAddressTip") }}</p>
                <p>{{ t('transferAddress') + ": " + currentAddress }}</p>
                <n-input data-testid="user-address-management-target-user-email" v-model:value="targetUserEmail" :placeholder="t('targetUserEmail')" />
            </span>
            <template #action>
                <n-button data-testid="user-address-management-transfer-address" :loading="loading" @click="transferAddress" size="small" tertiary type="error">
                    {{ t('transferAddress') }}
                </n-button>
            </template>
        </n-modal>
        <n-tabs v-visible-tab type="segment">
            <n-tab-pane name="address" :tab="t('address')">
                <n-input-group style="margin-top: 10px;">
                    <n-input v-model:value="addressQuery" data-testid="user-address-search" clearable :placeholder="t('addressQueryTip')"
                        @keydown.enter="searchData" />
                    <n-button data-testid="user-address-management-search-data" @click="searchData" type="primary" tertiary>
                        {{ t('query') }}
                    </n-button>
                </n-input-group>
                <div ref="tableRegion" class="address-results">
                    <MailPagination v-model:page="page" v-model:page-size="pageSize" :item-count="count"
                        :page-sizes="[20, 50, 100]">
                        <template #prefix="{ itemCount }">
                            {{ t('itemCount') }}: {{ itemCount }}
                        </template>
                    </MailPagination>
                    <n-data-table class="mail-table" :class="{ 'mail-table--compact': narrowTable }" :scroll-x="data.length ? tableWidth : undefined" :scrollbar-props="{ trigger: 'none' }"
                        :columns="columns" :data="data" :bordered="false" embedded />
                </div>
            </n-tab-pane>
            <n-tab-pane name="create_or_bind" :tab="t('create_or_bind')">
                <Login />
            </n-tab-pane>
        </n-tabs>
    </div>
</template>
