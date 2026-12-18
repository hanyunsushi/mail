<script setup>
import SfIcon from '@/design/components/SfIcon.vue'
import { useFormAction } from '@/design/form-action'
import { useMessage } from 'naive-ui'
import { onUnmounted, ref } from "vue";
import { useScopedI18n } from '@/i18n/app'

import { api } from '../../api';
import { useGlobalState } from '../../store'
import { hashPassword } from '../../utils';
import { startAuthentication } from '@simplewebauthn/browser';

import Turnstile from '../../components/Turnstile.vue';

const {
    userJwt, userOpenSettings, openSettings,
    userOauth2SessionState, userOauth2SessionClientID
} = useGlobalState()
const message = useMessage();

const { t } = useScopedI18n('views.user.UserLogin')

const tabValue = ref("signin");
const showModal = ref(false);
const user = ref({
    email: "",
    password: "",
    code: ""
});
const signupCfToken = ref("")
const resetCfToken = ref("")
const loginCfToken = ref("")
const signupTurnstileRef = ref(null)
const resetTurnstileRef = ref(null)
const loginTurnstileRef = ref(null)

const { pending, formError, submit } = useFormAction([
    tabValue, showModal, () => user.value.email, () => user.value.password, () => user.value.code,
])
const emailLogin = () => submit(async () => {
    if (!user.value.email || !user.value.password) {
        formError.value = t('pleaseInput');
        return;
    }
    const res = await api.fetch(`/user_api/login`, {
        method: "POST",
        body: JSON.stringify({
            email: user.value.email,
            password: await hashPassword(user.value.password),
            cf_token: loginCfToken.value
        })
    });
    userJwt.value = res.jwt;
    location.reload();
}, () => loginTurnstileRef.value?.refresh?.())

const verifyCodeTimeout = ref(0)
let intervalId
let unmounted = false
onUnmounted(() => {
    unmounted = true
    clearInterval(intervalId)
})

const startCountdown = seconds => {
    const deadline = Date.now() + seconds * 1000
    verifyCodeTimeout.value = seconds
    intervalId = setInterval(() => {
        verifyCodeTimeout.value = Math.max(0, Math.ceil((deadline - Date.now()) / 1000))
        if (!verifyCodeTimeout.value) clearInterval(intervalId)
    }, 1000)
}

const sendVerificationCode = () => submit(async () => {
    if (verifyCodeTimeout.value > 0) return
    if (!user.value.email) {
        formError.value = t('pleaseInputEmail');
        return;
    }
    const currentCfToken = showModal.value ? resetCfToken.value : signupCfToken.value;
    if (openSettings.value.cfTurnstileSiteKey && !currentCfToken && userOpenSettings.value.enableMailVerify) {
        formError.value = t('pleaseCompleteTurnstile');
        return;
    }
    const turnstile = showModal.value ? resetTurnstileRef : signupTurnstileRef
    try {
        const res = await api.fetch('/user_api/verify_code', {
            method: 'POST',
            body: JSON.stringify({ email: user.value.email, cf_token: currentCfToken }),
        })
        if (!unmounted && res?.expirationTtl > 0) {
            startCountdown(res.expirationTtl)
            message.success(t('verifyCodeSent', { timeout: res.expirationTtl }))
        }
    } finally {
        turnstile.value?.refresh?.()
    }
})

const emailSignup = () => submit(async () => {
    if (!user.value.email || !user.value.password) {
        formError.value = t('pleaseInput');
        return;
    }
    if (!user.value.code && userOpenSettings.value.enableMailVerify) {
        formError.value = t('pleaseInputCode');
        return;
    }
    const res = await api.fetch(`/user_api/register`, {
        method: "POST",
        body: JSON.stringify({
            email: user.value.email,
            password: await hashPassword(user.value.password),
            code: user.value.code,
            cf_token: showModal.value ? resetCfToken.value : signupCfToken.value
        }),
        message: message
    });
    if (res) {
        tabValue.value = "signin";
        message.success(t('pleaseLogin'));
    }
    showModal.value = false;
}, () => (showModal.value ? resetTurnstileRef : signupTurnstileRef).value?.refresh?.())

const passkeyLogin = () => submit(async () => {
    const options = await api.fetch(`/user_api/passkey/authenticate_request`, {
        method: 'POST',
        body: JSON.stringify({
            domain: location.hostname,
        })
    })
    const credential = await startAuthentication({ optionsJSON: options })

    // Send the result to the server and return the promise.
    const res = await api.fetch(`/user_api/passkey/authenticate_response`, {
        method: 'POST',
        body: JSON.stringify({
            origin: location.origin,
            domain: location.hostname,
            credential
        })
    })
    userJwt.value = res.jwt;
    location.reload();
})

const oauth2Login = clientID => submit(async () => {
    userOauth2SessionClientID.value = clientID;
    userOauth2SessionState.value = Array.from(crypto.getRandomValues(new Uint8Array(24)), byte => byte.toString(16).padStart(2, '0')).join('')
    const res = await api.fetch(`/user_api/oauth2/login_url?clientID=${encodeURIComponent(clientID)}&state=${userOauth2SessionState.value}`);
    // redirect to oauth2 login page
    location.href = res.url;
})

</script>

<template>
    <div class="user-auth">
        <n-tabs v-visible-tab v-model:value="tabValue" size="large" v-if="userOpenSettings.fetched" justify-content="space-evenly">
            <n-tab-pane name="signin" :tab="t('login')">
                <n-form>
                    <n-form-item-row :label="t('email')" required>
                        <n-input :disabled="pending" data-testid="user-user-login-user-email" v-model:value="user.email" :input-props="{ autocomplete: 'username' }" />
                    </n-form-item-row>
                    <n-form-item-row :label="t('password')" required>
                        <n-input :disabled="pending" data-testid="user-user-login-user-password" v-model:value="user.password" :input-props="{ autocomplete: tabValue === 'signin' ? 'current-password' : 'new-password' }" type="password" show-password-on="click"
                            @keyup.enter="emailLogin" />
                    </n-form-item-row>
                    <Turnstile ref="loginTurnstileRef" v-if="openSettings.enableGlobalTurnstileCheck" v-model:value="loginCfToken" />
                    <p v-if="formError && !showModal" class="mail-form-error" role="alert">{{ formError }}</p>
                    <n-button class="mail-primary" data-testid="user-login" :disabled="pending" @click="emailLogin" type="primary" block secondary strong>
                        {{ t('login') }}
                    </n-button>
                    <n-button class="reset-link" data-testid="user-user-login-show-modal" :disabled="pending" @click="showModal = true" type="info" quaternary size="tiny">
                        {{ t('forgotPassword') }}
                    </n-button>
                    <n-divider />
                    <n-button data-testid="passkey-login" :disabled="pending" @click="passkeyLogin" text block>
                        <template #icon>
                            <n-icon><SfIcon name="passkey" /></n-icon>
                        </template>
                        {{ t('loginWithPasskey') }}
                    </n-button>
                    <n-button data-testid="user-user-login-oauth2login" :disabled="pending" @click="oauth2Login(item.clientID)" v-for="item in userOpenSettings.oauth2ClientIDs"
                        :key="item.clientID" block secondary strong>
                        <template #icon v-if="item.icon">
                            <span class="oauth2-icon" v-html="item.icon"></span>
                        </template>
                        {{ t('loginWith', { provider: item.name }) }}
                    </n-button>
                </n-form>
            </n-tab-pane>
            <n-tab-pane v-if="userOpenSettings.enable" name="signup" :tab="t('register')">
                <n-form>
                    <n-form-item-row :label="t('email')" required>
                        <n-input :disabled="pending" data-testid="user-user-login-user-email-2" v-model:value="user.email" :input-props="{ autocomplete: 'username' }" />
                    </n-form-item-row>
                    <n-form-item-row :label="t('password')" required>
                        <n-input :disabled="pending" data-testid="user-user-login-user-password-2" v-model:value="user.password" :input-props="{ autocomplete: tabValue === 'signin' ? 'current-password' : 'new-password' }" type="password" show-password-on="click"
                            @keyup.enter="emailSignup" />
                    </n-form-item-row>
                    <Turnstile ref="signupTurnstileRef" v-if="userOpenSettings.enableMailVerify" v-model:value="signupCfToken" />
                    <n-form-item-row v-if="userOpenSettings.enableMailVerify" :label="t('verifyCode')" required>
                        <n-input-group>
                            <n-input :disabled="pending" data-testid="user-user-login-user-code" v-model:value="user.code" :input-props="{ autocomplete: 'one-time-code' }" @keyup.enter="emailSignup" />
                            <n-button data-testid="user-user-login-send-verification-code" @click="sendVerificationCode" style="margin-bottom: 0" type="primary" ghost
                                :disabled="pending || verifyCodeTimeout > 0">
                                {{ verifyCodeTimeout > 0 ? t('waitforVerifyCode', { timeout: verifyCodeTimeout })
                                    : t('sendVerificationCode') }}
                            </n-button>
                        </n-input-group>
                    </n-form-item-row>
                    <Turnstile ref="signupTurnstileRef" v-if="!userOpenSettings.enableMailVerify" v-model:value="signupCfToken" />
                </n-form>
                <p v-if="formError && !showModal" class="mail-form-error" role="alert">{{ formError }}</p>
                <n-button data-testid="user-user-login-email-signup" :disabled="pending" class="mail-primary" @click="emailSignup" type="primary" block secondary strong>
                    {{ t('register') }}
                </n-button>
            </n-tab-pane>
        </n-tabs>
        <n-modal v-model:show="showModal" :mask-closable="!pending" :close-on-esc="!pending" :closable="!pending" style="max-width: 600px;" preset="card" :title="t('forgotPassword')">
            <n-form v-if="userOpenSettings.enable && userOpenSettings.enableMailVerify">
                <n-form-item-row :label="t('email')" required>
                    <n-input :disabled="pending" data-testid="user-user-login-user-email-3" v-model:value="user.email" :input-props="{ autocomplete: 'username' }" />
                </n-form-item-row>
                <n-form-item-row :label="t('password')" required>
                    <n-input :disabled="pending" data-testid="user-user-login-user-password-3" v-model:value="user.password" :input-props="{ autocomplete: 'new-password' }" type="password" show-password-on="click"
                        @keyup.enter="emailSignup" />
                </n-form-item-row>
                <Turnstile ref="resetTurnstileRef" v-model:value="resetCfToken" />
                <n-form-item-row :label="t('verifyCode')" required>
                    <n-input-group>
                        <n-input :disabled="pending" data-testid="user-user-login-user-code-2" v-model:value="user.code" :input-props="{ autocomplete: 'one-time-code' }" @keyup.enter="emailSignup" />
                        <n-button data-testid="user-user-login-send-verification-code-2" @click="sendVerificationCode" style="margin-bottom: 0" type="primary" ghost
                            :disabled="pending || verifyCodeTimeout > 0">
                            {{ verifyCodeTimeout > 0 ? t('waitforVerifyCode', { timeout: verifyCodeTimeout })
                                : t('sendVerificationCode') }}
                        </n-button>
                    </n-input-group>
                </n-form-item-row>
                <p v-if="formError" class="mail-form-error" role="alert">{{ formError }}</p>
                <n-button data-testid="user-user-login-email-signup-2" :disabled="pending" class="mail-primary" @click="emailSignup" type="primary" block secondary strong>
                    {{ t('resetPassword') }}
                </n-button>
            </n-form>
            <n-alert v-else :show-icon="false" :bordered="false">
                <span>
                    {{ t('cannotForgotPassword') }}
                </span>
            </n-alert>
        </n-modal>
    </div>
</template>

<style scoped>
.user-auth {
    text-align: left;
}

.n-button {
    margin-top: 10px;
}

.oauth2-icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 18px;
    height: 18px;
}

.oauth2-icon :deep(svg) {
    width: 100%;
    height: 100%;
}
</style>
