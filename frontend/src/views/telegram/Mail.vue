<script setup>
import { ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useScopedI18n } from '@/i18n/app'
import { useGlobalState } from '../../store'
import { api } from '../../api'
import { processItem, releaseAttachments } from '../../utils/email-parser'
import MailContentRenderer from '../../components/MailContentRenderer.vue'

const { telegramApp, beginRequest, adminAuth, userSettings } = useGlobalState()
const { t } = useScopedI18n('views.index.SimpleIndex')
const route = useRoute()
const curMail = ref(null)
const failed = ref(false)
const pending = ref(false)

watch([
    () => telegramApp.value?.initData,
    () => route.query.mail_id,
    () => !telegramApp.value?.initData && !!(adminAuth.value || userSettings.value.is_admin),
], async ([initData, mailId, admin], _, onCleanup) => {
    curMail.value = null
    failed.value = false
    pending.value = false
    if ((!initData && !admin) || !mailId) return
    let disposed = false
    let mail
    onCleanup(() => {
        disposed = true
        releaseAttachments(mail)
    })
    const finish = beginRequest()
    pending.value = true
    try {
        const res = await api.fetch('/telegram/get_mail', {
            method: 'POST',
            body: JSON.stringify({ initData, mailId }),
        })
        if (disposed || !res?.raw) return
        mail = await processItem(res)
        if (disposed) releaseAttachments(mail)
        else curMail.value = mail
    } catch {
        if (!disposed) failed.value = true
    } finally {
        if (!disposed) pending.value = false
        finish()
    }
}, { immediate: true })
</script>

<template>
    <section class="telegram-reader" data-design-id="telegram-reader" :aria-busy="pending">
        <n-card v-if="curMail" :bordered="false" embedded :title="curMail.subject">
            <MailContentRenderer :mail="curMail" :showEMailTo="false" />
        </n-card>
        <n-alert v-else-if="failed" type="error">{{ t('fetchFailed') }}</n-alert>
        <n-empty v-else-if="!pending" :description="t('noMails')" />
    </section>
</template>

<style scoped>
.telegram-reader { max-width: 800px; margin-inline: auto; text-align: start; }
</style>
