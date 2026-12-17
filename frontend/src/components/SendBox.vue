<script setup>
import MailPagination from '@/design/MailPagination.vue'
import { watch, onMounted, ref, computed } from "vue";
import { useMessage } from 'naive-ui'
import { useScopedI18n } from '@/i18n/app'
import { useGlobalState } from '../store'
import { useReader } from '@/design/reader'
import { sanitizeHtml } from '../utils/sanitize-html'
import SentSummary from './SentSummary.vue'
import { SendRound } from '@vicons/material'

const message = useMessage()
const props = defineProps({
  enableUserDeleteEmail: {
    type: Boolean,
    default: false,
    required: false
  },
  showEMailFrom: {
    type: Boolean,
    default: false
  },
  fetchMailData: {
    type: Function,
    default: () => { },
    required: true
  },
  deleteMail: {
    type: Function,
    default: () => { },
    required: false
  },
})

const { mailboxSplitSize, beginRequest, loading } = useGlobalState()
const { pane, isMobile, range, curMail, drawer, read } = useReader(mailboxSplitSize)
const data = ref([])

const count = ref(0)
const fetched = ref(false)
const page = ref(1)
const pageSize = ref(20)


const sanitizedMailContent = computed(() => sanitizeHtml(curMail.value?.content));
const showCode = ref(false)

const multiActionMode = ref(false)
watch(isMobile, mobile => {
  if (mobile && multiActionMode.value) multiActionModeClick(false)
})

const { t } = useScopedI18n('components.SendBox')

watch([page, pageSize], async ([page, pageSize], [oldPage, oldPageSize]) => {
  if (page !== oldPage || pageSize !== oldPageSize) {
    await refresh();
  }
})

let generation = 0
const refresh = async () => {
  const request = ++generation
  try {
    const { results, count: totalCount } = await props.fetchMailData(
      pageSize.value, (page.value - 1) * pageSize.value
    );
    if (request !== generation) return
    data.value = results.map((item) => {
      try {
        const data = JSON.parse(item.raw);
        if (data.version == "v2") {
          item.to_mail = data.to_name ? `${data.to_name} <${data.to_mail}>` : data.to_mail;
          item.subject = data.subject;
          item.is_html = data.is_html;
          item.content = data.content;
          item.raw = JSON.stringify(data, null, 2);
        } else {
          item.to_mail = data?.personalizations?.map(
            (p) => p.to?.map((t) => t.email).join(',')
          ).join(';');
          item.subject = data.subject;
          item.is_html = (data.content[0]?.type != 'text/plain');
          item.content = data.content[0]?.value;
          item.raw = JSON.stringify(data, null, 2);
        }
      } catch (error) {
        console.log(error);
      }
      return item;
    });
    if (page.value === 1 || totalCount > 0) count.value = totalCount ?? 0
    fetched.value = true
    const current = data.value.find(row => row.id === curMail.value?.id)
    if (!current) curMail.value = null
    curMail.value = current || (!isMobile.value && data.value[0]) || null
  } catch (error) {
    if (request !== generation) return
    message.error(error.message || "error");
  }
};

const clickRow = (row) => {
  if (multiActionMode.value) row.checked = !row.checked
  else read(row)
}
watch(() => curMail.value?.id, () => { showCode.value = false })

const mailItemClass = (row) => {
  return curMail.value && row.id == curMail.value.id ? 'overlay' : '';
};

const onSpiltSizeChange = (size) => {
  mailboxSplitSize.value = size;
}

const deleteMail = async () => {
  try {
    await props.deleteMail(curMail.value.id);
    message.success(t("success"));
    curMail.value = null;
    await refresh();
  } catch (error) {
    message.error(error.message || "error");
  }
};

const showMultiActionMode = computed(() => {
  return props.enableUserDeleteEmail;
});

const multiActionModeClick = (enableMulti) => {
  if (enableMulti) {
    data.value.forEach((item) => {
      item.checked = false;
    });
    multiActionMode.value = true;
  } else {
    multiActionMode.value = false;
    data.value.forEach((item) => {
      item.checked = false;
    });
  }
}

const multiActionSelectAll = (checked) => {
  data.value.forEach((item) => {
    item.checked = checked;
  });
}

const multiActionDeleteMail = async () => {
  if (loading.value) return
  const finish = beginRequest()
  const deletedIds = new Set()
  try {
    const selectedMails = data.value.filter((item) => item.checked);
    if (selectedMails.length === 0) {
      message.error(t('pleaseSelectMail'));
      return;
    }
    for (const mail of selectedMails) {
      await props.deleteMail(mail.id)
      deletedIds.add(mail.id)
    }
    message.success(t("success"))
    await refresh()
  } catch (error) {
    data.value = data.value.filter(mail => !deletedIds.has(mail.id))
    count.value = Math.max(0, count.value - deletedIds.size)
    if (deletedIds.has(curMail.value?.id)) curMail.value = null
    message.error(error.message || "error")
  } finally {
    finish()
  }
}

onMounted(async () => {
  await refresh();
});
</script>

<template>
  <div ref="pane" class="mail-reader" data-design-id="mail-reader">
    <div v-if="!isMobile" class="left">
      <div style="margin-bottom: 10px;">
        <n-space v-if="multiActionMode">
          <n-button data-testid="send-box-multi-action-mode-click" @click="multiActionModeClick(false)" tertiary>
            {{ t('cancelMultiAction') }}
          </n-button>
          <n-button data-testid="send-box-multi-action-select-all" @click="multiActionSelectAll(true)" tertiary>
            {{ t('selectAll') }}
          </n-button>
          <n-button data-testid="send-box-multi-action-select-all-2" @click="multiActionSelectAll(false)" tertiary>
            {{ t('unselectAll') }}
          </n-button>
          <n-popconfirm v-if="enableUserDeleteEmail" @positive-click="multiActionDeleteMail">
            <template #trigger>
              <n-button data-testid="send-box-n-button" tertiary type="error">{{ t('delete') }}</n-button>
            </template>
            {{ t('deleteMailTip') }}
          </n-popconfirm>
        </n-space>
        <div v-else class="mail-tools">
          <n-button data-testid="send-box-multi-action-mode-click-2" v-if="showMultiActionMode" @click="multiActionModeClick(true)" type="primary" tertiary>
            {{ t('multiAction') }}
          </n-button>
          <MailPagination v-model:page="page" v-model:page-size="pageSize" :item-count="count"
              :page-sizes="[20, 50, 100]" />
          <n-button data-testid="send-box-refresh" @click="refresh" type="primary" tertiary>
            {{ t('refresh') }}
          </n-button>
        </div>
      </div>
      <n-split direction="horizontal" :max="range.max" :min="range.min" :resize-trigger-size="8"
        :size="range.size" :on-update:size="onSpiltSizeChange">
        <template #resize-trigger>
          <div class="split-handle">
            <div class="split-handle__grip" />
          </div>
        </template>
        <template #1>
          <div class="mail-list-scroll mail-list-compact">
            <n-list hoverable clickable>
              <n-list-item data-testid="send-box-n-list-item" v-for="row in data" :key="row.id" :data-row-id="row.id" role="button" tabindex="0"
                :aria-pressed="curMail?.id === row.id" @click="clickRow(row)"
                @keydown.enter.self.prevent="clickRow(row)" @keydown.space.self.prevent="clickRow(row)"
                :class="mailItemClass(row)">
                <template #prefix v-if="multiActionMode">
                  <n-checkbox data-testid="send-box-row-checked" v-model:checked="row.checked" @click.stop />
                </template>
                <SentSummary :mail="row" :show-sender="showEMailFrom" />
              </n-list-item>
            </n-list>
          </div>
        </template>
        <template #2>
          <n-card :bordered="false" embedded v-if="curMail" class="mail-item" :title="curMail.subject">
            <SentSummary :mail="curMail" show-sender detail />
            <n-space>
              <n-button data-testid="send-box-show-code" size="small" tertiary type="info" @click="showCode = !showCode">
                {{ t('showCode') }}
              </n-button>
              <n-popconfirm v-if="enableUserDeleteEmail" @positive-click="deleteMail">
                <template #trigger>
                  <n-button data-testid="send-box-n-button-2" tertiary type="error" size="small">{{ t('delete') }}</n-button>
                </template>
                {{ t('deleteMailTip') }}
              </n-popconfirm>
            </n-space>
            <pre v-if="showCode" style="margin-top: 10px;">{{ curMail.raw }}</pre>
            <pre v-else-if="!curMail.is_html" style="margin-top: 10px;">{{ curMail.content }}</pre>
            <div v-else class="sent-html" v-html="sanitizedMailContent"></div>
          </n-card>
          <n-card :bordered="false" embedded class="mail-item" v-else>
            <n-result v-if="fetched" status="info" :title="count === 0 ? t('emptySent') : t('pleaseSelectMail')">
              <template #icon>
                <n-icon :component="SendRound" :size="100" />
              </template>
            </n-result>
          </n-card>
        </template>
      </n-split>
    </div>
    <div class="left" v-else>
      <div class="mail-tools mobile-tools">
        <MailPagination v-model:page="page" v-model:page-size="pageSize" :item-count="count" simple />
        <n-button data-testid="send-box-refresh-2" text @click="refresh" size="small">
          {{ t('refresh') }}
        </n-button>
      </div>
      <div class="mail-list-scroll mail-list-compact">
        <n-empty v-if="fetched && !data.length" class="mail-empty" :description="t('emptySent')" />
        <n-list hoverable clickable>
          <n-list-item data-testid="send-box-n-list-item-2" v-for="row in data" :key="row.id" :data-row-id="row.id" role="button" tabindex="0"
                :aria-pressed="curMail?.id === row.id" @click="clickRow(row)"
                @keydown.enter.self.prevent="clickRow(row)" @keydown.space.self.prevent="clickRow(row)">
            <SentSummary :mail="row" :show-sender="showEMailFrom" />
          </n-list-item>
        </n-list>
      </div>
      <n-drawer v-model:show="drawer" class="mail-sheet" placement="bottom" height="min(90dvh, 920px)">
        <n-drawer-content :title="curMail ? curMail.subject : ''" closable>
          <n-card v-if="curMail" :bordered="false" embedded style="overflow: auto;">
            <SentSummary :mail="curMail" show-sender detail />
            <n-space>
              <n-button data-testid="send-box-show-code-2" size="small" tertiary type="info" @click="showCode = !showCode">
                {{ t('showCode') }}
              </n-button>
              <n-popconfirm v-if="enableUserDeleteEmail" @positive-click="deleteMail">
                <template #trigger>
                  <n-button data-testid="send-box-n-button-3" tertiary type="error" size="small">{{ t('delete') }}</n-button>
                </template>
                {{ t('deleteMailTip') }}
              </n-popconfirm>
            </n-space>
            <pre v-if="showCode" style="margin-top: 10px;">{{ curMail.raw }}</pre>
            <pre v-else-if="!curMail.is_html" style="margin-top: 10px;">{{ curMail.content }}</pre>
            <div v-else class="sent-html" v-html="sanitizedMailContent"></div>
          </n-card>
        </n-drawer-content>
      </n-drawer>
    </div>
  </div>
</template>

<style scoped>
.left {
  text-align: left;
}


pre {white-space:pre-wrap;overflow-wrap:anywhere}
.sent-html {margin-top:10px;overflow:auto;overflow-wrap:anywhere}
.sent-html :deep(img) {max-width:100%;height:auto}
</style>
