<script setup>
import WorkspaceNav from '@/design/WorkspaceNav.vue'
import { computed } from 'vue'
import { useWorkspaceTabs } from '@/design/tabs'
import { useScopedI18n } from '@/i18n/app'

import { useGlobalState } from '../store'

import AddressMangement from './user/AddressManagement.vue';
import UserSettingsPage from './user/UserSettings.vue';
import UserBar from './user/UserBar.vue';
import BindAddress from './user/BindAddress.vue';
import UserMailBox from './user/UserMailBox.vue';
import UserSendBox from './user/UserSendBox.vue';

const {
    userTab, globalTabplacement, userSettings, openSettings, showUserSystem
} = useGlobalState()

const { t } = useScopedI18n('views.User')
const { t: userMailT } = useScopedI18n('views.user.UserSendBox')

const { t: navT } = useScopedI18n('views.Header')
const items = computed(() => [
  { value: 'address_management', label: t('address_management') },
  { value: 'user_mail_box_tab', label: t('user_mail_box_tab') },
  openSettings.value.enableSendMail && { value: 'user_sendbox', label: userMailT('sendbox') },
  openSettings.value.enableSendMail && { value: 'user_send_mail', label: t('send_mail') },
  { value: 'user_settings', label: t('user_settings') },
  { value: 'bind_address', label: t('bind_address') },
].filter(Boolean))
const tabPlacement = useWorkspaceTabs(userTab, globalTabplacement, openSettings, 'address_management', items)
</script>

<template>
    <div v-if="showUserSystem">
        <UserBar />
        <WorkspaceNav v-if="userSettings.user_email" :items="items" :label="navT('userCenter')" v-model="userTab" :placement="tabPlacement">
            <template v-if="userTab === 'address_management'">
                <AddressMangement />
            </template>
            <template v-if="userTab === 'user_mail_box_tab'">
                <UserMailBox />
            </template>
            <template v-if="userTab === 'user_sendbox' && openSettings.enableSendMail">
                <UserSendBox mode="sendbox" />
            </template>
            <template v-if="userTab === 'user_send_mail' && openSettings.enableSendMail">
                <UserSendBox mode="send_mail" @sent="userTab = 'user_sendbox'" />
            </template>
            <template v-if="userTab === 'user_settings'">
                <UserSettingsPage />
            </template>
            <template v-if="userTab === 'bind_address'">
                <BindAddress />
            </template>
        </WorkspaceNav>
    </div>
</template>
