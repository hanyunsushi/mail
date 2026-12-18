<script setup>
import SfIcon from '@/design/components/SfIcon.vue'
import WorkspaceNav from '@/design/WorkspaceNav.vue'
import { useWorkspaceTabs } from '@/design/tabs'
import { computed, defineAsyncComponent, watch } from 'vue'
import { useScopedI18n } from '@/i18n/app'
import { useRoute } from 'vue-router'

import { useGlobalState } from '../store'
import { api } from '../api'
import { useIsMobile } from '../utils/composables'

import AddressBar from './index/AddressBar.vue';
import MailBox from '../components/MailBox.vue';
import SendBox from '../components/SendBox.vue';
import AutoReply from './index/AutoReply.vue';
import AccountSettings from './index/AccountSettings.vue';
import Appearance from './common/Appearance.vue';
import Webhook from './index/Webhook.vue';
import Attachment from './index/Attachment.vue';
import About from './common/About.vue';
import SimpleIndex from './index/SimpleIndex.vue';

const { beginRequest, settings, openSettings, indexTab, globalTabplacement, useSimpleIndex } = useGlobalState()

const message = useMessage()
const route = useRoute()
const isMobile = useIsMobile()

const SendMail = defineAsyncComponent(() => {
  const finish = beginRequest()
  return import('./index/SendMail.vue').finally(finish)
});

const { t } = useScopedI18n('views.Index')

const fetchMailData = async (limit, offset) => {
  if (mailIdQuery.value > 0) {
    const singleMail = await api.fetch(`/api/mail/${mailIdQuery.value}`);
    if (singleMail) return { results: [singleMail], count: 1 };
    return { results: [], count: 0 };
  }
  return await api.fetch(`/api/mails?limit=${limit}&offset=${offset}`);
};

const deleteMail = async (curMailId) => {
  await api.fetch(`/api/mails/${curMailId}`, { method: 'DELETE' });
};

const updateMailReadStatus = async (id, isUnread) => {
  await api.fetch(`/api/mails/${id}/read`, {
    method: 'PATCH',
    body: JSON.stringify({ isUnread }),
    showLoading: false
  })
}

const deleteSenboxMail = async (curMailId) => {
  await api.fetch(`/api/sendbox/${curMailId}`, { method: 'DELETE' });
};

const fetchSenboxData = async (limit, offset) => {
  return await api.fetch(`/api/sendbox?limit=${limit}&offset=${offset}`);
};

const saveToS3 = async (mail_id, filename, blob) => {
  try {
    const { url } = await api.fetch(`/api/attachment/put_url`, {
      method: 'POST',
      body: JSON.stringify({ key: `${mail_id}/${filename}` })
    });
    // upload to s3 by formdata
    const formData = new FormData();
    formData.append(filename, blob);
    await fetch(url, {
      method: 'PUT',
      body: formData
    });
    message.success(t('saveToS3Success'));
  } catch (error) {
    console.error(error);
    message.error(error.message || "save to s3 error");
  }
}

const mailBoxKey = ref("")
const mailIdQuery = ref("")
const showMailIdQuery = ref(false)

const queryMail = () => {
  mailBoxKey.value = Date.now();
}

watch(() => route.query.mail_id, id => {
  showMailIdQuery.value = Boolean(id)
  mailIdQuery.value = id || ''
  queryMail()
}, { immediate: true })
const { t: navT } = useScopedI18n('views.Header')
const items = computed(() => [
  { value: 'mailbox', label: t('inbox') },
  openSettings.value.enableSendMail && { value: 'sendbox', label: t('sendbox') },
  openSettings.value.enableSendMail && { value: 'sendmail', label: t('sendmail') },
  { value: 'accountSettings', label: t('mailboxSettings') },
  { value: 'appearance', label: t('appearance') },
  openSettings.value.enableAutoReply && { value: 'auto_reply', label: t('auto_reply') },
  openSettings.value.enableWebhook && { value: 'webhook', label: t('webhookSettings') },
  openSettings.value.isS3Enabled && { value: 's3_attachment', label: t('s3Attachment') },
  openSettings.value.enableIndexAbout && { value: 'about', label: t('about') },
].filter(Boolean))
const tabPlacement = useWorkspaceTabs(indexTab, globalTabplacement, openSettings, 'mailbox', items)
</script>

<template>
  <div>
    <div v-if="useSimpleIndex">
      <SimpleIndex />
    </div>
    <div v-else>
      <AddressBar />
      <WorkspaceNav v-if="settings.address" :items="items" :label="navT('mailbox')" v-model="indexTab" :placement="tabPlacement">
        <template #extra v-if="!isMobile">
          <n-button data-testid="index-use-simple-index" @click="useSimpleIndex = true" tertiary size="small">
            <template #icon>
              <n-icon><SfIcon name="compact" /></n-icon>
            </template>
            {{ t('enterSimpleMode') }}
          </n-button>
        </template>
        <template v-if="indexTab === 'mailbox'">
          <div v-if="showMailIdQuery" style="margin-bottom: 10px;">
            <n-input-group>
              <n-input data-testid="index-mail-id-query" v-model:value="mailIdQuery" />
              <n-button data-testid="index-query-mail" @click="queryMail" type="primary" tertiary>
                {{ t('query') }}
              </n-button>
            </n-input-group>
          </div>
          <MailBox :key="mailBoxKey" :showEMailTo="false" :showReply="openSettings.enableSendMail" :showSaveS3="openSettings.isS3Enabled"
            :saveToS3="saveToS3" :enableUserDeleteEmail="openSettings.enableUserDeleteEmail"
            :fetchMailData="fetchMailData" :deleteMail="deleteMail" :showFilterInput="true"
            :enableMailReadStatus="openSettings.enableMailReadStatus" :updateMailReadStatus="updateMailReadStatus"
            :enableMailProcessing="settings.enableMailProcessing || settings.enableCustomMailProcessing" />
        </template>
        <template v-if="indexTab === 'sendbox' && openSettings.enableSendMail">
          <SendBox :fetchMailData="fetchSenboxData" :enableUserDeleteEmail="openSettings.enableUserDeleteEmail"
            :deleteMail="deleteSenboxMail" />
        </template>
        <template v-if="indexTab === 'sendmail' && openSettings.enableSendMail">
          <SendMail />
        </template>
        <template v-if="indexTab === 'accountSettings'">
          <AccountSettings />
        </template>
        <template v-if="indexTab === 'appearance'">
          <Appearance :showUseSimpleIndex="true" />
        </template>
        <template v-if="indexTab === 'auto_reply' && openSettings.enableAutoReply">
          <AutoReply />
        </template>
        <template v-if="indexTab === 'webhook' && openSettings.enableWebhook">
          <Webhook />
        </template>
        <template v-if="indexTab === 's3_attachment' && openSettings.isS3Enabled">
          <Attachment />
        </template>
        <template v-if="indexTab === 'about' && openSettings.enableIndexAbout">
          <About />
        </template>
      </WorkspaceNav>
    </div>
  </div>
</template>
