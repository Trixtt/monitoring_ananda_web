<template>
  <div class="space-y-6">
    <div>
      <h1 class="page-title">Monitor Anak</h1>
      <p class="page-subtitle">{{ siswa?.nama }} &middot; Kelas {{ siswa?.kelas?.nama }} &middot; {{ tahunAjaran || '' }}</p>
      <p class="font-label-sm text-on-surface-variant dark:text-midnight-muted mt-1">
        Pantau kehadiran dan perkembangan sikap Ananda. Catatan dibuat hanya saat ada kejadian atau bukti perbaikan perilaku.
      </p>
    </div>

    <div v-if="loading && !data"><LoadingState /></div>

    <EmptyState
      v-else-if="error && !data"
      title="Gagal memuat data"
      message="Data monitoring tidak bisa dimuat. Periksa koneksi Anda, lalu coba lagi."
      icon="cloud_off"
    >
      <button class="btn-primary" @click="load">
        <span class="material-symbols-outlined text-[18px]">refresh</span>
        Muat Ulang
      </button>
    </EmptyState>

    <template v-else>
      <!-- Ringkasan sikap rubrik enam variabel -->
      <div v-if="data?.rekapSikap" class="card p-5 space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 class="font-title-lg text-deep-navy dark:text-midnight-text">Ringkasan Sikap</h2>
            <p class="font-label-sm text-on-surface-variant dark:text-midnight-muted">
              Nilai enam variabel pada semester ini (skala 1,00&ndash;4,00).
            </p>
          </div>
          <div class="text-right">
            <p class="font-label-sm text-on-surface-variant dark:text-midnight-muted">Rata-rata / Predikat</p>
            <p class="font-title-lg text-deep-navy dark:text-midnight-text">
              {{ data.rekapSikap.rataRata != null ? Number(data.rekapSikap.rataRata).toFixed(2) : '-' }}
              <span v-if="data.rekapSikap.predikat" class="badge ml-1">
                {{ data.rekapSikap.predikat.kode }} &middot; {{ data.rekapSikap.predikat.label }}
              </span>
            </p>
          </div>
        </div>

        <div class="grid grid-cols-2 md:grid-cols-3 gap-3">
          <div
            v-for="item in data.rekapSikap.detail || []"
            :key="item.variabel"
            class="rounded-xl border border-surface-variant dark:border-midnight-border p-3"
          >
            <p class="font-label-sm text-on-surface-variant dark:text-midnight-muted">{{ item.variabel }}</p>
            <p class="font-title-md text-deep-navy dark:text-midnight-text">{{ Number(item.nilai).toFixed(2) }}</p>
            <p class="font-body-sm text-on-surface-variant dark:text-midnight-text/50">
              {{ item.jumlahPengurangan }} pengurangan &middot; {{ item.jumlahPemulihan }} pemulihan
            </p>
          </div>
        </div>

        <p v-if="data.rekapSikap.belumDikonfigurasi" class="font-label-sm text-status-perhatian">
          Sebagian besaran pengurangan/pemulihan belum dikonfigurasi oleh sekolah, sehingga belum memengaruhi nilai.
        </p>
        <p v-else-if="data.rekapSikap.tanpaCatatan" class="font-label-sm text-on-surface-variant dark:text-midnight-muted">
          Belum ada transaksi sikap pada semester ini. Catatan dibuat hanya saat ada kejadian atau bukti perkembangan.
        </p>
      </div>

      <div class="grid grid-cols-1 xl:grid-cols-2 gap-6 items-stretch">
        <!-- Kalender Kehadiran -->
        <ContributionCalendar
          class="h-full flex flex-col"
          title="Kehadiran"
          :tahun="tahun"
          :bulan="bulan"
          :cells="cellsKehadiran"
          :legend="legendKehadiran"
          @change-bulan="gantiBulan"
          @click-day="pilihKehadiran"
        />

        <!-- Kalender Catatan Sikap -->
        <ContributionCalendar
          class="h-full flex flex-col"
          title="Catatan Sikap"
          :tahun="tahun"
          :bulan="bulan"
          :cells="cellsSikap"
          :legend="legendSikap"
          @change-bulan="gantiBulan"
          @click-day="pilihSikap"
        />
      </div>

      <!-- Panel detail kehadiran -->
      <div v-if="detailKehadiran" class="card p-5">
        <div class="flex items-center justify-between mb-2">
          <h2 class="font-title-md text-deep-navy dark:text-midnight-text">{{ formatTanggal(detailKehadiran.tanggal) }}</h2>
          <button class="icon-btn" @click="detailKehadiran = null">
            <span class="material-symbols-outlined">close</span>
          </button>
        </div>
        <p v-if="detailKehadiran.kosong" class="font-body-md text-on-surface-variant dark:text-midnight-muted">
          Belum ada catatan kehadiran untuk hari ini. Data akan diisi oleh wali kelas setelah hari berjalan.
        </p>
        <template v-else>
          <span class="badge" :class="statusBadge(detailKehadiran.status).cls">{{ statusBadge(detailKehadiran.status).label }}</span>
          <p v-if="detailKehadiran.keterangan" class="mt-3 font-body-md text-on-surface-variant dark:text-midnight-muted">
            Keterangan: {{ detailKehadiran.keterangan }}
          </p>
          <p v-else class="mt-3 font-body-sm text-on-surface-variant dark:text-midnight-text/40">Tidak ada keterangan tambahan.</p>
        </template>
      </div>

      <!-- Panel detail sikap -->
      <div v-if="detailSikap" class="card p-5">
        <div class="flex items-center justify-between mb-2">
          <h2 class="font-title-md text-deep-navy dark:text-midnight-text">{{ formatTanggal(detailSikap.tanggal) }}</h2>
          <button class="icon-btn" @click="detailSikap = null">
            <span class="material-symbols-outlined">close</span>
          </button>
        </div>
        <p v-if="detailSikap.kosong" class="font-body-md text-on-surface-variant dark:text-midnight-muted">
          Tidak ada catatan sikap pada tanggal ini.
        </p>
        <template v-else>
          <div v-for="(item, i) in detailSikap.daftar" :key="item.id || i" class="py-2 border-b border-surface-variant dark:border-midnight-border last:border-0">
            <div class="flex items-start justify-between gap-3">
              <div>
                <p class="font-label-md text-deep-navy dark:text-midnight-text">
                  {{ item.kategori }}
                  <span class="font-body-sm text-on-surface-variant dark:text-midnight-muted">
                    &middot; {{ item.legacy ? 'Arsip lama' : (item.variabel || 'Kehadiran') }}
                  </span>
                </p>
                <p v-if="item.legacy" class="font-label-sm text-on-surface-variant dark:text-midnight-text/50">
                  Catatan sebelum rubrik enam variabel. Tidak dihitung pada nilai baru.
                </p>
                <p v-else-if="item.variabel" class="font-label-sm text-on-surface-variant dark:text-midnight-muted">
                  {{ item.jenisTransaksi === 'pemulihan' ? 'Pemulihan' : 'Pengurangan' }}
                  <template v-if="item.delta != null"> {{ Number(item.delta).toFixed(2) }} poin</template>
                  <template v-else> &middot; besaran belum dikonfigurasi</template>
                </p>
                <p v-else-if="item.bolos" class="font-label-sm text-on-surface-variant dark:text-midnight-muted">
                  Tercatat sebagai informasi kehadiran; tidak mengurangi nilai sikap.
                </p>
              </div>
              <span v-if="item.status === 'void'" class="badge bg-surface-container-low dark:bg-white/10 text-on-surface-variant dark:text-midnight-muted">Dibatalkan</span>
            </div>
            <p v-if="item.keterangan" class="font-body-md text-on-surface-variant dark:text-midnight-muted">Keterangan: {{ item.keterangan }}</p>
          </div>
        </template>
      </div>
    </template>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import api from '../../services/api'
import { formatTanggal } from '../../utils/format'
import { useOrtuProfil } from '../../composables/useOrtuProfil'
import ContributionCalendar from '../../components/ContributionCalendar.vue'
import LoadingState from '../../components/LoadingState.vue'
import EmptyState from '../../components/EmptyState.vue'

const { siswa, tahunAjaran } = useOrtuProfil()

const tahun = ref(new Date().getFullYear())
const bulan = ref(new Date().getMonth())
const data = ref(null)
const loading = ref(true)
const error = ref(false)
const detailKehadiran = ref(null)
const detailSikap = ref(null)
let bulanAwalDisesuaikan = false

function bulanParam() {
  return `${tahun.value}-${String(bulan.value + 1).padStart(2, '0')}`
}

const cellsKehadiran = computed(() => {
  const cells = {}
  const dd = new Date(tahun.value, bulan.value + 1, 0).getDate()
  const hadirMap = {}
  ;(data.value?.kehadiran || []).forEach((k) => { hadirMap[k.tanggal] = k })
  for (let d = 1; d <= dd; d++) {
    const date = new Date(tahun.value, bulan.value, d)
    if (date.getDay() === 0) continue
    const iso = `${tahun.value}-${String(bulan.value + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
    const k = hadirMap[iso]
    if (k) {
      const cls = { hadir: 'bg-status-aman', izin: 'bg-yellow-400', sakit: 'bg-yellow-400', alpa: 'bg-status-berisiko' }[k.status] || 'bg-surface-variant'
      const label = { hadir: 'Hadir', izin: 'Izin', sakit: 'Sakit', alpa: 'Alpa' }[k.status] || k.status
      cells[iso] = { cls, tip: label, info: k }
    } else {
      cells[iso] = { cls: 'bg-surface-variant/50 dark:bg-white/10', tip: 'Belum ada catatan', empty: true, info: { tanggal: iso, status: null, keterangan: null } }
    }
  }
  return cells
})

const cellsSikap = computed(() => {
  const cells = {}
  const dd = new Date(tahun.value, bulan.value + 1, 0).getDate()
  for (let d = 1; d <= dd; d++) {
    const date = new Date(tahun.value, bulan.value, d)
    if (date.getDay() === 0) continue
    const iso = `${tahun.value}-${String(bulan.value + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
    const rec = data.value?.sikap?.find((s) => s.tanggal === iso)
    if (rec?.daftar?.length) {
      cells[iso] = { cls: 'bg-sky-500', tip: `${rec.daftar.length} catatan sikap`, info: rec }
    } else {
      cells[iso] = { cls: 'bg-surface-variant/50 dark:bg-white/10', tip: 'Tidak ada catatan', empty: true, info: { tanggal: iso, daftar: [] } }
    }
  }
  return cells
})

const legendKehadiran = [
  { cls: 'bg-status-aman', label: 'Hadir' },
  { cls: 'bg-yellow-400', label: 'Izin / Sakit' },
  { cls: 'bg-status-berisiko', label: 'Alpa' }
]

const legendSikap = [
  { cls: 'bg-sky-500', label: 'Ada catatan sikap' }
]

function statusBadge(status) {
  return {
    hadir: { label: 'Hadir', cls: 'bg-status-aman/10 text-status-aman' },
    izin: { label: 'Izin', cls: 'bg-yellow-400/15 text-yellow-700' },
    sakit: { label: 'Sakit', cls: 'bg-yellow-400/15 text-yellow-700' },
    alpa: { label: 'Alpa', cls: 'bg-status-berisiko/10 text-status-berisiko' }
  }[status] || { label: status, cls: 'bg-surface-container-low dark:bg-white/10 text-on-surface-variant dark:text-midnight-muted' }
}

function pilihKehadiran(date, info) {
  detailKehadiran.value = info?.empty ? { ...info.info, kosong: true } : (info || { tanggal: date.toISOString().slice(0, 10), status: null, keterangan: null })
  detailSikap.value = null
}

function pilihSikap(date, info) {
  detailSikap.value = info?.empty ? { ...info.info, kosong: true } : info
  detailKehadiran.value = null
}

function gantiBulan(y, m) {
  tahun.value = y
  bulan.value = m
}

function sesuaikanBulanAwal(payload) {
  if (bulanAwalDisesuaikan) return
  bulanAwalDisesuaikan = true
  const tanggalTerakhir = [
    ...(payload.kehadiran || []).map((item) => item.tanggal),
    ...(payload.sikap || []).map((item) => item.tanggal)
  ].filter(Boolean).sort().pop()
  if (!tanggalTerakhir) return
  const [y, m] = tanggalTerakhir.slice(0, 7).split('-').map(Number)
  if (y !== tahun.value || m - 1 !== bulan.value) {
    tahun.value = y
    bulan.value = m - 1
  }
}

async function load() {
  loading.value = true
  error.value = false
  try {
    const { data: d } = await api.get('/ortu/monitoring', { params: { bulan: bulanParam() } })
    data.value = d
    sesuaikanBulanAwal(d)
  } catch {
    error.value = true
  } finally {
    loading.value = false
  }
}

onMounted(load)
</script>
