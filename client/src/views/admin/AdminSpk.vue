<template>
  <div class="space-y-6 max-w-5xl mx-auto">
    <div class="text-center">
      <h1 class="page-title">Konfigurasi SPK</h1>
      <p class="page-subtitle">Atur bobot kriteria, interval klasifikasi, dan ambang rekomendasi metode SAW</p>
    </div>

    <div v-if="loading"><LoadingState /></div>

    <form v-else @submit.prevent="save" class="grid md:grid-cols-2 gap-6 items-stretch">
      <div class="card p-6 flex flex-col h-full min-w-0">
        <h2 class="font-title-lg text-deep-navy dark:text-midnight-text mb-4">Bobot Kriteria</h2>
        <p class="font-body-md text-on-surface-variant dark:text-midnight-muted text-sm mb-4">
          Jumlah bobot harus 100%. Nilai bawaan adalah 4:4:5.
        </p>
        <div class="flex flex-1 flex-col space-y-4 lg:space-y-5">
          <div v-for="b in bobotFields" :key="b.key">
            <div class="flex justify-between font-label-md mb-1">
              <span class="text-on-surface-variant dark:text-midnight-muted">{{ b.label }}</span>
              <span class="text-deep-navy dark:text-midnight-text">{{ b.value }}%</span>
            </div>
            <input :value="b.value" type="range" min="0" max="100" step="1" class="w-full accent-dark-teal" :aria-label="`Bobot ${b.label}`" @input="setBobot(b.key, $event)" />
            <p class="font-label-sm text-on-surface-variant dark:text-midnight-muted mt-1">
              Skala bobot:
              <span class="font-label-md text-deep-navy dark:text-midnight-text">{{ b.mentah }}/{{ b.proporsi }}</span>
              <span class="ml-1">(bobot mentah / proporsi, total mentah 13)</span>
            </p>
          </div>
          <div class="flex items-center justify-between rounded-lg px-4 py-3 font-label-md" :class="total === 100 ? 'bg-status-aman/10 text-status-aman' : 'bg-status-berisiko/10 text-status-berisiko'">
            <span>Total Bobot</span>
            <span>{{ total }}%</span>
          </div>
          <button type="button" class="btn-secondary w-full mt-auto" :disabled="saving || resetting" @click="resetBobot">
            <span class="material-symbols-outlined text-[18px]">restart_alt</span>
            Reset ke 4:4:5
          </button>
        </div>
      </div>

      <div class="card p-6 flex flex-col h-full min-w-0">
        <h2 class="font-title-lg text-deep-navy dark:text-midnight-text mb-4">Interval Klasifikasi</h2>
        <p class="font-body-md text-on-surface-variant dark:text-midnight-muted text-sm mb-4">
          Tentukan batas bawah tiap kondisi memakai skor 0–1. Skor di atas batas masuk ke kategori tersebut.
        </p>
        <div class="space-y-4 lg:space-y-5">
          <div>
            <label class="label">Batas Bawah "Baik / Aman"</label>
            <NumberInput v-model.number="form.intervalBaikBawah" min="0" max="1" step="0.01" />
          </div>
          <div>
            <label class="label">Batas Bawah "Perlu Perhatian"</label>
            <NumberInput v-model.number="form.intervalPerhatianBawah" min="0" max="1" step="0.01" />
          </div>
          <div>
            <label class="label">Batas Bawah "Berisiko"</label>
            <NumberInput v-model.number="form.intervalBerisikoBawah" min="0" max="1" step="0.01" />
          </div>
          <div class="flex items-start gap-2 rounded-lg bg-surface-container-low dark:bg-white/5 px-4 py-3 font-label-sm text-on-surface-variant dark:text-midnight-muted">
            <span class="material-symbols-outlined text-[18px] text-dark-teal dark:text-light-teal shrink-0">info</span>
            <span>Urutan batas: Baik/Aman &gt; Perlu Perhatian &gt; Berisiko. Nilai bawaan 0,67 / 0,34 / 0.</span>
          </div>
        </div>
      </div>

      <div class="card p-6 flex flex-col h-full min-w-0">
        <h2 class="font-title-lg text-deep-navy dark:text-midnight-text mb-4">Ambang Rekomendasi</h2>
        <p class="font-body-md text-on-surface-variant dark:text-midnight-muted text-sm mb-4">
          Skor di bawah ambang memicu rekomendasi untuk kriteria tersebut. Nilai bawaan:
          0,65 akademik, 0,65 sikap, dan 0,80 kehadiran.
        </p>
        <div class="space-y-4 lg:space-y-5">
          <div>
            <label class="label">Ambang Akademik</label>
            <NumberInput v-model.number="form.ambangAkademik" min="0" max="1" step="0.01" />
          </div>
          <div>
            <label class="label">Ambang Sikap</label>
            <NumberInput v-model.number="form.ambangSikap" min="0" max="1" step="0.01" />
          </div>
          <div>
            <label class="label">Ambang Kehadiran</label>
            <NumberInput v-model.number="form.ambangKehadiran" min="0" max="1" step="0.01" />
          </div>
        </div>
      </div>

      <div class="card p-6 flex flex-col h-full min-w-0">
        <h2 class="font-title-lg text-deep-navy dark:text-midnight-text mb-4">Aturan Mata Pelajaran</h2>
        <p class="font-body-md text-on-surface-variant dark:text-midnight-muted text-sm mb-4">
          Memakai skala nilai 0–100. Rata-rata mapel di bawah KKM mendapat rekomendasi bimbingan;
          rata-rata yang mencapai ambang unggul mendapat rekomendasi pengayaan. Bawaan: KKM 70 dan unggul 85.
        </p>
        <div class="space-y-4 lg:space-y-5">
          <div>
            <label class="label">KKM Mata Pelajaran</label>
            <NumberInput v-model.number="form.kkmMapel" min="0" max="100" step="1" />
          </div>
          <div>
            <label class="label">Ambang Unggul Mata Pelajaran</label>
            <NumberInput v-model.number="form.ambangUnggul" min="0" max="100" step="1" />
          </div>
        </div>
      </div>

      <p v-if="error" class="rounded-md bg-error-container text-on-error-container px-3 py-2 font-label-md md:col-span-2 text-center">{{ error }}</p>

      <div class="flex items-center justify-center gap-3 md:col-span-2">
        <button class="btn-primary" :disabled="saving">
          <span v-if="saving" class="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
          <span class="material-symbols-outlined text-[18px]" v-else>save</span>
          Simpan Pengaturan
        </button>
        <button type="button" class="btn-secondary" @click="load">
          <span class="material-symbols-outlined text-[18px]">refresh</span>
          Reset Form
        </button>
      </div>
    </form>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import api from '../../services/api'
import { useToastStore } from '../../stores/toast'
import LoadingState from '../../components/LoadingState.vue'
import NumberInput from '../../components/NumberInput.vue'

const toast = useToastStore()
const loading = ref(true)
const saving = ref(false)
const resetting = ref(false)
const error = ref('')
// Slider hanya menyimpan persentase bulat untuk tampilan. Penanda ini
// mencegah nilai presisi backend (4/13, 4/13, 5/13) ikut dibulatkan saat
// admin menyimpan perubahan interval tanpa menyentuh bobot.
const bobotDiubah = ref(false)

const form = ref({
  bobotAkademik: 31,
  bobotKehadiran: 31,
  bobotSikap: 38,
  intervalBaikBawah: 0.67,
  intervalPerhatianBawah: 0.34,
  intervalBerisikoBawah: 0,
  ambangAkademik: 0.65,
  ambangSikap: 0.65,
  ambangKehadiran: 0.8,
  kkmMapel: 70,
  ambangUnggul: 85
})

const bobotFields = computed(() => [
  { key: 'bobotAkademik', label: 'Nilai Akademik', value: form.value.bobotAkademik },
  { key: 'bobotKehadiran', label: 'Kehadiran', value: form.value.bobotKehadiran },
  { key: 'bobotSikap', label: 'Sikap', value: form.value.bobotSikap }
].map((b) => ({
  ...b,
  // Proporsi dibulatkan untuk tampilan; bobot mentah dikonversi kembali
  // ke skala total 13, sehingga keadaan bawaan terbaca 4/0,31 dan 5/0,38.
  mentah: Math.round((b.value * 13) / 100),
  proporsi: (b.value / 100).toFixed(2).replace('.', ',')
})))

const total = computed(() => bobotFields.value.reduce((a, b) => a + b.value, 0))

function setBobot(key, event) {
  // computed bobotFields hanya berisi salinan nilai; tulis langsung ke form
  // agar perubahan slider benar-benar ikut terkirim saat simpan.
  form.value[key] = Number(event.target.value)
  bobotDiubah.value = true
}

async function load() {
  loading.value = true
  try {
    const { data } = await api.get('/admin/spk')
    const s = data.setting
    form.value = {
      bobotAkademik: Math.round(Number(s.bobotAkademik) * 100),
      bobotKehadiran: Math.round(Number(s.bobotKehadiran) * 100),
      bobotSikap: Math.round(Number(s.bobotSikap) * 100),
      intervalBaikBawah: Number(s.intervalBaikBawah),
      intervalPerhatianBawah: Number(s.intervalPerhatianBawah),
      intervalBerisikoBawah: Number(s.intervalBerisikoBawah),
      ambangAkademik: Number(s.ambangAkademik ?? 0.65),
      ambangSikap: Number(s.ambangSikap ?? 0.65),
      ambangKehadiran: Number(s.ambangKehadiran ?? 0.8),
      kkmMapel: Number(s.kkmMapel ?? 70),
      ambangUnggul: Number(s.ambangUnggul ?? 85)
    }
    bobotDiubah.value = false
  } finally {
    loading.value = false
  }
}

async function save() {
  error.value = ''
  if (total.value !== 100) {
    error.value = `Total bobot harus 100%. Saat ini ${total.value}%.`
    return
  }
  if (!(form.value.intervalBaikBawah > form.value.intervalPerhatianBawah &&
        form.value.intervalPerhatianBawah > form.value.intervalBerisikoBawah)) {
    error.value = 'Interval harus berurutan: Baik > Perhatian > Berisiko.'
    return
  }
  if ([form.value.kkmMapel, form.value.ambangUnggul].some((v) => !Number.isFinite(Number(v)) || Number(v) < 0 || Number(v) > 100)) {
    error.value = 'KKM dan ambang unggul harus antara 0 dan 100.'
    return
  }
  if (Number(form.value.ambangUnggul) <= Number(form.value.kkmMapel)) {
    error.value = 'Ambang unggul harus lebih besar dari KKM mapel.'
    return
  }
  saving.value = true
  try {
    const payload = {
      intervalBaikBawah: form.value.intervalBaikBawah,
      intervalPerhatianBawah: form.value.intervalPerhatianBawah,
      intervalBerisikoBawah: form.value.intervalBerisikoBawah,
      ambangAkademik: form.value.ambangAkademik,
      ambangSikap: form.value.ambangSikap,
      ambangKehadiran: form.value.ambangKehadiran,
      kkmMapel: form.value.kkmMapel,
      ambangUnggul: form.value.ambangUnggul
    }
    // Kirim bobot hanya bila admin benar-benar mengubah slider. Jika tidak,
    // backend mempertahankan rasio presisi 4/13, 4/13, 5/13.
    if (bobotDiubah.value) {
      payload.bobotAkademik = form.value.bobotAkademik / 100
      payload.bobotKehadiran = form.value.bobotKehadiran / 100
      payload.bobotSikap = form.value.bobotSikap / 100
    }
    await api.put('/admin/spk', payload)
    toast.success('Pengaturan SPK disimpan.')
    await load()
  } catch (e) {
    error.value = e.response?.data?.message || 'Gagal menyimpan pengaturan.'
  } finally {
    saving.value = false
  }
}

async function resetBobot() {
  resetting.value = true
  error.value = ''
  try {
    // Nilai presisi dikirim langsung, bukan hasil pembulatan 31/100.
    await api.put('/admin/spk', {
      bobotAkademik: 4 / 13,
      bobotKehadiran: 4 / 13,
      bobotSikap: 5 / 13
    })
    toast.success('Bobot dikembalikan ke rasio 4:4:5.')
    await load()
  } catch (e) {
    error.value = e.response?.data?.message || 'Gagal mereset bobot.'
  } finally {
    resetting.value = false
  }
}

onMounted(load)
</script>
