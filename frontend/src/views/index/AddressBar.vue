<script setup>
import SfIcon from '@/design/components/SfIcon.vue'
import { onMounted, ref } from 'vue'
import { useScopedI18n } from '@/i18n/app'
import { useRouter } from 'vue-router'

import { useGlobalState } from '../../store'
import { api } from '../../api'
import Login from '../common/Login.vue'
import TelegramAddress from './TelegramAddress.vue'
import LocalAddress from './LocalAddress.vue'
import AddressManagement from '../user/AddressManagement.vue'
import { getRouterPathWithLang } from '../../utils'
import AddressSelect from '../../components/AddressSelect.vue'
import AddressCredentialModal from '../../components/AddressCredentialModal.vue'

const router = useRouter()

const {
    jwt, settings, showAddressCredential,
    isTelegram, addressPassword, showUserSystem, showUserMailboxes
} = useGlobalState()

const { t: tHeader } = useScopedI18n('views.Header')
const { locale, t } = useScopedI18n('views.index.AddressBar')

const showAddressManage = ref(false)

const onUserLogin = async () => {
    await router.push(getRouterPathWithLang("/user", locale.value))
}

onMounted(async () => {
    await api.getSettings();
});
</script>

<template>
    <div>
        <div v-if="!settings.fetched" aria-busy="true" />
        <div v-else-if="settings.address">
            <section class="mail-address-bar" data-design-id="mail-address-bar">
                <AddressSelect>
                    <template #actions>
                        <n-button data-testid="index-address-bar-show-address-manage" class="address-manage" size="small" tertiary type="primary"
                            @click="showAddressManage = true">
                            <n-icon><SfIcon name="switchMailbox" :filled="showAddressManage" /></n-icon>
                            {{ t('addressManage') }}
                        </n-button>
                    </template>
                </AddressSelect>
            </section>
        </div>
        <div v-else-if="isTelegram">
            <TelegramAddress />
        </div>
        <div v-else-if="showUserMailboxes" class="center">
            <n-card :bordered="false" embedded style="max-width: 900px; width: 100%;">
                <AddressManagement />
            </n-card>
        </div>
        <div v-else class="mail-auth" data-design-id="mail-auth">
            <aside class="mail-art" aria-hidden="true"><img src="/brand/letter.svg" alt="" /></aside>
            <section class="mail-auth-form">
                <h1>{{ tHeader('mailbox') }}</h1>
                <n-alert v-if="jwt" type="warning" :show-icon="false" :bordered="false" closable>
                    <span>{{ t('fetchAddressError') }}</span>
                </n-alert>
                <Login />
                <n-divider v-if="showUserSystem" />
                <n-button data-testid="index-address-bar-on-user-login" v-if="showUserSystem" @click="onUserLogin" text block>
                    <template #icon>
                        <n-icon><SfIcon name="account" /></n-icon>
                    </template>
                    {{ t('userCenter') }}
                </n-button>
            </section>
        </div>
        <AddressCredentialModal v-model:show="showAddressCredential" :address="settings.address" :jwt="jwt"
            :address-password="addressPassword" />
        <n-modal v-model:show="showAddressManage" preset="card" :title="t('addressManage')"
            style="width: 720px;">
            <TelegramAddress v-if="isTelegram" />
            <AddressManagement v-else-if="showUserMailboxes" />
            <LocalAddress v-else />
        </n-modal>
    </div>
</template>

<style scoped>
.n-alert {
    margin-top: 10px;
    margin-bottom: 10px;
    text-align: center;
}

.n-card {
    margin-top: 10px;
}

.center {
    display: flex;
    text-align: left;
    place-items: center;
    justify-content: center;
    margin: 20px;
}

.address-manage {
    flex: 0 0 auto;
    white-space: nowrap;
}

</style>
