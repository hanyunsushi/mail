<script setup>
import RowActions from '@/design/RowActions.vue'
import { getNaiveLocaleConfig } from '@/i18n/naive-locale'
import { useContentWidth } from '@/design/content-width'
import { usePagedQuery } from '@/design/paged-query'
import MailPagination from '@/design/MailPagination.vue'
import { computed, ref, h, onMounted } from 'vue';
import { useScopedI18n } from '@/i18n/app'

import { useGlobalState } from '../../store'
import { api } from '../../api'
import { utcToLocalDate } from '../../utils';

const { loading, useUTCDate } = useGlobalState()
const message = useMessage()

const { t, locale } = useScopedI18n('views.admin.SenderAccess')

const curRow = ref({})
const showModal = ref(false)
const senderBalance = ref(0)
const senderEnabled = ref(false)

const addressQuery = ref('')

const updateData = async () => {
  try {
    await api.fetch(`/admin/address_sender`, {
      method: 'POST',
      body: JSON.stringify({
        address: curRow.value.address,
        address_id: curRow.value.id,
        balance: senderBalance.value,
        enabled: senderEnabled.value ? 1 : 0
      })
    });
    showModal.value = false;
    message.success(t("success"));
    await fetchData()
  } catch (error) {
    message.error(error.message || "error");
  }
}

const { data, count, page, pageSize, fetchData, search } = usePagedQuery(
  params => api.fetch(`/admin/address_sender?${params}`),
  error => message.error(error.message || 'error'),
)
const searchData = () => {
  addressQuery.value = addressQuery.value.trim()
  search({ address: addressQuery.value })
}

const tableRegion = ref(null)
const width = useContentWidth(tableRegion)
const narrow = computed(() => width.value > 0 && width.value < 640)
const actionWidth = computed(() => narrow.value ? 64 : 100)
const removing = ref(null)
const cancel = computed(() => getNaiveLocaleConfig(locale.value).locale.Popconfirm.negativeText)

function edit(row) {
  curRow.value = row
  senderEnabled.value = !!row.enabled
  senderBalance.value = row.balance
  showModal.value = true
}
async function remove() {
  if (!removing.value || loading.value) return
  try {
    await api.fetch(`/admin/address_sender/${removing.value.id}`, { method: 'DELETE' })
    removing.value = null
    await fetchData()
  } catch (error) {
    message.error(error.message || 'error')
  }
}

const columns = computed(() => [
  {
    title: "ID",
    key: "id", width: 76
  },
  {
    title: t('address'),
    key: "address", width: narrow.value ? Math.max(140, width.value - 76 - actionWidth.value) : 250
  },
  {
    title: t('created_at'),
    key: "created_at", width: 180,
    render(row) {
      return utcToLocalDate(row.created_at, useUTCDate.value);
    }
  },
  {
    title: t('balance'),
    key: "balance", width: 112
  },
  {
    title: t('is_enabled'),
    key: "enabled", width: 110,
    render(row) {
      return h('div', [
        h('span', row.enabled ? t('enable') : t('disable'))
      ])
    }
  },
  {
    title: t('action'),
    key: 'actions', width: actionWidth.value, fixed: 'right',
    render(row) {
      return h(RowActions, {
        'data-row-id': row.id,
        label: t('action'),
        actions: [
          { key: 'modify', label: t('modify'), run: () => edit(row) },
          { key: 'delete', label: t('delete'), danger: true, run: () => { removing.value = row } },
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
  <div ref="tableRegion">
    <n-modal :show="!!removing" preset="dialog" :title="t('deleteTip')" @update:show="value => { if (!value) removing = null }">
      <p>{{ removing?.address }}</p>
      <template #action>
        <n-button data-testid="sender-access-cancel-delete" :disabled="loading" @click="removing = null">{{ cancel }}</n-button>
        <n-button data-testid="sender-access-row-button-2" type="error" :loading="loading" @click="remove">{{ t('delete') }}</n-button>
      </template>
    </n-modal>
    <n-modal v-model:show="showModal" preset="dialog" :title="t('modify')">
      <p>{{ curRow.address }}</p>
      <p>{{ t('modalTip') }}</p>
      <n-form-item :show-label="false">
        <n-checkbox data-testid="admin-sender-access-sender-enabled" v-model:checked="senderEnabled">
          {{ t('enable') }}
        </n-checkbox>
      </n-form-item>
      <n-form-item :show-label="false">
        <n-input-number data-testid="admin-sender-access-sender-balance" v-model:value="senderBalance" :min="0" :max="1000" />
      </n-form-item>
      <template #action>
        <n-button data-testid="admin-sender-access-update-data" class="mail-primary" :loading="loading" @click="updateData()" size="small" tertiary type="primary">
          {{ t('ok') }}
        </n-button>
      </template>
    </n-modal>
    <n-input-group>
      <n-input data-testid="admin-sender-access-address-query" v-model:value="addressQuery" clearable @keydown.enter="searchData" />
      <n-button data-testid="admin-sender-access-fetch-data" @click="searchData" type="primary" tertiary>
        {{ t('query') }}
      </n-button>
    </n-input-group>
    <MailPagination v-model:page="page" v-model:page-size="pageSize" :item-count="count" :page-sizes="[20, 50, 100]">
      <template #prefix="{ itemCount }">
        {{ t('itemCount') }}: {{ itemCount }}
      </template>
    </MailPagination>
    <n-data-table class="mail-table" :class="{ 'mail-table--compact': narrow }" :scroll-x="data.length ? tableWidth : undefined" :scrollbar-props="{ trigger: 'none' }"
            :columns="columns" :data="data" :bordered="false" embedded />
  </div>
</template>
