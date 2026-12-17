<script setup>
import { onMounted } from 'vue'
import { useScopedI18n } from '@/i18n/app'

import { useGlobalState } from '../../store'
import { api } from '../../api'
import UserLogin from './UserLogin.vue'

const message = useMessage()

const {
    userSettings, userJwt
} = useGlobalState()

const { t: tHeader } = useScopedI18n('views.Header')
const { t } = useScopedI18n('views.user.UserBar')


onMounted(async () => {
    await api.getUserOpenSettings(message);
    // make sure user_id is fetched
    if (!userSettings.value.user_id) await api.getUserSettings(message);
});
</script>

<template>
    <div>
        <div v-if="!userSettings.fetched" aria-busy="true" />
        <!-- 区分-身份牌。邮箱属于身份信息，长地址可选中并换行。 -->
        <div v-else-if="userSettings.user_email" class="user-identity" data-design-id="user-identity">
            <span>{{ t('currentUser') }}</span>
            <bdi>{{ userSettings.user_email }}</bdi>
        </div>
        <div v-else class="mail-auth" data-design-id="mail-auth">
            <aside class="mail-art" aria-hidden="true"><img src="/brand/letter.svg" alt="" /></aside>
            <section class="mail-auth-form">
                <h1>{{ tHeader('userCenter') }}</h1>
                <n-alert v-if="userJwt" type="warning" :show-icon="false" :bordered="false" closable>
                    <span>{{ t('fetchUserSettingsError') }}</span>
                </n-alert>
                <UserLogin />
            </section>
        </div>
    </div>
</template>

<style scoped>
.n-alert {
    margin-top: 10px;
    margin-bottom: 10px;
    text-align: center;
}

.user-identity {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 4px 12px;
    margin-bottom: 16px;
    text-align: left;
}
.user-identity span { font-size: 13px; color: var(--muted); }
.user-identity bdi { overflow-wrap: anywhere; font-weight: 500; }
</style>
