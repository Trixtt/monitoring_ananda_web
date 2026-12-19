<template>
  <div>
    <router-view />
    <Transition name="route-loader">
      <div v-if="routeLoading" class="route-loader" role="status" aria-live="polite">
        <div class="route-loader__box">
          <span class="route-loader__spinner"></span>
          <span>Memuat halaman...</span>
        </div>
      </div>
    </Transition>
    <ToastHost />
  </div>
</template>

<script setup>
import { onUnmounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import ToastHost from './components/ToastHost.vue'
import { useAuthStore } from './stores/auth'
import { useNotifStore } from './stores/notifikasi'

const auth = useAuthStore()
const notif = useNotifStore()
const router = useRouter()

// Penanda saat pindah halaman: muncul hanya jika unduh chunk berlangsung lama.
const routeLoading = ref(false)
let showTimer
let hideTimer
let safetyTimer

function stopTimers() {
  clearTimeout(showTimer)
  clearTimeout(hideTimer)
  clearTimeout(safetyTimer)
}

const unregisterBefore = router.beforeEach(() => {
  stopTimers()
  showTimer = setTimeout(() => {
    routeLoading.value = true
    safetyTimer = setTimeout(() => { routeLoading.value = false }, 10000)
  }, 200)
})

const unregisterAfter = router.afterEach(() => {
  stopTimers()
  hideTimer = setTimeout(() => { routeLoading.value = false }, 100)
})

const unregisterError = router.onError(() => {
  stopTimers()
  routeLoading.value = false
})

onUnmounted(() => {
  stopTimers()
  unregisterBefore()
  unregisterAfter()
  unregisterError()
})

watch(
  () => auth.isAuthenticated,
  (val) => {
    if (val) {
      notif.connect()
      notif.fetch()
      auth.me().catch(() => {})
    } else {
      notif.disconnect()
    }
  },
  { immediate: true }
)
</script>

<style scoped>
.route-loader {
  position: fixed;
  inset: 0;
  z-index: 300;
  display: grid;
  place-items: center;
  background: rgba(32, 32, 32, 0.55);
  backdrop-filter: blur(2px);
}
.route-loader__box {
  display: inline-flex;
  align-items: center;
  gap: 12px;
  padding: 12px 18px;
  border-radius: 999px;
  background: #202020;
  color: #f3f3f3;
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.25);
  font-size: 0.875rem;
}
.route-loader__spinner {
  width: 18px;
  height: 18px;
  border-radius: 50%;
  border: 2px solid rgba(163, 238, 255, 0.3);
  border-top-color: #a3eeff;
  animation: route-spin 0.7s linear infinite;
}
@keyframes route-spin {
  to { transform: rotate(360deg); }
}
.route-loader-enter-active,
.route-loader-leave-active {
  transition: opacity 0.2s ease;
}
.route-loader-enter-from,
.route-loader-leave-to {
  opacity: 0;
}
@media (prefers-reduced-motion: reduce) {
  .route-loader__spinner { animation: none; }
}
</style>
