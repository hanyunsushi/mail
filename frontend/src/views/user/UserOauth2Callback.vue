<script setup>
import { ref, onMounted } from 'vue'
import { useScopedI18n } from '@/i18n/app'
import { useRoute, useRouter } from 'vue-router'
import { useGlobalState } from '../../store'
import { api } from '../../api'
import { getRouterPathWithLang } from '../../utils'

const { userJwt, userOauth2SessionState, userOauth2SessionClientID } = useGlobalState()
const route = useRoute()
const router = useRouter()
const errorInfo = ref('')
const { t, locale } = useScopedI18n('views.user.UserOauth2Callback')
const { t: headerT } = useScopedI18n('views.Header')
const returnToUser = () => router.replace(getRouterPathWithLang('/user', locale.value))

onMounted(async () => {
    const { state, code } = route.query
    if (!state || state !== userOauth2SessionState.value) {
        errorInfo.value = t('stateNotMatch')
        return
    }
    const clientID = userOauth2SessionClientID.value
    userOauth2SessionState.value = ''
    userOauth2SessionClientID.value = ''
    if (!code || typeof code !== 'string') {
        errorInfo.value = t('codeNotFound')
        return
    }
    try {
        const res = await api.fetch('/user_api/oauth2/callback', {
            method: 'POST',
            body: JSON.stringify({ code, clientID }),
        })
        userJwt.value = res.jwt
        await returnToUser()
    } catch (error) {
        errorInfo.value = error.message || t('codeNotFound')
    }
})
</script>

<template>
    <n-card v-if="errorInfo" :bordered="false" embedded>
        <n-result status="error" role="alert" :title="errorInfo">
            <template #footer>
                <n-button data-testid="oauth-return-user" class="mail-primary" type="primary" @click="returnToUser">
                    {{ headerT('userCenter') }}
                </n-button>
            </template>
        </n-result>
    </n-card>
    <span v-else role="status">{{ t('logging') }}</span>
</template>
