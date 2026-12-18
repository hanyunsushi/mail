<script setup>
import SfIcon from '@/design/components/SfIcon.vue'
import { computed, ref, onMounted } from 'vue';
import { getNaiveLocaleConfig } from '@/i18n/naive-locale'
import { useScopedI18n } from '@/i18n/app'

import { useGlobalState } from '../../store'
import { api } from '../../api'

const { loading, openSettings } = useGlobalState()
const message = useMessage()
const cleanupModel = ref({
    enableMailsAutoCleanup: false,
    cleanMailsDays: 30,
    enableUnknowMailsAutoCleanup: false,
    cleanUnknowMailsDays: 30,
    enableSendBoxAutoCleanup: false,
    cleanSendBoxDays: 30,
    enableAddressAutoCleanup: false,
    cleanAddressDays: 30,
    enableInactiveAddressAutoCleanup: false,
    cleanInactiveAddressDays: 30,
    enableUnboundAddressAutoCleanup: false,
    cleanUnboundAddressDays: 30,
    enableEmptyAddressAutoCleanup: false,
    cleanEmptyAddressDays: 30,
    customSqlCleanupList: []
})

const { t, locale } = useScopedI18n('views.admin.Maintenance')
const cancel = computed(() => getNaiveLocaleConfig(locale.value).locale.Popconfirm.negativeText)
const pendingCleanup = ref(null)
const validDays = days => Number.isSafeInteger(days) && days >= 0
function requestCleanup(cleanType, cleanDays, label) {
    if (loading.value || !validDays(cleanDays)) return
    pendingCleanup.value = { cleanType, cleanDays, label }
}
const cleanupDescription = computed(() => {
    if (!pendingCleanup.value) return ''
    const { cleanDays, label } = pendingCleanup.value
    return t(label).replace(/\bn\b/i, String(cleanDays))
})

const cleanup = async () => {
    if (loading.value || !pendingCleanup.value) return
    const { cleanType, cleanDays } = pendingCleanup.value
    try {
        await api.fetch('/admin/cleanup', {
            method: 'POST',
            body: JSON.stringify({ cleanType, cleanDays })
        });
        pendingCleanup.value = null
        message.success(t('cleanupSuccess'));
    } catch (error) {
        message.error(error.message || "error");
    }
}

const addCustomSql = () => {
    if (!cleanupModel.value.customSqlCleanupList) {
        cleanupModel.value.customSqlCleanupList = [];
    }
    cleanupModel.value.customSqlCleanupList.push({
        id: Date.now().toString(),
        name: '',
        sql: '',
        enabled: false
    });
}

const removeCustomSql = (index) => {
    cleanupModel.value.customSqlCleanupList.splice(index, 1);
}

const fetchData = async () => {
    try {
        const res = await api.fetch('/admin/auto_cleanup');
        if (res) Object.assign(cleanupModel.value, res);
        if (!cleanupModel.value.customSqlCleanupList) {
            cleanupModel.value.customSqlCleanupList = [];
        }
    } catch (error) {
        message.error(error.message || "error");
    }
}

const save = async () => {
    try {
        await api.fetch('/admin/auto_cleanup', {
            method: 'POST',
            body: JSON.stringify(cleanupModel.value)
        });
        message.success(t('saveSuccess'));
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
        <n-modal :show="!!pendingCleanup" preset="dialog" type="warning" :title="t('cleanupNow')"
            :closable="!loading" :mask-closable="!loading" :close-on-esc="!loading"
            @update:show="value => { if (!value) pendingCleanup = null }">
            <p>{{ cleanupDescription }}</p>
            <p v-if="pendingCleanup?.cleanDays === 0 && pendingCleanup.cleanType !== 'expiredAddress'">{{ t('zeroDaysWarning') }}</p>
            <template #action>
                <n-button data-testid="cancel-cleanup" :disabled="loading" @click="pendingCleanup = null">{{ cancel }}</n-button>
                <n-button data-testid="confirm-cleanup" type="error" :loading="loading" @click="cleanup">{{ t('cleanupNow') }}</n-button>
            </template>
        </n-modal>
        <n-card :bordered="false" embedded>
            <n-alert :show-icon="false" :bordered="false" type="warning">
                <span>{{ t('cronTip') }}</span>
            </n-alert>
            <n-flex justify="end">
                <n-button data-testid="admin-maintenance-save" class="mail-primary" @click="save" type="primary" :loading="loading">
                    {{ t('save') }}
                </n-button>
            </n-flex>
            <n-tabs v-visible-tab type="segment" style="margin-top: 16px;">
                <n-tab-pane name="basic" :tab="t('basicCleanup')">
                    <n-form class="cleanup-form" :model="cleanupModel">
                        <n-form-item-row :label="t('mailBoxLabel')">
                            <n-checkbox data-testid="admin-maintenance-cleanup-model-enable-mails-auto-cleanup" v-model:checked="cleanupModel.enableMailsAutoCleanup">
                                {{ t('autoCleanup') }}
                            </n-checkbox>
                            <n-input-number data-testid="admin-maintenance-cleanup-model-clean-mails-days" v-model:value="cleanupModel.cleanMailsDays" :min="0" :precision="0" :placeholder="t('tip')" />
                            <n-button data-testid="admin-maintenance-cleanup" :disabled="loading || !validDays(cleanupModel.cleanMailsDays)" type="error" @click="requestCleanup('mails', cleanupModel.cleanMailsDays, 'mailBoxLabel')">
                                <template #icon>
                                    <n-icon><SfIcon name="cleanup" /></n-icon>
                                </template>
                                {{ t('cleanupNow') }}
                            </n-button>
                        </n-form-item-row>
                        <n-form-item-row :label="t('mailUnknowLabel')">
                            <n-checkbox data-testid="admin-maintenance-cleanup-model-enable-unknow-mails-auto-cleanup" v-model:checked="cleanupModel.enableUnknowMailsAutoCleanup">
                                {{ t('autoCleanup') }}
                            </n-checkbox>
                            <n-input-number data-testid="admin-maintenance-cleanup-model-clean-unknow-mails-days" v-model:value="cleanupModel.cleanUnknowMailsDays" :min="0" :precision="0" :placeholder="t('tip')" />
                            <n-button data-testid="admin-maintenance-cleanup-2" :disabled="loading || !validDays(cleanupModel.cleanUnknowMailsDays)" type="error" @click="requestCleanup('mails_unknow', cleanupModel.cleanUnknowMailsDays, 'mailUnknowLabel')">
                                <template #icon>
                                    <n-icon><SfIcon name="cleanup" /></n-icon>
                                </template>
                                {{ t('cleanupNow') }}
                            </n-button>
                        </n-form-item-row>
                        <n-form-item-row :label="t('sendBoxLabel')">
                            <n-checkbox data-testid="admin-maintenance-cleanup-model-enable-send-box-auto-cleanup" v-model:checked="cleanupModel.enableSendBoxAutoCleanup">
                                {{ t('autoCleanup') }}
                            </n-checkbox>
                            <n-input-number data-testid="admin-maintenance-cleanup-model-clean-send-box-days" v-model:value="cleanupModel.cleanSendBoxDays" :min="0" :precision="0" :placeholder="t('tip')" />
                            <n-button data-testid="admin-maintenance-cleanup-3" :disabled="loading || !validDays(cleanupModel.cleanSendBoxDays)" type="error" @click="requestCleanup('sendbox', cleanupModel.cleanSendBoxDays, 'sendBoxLabel')">
                                <template #icon>
                                    <n-icon><SfIcon name="cleanup" /></n-icon>
                                </template>
                                {{ t('cleanupNow') }}
                            </n-button>
                        </n-form-item-row>
                        <n-form-item-row :label="t('addressCreateLabel')">
                            <n-checkbox data-testid="admin-maintenance-cleanup-model-enable-address-auto-cleanup" v-model:checked="cleanupModel.enableAddressAutoCleanup">
                                {{ t('autoCleanup') }}
                            </n-checkbox>
                            <n-input-number data-testid="admin-maintenance-cleanup-model-clean-address-days" v-model:value="cleanupModel.cleanAddressDays" :min="0" :precision="0" :placeholder="t('tip')" />
                            <n-button data-testid="admin-maintenance-cleanup-4" :disabled="loading || !validDays(cleanupModel.cleanAddressDays)" type="error" @click="requestCleanup('addressCreated', cleanupModel.cleanAddressDays, 'addressCreateLabel')">
                                <template #icon>
                                    <n-icon><SfIcon name="cleanup" /></n-icon>
                                </template>
                                {{ t('cleanupNow') }}
                            </n-button>
                        </n-form-item-row>
                        <n-form-item-row :label="t('inactiveAddressLabel')">
                            <n-checkbox data-testid="admin-maintenance-cleanup-model-enable-inactive-address-auto-cleanup" v-model:checked="cleanupModel.enableInactiveAddressAutoCleanup">
                                {{ t('autoCleanup') }}
                            </n-checkbox>
                            <n-input-number data-testid="admin-maintenance-cleanup-model-clean-inactive-address-days" v-model:value="cleanupModel.cleanInactiveAddressDays" :min="0" :precision="0" :placeholder="t('tip')" />
                            <n-button data-testid="admin-maintenance-cleanup-5" :disabled="loading || !validDays(cleanupModel.cleanInactiveAddressDays)" type="error" @click="requestCleanup('inactiveAddress', cleanupModel.cleanInactiveAddressDays, 'inactiveAddressLabel')">
                                <template #icon>
                                    <n-icon><SfIcon name="cleanup" /></n-icon>
                                </template>
                                {{ t('cleanupNow') }}
                            </n-button>
                        </n-form-item-row>
                        <n-form-item-row :label="t('unboundAddressLabel')">
                            <n-checkbox data-testid="admin-maintenance-cleanup-model-enable-unbound-address-auto-cleanup" v-model:checked="cleanupModel.enableUnboundAddressAutoCleanup">
                                {{ t('autoCleanup') }}
                            </n-checkbox>
                            <n-input-number data-testid="admin-maintenance-cleanup-model-clean-unbound-address-days" v-model:value="cleanupModel.cleanUnboundAddressDays" :min="0" :precision="0" :placeholder="t('tip')" />
                            <n-button data-testid="admin-maintenance-cleanup-6" :disabled="loading || !validDays(cleanupModel.cleanUnboundAddressDays)" type="error" @click="requestCleanup('unboundAddress', cleanupModel.cleanUnboundAddressDays, 'unboundAddressLabel')">
                                <template #icon>
                                    <n-icon><SfIcon name="cleanup" /></n-icon>
                                </template>
                                {{ t('cleanupNow') }}
                            </n-button>
                        </n-form-item-row>
                        <n-form-item-row :label="t('emptyAddressLabel')">
                            <n-checkbox data-testid="admin-maintenance-cleanup-model-enable-empty-address-auto-cleanup" v-model:checked="cleanupModel.enableEmptyAddressAutoCleanup">
                                {{ t('autoCleanup') }}
                            </n-checkbox>
                            <n-input-number data-testid="admin-maintenance-cleanup-model-clean-empty-address-days" v-model:value="cleanupModel.cleanEmptyAddressDays" :min="0" :precision="0" :placeholder="t('tip')" />
                            <n-button data-testid="admin-maintenance-cleanup-7" :disabled="loading || !validDays(cleanupModel.cleanEmptyAddressDays)" type="error" @click="requestCleanup('emptyAddress', cleanupModel.cleanEmptyAddressDays, 'emptyAddressLabel')">
                                <template #icon>
                                    <n-icon><SfIcon name="cleanup" /></n-icon>
                                </template>
                                {{ t('cleanupNow') }}
                            </n-button>
                        </n-form-item-row>
                        <n-form-item-row v-if="openSettings.enableAddressExpiry" :label="t('expiredAddressLabel')">
                            <n-button data-testid="admin-maintenance-cleanup-8" :disabled="loading" type="error" @click="requestCleanup('expiredAddress', 0, 'expiredAddressLabel')">
                                <template #icon>
                                    <n-icon><SfIcon name="cleanup" /></n-icon>
                                </template>
                                {{ t('cleanupNow') }}
                            </n-button>
                        </n-form-item-row>
                    </n-form>
                </n-tab-pane>
                <n-tab-pane name="custom_sql" :tab="t('customSqlCleanup')">
                    <n-alert :show-icon="false" :bordered="false" type="info" style="margin-bottom: 16px;">
                        <span>{{ t('customSqlTip') }}</span>
                    </n-alert>
                    <n-space vertical>
                        <n-card v-for="(item, index) in cleanupModel.customSqlCleanupList" :key="item.id" size="small">
                            <n-space vertical>
                                <n-space align="center">
                                    <n-checkbox data-testid="admin-maintenance-item-enabled" v-model:checked="item.enabled">
                                        {{ t('autoCleanup') }}
                                    </n-checkbox>
                                    <n-input data-testid="admin-maintenance-item-name" v-model:value="item.name" :placeholder="t('sqlNamePlaceholder')" style="width: 200px;" />
                                    <n-button data-testid="admin-maintenance-remove-custom-sql" @click="removeCustomSql(index)" type="error" quaternary>
                                        <template #icon>
                                            <n-icon><SfIcon name="delete" /></n-icon>
                                        </template>
                                        {{ t('deleteCustomSql') }}
                                    </n-button>
                                </n-space>
                                <n-input data-testid="admin-maintenance-item-sql"
                                    v-model:value="item.sql"
                                    type="textarea"
                                    :placeholder="t('sqlPlaceholder')"
                                    :autosize="{ minRows: 2 }"
                                    class="sql-input"
                                />
                            </n-space>
                        </n-card>
                        <n-button data-testid="admin-maintenance-add-custom-sql" @click="addCustomSql">
                            <template #icon>
                                <n-icon><SfIcon name="add" /></n-icon>
                            </template>
                            {{ t('addCustomSql') }}
                        </n-button>
                    </n-space>
                </n-tab-pane>
            </n-tabs>
        </n-card>
    </div>
</template>

<style scoped>
.n-card {
    max-width: 800px;
}

.center {
    display: flex;
    text-align: center;
    place-items: center;
    justify-content: center;
}

.n-alert {
    margin-bottom: 20px;
}

.sql-input {
    text-align: left;
}
/* 表单。窄容器中复选框单列显示，数字输入和手动清理保持各自的命中范围。 */
.cleanup-form { container:cleanup / inline-size; text-align:start; }
.cleanup-form :deep(.n-form-item-blank) { display:flex; flex-wrap:wrap; align-items:center; gap:8px 12px; }
.cleanup-form .n-input-number { flex:1 1 144px; min-width:0; }
.cleanup-form .n-button { margin-inline-start:auto; }
@container cleanup (max-width:480px) {
  .cleanup-form .n-checkbox { flex-basis:100%; }
}
</style>
