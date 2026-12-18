<script setup>
import { usePagedQuery } from '@/design/paged-query'
import { useContentWidth } from '@/design/content-width'
import RowActions from '@/design/RowActions.vue'
import MailPagination from '@/design/MailPagination.vue'
import { ref, h, onMounted, watch, computed } from 'vue';
import { NBadge, NButton, useMessage } from 'naive-ui'
import { useScopedI18n } from '@/i18n/app'

import { useGlobalState } from '../../store'
import { api } from '../../api'
import { hashPassword, utcToLocalDate } from '../../utils'
import { renderAddressExpiryCell, useNowMs } from '../../utils/address-expiry-cell'
import AddressCredentialModal from '../../components/AddressCredentialModal.vue'

const {
    loading, beginRequest, adminTab, adminMailView, openSettings,
    adminMailTabAddress, adminSendBoxTabAddress,
    useUTCDate
} = useGlobalState()
const message = useMessage()

const { t } = useScopedI18n('views.admin.Account')
const nowMs = useNowMs()

const showEmailCredential = ref(false)
const curEmailCredential = ref("")
const curEmailAddress = ref("")
const curDeleteAddressId = ref(0);
const curClearInboxAddressId = ref(0);
const curClearSentItemsAddressId = ref(0);
const showResetPassword = ref(false);
const curResetPasswordAddressId = ref(0);
const newPassword = ref('');

// Multi-action mode state
const checkedRowKeys = ref([]);
const showMultiActionModal = ref(false);
const multiActionProgress = ref({ percentage: 0, tip: '0/0' });
const multiActionTitle = ref('');

const selectedCount = computed(() => checkedRowKeys.value.length);
const showMultiActionBar = computed(() => checkedRowKeys.value.length > 0);

const addressQuery = ref("")
const sortBy = ref("")
const sortOrder = ref("")

const showDeleteAccount = ref(false)
const showClearInbox = ref(false)
const showClearSentItems = ref(false)

const showCredential = async (row) => {
    try {
        curEmailAddress.value = row.name
        curEmailCredential.value = await api.adminShowAddressCredential(row.id)
        showEmailCredential.value = true
    } catch (error) {
        message.error(error.message || "error");
        showEmailCredential.value = false
        curEmailCredential.value = ""
        curEmailAddress.value = ""
    }
}

const deleteEmail = async () => {
    try {
        await api.adminDeleteAddress(curDeleteAddressId.value)
        message.success(t("success"));
        await fetchData()
    } catch (error) {
        message.error(error.message || "error");
    } finally {
        showDeleteAccount.value = false
    }
}

const clearInbox = async () => {
    try {
        await api.fetch(`/admin/clear_inbox/${curClearInboxAddressId.value}`, {
            method: 'DELETE'
        });
        message.success(t("success"));
        await fetchData()
    } catch (error) {
        message.error(error.message || "error");
    } finally {
        showClearInbox.value = false
    }
}

const clearSentItems = async () => {
    try {
        await api.fetch(`/admin/clear_sent_items/${curClearSentItemsAddressId.value}`, {
            method: 'DELETE'
        });
        message.success(t("success"));
        await fetchData()
    } catch (error) {
        message.error(error.message || "error");
    } finally {
        showClearSentItems.value = false
    }
}

const resetPassword = async () => {
    const normalizedPassword = newPassword.value.trim()
    if (!normalizedPassword) {
        message.error(t("newPassword"));
        return;
    }
    try {
        await api.fetch(`/admin/address/${curResetPasswordAddressId.value}/reset_password`, {
            method: 'POST',
            body: JSON.stringify({
                password: await hashPassword(normalizedPassword)
            })
        });
        message.success(t("passwordResetSuccess"));
        newPassword.value = '';
        showResetPassword.value = false;
    } catch (error) {
        message.error(error.message || "error");
    }
}

// Multi-action mode functions
const multiActionSelectAll = () => {
    checkedRowKeys.value = data.value.map(item => item.id);
}

const multiActionUnselectAll = () => {
    checkedRowKeys.value = [];
}

// 通用批量操作函数
const executeBatchOperation = async ({
    shouldSkip = () => false,
    apiCall,
    title,
    operationName = 'operation'
}) => {
    if (loading.value) return
    const finish = beginRequest()
    try {
        const selectedAddresses = data.value.filter((item) =>
            checkedRowKeys.value.includes(item.id)
        );

        if (selectedAddresses.length === 0) {
            message.error(t('pleaseSelectAddress'));
            return;
        }

        const failedIds = [];
        const totalCount = selectedAddresses.length;

        multiActionProgress.value = {
            percentage: 0,
            tip: `0/${totalCount}`
        };
        multiActionTitle.value = title;
        showMultiActionModal.value = true;

        for (const [index, address] of selectedAddresses.entries()) {
            try {
                if (!shouldSkip(address)) {
                    await apiCall(address.id);
                }
            } catch (error) {
                console.error(`${operationName} failed for address ${address.id}:`, error);
                failedIds.push(address.id);
            }
            multiActionProgress.value = {
                percentage: Math.floor((index + 1) / totalCount * 100),
                tip: `${index + 1}/${totalCount}`
            };
        }

        await fetchData();
        checkedRowKeys.value = failedIds.filter(id => data.value.some(row => row.id === id))
        if (failedIds.length) {
            multiActionTitle.value = t('batchFailed', { count: failedIds.length, total: totalCount })
            message.error(multiActionTitle.value)
        } else {
            message.success(t('success'))
        }
    } catch (error) {
        message.error(error.message || "error");
    } finally {
        finish()
    }
}

const multiActionDeleteAccounts = async () => {
    await executeBatchOperation({
        apiCall: (id) => api.adminDeleteAddress(id),
        title: t('multiDelete'),
        operationName: 'Delete'
    });
}

const multiActionClearInbox = async () => {
    await executeBatchOperation({
        shouldSkip: (address) => address.mail_count <= 0,
        apiCall: (id) => api.fetch(`/admin/clear_inbox/${id}`, {
            method: 'DELETE'
        }),
        title: t('multiClearInbox'),
        operationName: 'ClearInbox'
    });
}

const multiActionClearSentItems = async () => {
    await executeBatchOperation({
        shouldSkip: (address) => address.send_count <= 0,
        apiCall: (id) => api.fetch(`/admin/clear_sent_items/${id}`, {
            method: 'DELETE'
        }),
        title: t('multiClearSentItems'),
        operationName: 'ClearSentItems'
    });
}

const { data, count, page, pageSize, fetchData, search } = usePagedQuery(
    params => api.fetch(`/admin/address?${params}`),
    error => message.error(error.message || 'error'),
)

watch(data, () => { checkedRowKeys.value = [] })
const searchData = () => {
    addressQuery.value = addressQuery.value.trim()
    search({ query: addressQuery.value, sort_by: sortBy.value, sort_order: sortOrder.value })
}

const handleSorterChange = (sorter) => {
    sortBy.value = sorter?.columnKey || ""
    sortOrder.value = sorter?.order || ""
    searchData()
}

const tableRegion = ref(null)
const resultsWidth = useContentWidth(tableRegion)
const narrowTable = computed(() => resultsWidth.value > 0 && resultsWidth.value < 640)
const actionWidth = computed(() => narrowTable.value ? 64 : 100)
const columns = computed(() => [
    {
        type: 'selection', width: 44
    },
    {
        title: "ID",
        key: "id", width: 76,
        sorter: true,
        sortOrder: sortBy.value === 'id' ? sortOrder.value : false
    },
    {
        title: t('emailAddress'),
        key: "name", width: narrowTable.value ? Math.max(104, resultsWidth.value - actionWidth.value - 120) : 242,
        sorter: true,
        sortOrder: sortBy.value === 'name' ? sortOrder.value : false
    },
    {
        title: t('created_at'),
        key: "created_at", width: 174,
        sorter: true,
        sortOrder: sortBy.value === 'created_at' ? sortOrder.value : false,
        render(row) {
            return utcToLocalDate(row.created_at, useUTCDate.value);
        }
    },
    {
        title: t('updated_at'),
        key: "updated_at", width: 174,
        sorter: true,
        sortOrder: sortBy.value === 'updated_at' ? sortOrder.value : false,
        render(row) {
            return utcToLocalDate(row.updated_at, useUTCDate.value);
        }
    },
    ...(openSettings.value.enableAddressExpiry ? [{
        title: t('expires_at'),
        key: "expires_at", width: 168,
        render(row) {
            return renderAddressExpiryCell(row.expires_at, useUTCDate.value, t, nowMs.value);
        }
    }] : []),
    {
        title: t('source_meta'),
        key: "source_meta", width: 144,
        sorter: true,
        sortOrder: sortBy.value === 'source_meta' ? sortOrder.value : false,
        render(row) {
            const val = row.source_meta;
            if (!val) return '';
            const ipv4Regex = /^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$/;
            const ipv6Regex = /^[0-9a-fA-F:]+$/;
            if (ipv4Regex.test(val) || (val.includes(':') && ipv6Regex.test(val) && !val.startsWith('tg:'))) {
                return h('a', {
                    href: `https://ip.im/${val}`,
                    target: '_blank',
                    rel: 'noopener noreferrer'
                }, val);
            }
            return val;
        }
    },
    {
        title: t('mail_count'),
        key: "mail_count", width: 136,
        sorter: true,
        sortOrder: sortBy.value === 'mail_count' ? sortOrder.value : false,
        render(row) {
            return h(NButton,
                {'data-testid': 'account-row-button-1',
                    text: true,
                    onClick: () => {
                        if (row.mail_count > 0) {
                            adminMailTabAddress.value = row.name;
                            adminMailView.value = 'mails';
                            adminTab.value = 'mails';
                        }
                    }
                },
                {
                    icon: () => h(NBadge, {
                        value: row.mail_count,
                        'show-zero': true,
                        max: 99,
                        type: "success"
                    }),
                    default: () => row.mail_count > 0 ? t('viewMails') : ""
                }
            )
        }
    },
    {
        title: t('send_count'),
        key: "send_count", width: 142,
        sorter: true,
        sortOrder: sortBy.value === 'send_count' ? sortOrder.value : false,
        render(row) {
            return h(NButton,
                {'data-testid': 'account-row-button-2',
                    text: true,
                    onClick: () => {
                        if (row.send_count > 0) {
                            adminSendBoxTabAddress.value = row.name;
                            adminMailView.value = 'sendBox';
                            adminTab.value = 'mails';
                        }
                    }
                },
                {
                    icon: () => h(NBadge, {
                        value: row.send_count,
                        'show-zero': true,
                        max: 99,
                        type: "success"
                    }),
                    default: () => row.send_count > 0 ? t('viewSendBox') : ""
                }
            )
        }
    },
    {
        title: t('actions'),
        key: 'actions', width: actionWidth.value, fixed: 'right',
        render(row) {
            return h(RowActions, {
                'data-row-id': row.id,
                label: t('actions'),
                actions: [
                    {
                        key: 'showCredential', label: t('showCredential'),
                        run: () => showCredential(row)
                    },
                    {
                        key: 'viewMails', label: t('viewMails'),
                        show: row.mail_count > 0,
                        run: () => {
                            adminMailTabAddress.value = row.name;
                            adminMailView.value = 'mails';
                            adminTab.value = 'mails';
                        }
                    },
                    {
                        key: 'viewSendBox', label: t('viewSendBox'),
                        show: row.send_count > 0,
                        run: () => {
                            adminSendBoxTabAddress.value = row.name;
                            adminMailView.value = 'sendBox';
                            adminTab.value = 'mails';
                        }
                    },
                    {
                        key: 'clearInbox', label: t('clearInbox'),
                        show: row.mail_count > 0, danger: true,
                        run: () => {
                            curClearInboxAddressId.value = row.id;
                            showClearInbox.value = true;
                        }
                    },
                    {
                        key: 'clearSentItems', label: t('clearSentItems'),
                        show: row.send_count > 0, danger: true,
                        run: () => {
                            curClearSentItemsAddressId.value = row.id;
                            showClearSentItems.value = true;
                        }
                    },
                    {
                        key: 'resetPassword', label: t('resetPassword'),
                        show: openSettings.value?.enableAddressPassword,
                        run: () => {
                            curResetPasswordAddressId.value = row.id;
                            showResetPassword.value = true;
                        }
                    },
                    {
                        key: 'delete', label: t('delete'), danger: true,
                        run: () => {
                            curDeleteAddressId.value = row.id;
                            showDeleteAccount.value = true;
                        }
                    },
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
    <div style="margin-top: 10px;">
        <AddressCredentialModal v-model:show="showEmailCredential" :address="curEmailAddress"
            :jwt="curEmailCredential" />
        <n-modal v-model:show="showDeleteAccount" preset="dialog" :title="t('deleteMailbox')">
            <p>{{ t('deleteTip') }}</p>
            <template #action>
                <n-button data-testid="admin-account-delete-email" :loading="loading" @click="deleteEmail" size="small" tertiary type="error">
                    {{ t('deleteMailbox') }}
                </n-button>
            </template>
        </n-modal>
        <n-modal v-model:show="showClearInbox" preset="dialog" :title="t('clearInbox')">
            <p>{{ t('clearInboxTip') }}</p>
            <template #action>
                <n-button data-testid="admin-account-clear-inbox" :loading="loading" @click="clearInbox" size="small" tertiary type="error">
                    {{ t('clearInbox') }}
                </n-button>
            </template>
        </n-modal>
        <n-modal v-model:show="showClearSentItems" preset="dialog" :title="t('clearSentItems')">
            <p>{{ t('clearSentItemsTip') }}</p>
            <template #action>
                <n-button data-testid="admin-account-clear-sent-items" :loading="loading" @click="clearSentItems" size="small" tertiary type="error">
                    {{ t('clearSentItems') }}
                </n-button>
            </template>
        </n-modal>

        <n-modal v-model:show="showResetPassword" preset="dialog" :title="t('resetPassword')">
            <n-form-item :label="t('newPassword')">
                <n-input data-testid="admin-account-new-password" v-model:value="newPassword" type="password" placeholder="" show-password-on="click"
                    @keyup.enter="resetPassword" />
            </n-form-item>
            <template #action>
                <n-button data-testid="admin-account-reset-password" :loading="loading" @click="resetPassword" size="small" tertiary type="info">
                    {{ t('resetPassword') }}
                </n-button>
            </template>
        </n-modal>
        <n-input-group style="margin-bottom: 10px;">
            <n-input data-testid="admin-account-address-query" v-model:value="addressQuery" clearable :placeholder="t('addressQueryTip')"
                @keydown.enter="searchData" />
            <n-button data-testid="admin-account-search-data" @click="searchData" type="primary" tertiary>
                {{ t('query') }}
            </n-button>
        </n-input-group>

        <n-space v-if="showMultiActionBar" style="margin-bottom: 10px;">
            <n-button data-testid="admin-account-multi-action-select-all" @click="multiActionSelectAll" tertiary>
                {{ t('selectAll') }}
            </n-button>
            <n-button data-testid="admin-account-multi-action-unselect-all" @click="multiActionUnselectAll" tertiary>
                {{ t('unselectAll') }}
            </n-button>
            <n-popconfirm @positive-click="multiActionDeleteAccounts">
                <template #trigger>
                    <n-button data-testid="admin-account-n-button" tertiary type="error">{{ t('multiDelete') }}</n-button>
                </template>
                {{ t('multiDeleteTip') }}
            </n-popconfirm>
            <n-popconfirm @positive-click="multiActionClearInbox">
                <template #trigger>
                    <n-button data-testid="admin-account-n-button-2" tertiary type="warning">{{ t('multiClearInbox') }}</n-button>
                </template>
                {{ t('multiClearInboxTip') }}
            </n-popconfirm>
            <n-popconfirm @positive-click="multiActionClearSentItems">
                <template #trigger>
                    <n-button data-testid="admin-account-n-button-3" tertiary type="warning">{{ t('multiClearSentItems') }}</n-button>
                </template>
                {{ t('multiClearSentItemsTip') }}
            </n-popconfirm>
            <n-tag type="info">
                {{ t('selectedItems') }}: {{ selectedCount }}
            </n-tag>
        </n-space>
        <div ref="tableRegion" class="mail-results">
            <MailPagination v-model:page="page" v-model:page-size="pageSize" :item-count="count"
                :page-sizes="[20, 50, 100]">
                <template #prefix="{ itemCount }">
                    {{ t('itemCount') }}: {{ itemCount }}
                </template>
            </MailPagination>
            <n-data-table class="mail-table" :class="{ 'mail-table--compact': narrowTable }" :scroll-x="data.length ? tableWidth : undefined" :scrollbar-props="{ trigger: 'none' }"
                v-model:checked-row-keys="checkedRowKeys" :columns="columns" :data="data" :bordered="false"
                :row-key="row => row.id" remote @update:sorter="handleSorterChange" embedded />
        </div>

        <!-- Multi-action progress modal -->
        <n-modal v-model:show="showMultiActionModal" preset="dialog" :title="multiActionTitle" negative-text="OK">
            <n-space justify="center">
                <n-progress type="circle" status="info" :percentage="multiActionProgress.percentage">
                    <span style="text-align: center">
                        {{ multiActionProgress.tip }}
                    </span>
                </n-progress>
            </n-space>
        </n-modal>

    </div>
</template>
