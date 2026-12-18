<script setup>
import WorkspaceNav from '@/design/WorkspaceNav.vue'
import { useSessionStorage } from '@vueuse/core'
import { useFormAction } from '@/design/form-action'
import { useWorkspaceTabs } from '@/design/tabs'
import { computed, defineAsyncComponent, onMounted, ref } from 'vue';
import { useScopedI18n } from '@/i18n/app'
import { useRouter } from 'vue-router'

import { useGlobalState } from '../store'
import { api } from '../api'
import { getRouterPathWithLang, hashPassword } from '../utils'
import Turnstile from '../components/Turnstile.vue'

import SenderAccess from './admin/SenderAccess.vue'
import Statistics from "./admin/Statistics.vue"
import SendBox from './admin/SendBox.vue';
import Account from './admin/Account.vue';
import CreateAccount from './admin/CreateAccount.vue';
import AccountSettings from './admin/AccountSettings.vue';
import UserManagement from './admin/UserManagement.vue';
import UserSettings from './admin/UserSettings.vue';
import UserOauth2Settings from './admin/UserOauth2Settings.vue';
import RoleAddressConfig from './admin/RoleAddressConfig.vue';
import Mails from './admin/Mails.vue';
import MailsUnknow from './admin/MailsUnknow.vue';
import About from './common/About.vue';
import Maintenance from './admin/Maintenance.vue';
import DatabaseManager from './admin/DatabaseManager.vue';
import Appearance from './common/Appearance.vue';
import Telegram from './admin/Telegram.vue';
import Webhook from './admin/Webhook.vue';
import MailWebhook from './admin/MailWebhook.vue';
import WorkerConfig from './admin/WorkerConfig.vue';
import IpBlacklistSettings from './admin/IpBlacklistSettings.vue';
import AiExtractSettings from './admin/AiExtractSettings.vue';
import RedeemCodes from './admin/RedeemCodes.vue';

const {
  adminAuth, showAdminAuth, adminTab, adminMailView, loading, beginRequest,
  globalTabplacement, showAdminPage, userSettings,
  openSettings, showUserSystem
} = useGlobalState()

const message = useMessage()
const router = useRouter()

const SendMail = defineAsyncComponent(() => {
  const finish = beginRequest()
  return import('./admin/SendMail.vue').finally(finish)
});

const cfToken = ref('')
const turnstileRef = ref(null)

const tmpAdminAuth = ref('')
const { pending, formError, submit } = useFormAction([tmpAdminAuth])
const authFunc = () => submit(async () => {
    const password = tmpAdminAuth.value
    if (!password) {
      formError.value = t('accessTip')
      return
    }
    await api.fetch('/open_api/admin_login', {
      method: 'POST',
      body: JSON.stringify({
        password: await hashPassword(password),
        cf_token: cfToken.value
      })
    });
    adminAuth.value = password;
    location.reload()
}, () => turnstileRef.value?.refresh?.())

const showLogoutModal = ref(false)

const handleLogout = async () => {
  // 清空管理员认证
  adminAuth.value = '';
  // 重置管理员相关状态
  showAdminAuth.value = false;
  adminTab.value = 'account';
  // 显示成功提示并跳转
  message.success(t('logoutSuccess'));
  await router.push(getRouterPathWithLang('/', locale.value));
}

const { t, locale } = useScopedI18n('views.Admin')
const { t: inboxT } = useScopedI18n('views.Index')

// 二级侧边栏。两个层级共用同一份菜单和权限判断，重名子页以所属分区区分。
const sections = useSessionStorage('mailAdminSections', {})
function leaf(value, label, component) {
  return { value, label: t(label), component }
}
function group(value, label, entries) {
  const children = entries.filter(Boolean).map(item => ({ ...item, value: value + '/' + item.value }))
  const remembered = value === 'mails' ? adminMailView.value : sections.value?.[value]
  const selected = children.find(item => item.value === value + '/' + remembered)?.value ?? children[0].value
  return { value, label: t(label), children, selected }
}
const items = computed(() => [
  group('qucickSetup', 'qucickSetup', [
    leaf('database', 'database', DatabaseManager),
    leaf('account_settings', 'mailbox_settings', AccountSettings),
    showUserSystem.value && leaf('user_settings', 'user_settings', UserSettings),
    leaf('workerconfig', 'workerconfig', WorkerConfig),
  ]),
  group('account', 'mailbox_management', [
    leaf('account', 'mailbox_list', Account),
    leaf('account_create', 'mailbox_create', CreateAccount),
    leaf('account_settings', 'mailbox_settings', AccountSettings),
    leaf('senderAccess', 'senderAccess', SenderAccess),
    leaf('ipBlacklistSettings', 'ipBlacklistSettings', IpBlacklistSettings),
    leaf('aiExtractSettings', 'aiExtractSettings', AiExtractSettings),
    leaf('webhook', 'webhookSettings', Webhook),
  ]),
  showUserSystem.value && group('user', 'user', [
    leaf('user_management', 'user_management', UserManagement),
    leaf('user_settings', 'user_settings', UserSettings),
    leaf('userOauth2Settings', 'userOauth2Settings', UserOauth2Settings),
    leaf('roleAddressConfig', 'roleAddressConfig', RoleAddressConfig),
  ]),
  group('mails', 'mails', [
    { value: 'mails', label: inboxT('inbox'), component: Mails },
    leaf('unknow', 'unknow', MailsUnknow),
    leaf('sendBox', 'sendBox', SendBox),
    leaf('sendMail', 'sendMail', SendMail),
    leaf('mailWebhook', 'mailWebhook', MailWebhook),
  ]),
  leaf('telegram', 'telegram', Telegram),
  leaf('statistics', 'statistics', Statistics),
  openSettings.value.enableRedeemCode && leaf('redeemCodes', 'redeemCodes', RedeemCodes),
  group('maintenance', 'maintenance', [
    leaf('database', 'database', DatabaseManager),
    leaf('workerconfig', 'workerconfig', WorkerConfig),
    leaf('maintenance', 'maintenance', Maintenance),
  ]),
  leaf('appearance', 'appearance', Appearance),
  leaf('adminAccount', 'adminAccount'),
  leaf('about', 'about', About),
].filter(Boolean))
const tabPlacement = useWorkspaceTabs(adminTab, globalTabplacement, openSettings, 'account', items)
const current = computed(() => items.value.find(item => item.value === adminTab.value))
const page = computed({
  get: () => current.value?.selected ?? adminTab.value,
  set: value => {
    const [section, child] = value.split('/')
    if (section === 'mails') adminMailView.value = child
    else if (child) sections.value = { ...sections.value, [section]: child }
    adminTab.value = section
  },
})
const activeScreen = computed(() => current.value?.children
  ? current.value.children.find(child => child.value === page.value)?.component
  : current.value?.component)

const showAdminPasswordModal = computed(() => !showAdminPage.value || showAdminAuth.value)
const { t: headerT } = useScopedI18n('views.Header')
// 判断是否通过 admin password 登录（而非用户管理员权限）
const isAdminPasswordLogin = computed(() => !!adminAuth.value)

// 获取当前登录方式
const currentLoginMethod = computed(() => {
  if (adminAuth.value) {
    return t('loginViaPassword');
  } else if (userSettings.value.is_admin) {
    return t('loginViaUserAdmin');
  } else if (openSettings.value.disableAdminPasswordCheck) {
    return t('loginViaDisabledCheck');
  }
  return '';
})

onMounted(async () => {
  // make sure openSettings is fetched for turnstile check
  if (!openSettings.value.fetched) await api.getOpenSettings(message);
  // make sure user_id is fetched
  if (!userSettings.value.user_id) await api.getUserSettings(message);
})
</script>

<template>
  <div v-if="openSettings.fetched && userSettings.fetched">
    <n-modal :show="showAdminPasswordModal" :closable="false" :closeOnEsc="false" :maskClosable="false"
      preset="dialog" :title="t('accessHeader')">
      <p>{{ t('accessTip') }}</p>
      <n-input data-testid="admin-tmp-admin-auth" v-model:value="tmpAdminAuth" type="password" :input-props="{ autocomplete: 'current-password' }" :disabled="pending" show-password-on="click" @keyup.enter="authFunc" />
      <Turnstile ref="turnstileRef" v-if="openSettings.enableGlobalTurnstileCheck" v-model:value="cfToken" />
      <p v-if="formError" class="mail-form-error" role="alert">{{ formError }}</p>
      <template #action>
        <n-button text data-testid="admin-home" @click="router.replace(getRouterPathWithLang('/', locale))">
          {{ headerT('mailbox') }}
        </n-button>
        <n-button class="mail-primary" data-testid="admin-login" @click="authFunc" type="primary" :loading="pending">
          {{ t('ok') }}
        </n-button>
      </template>
    </n-modal>
    <WorkspaceNav v-if="showAdminPage" v-model="page" :items="items" :placement="tabPlacement" :label="headerT('admin')">
      <template v-if="page === 'adminAccount'">
        <div class="admin-identity">
          <n-card style="width: min(100%, 600px);">
            <n-space vertical>
              <n-text strong>{{ t('loginMethod') }}</n-text>
              <n-text>{{ currentLoginMethod }}</n-text>
              <n-divider v-if="isAdminPasswordLogin" />
              <n-button data-testid="admin-show-logout-modal" v-if="isAdminPasswordLogin" type="warning" @click="showLogoutModal = true" block>
                {{ t('logout') }}
              </n-button>
            </n-space>
          </n-card>
        </div>
      </template>
      <component v-else-if="activeScreen" :is="activeScreen" :key="page" />
    </WorkspaceNav>
    <n-modal v-model:show="showLogoutModal" preset="dialog" :title="t('logoutConfirmTitle')">
      <p>{{ t('logoutConfirmContent') }}</p>
      <template #action>
        <n-button data-testid="admin-handle-logout" :loading="loading" @click="handleLogout" size="small" tertiary type="warning">
          {{ t('confirm') }}
        </n-button>
      </template>
    </n-modal>
  </div>
</template>

<style scoped>
/* 展示卡片。账户信息在窄屏保持正文宽度。 */
.admin-identity { display:flex; justify-content:center; }
</style>
