<template>
  <div class="space-y-6">
    <div>
      <h1 class="page-title">Catatan Sikap</h1>
      <p class="page-subtitle">{{ siswa?.nama }} &middot; Kelas {{ siswa?.kelas?.nama }} &middot; {{ tahunAjaran || '' }}</p>
      <p class="font-label-sm text-on-surface-variant dark:text-ice-white/60 mt-1">
        Nilai sikap memakai rubrik enam variabel dengan skala 1,00&ndash;4,00. Catatan dibuat hanya saat ada kejadian
        atau bukti perbaikan perilaku.
      </p>
    </div>

    <div v-if="loading && !list.length"><LoadingState /></div>

    <template v-else>
      <div class="card p-6 space-y-4">
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p class="font-label-sm text-on-surface-variant dark:text-ice-white/60 mb-1">Rata-rata Sikap</p>
            <p class="font-headline-lg text-deep-navy dark:text-ice-white">
              {{ rekap.rataRata != null ? Number(rekap.rataRata).toFixed(2) : '-' }}
            </p>
            <p v-if="rekap.predikat" class="mt-1">
              <span class="badge">{{ rekap.predikat.kode }} &middot; {{ rekap.predikat.label }}</span>
            </p>
            <p class="font-label-sm text-on-surface-variant dark:text-ice-white/60 mt-2">
              {{ rekap.jumlahCatatan ?? 0 }} transaksi aktif pada semester ini.
            </p>
          </div>
          <p v-if="rekap.tanpaCatatan" class="font-label-sm text-on-surface-variant dark:text-ice-white/60 max-w-sm">
            Belum ada transaksi sikap pada periode ini. Nilai ditampilkan dari konfigurasi awal dan akan berubah bila
            guru mencatat kejadian atau pemulihan.
          </p>
        </div>

        <div class="grid grid-cols-2 md:grid-cols-3 gap-3">
          <div
            v-for="item in rekap.detail || []"
            :key="item.variabel"
            class="rounded-xl border border-surface-variant dark:border-white/10 p-3"
          >
            <p class="font-label-sm text-on-surface-variant dark:text-ice-white/60">{{ item.variabel }}</p>
            <p class="font-title-md text-deep-navy dark:text-ice-white">{{ Number(item.nilai).toFixed(2) }}</p>
            <p class="font-body-sm text-on-surface-variant dark:text-ice-white/50">
              {{ item.jumlahPengurangan }} pengurangan &middot; {{ item.jumlahPemulihan }} pemulihan
            </p>
          </div>
        </div>

        <p v-if="rekap.belumDikonfigurasi" class="font-label-sm text-status-perhatian">
          Sebagian besaran pengurangan/pemulihan belum dikonfigurasi oleh sekolah, sehingga belum memengaruhi nilai.
        </p>
      </div>

      <div class="card overflow-hidden">
        <div class="px-5 py-4 border-b border-surface-variant dark:border-white/10">
          <h2 class="font-title-lg text-deep-navy dark:text-ice-white">Riwayat Catatan Sikap</h2>
        </div>
        <div class="table-shell">
          <table class="table-base">
            <thead>
              <tr>
                <th>Tanggal</th>
                <th>Variabel</th>
                <th>Jenis</th>
                <th>Kategori</th>
                <th>Perubahan</th>
                <th>Keterangan</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="s in list" :key="s.id">
                <td>{{ formatTanggal(s.tanggal) }}</td>
                <td class="font-label-md text-deep-navy dark:text-ice-white">{{ labelVariabel(s) }}</td>
                <td class="capitalize">{{ labelJenis(s) }}</td>
                <td>{{ s.kategori }}</td>
                <td>{{ labelDelta(s) }}</td>
                <td>{{ s.keterangan || '-' }}</td>
                <td>
                  <span v-if="s.status === 'void'" class="badge bg-surface-container-low dark:bg-white/10 text-on-surface-variant dark:text-ice-white/60">Dibatalkan</span>
                  <span v-else class="badge bg-status-aman/10 text-status-aman">Aktif</span>
                </td>
              </tr>
              <tr v-if="!list.length">
                <td colspan="7" class="text-center text-on-surface-variant dark:text-ice-white/60 py-8">
                  Belum ada catatan sikap pada periode ini.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import api from '../../services/api'
import { formatTanggal } from '../../utils/format'
import { useOrtuProfil } from '../../composables/useOrtuProfil'
import LoadingState from '../../components/LoadingState.vue'

const { siswa, tahunAjaran } = useOrtuProfil()

const rekap = ref({ rataRata: null, predikat: null, detail: [], jumlahCatatan: 0, tanpaCatatan: true })
const list = ref([])
const loading = ref(true)

function labelVariabel(item) {
  if (item.legacy) return 'Arsip lama'
  if (item.bolos) return 'Kehadiran'
  return item.variabel || '-'
}

function labelJenis(item) {
  if (item.legacy) return '-'
  if (item.bolos) return 'Informasi'
  return item.jenisTransaksi === 'pemulihan' ? 'Pemulihan' : 'Pengurangan'
}

function labelDelta(item) {
  if (item.legacy) return '-'
  if (!item.variabel) return 'Tidak mengubah nilai'
  if (item.delta == null) return 'Belum dikonfigurasi'
  return `${Number(item.delta).toFixed(2)} poin`
}

onMounted(async () => {
  try {
    const { data } = await api.get('/ortu/sikap')
    rekap.value = data.rekap || data.ringkas || rekap.value
    list.value = data.list || []
  } finally {
    loading.value = false
  }
})
</script>
