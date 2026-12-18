<script setup>
import { usePagedQuery } from '@/design/paged-query'
import { useContentWidth } from '@/design/content-width'
import RowActions from '@/design/RowActions.vue'
import MailPagination from '@/design/MailPagination.vue'
import MailSelect from '@/design/MailSelect.vue'
import { computed, ref, h, onMounted } from 'vue';
import { useScopedI18n } from '@/i18n/app'
import { NButton, NBadge, NTag } from 'naive-ui';

import { useGlobalState } from '../../store'
import { api } from '../../api'
import { hashPassword, utcToLocalDate } from '../../utils';

import UserAddressManagement from './UserAddressManagement.vue'

const { loading, openSettings, useUTCDate } = useGlobalState()
const message = useMessage()

const { t } = useScopedI18n('views.admin.UserManagement')

const userQuery = ref('')
const showResetPassword = ref(false)
const newResetPassword = ref('')
const showDeleteUser = ref(false)
const curUserId = ref(0)
const showCreateUser = ref(false)
const user = ref({
    email: "",
    password: ""
})
const showChangeRole = ref(false)
const showUserAddressManagement = ref(false)
const userRoles = ref([])
const curUserRole = ref('')
const userRolesOptions = computed(() => {
    return userRoles.value.map(role => {
        return {
            label: role.role,
            value: role.role
        }
    });
})

const fetchUserRoles = async () => {
    try {
        const results = await api.fetch(`/admin/user_roles`);
        userRoles.value = results;
    } catch (error) {
        console.log(error)
        message.error(error.message || "error");
    }
}

const { data, count, page, pageSize, fetchData, search } = usePagedQuery(
    params => api.fetch(`/admin/users?${params}`),
    error => message.error(error.message || 'error'),
)
const searchData = () => {
    userQuery.value = userQuery.value.trim()
    search({ query: userQuery.value })
}

const resetPassword = async () => {
    if (!newResetPassword.value) {
        message.error(t('pleaseInput'));
        return;
    }
    try {
        await api.fetch(`/admin/users/${curUserId.value}/reset_password`, {
            method: "POST",
            body: JSON.stringify({
                password: await hashPassword(newResetPassword.value)
            })
        });
        message.success(t('success'));
        showResetPassword.value = false;
    } catch (error) {
        console.log(error)
        message.error(error.message || "error");
    }
}

const createUser = async () => {
    if (!user.value.email || !user.value.password) {
        message.error(t('pleaseInput'));
        return;
    }
    try {
        await api.fetch(`/admin/users`, {
            method: "POST",
            body: JSON.stringify({
                email: user.value.email,
                password: await hashPassword(user.value.password)
            })
        });
        message.success(t('success'));
        await fetchData();
        showCreateUser.value = false;
    } catch (error) {
        console.log(error)
        message.error(error.message || "error");
    }
}

const deleteUser = async () => {
    try {
        await api.fetch(`/admin/users/${curUserId.value}`, {
            method: "DELETE"
        });
        message.success(t('success'));
        showDeleteUser.value = false;
    } catch (error) {
        console.log(error)
        message.error(error.message || "error");
    }
}

const changeRole = async () => {
    try {
        await api.fetch(`/admin/user_roles`, {
            method: "POST",
            body: JSON.stringify({
                user_id: curUserId.value,
                role_text: curUserRole.value
            })
        });
        message.success(t('success'));
        showChangeRole.value = false;
        await fetchData();
    } catch (error) {
        console.log(error)
        message.error(error.message || "error");
    }
}

const tableRegion = ref(null)
const resultsWidth = useContentWidth(tableRegion)
const narrowTable = computed(() => resultsWidth.value > 0 && resultsWidth.value < 640)
const actionWidth = computed(() => narrowTable.value ? 64 : 100)
const columns = computed(() => [
    {
        title: "ID",
        key: "id", width: 76
    },
    {
        title: t('user_email'),
        key: "user_email", width: narrowTable.value ? Math.max(132, resultsWidth.value - actionWidth.value - 76) : 258
    },
    {
        title: t('role'),
        key: "role_text", width: 140,
        render(row) {
            if (!row.role_text) return null;
            return h(NTag, {
                bordered: false,
                type: "info"
            }, {
                default: () => row.role_text
            })
        }
    },
    {
        title: t('address_count'),
        key: "address_count", width: 180,
        render(row) {
            return h(NButton,
                {'data-testid': 'user-management-row-button-1',
                    text: true,
                    onClick: () => {
                        if (row.address_count <= 0) return;
                        curUserId.value = row.id;
                        showUserAddressManagement.value = true;
                    }
                },
                {
                    icon: () => h(NBadge, {
                        value: row.address_count,
                        'show-zero': true,
                        max: 99,
                        type: "success"
                    }),
                    default: () => row.address_count > 0 ? t('userAddressManagement') : ""
                }
            )
        }
    },
    {
        title: t('created_at'),
        key: "created_at", width: 180,
        render(row) {
            return utcToLocalDate(row.created_at, useUTCDate.value);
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
                        key: 'userAddressManagement', label: t('userAddressManagement'),
                        show: row.address_count > 0,
                        run: () => {
                            curUserId.value = row.id;
                            showUserAddressManagement.value = true;
                        }
                    },
                    {
                        key: 'changeRole', label: t('changeRole'),
                        run: () => {
                            curUserId.value = row.id;
                            curUserRole.value = row.role_text;
                            showChangeRole.value = true;
                        }
                    },
                    {
                        key: 'resetPassword', label: t('resetPassword'),
                        run: () => {
                            curUserId.value = row.id;
                            newResetPassword.value = '';
                            showResetPassword.value = true;
                        }
                    },
                    {
                        key: 'delete', label: t('delete'), danger: true,
                        run: () => {
                            curUserId.value = row.id;
                            user.value.email = '';
                            user.value.password = '';
                            showDeleteUser.value = true;
                        }
                    },
                ],
            })
        }
    }
])
// 展示信息模块。宽度与实际可见列同步，避免可选列挤压地址和操作。
const tableWidth = computed(() => columns.value.reduce((sum, column) => sum + column.width, 0))

const getRolePrefix = (role) => {
    const res = userRoles.value.find(r => r.role === role)?.prefix;
    if (res === undefined || res === null) return openSettings.value.prefix;
    return res;
}

const getRoleDomains = (role) => {
    const res = userRoles.value.find(r => r.role === role)?.domains;
    if (res === undefined || res === null || res.length == 0) return openSettings.value.defaultDomains;
    return res;
}

const roleDonotExist = computed(() => {
    return curUserRole.value && !userRoles.value.some(r => r.role === curUserRole.value);
})

onMounted(async () => {
    await fetchUserRoles();
    await fetchData();
})
</script>

<template>
    <div style="margin-top: 10px;">
        <n-modal v-model:show="showCreateUser" preset="dialog" :title="t('createUser')">
            <n-form>
                <n-form-item-row :label="t('email')" required>
                    <n-input data-testid="admin-user-management-user-email" v-model:value="user.email" />
                </n-form-item-row>
                <n-form-item-row :label="t('password')" required>
                    <n-input data-testid="admin-user-management-user-password" v-model:value="user.password" type="password" show-password-on="click"
                        @keyup.enter="createUser" />
                </n-form-item-row>
            </n-form>
            <template #action>
                <n-button data-testid="admin-user-management-create-user" :loading="loading" @click="createUser" size="small" tertiary type="primary">
                    {{ t('createUser') }}
                </n-button>
            </template>
        </n-modal>
        <n-modal v-model:show="showResetPassword" preset="dialog" :title="t('resetPassword')">
            <n-form-item-row :label="t('password')" required>
                <n-input data-testid="admin-user-management-new-reset-password" v-model:value="newResetPassword" type="password" show-password-on="click"
                    @keyup.enter="resetPassword" />
            </n-form-item-row>
            <template #action>
                <n-button data-testid="admin-user-management-reset-password" :loading="loading" @click="resetPassword" size="small" tertiary type="primary">
                    {{ t('resetPassword') }}
                </n-button>
            </template>
        </n-modal>
        <n-modal v-model:show="showDeleteUser" preset="dialog" :title="t('deleteUser')">
            <p>{{ t('deleteUserTip') }}</p>
            <template #action>
                <n-button data-testid="admin-user-management-delete-user" :loading="loading" @click="deleteUser" size="small" tertiary type="error">
                    {{ t('deleteUser') }}
                </n-button>
            </template>
        </n-modal>
        <n-modal v-model:show="showChangeRole" preset="dialog" :title="t('changeRole')">
            <n-alert type="error" :bordered="false" v-if="roleDonotExist">
                <span>{{ t('roleDonotExist') }}</span>
            </n-alert>
            <p>{{ t('prefix') + ": " + getRolePrefix(curUserRole) }}</p>
            <p>{{ t('domains') + ": " + JSON.stringify(getRoleDomains(curUserRole)) }}</p>
            <MailSelect data-testid="admin-user-management-cur-user-role" clearable v-model:value="curUserRole" :options="userRolesOptions" />
            <template #action>
                <n-button data-testid="admin-user-management-change-role" :loading="loading" @click="changeRole" size="small" tertiary type="primary">
                    {{ t('changeRole') }}
                </n-button>
            </template>
        </n-modal>
        <n-modal v-model:show="showUserAddressManagement" preset="card" :title="t('userAddressManagement')"
            style="width: 720px;">
            <UserAddressManagement :user_id="curUserId" />
        </n-modal>
        <n-input-group>
            <n-input data-testid="admin-user-management-user-query" v-model:value="userQuery" clearable @keydown.enter="searchData" />
            <n-button data-testid="admin-user-management-fetch-data" @click="searchData" type="primary" tertiary>
                {{ t('query') }}
            </n-button>
        </n-input-group>
        <div ref="tableRegion" class="mail-results">
            <MailPagination v-model:page="page" v-model:page-size="pageSize" :item-count="count"
                :page-sizes="[20, 50, 100]">
                <template #prefix="{ itemCount }">
                    {{ t('itemCount') }}: {{ itemCount }}
                </template>
                <template #suffix>
                    <n-button data-testid="admin-user-management-show-create-user" @click="showCreateUser = true" size="small" text>
                        {{ t('createUser') }}
                    </n-button>
                </template>
            </MailPagination>
            <n-data-table class="mail-table" :class="{ 'mail-table--compact': narrowTable }" :scroll-x="data.length ? tableWidth : undefined" :scrollbar-props="{ trigger: 'none' }"
                :columns="columns" :data="data" :bordered="false" embedded />
        </div>
    </div>
</template>
