<script setup>
import SfIcon from '@/design/components/SfIcon.vue'
import { useFormAction } from '@/design/form-action'
import MailSelect from '@/design/MailSelect.vue'
import { ref, onMounted, computed, watch } from 'vue'
import { useScopedI18n } from '@/i18n/app'
import { useRouter } from 'vue-router'

import AdminContact from '../common/AdminContact.vue'
import Turnstile from '../../components/Turnstile.vue'

import { useGlobalState } from '../../store'
import { api } from '../../api'
import { getRouterPathWithLang, hashPassword, resolveExpiryPayload } from '../../utils'

const props = defineProps({
    bindUserAddress: {
        type: Function,
        default: async () => { await api.bindUserAddress(); },
        required: true
    },
    newAddressPath: {
        type: Function,
        default: async (address_name, domain, cf_token, enableRandomSubdomain, expiryPayload = {}) => {
            return await api.fetch("/api/new_address", {
                method: "POST",
                body: JSON.stringify({
                    name: address_name,
                    domain: domain,
                    cf_token: cf_token,
                    enableRandomSubdomain: enableRandomSubdomain,
                    ...expiryPayload,
                }),
            });
        },
        required: true
    },
    enableExpiry: {
        type: Boolean,
        default: true,
    },
})

const message = useMessage()
const notification = useNotification()
const router = useRouter()

const {
    jwt, openSettings,
    showAddressCredential, userSettings, addressPassword
} = useGlobalState()

const tabValue = ref('signin')
const credential = ref('')
const emailName = ref("")
const emailDomain = ref("")
const cfToken = ref("")
const subdomainMode = ref("normal")
const customSubdomain = ref("")
const expiryMode = ref("never")
const expiresAt = ref(null)
const expiryOptions = computed(() => [
    { label: t('neverExpires'), value: 'never' },
    { label: t('expiry1h'), value: '1h' },
    { label: t('expiry24h'), value: '24h' },
    { label: t('expiry3d'), value: '3d' },
    { label: t('expiry7d'), value: '7d' },
    { label: t('expiry30d'), value: '30d' },
    { label: t('expiryCustom'), value: 'custom' },
])
const loginCfToken = ref("")
const loginTurnstileRef = ref(null)
const loginMethod = ref('credential') // 'credential' or 'password'
const loginAddress = ref('')
const loginPassword = ref('')

// 根据 openSettings 初始化登录方式
const initLoginMethod = () => {
    if (openSettings.value?.enableAddressPassword) {
        loginMethod.value = 'password';
    } else {
        loginMethod.value = 'credential';
    }
}

const { pending, formError, submit } = useFormAction([
    tabValue, loginMethod, loginAddress, loginPassword, credential, emailName, emailDomain,
    subdomainMode, customSubdomain, expiryMode, expiresAt,
])

const login = () => submit(async () => {
    const passwordLogin = loginMethod.value === 'password'
    const token = credential.value
    if (passwordLogin ? !loginAddress.value || !loginPassword.value : !token) {
        formError.value = t(passwordLogin ? 'emailPasswordRequired' : 'credentialInput')
        return
    }
    const credentials = passwordLogin
        ? { email: loginAddress.value, password: await hashPassword(loginPassword.value) }
        : { credential: token }
    const res = await api.fetch(passwordLogin ? '/api/address_login' : '/open_api/credential_login', {
        method: 'POST',
        body: JSON.stringify({ ...credentials, cf_token: loginCfToken.value }),
    })
    jwt.value = passwordLogin ? res.jwt : token
    await api.getSettings()
    try {
        await props.bindUserAddress()
    } catch (error) {
        message.error(`${t('bindUserAddressError')}: ${error.message}`)
    }
    await router.push(getRouterPathWithLang("/", locale.value))
}, () => loginTurnstileRef.value?.refresh?.())

const { locale, t } = useScopedI18n('views.common.Login')

const loginAndBindTag = computed(() => {
    if (userSettings.value.user_email) {
        return t('loginAndBind')
    }
    return t('login')
})

const addressRegex = computed(() => {
    try {
        if (openSettings.value.addressRegex) {
            return new RegExp(openSettings.value.addressRegex, 'g');
        }
    } catch (error) {
        console.error(error);
        message.error(`Invalid addressRegex: ${openSettings.value.addressRegex}`);
    }
    return /[^a-z0-9]/g;
});

const generateNameLoading = ref(false);
const generateName = async () => {
    try {
        generateNameLoading.value = true;
        const { faker } = await import('https://esm.sh/@faker-js/faker');
        emailName.value = faker.internet.email()
            .split('@')[0]
            .toLowerCase()
            .replace(/\s+/g, '.')
            .replace(/\.{2,}/g, '.')
            .replace(addressRegex.value, '');
        // support maxAddressLen
        if (emailName.value.length > openSettings.value.maxAddressLen) {
            emailName.value = emailName.value.slice(0, openSettings.value.maxAddressLen);
        }
    } catch (error) {
        message.error(error.message || "error");
    } finally {
        generateNameLoading.value = false;
    }
};

const expiryEnabled = computed(() => props.enableExpiry && openSettings.value.enableAddressExpiry);

const newEmail = () => submit(async () => {
    let expiryPayload = {};
    if (expiryEnabled.value) {
        expiryPayload = resolveExpiryPayload(expiryMode.value, expiresAt.value);
        if (!expiryPayload) {
            formError.value = t('invalidExpiryDateTime');
            return;
        }
    }
    // If custom names are disabled, send empty name to trigger backend auto-generation
    const nameToSend = openSettings.value.disableCustomAddressName ? "" : emailName.value;
    const domainToSend = subdomainMode.value === "custom"
        ? `${customSubdomain.value.trim()}.${emailDomain.value}`
        : emailDomain.value;
    const res = await props.newAddressPath(
        nameToSend,
        domainToSend,
        cfToken.value,
        subdomainMode.value === "random",
        expiryPayload
    );
    jwt.value = res["jwt"];
    addressPassword.value = res["password"] || '';
    await api.getSettings();
    await router.push(getRouterPathWithLang("/", locale.value));
    showAddressCredential.value = true;
    try {
        await props.bindUserAddress();
    } catch (error) {
        message.error(`${t('bindUserAddressError')}: ${error.message}`);
    }
})

const openRedeemPage = async () => {
    await router.push(getRouterPathWithLang('/redeem', locale.value));
};

const addressPrefix = computed(() => {
    // if user has role, return role prefix
    if (userSettings.value?.user_role) {
        return userSettings.value.user_role.prefix || "";
    }
    // if user has no role, return default prefix
    return openSettings.value.prefix;
});

const canUseRandomSubdomain = computed(() => {
    if (!emailDomain.value) {
        return false;
    }
    return (openSettings.value.randomSubdomainDomains || []).includes(emailDomain.value);
});

watch(canUseRandomSubdomain, (enabled) => {
    if (!enabled) {
        subdomainMode.value = "normal";
    }
});

const domainsOptions = computed(() => {
    // if user has role, return role domains
    if (userSettings.value.user_role) {
        const allDomains = userSettings.value.user_role.domains;
        if (!allDomains) return openSettings.value.domains;
        return openSettings.value.domains.filter((domain) => {
            return allDomains.includes(domain.value);
        });
    }
    // if user has no role, return default domains
    if (!openSettings.value.defaultDomains) {
        return openSettings.value.domains;
    }
    // if user has no role and no default domains, return all domains
    return openSettings.value.domains.filter((domain) => {
        return openSettings.value.defaultDomains.includes(domain.value);
    });
});

const showNewAddressTab = computed(() => {
    if (openSettings.value.disableAnonymousUserCreateEmail
        && !userSettings.value.user_email
    ) {
        return false;
    }
    return openSettings.value.enableUserCreateEmail;
});

onMounted(async () => {
    if (!openSettings.value.domains || openSettings.value.domains.length === 0) {
        await api.getOpenSettings(message, notification);
    }
    emailDomain.value = domainsOptions.value ? domainsOptions.value[0]?.value : "";
    initLoginMethod();
});
</script>

<template>
    <div>
        <n-alert v-if="userSettings.user_email" :show-icon="false" :bordered="false" closable>
            <span>{{ t('bindUserInfo') }}</span>
        </n-alert>
        <n-tabs v-visible-tab v-if="openSettings.fetched" v-model:value="tabValue" size="large" justify-content="space-evenly">
            <n-tab-pane name="signin" :tab="loginAndBindTag">
                <n-form>
                    <div v-if="loginMethod === 'password'">
                        <n-form-item-row :label="t('email')" required>
                            <n-input data-testid="mailbox-address" v-model:value="loginAddress" :disabled="pending" :input-props="{ autocomplete: 'username' }" />
                        </n-form-item-row>
                        <n-form-item-row :label="t('password')" required>
                            <n-input data-testid="mailbox-password" v-model:value="loginPassword" :disabled="pending" :input-props="{ autocomplete: 'current-password' }" type="password" show-password-on="click"
                                @keyup.enter="login" />
                        </n-form-item-row>
                    </div>

                    <div v-else>
                        <n-form-item-row :label="t('credential')" required>
                            <n-input data-testid="mailbox-credential" :disabled="pending" @keydown.ctrl.enter.prevent="login" @keydown.meta.enter.prevent="login" v-model:value="credential" type="textarea" class="mail-multiline" autosize />
                        </n-form-item-row>
                    </div>

                    <Turnstile ref="loginTurnstileRef" v-if="openSettings.enableGlobalTurnstileCheck"
                        v-model:value="loginCfToken" />

                    <div class="switch-login-button">
                        <n-button data-testid="common-login-login-method" :disabled="pending" v-if="openSettings?.enableAddressPassword && !openSettings.addressPasswordLoginOnly"
                            @click="loginMethod === 'password' ? loginMethod = 'credential' : loginMethod = 'password'"
                            type="info" quaternary size="tiny">
                            {{ loginMethod === 'password' ? t('credentialLogin') : t('passwordLogin') }}
                        </n-button>
                    </div>

                    <p v-if="formError" class="mail-form-error" role="alert">{{ formError }}</p>
                    <n-button class="mail-primary" data-testid="mailbox-login" @click="login" :disabled="pending" type="primary" block secondary strong>
                        <template #icon>
                            <n-icon><SfIcon name="mailbox" /></n-icon>
                        </template>
                        {{ loginAndBindTag }}
                    </n-button>
                    <n-button data-testid="common-login-tab-value" v-if="showNewAddressTab" @click="tabValue = 'register'" block secondary strong>
                        <template #icon>
                            <n-icon><SfIcon name="newMailbox" /></n-icon>
                        </template>
                        {{ t('getNewEmail') }}
                    </n-button>
                    <div v-if="openSettings.enableRedeemCode" class="redeem-entry-section">
                        <n-divider />
                        <n-text type="info" class="redeem-entry-tip">{{ t('redeemEntryTip') }}</n-text>
                        <n-button data-testid="redeem-entry" block secondary strong @click="openRedeemPage">
                            <template #icon>
                                <n-icon><SfIcon name="redeem" /></n-icon>
                            </template>
                            {{ t('useRedeemCode') }}
                        </n-button>
                    </div>
                </n-form>
            </n-tab-pane>
            <n-tab-pane v-if="showNewAddressTab" name="register" :tab="t('getNewEmail')">
                <n-spin :show="generateNameLoading">
                    <n-form>
                        <span>
                            <p v-if="!openSettings.disableCustomAddressName">{{ t("getNewEmailTip1") +
                                addressRegex.source }}</p>
                            <p v-if="!openSettings.disableCustomAddressName">{{ t("getNewEmailTip2") }}</p>
                            <p>{{ t("getNewEmailTip3") }}</p>
                        </span>
                        <n-button data-testid="common-login-generate-name" v-if="!openSettings.disableCustomAddressName" @click="generateName"
                            style="margin-bottom: 10px;">
                            {{ t('generateName') }}
                        </n-button>
                        <!-- 填写框 / 选择下拉菜单。前缀与名称、@ 与域名各自成组。 -->
                        <div class="mail-domain-group">
                            <n-input-group class="mail-local">
                                <n-input-group-label v-if="addressPrefix">
                                    {{ addressPrefix }}
                                </n-input-group-label>
                                <n-input data-testid="common-login-email-name" v-if="!openSettings.disableCustomAddressName" v-model:value="emailName" show-count
                                    :minlength="openSettings.minAddressLen" :maxlength="openSettings.maxAddressLen" />
                                <n-input data-testid="common-login-t" v-else :value="t('autoGeneratedName')" disabled />
                            </n-input-group>
                            <div class="mail-domain">
                                <span aria-hidden="true">@</span>
                                <MailSelect data-testid="domain" v-model:value="emailDomain" :consistent-menu-width="false"
                                    :options="domainsOptions" />
                            </div>
                        </div>
                        <n-form-item-row v-if="canUseRandomSubdomain">
                            <div style="width: 100%;">
                                <n-radio-group v-model:value="subdomainMode">
                                    <n-space vertical>
                                        <n-radio data-testid="common-login-n-radio" value="normal">{{ t('normalSubdomain') }}</n-radio>
                                        <n-radio data-testid="common-login-n-radio-2" value="random">{{ t('enableRandomSubdomain') }}</n-radio>
                                        <n-radio data-testid="common-login-n-radio-3" value="custom">{{ t('enableCustomSubdomain') }}</n-radio>
                                    </n-space>
                                </n-radio-group>
                                <p v-if="subdomainMode === 'random'" style="margin: 8px 0 0; opacity: 0.75;">
                                    {{ t('randomSubdomainTip') }}
                                </p>
                                <n-input-group v-if="subdomainMode === 'custom'" style="margin-top: 8px;">
                                    <n-input data-testid="common-login-custom-subdomain" v-model:value="customSubdomain" />
                                    <n-input-group-label>.{{ emailDomain }}</n-input-group-label>
                                </n-input-group>
                            </div>
                        </n-form-item-row>
                        <n-form-item-row v-if="expiryEnabled" :label="t('expiresAt')">
                            <div style="width: 100%;">
                                <MailSelect data-testid="common-login-expiry-mode" v-model:value="expiryMode" :options="expiryOptions" />
                                <n-date-picker data-testid="common-login-expires-at" v-if="expiryMode === 'custom'" v-model:value="expiresAt"
                                    type="datetime" format="yyyy-MM-dd HH:mm:ss" clearable
                                    :placeholder="t('selectExpiryDateTime')"
                                    :is-date-disabled="(ts) => ts < new Date().setHours(0, 0, 0, 0)"
                                    style="width: 100%; margin-top: 8px;" />
                            </div>
                        </n-form-item-row>
                        <Turnstile v-model:value="cfToken" />
                        <p v-if="formError" class="mail-form-error" role="alert">{{ formError }}</p>
                        <n-button class="mail-primary" data-testid="create-mailbox" type="primary" block secondary strong @click="newEmail"
                            :disabled="pending || (subdomainMode === 'custom' && !customSubdomain.trim()) || (expiryEnabled && expiryMode === 'custom' && !expiresAt)">
                            <template #icon>
                                <n-icon><SfIcon name="newMailbox" /></n-icon>
                            </template>
                            {{ t('getNewEmail') }}
                        </n-button>
                        <div v-if="openSettings.enableRedeemCode" class="redeem-entry-section">
                            <n-divider />
                            <n-text type="info" class="redeem-entry-tip">{{ t('redeemEntryTip') }}</n-text>
                            <n-button data-testid="redeem-entry-register" block secondary strong
                                @click="openRedeemPage">
                                <template #icon>
                                    <n-icon><SfIcon name="redeem" /></n-icon>
                                </template>
                                {{ t('useRedeemCode') }}
                            </n-button>
                        </div>
                    </n-form>
                </n-spin>
            </n-tab-pane>
            <n-tab-pane name="help" :tab="t('help')">
                <n-alert :show-icon="false" :bordered="false">
                    <span>{{ t('pleaseGetNewEmail') }}</span>
                </n-alert>
                <AdminContact />
            </n-tab-pane>
        </n-tabs>
    </div>
</template>


<style scoped>
.n-alert {
    margin-top: 10px;
    margin-bottom: 10px;
    text-align: center;
}

.n-form .n-button {
    margin-top: 10px;
}

.redeem-entry-section {
    margin-top: 18px;
}

.redeem-entry-section :deep(.n-divider) {
    margin: 0 0 14px;
}

.redeem-entry-tip {
    display: block;
    font-size: 13px;
    line-height: 1.6;
    text-align: center;
}

.switch-login-button {
    display: flex;
    justify-content: center;
    margin: 10px 0;
}

.n-form {
    text-align: left;
}
</style>
