import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'
import { useThemeStore } from './stores/theme'
import { useUiStore } from './stores/ui'
import { setSeo } from './utils/seo'
import '@fontsource/hanken-grotesk/latin-400.css'
import '@fontsource/hanken-grotesk/latin-400-italic.css'
import '@fontsource/hanken-grotesk/latin-500.css'
import '@fontsource/hanken-grotesk/latin-600.css'
import '@fontsource/hanken-grotesk/latin-700.css'
import '@fontsource/hanken-grotesk/latin-800.css'
import 'material-symbols/outlined.css'
import './assets/main.css'

function hideBootScreen() {
  window.removeEventListener('error', hideBootScreen)
  const boot = document.getElementById('app-loading')
  if (!boot || boot.dataset.done) return
  boot.dataset.done = '1'
  boot.classList.add('is-hidden')
  window.setTimeout(() => boot.remove(), 400)
}

window.addEventListener('error', hideBootScreen)

if (document.fonts?.load) {
  document.fonts
    .load('1rem "Material Symbols Outlined"')
    .then(() => document.documentElement.classList.add('icons-ready'))
    .catch(() => {})
}

router.afterEach((to) => {
  const noindex = !to.meta.public || Boolean(to.meta.noindex)
  setSeo({
    title: to.meta.title ? `${to.meta.title} - SD Negeri 4 Keling` : undefined,
    description: to.meta.description,
    path: to.fullPath.split('?')[0],
    noindex
  })
})

const app = createApp(App)
app.use(createPinia())

useThemeStore().initTheme()
useUiStore().initSidebar()

app.use(router)
app.mount('#app')

// Tutup splash setelah rute awal dan font siap, dengan batas waktu agar jaringan lambat tidak menggantung.
let bootTimeout
const bootTimeoutPromise = new Promise((resolve) => {
  bootTimeout = window.setTimeout(resolve, 2500)
})

Promise.race([
  Promise.all([router.isReady(), document.fonts?.ready ?? Promise.resolve()]),
  bootTimeoutPromise
])
  .catch(() => {})
  .finally(() => {
    window.clearTimeout(bootTimeout)
    window.requestAnimationFrame(() => window.requestAnimationFrame(hideBootScreen))
  })
