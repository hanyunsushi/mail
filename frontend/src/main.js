import { createApp } from 'vue'
import { createHead } from '@unhead/vue/client'

import { visibleTab } from './design/tabs'
import App from './App.vue'
import router from './router'
import i18n from './i18n'

const head = createHead()
const app = createApp(App)
app.directive('visible-tab', visibleTab)
app.use(i18n)
app.use(router)
app.use(head)
app.mount('#app')
