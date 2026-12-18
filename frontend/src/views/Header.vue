<script setup>
import SfIcon from '@/design/components/SfIcon.vue'
import { useFormAction } from '@/design/form-action'
import MailPanel from '@/design/MailPanel.vue'
import { ref, computed, onMounted, watch } from 'vue'
import { useScopedI18n } from '@/i18n/app'
import { useHead } from '@unhead/vue'
import { useRoute, useRouter } from 'vue-router'
import { useEventListener, useMediaQuery } from '@vueuse/core'
import { KeyboardArrowDownOutlined } from '@vicons/material'
import { GithubAlt } from '@vicons/fa'

import { useGlobalState } from '../store'
import { api } from '../api'
import { getRouterPathWithLang, hashPassword } from '../utils'
import { DEFAULT_LOCALE, isSupportedLocale, replaceLocaleInFullPath } from '../i18n/utils'
import { getLocaleLabel, SUPPORTED_LOCALES } from '../i18n/locale-registry'
import Turnstile from '../components/Turnstile.vue'


const message = useMessage()
const notification = useNotification()

const {
    toggleDark, isDark, isTelegram, showAdminPage, showUserSystem,
    showAuth, auth, loading, openSettings, preferredLocale, userSettings
} = useGlobalState()
const route = useRoute()
const router = useRouter()
// 顶栏需同时容纳多语言操作与版本入口，窄平板使用同一移动菜单。
const { t, locale } = useScopedI18n('views.Header')
const compact = useMediaQuery('(max-width: 960px)')
const tablet = useMediaQuery('(max-width: 1120px)')
const isMobile = computed(() => compact.value || (tablet.value && (locale.value !== 'zh' || openSettings.value.statusUrl)))

const showMobileMenu = ref(false)
const brand = computed(() => openSettings.value.title || 'Kreeper Mail')
const menuValue = computed(() => {
    const record = route.matched[0]
    const path = record?.aliasOf?.path ?? record?.path
    return { '/': 'home', '/user': 'user', '/admin': 'admin' }[path]
})

// 顶栏。路由、菜单和短按命令分别使用自己的激活状态。
const pressed = ref(null)
function pressCommand(item, event) {
    if (item.route || !item.icon || event.button > 0) return
    if (event.type === 'keydown' && !['Enter', ' '].includes(event.key)) return
    pressed.value = item.key
}
function releaseCommand() {
    pressed.value = null
}
useEventListener(window, ['pointerup', 'pointercancel', 'blur'], releaseCommand)
useEventListener(window, 'keyup', event => {
    if (['Enter', ' '].includes(event.key)) releaseCommand()
})
watch(isMobile, () => {
    showMobileMenu.value = false
    releaseCommand()
})

const cfToken = ref('')
const turnstileRef = ref(null)

const { pending, formError, submit } = useFormAction([auth, showAuth])
const authFunc = () => submit(async () => {
    if (!auth.value) {
        formError.value = t('accessTip')
        return
    }
    await api.fetch('/open_api/site_login', {
        method: 'POST',
        body: JSON.stringify({
            password: await hashPassword(auth.value),
            cf_token: cfToken.value
        })
    })
    location.reload()
}, () => turnstileRef.value?.refresh?.())

const languageOptions = SUPPORTED_LOCALES.map((locale) => ({
    label: getLocaleLabel(locale),
    value: locale,
    key: locale,
}))

const currentLocaleLabel = computed(() => {
    return languageOptions.find(opt => opt.value === locale.value)?.label || locale.value;
});



const changeLocale = async (lang) => {
    if (!isSupportedLocale(lang)) {
        return;
    }

    const currentFullPath = route.fullPath;
    const targetFullPath = replaceLocaleInFullPath(currentFullPath, lang);

    if (lang === locale.value && targetFullPath === currentFullPath) {
        showMobileMenu.value = false;
        return;
    }

    if (lang === DEFAULT_LOCALE) {
        preferredLocale.value = DEFAULT_LOCALE;
    }

    let localeSwitched = false;
    try {
        await router.push({ path: targetFullPath, force: true });
        localeSwitched = router.currentRoute.value.fullPath === targetFullPath;
        if (!localeSwitched) {
            await router.replace({ path: targetFullPath, force: true });
            localeSwitched = router.currentRoute.value.fullPath === targetFullPath;
        }
    } catch (error) {
        console.error('Failed to switch locale', error);
    } finally {
        showMobileMenu.value = false;
    }

    if (localeSwitched) preferredLocale.value = lang;
}

const version = import.meta.env.PACKAGE_VERSION ? `v${import.meta.env.PACKAGE_VERSION}` : "";
const showGithubForCurrentUser = computed(() => {
    if (!openSettings.value.showGithub) return false;
    if (openSettings.value.showGithubForUser) return true;
    return showAdminPage.value;
});

const actions = computed(() => [
    { key: 'home', label: t('mailbox'), icon: 'mailbox', route: '/' },
    { key: 'user', label: t('userCenter'), icon: 'account', route: '/user', show: showUserSystem.value && !isTelegram.value },
    { key: 'admin', label: t('admin'), icon: 'admin', route: '/admin', show: showAdminPage.value },
    { key: 'theme', label: isDark.value ? t('light') : t('dark'), icon: isDark.value ? 'light' : 'dark' },
    { key: 'status', label: t('status'), icon: 'status', href: openSettings.value.statusUrl, show: !!openSettings.value.statusUrl },
    { key: 'version', label: version || 'GitHub', href: 'https://github.com/dreamhunter2333/cloudflare_temp_email', show: showGithubForCurrentUser.value },
].filter(item => item.show !== false))

function act(item) {
    showMobileMenu.value = false
    if (item.key === 'theme') toggleDark()
    if (item.route) return router.push(getRouterPathWithLang(item.route, locale.value))
}

useHead({
    title: () => brand.value,
    meta: [
        { name: "description", content: openSettings.value.description || t('title') },
    ]
});

const logoClickCount = ref(0);
const logoClick = async () => {
    if (route.path.includes("admin")) {
        logoClickCount.value = 0;
        return;
    }
    if (logoClickCount.value >= 5) {
        logoClickCount.value = 0;
        message.info("Change to admin Page");
        loading.value = true;
        await router.push(getRouterPathWithLang('/admin', locale.value));
        loading.value = false;
    } else {
        logoClickCount.value++;
    }
    if (logoClickCount.value > 0) {
        message.info(`Click ${5 - logoClickCount.value + 1} times to enter the admin page`);
    }
}

onMounted(async () => {
    await api.getOpenSettings(message, notification);
    // make sure user_id is fetched
    if (!userSettings.value.user_id) await api.getUserSettings(message);
});
</script>

<template>
    <!-- 顶栏 / 纯文本按钮。沿用原站路由、权限、状态页及品牌区管理入口。 -->
    <header class="mail-header" data-design-id="mail-header">
        <button class="mail-brand" type="button" data-testid="brand" @click="logoClick">
            <img src="/brand/kreeper-logo-white.png" width="36" height="36" alt="" />
            <span :title="brand">{{ brand }}</span>
        </button>
        <nav class="mail-nav" :aria-label="t('menu')">
            <template v-if="!isMobile">
                <n-button v-for="item in actions" :key="item.key" text :data-testid="'nav-' + item.key"
                    :tag="item.href ? 'a' : 'button'" :href="item.href" :target="item.href ? '_blank' : undefined"
                    rel="noopener noreferrer" :aria-current="menuValue === item.key ? 'page' : undefined"
                    @pointerdown="pressCommand(item, $event)" @keydown="pressCommand(item, $event)" @blur="releaseCommand" @click="act(item)">
                    <template #icon>
                        <n-icon v-if="item.key === 'version'" :component="GithubAlt" />
                        <SfIcon v-else :name="item.icon" :filled="menuValue === item.key || pressed === item.key" />
                    </template>
                    {{ item.label }}
                </n-button>
            </template>
            <MailPanel :options="languageOptions" :selected="locale" :label="currentLocaleLabel" @select="changeLocale">
                <template #trigger="{ expanded, controls }">
                    <n-button text data-testid="language" class="header-locale-button" :aria-label="currentLocaleLabel" :title="currentLocaleLabel" aria-haspopup="menu"
                        :aria-controls="controls" :aria-expanded="expanded">
                        <template #icon><SfIcon name="language" :filled="expanded" /></template>
                        <span class="locale-name">{{ currentLocaleLabel }}</span>
                        <n-icon :component="KeyboardArrowDownOutlined" />
                    </n-button>
                </template>
            </MailPanel>
            <MailPanel v-if="isMobile" v-model:show="showMobileMenu">
                <template #trigger="{ expanded, controls }">
                    <n-button text data-testid="mobile-menu" :aria-label="t('menu')" :aria-expanded="expanded" :aria-controls="controls">
                        <template #icon><SfIcon name="menu" :size="20" :filled="expanded" /></template>
                    </n-button>
                </template>
                <component v-for="item in actions" :key="item.key" :is="item.href ? 'a' : 'button'"
                    :href="item.href" :target="item.href ? '_blank' : undefined" rel="noopener noreferrer"
                    class="mail-option mail-nav-option" :aria-current="menuValue === item.key ? 'page' : undefined"
                    :data-testid="'mobile-' + item.key"
                    @pointerdown="pressCommand(item, $event)" @keydown="pressCommand(item, $event)" @blur="releaseCommand" @click="act(item)">
                    <n-icon v-if="item.key === 'version'" :component="GithubAlt" />
                    <SfIcon v-else :name="item.icon" :filled="menuValue === item.key || pressed === item.key" />
                    {{ item.label }}
                </component>
            </MailPanel>
        </nav>
    </header>
        <n-modal v-model:show="showAuth" :closable="false" :closeOnEsc="false" :maskClosable="false" preset="dialog"
            :title="t('accessHeader')">
            <p>{{ t('accessTip') }}</p>
            <n-input data-testid="header-auth" v-model:value="auth" :disabled="pending" :input-props="{ autocomplete: 'current-password' }" type="password" show-password-on="click" @keyup.enter="authFunc" />
            <Turnstile ref="turnstileRef" v-if="openSettings.enableGlobalTurnstileCheck" v-model:value="cfToken" />
            <p v-if="formError" class="mail-form-error" role="alert">{{ formError }}</p>
            <template #action>
                <n-button data-testid="header-auth-func" class="mail-primary" :loading="pending" @click="authFunc" type="primary">
                    {{ t('ok') }}
                </n-button>
            </template>
        </n-modal>
</template>
