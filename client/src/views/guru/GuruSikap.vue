<template>
  <div class="space-y-6">
    <div class="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
      <div class="max-w-3xl">
        <h1 class="page-title">Catatan Sikap</h1>
        <p class="page-subtitle">Catat kejadian dan perkembangan perilaku pada rubrik enam variabel.</p>
        <p class="font-label-sm text-on-surface-variant dark:text-midnight-muted mt-1">
          Guru tidak mengisi nilai harian. Catatan kejadian mengurangi variabel terkait, sedangkan catatan
          perkembangan/perbaikan dapat memulihkan nilai berdasarkan bukti pengamatan. Nilai setiap variabel memakai
          skala 1,00&ndash;4,00.
        </p>
      </div>
      <div class="flex flex-wrap gap-2 shrink-0">
        <span class="badge bg-ice-white text-dark-teal dark:bg-white/10 dark:text-light-teal">
          Total {{ statistik.total }} siswa
        </span>
        <span class="badge bg-status-aman/15 text-status-aman">Sudah dicatat {{ statistik.sudah }}</span>
        <span class="badge bg-status-perhatian/20 text-yellow-700 dark:text-yellow-300">
          Belum dicatat {{ statistik.belum }}
        </span>
        <span v-if="statistik.abk" class="badge bg-status-abk/15 text-status-abk">ABK {{ statistik.abk }}</span>
      </div>
    </div>

    <div v-if="loading"><LoadingState /></div>

    <div v-else class="card overflow-hidden">
      <div class="p-5 border-b border-surface-variant dark:border-midnight-border space-y-4">
        <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 class="font-title-lg text-deep-navy dark:text-midnight-text">Daftar Siswa</h2>
            <p class="font-label-sm text-on-surface-variant dark:text-midnight-muted">
              Menampilkan {{ filtered.length }} dari {{ daftar.length }} siswa. Klik
              <span class="font-label-md text-dark-teal dark:text-light-teal">Catat</span> pada baris siswa untuk
              mengisi form.
            </p>
          </div>
          <div class="relative sm:w-72">
            <span class="material-symbols-outlined text-[20px] absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant dark:text-midnight-text/50">
              search
            </span>
            <input
              v-model="cari"
              type="search"
              class="input pl-10"
              placeholder="Cari nama atau NISN"
              aria-label="Cari siswa"
            />
          </div>
        </div>

        <div class="flex flex-wrap gap-2">
          <button
            v-for="opt in filterOptions"
            :key="opt.value"
            type="button"
            class="badge transition-colors"
            :class="filterStatus === opt.value
              ? 'bg-dark-teal text-pure-white'
              : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container-high dark:bg-white/5 dark:text-midnight-muted dark:hover:bg-white/10'"
            @click="filterStatus = opt.value"
          >
            {{ opt.label }}
            <span class="opacity-70">{{ opt.count }}</span>
          </button>
        </div>
      </div>

      <!-- Tabel desktop -->
      <div class="hidden md:block overflow-x-auto">
        <table class="table-base">
          <thead>
            <tr>
              <th class="w-16">Absen</th>
              <th>Siswa</th>
              <th>Rata Sikap</th>
              <th>Catatan</th>
              <th class="text-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="item in filtered"
              :key="item.siswa.id"
              :class="selectedId === item.siswa.id ? 'bg-ice-white/70 dark:bg-white/10' : ''"
            >
              <td class="font-label-md">{{ item.siswa.nomorAbsen }}</td>
              <td>
                <div class="flex items-center gap-3">
                  <span class="w-9 h-9 rounded-full bg-gradient-to-br from-dark-teal to-light-teal text-pure-white flex items-center justify-center font-label-md shrink-0">
                    {{ inisial(item.siswa.nama) }}
                  </span>
                  <div class="min-w-0">
                    <p class="font-label-md text-deep-navy dark:text-midnight-text truncate">{{ item.siswa.nama }}</p>
                    <p class="font-label-sm text-on-surface-variant dark:text-midnight-muted">
                      NISN {{ item.siswa.nisn || '-' }}
                    </p>
                  </div>
                </div>
              </td>
              <td class="whitespace-nowrap">
                <span v-if="item.ringkas.abk" class="badge bg-status-abk/15 text-status-abk">ABK</span>
                <template v-else>
                  <div class="flex items-center gap-2">
                    <span class="font-label-md text-deep-navy dark:text-midnight-text">{{ formatNilai(item.ringkas.rata) }}</span>
                    <span
                      v-if="item.ringkas.jumlah > 0 && item.ringkas.predikat"
                      class="badge"
                      :class="predikatClass(item.ringkas.predikat.kode)"
                    >
                      {{ item.ringkas.predikat.kode }}
                    </span>
                  </div>
                  <p class="font-label-sm text-on-surface-variant dark:text-midnight-text/50">
                    {{ item.ringkas.jumlah > 0 ? item.ringkas.predikat?.label || '-' : 'Belum ada catatan' }}
                  </p>
                </template>
              </td>
              <td class="whitespace-nowrap">
                <template v-if="item.ringkas.abk || item.ringkas.jumlah === 0">
                  <span class="font-label-sm text-outline dark:text-midnight-text/40">-</span>
                </template>
                <template v-else>
                  <span class="font-label-md text-deep-navy dark:text-midnight-text">{{ item.ringkas.jumlah }} catatan</span>
                  <p class="font-label-sm text-on-surface-variant dark:text-midnight-text/50">
                    {{ item.ringkas.pengurangan }} pengurangan &middot; {{ item.ringkas.pemulihan }} pemulihan
                  </p>
                </template>
              </td>
              <td class="text-right">
                <div class="inline-flex items-center justify-end gap-2">
                  <button class="btn-secondary !py-1.5 !px-3 text-xs" type="button" @click="bukaDetail(item)">
                    <span class="material-symbols-outlined text-[16px]">visibility</span>
                    Detail
                  </button>
                  <button class="btn-primary !py-1.5 !px-3 text-xs" type="button" @click="bukaForm(item)">
                    <span class="material-symbols-outlined text-[16px]">edit_note</span>
                    Catat
                  </button>
                </div>
              </td>
            </tr>
            <tr v-if="!filtered.length">
              <td colspan="5" class="py-10 text-center text-on-surface-variant dark:text-midnight-muted">
                Tidak ada siswa yang cocok dengan pencarian atau filter.
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Kartu mobile -->
      <div class="md:hidden divide-y divide-surface-variant dark:divide-white/10">
        <div
          v-for="item in filtered"
          :key="item.siswa.id"
          class="p-4 flex items-start gap-3"
          :class="selectedId === item.siswa.id ? 'bg-ice-white/70 dark:bg-white/10' : ''"
        >
          <span class="w-10 h-10 rounded-full bg-gradient-to-br from-dark-teal to-light-teal text-pure-white flex items-center justify-center font-label-md shrink-0">
            {{ inisial(item.siswa.nama) }}
          </span>
          <div class="min-w-0 flex-1">
            <p class="font-label-md text-deep-navy dark:text-midnight-text">{{ item.siswa.nama }}</p>
            <p class="font-label-sm text-on-surface-variant dark:text-midnight-muted">
              Absen {{ item.siswa.nomorAbsen }} &middot; NISN {{ item.siswa.nisn || '-' }}
            </p>
            <div class="mt-2 flex flex-wrap items-center gap-2">
              <span v-if="item.ringkas.abk" class="badge bg-status-abk/15 text-status-abk">ABK</span>
              <template v-else>
                <span class="badge bg-ice-white text-dark-teal dark:bg-white/10 dark:text-light-teal">
                  {{ formatNilai(item.ringkas.rata) }}
                </span>
                <span
                  v-if="item.ringkas.jumlah > 0 && item.ringkas.predikat"
                  class="badge"
                  :class="predikatClass(item.ringkas.predikat.kode)"
                >
                  {{ item.ringkas.predikat.kode }}
                </span>
                <span class="font-label-sm text-on-surface-variant dark:text-midnight-muted">
                  {{ item.ringkas.jumlah }} catatan
                </span>
              </template>
            </div>
          </div>
          <div class="flex flex-col gap-2 shrink-0">
            <button class="btn-primary !py-1.5 !px-3 text-xs" type="button" @click="bukaForm(item)">
              <span class="material-symbols-outlined text-[16px]">edit_note</span>
              Catat
            </button>
            <button class="btn-secondary !py-1.5 !px-3 text-xs" type="button" @click="bukaDetail(item)">
              <span class="material-symbols-outlined text-[16px]">visibility</span>
              Detail
            </button>
          </div>
        </div>
        <p v-if="!filtered.length" class="py-10 text-center text-on-surface-variant dark:text-midnight-muted">
          Tidak ada siswa yang cocok dengan pencarian atau filter.
        </p>
      </div>
    </div>

    <!-- Modal form catatan -->
    <ModalDialog
      v-if="formOpen && siswaAktif"
      :title="`Catat Sikap — ${siswaAktif.nama}`"
      size="lg"
      @close="tutupForm"
    >
      <div v-if="memuatSiswa"><LoadingState /></div>
      <div v-else class="space-y-5">
        <div class="flex flex-wrap items-center gap-3 pb-4 border-b border-surface-variant dark:border-midnight-border">
          <span class="w-11 h-11 rounded-full bg-gradient-to-br from-dark-teal to-light-teal text-pure-white flex items-center justify-center font-title-lg shrink-0">
            {{ inisial(siswaAktif.nama) }}
          </span>
          <div class="min-w-0">
            <p class="font-title-lg text-deep-navy dark:text-midnight-text">{{ siswaAktif.nama }}</p>
            <p class="font-label-sm text-on-surface-variant dark:text-midnight-muted">
              Absen {{ siswaAktif.nomorAbsen }} &middot; NISN {{ siswaAktif.nisn || '-' }}
            </p>
          </div>
          <div class="ml-auto text-right">
            <p class="font-label-sm text-on-surface-variant dark:text-midnight-muted">Rata-rata / Predikat</p>
            <p class="font-title-lg text-deep-navy dark:text-midnight-text">
              {{ formatNilai(rekap?.rataRata) }}
              <span v-if="rekap?.predikat" class="badge ml-1" :class="predikatClass(rekap.predikat.kode)">
                {{ rekap.predikat.kode }} &middot; {{ rekap.predikat.label }}
              </span>
            </p>
          </div>
        </div>

        <div>
          <span class="label">Jenis Catatan</span>
          <div class="grid grid-cols-2 gap-2 rounded-xl bg-surface-container-low dark:bg-white/5 p-1">
            <button
              v-for="opt in jenisOptions"
              :key="opt.value"
              type="button"
              class="rounded-lg px-3 py-2.5 font-label-md transition-all"
              :class="jenisTransaksi === opt.value
                ? 'bg-pure-white text-deep-navy shadow-card dark:bg-midnight-surface dark:text-midnight-text'
                : 'text-on-surface-variant hover:text-deep-navy dark:text-midnight-muted dark:hover:text-midnight-text'"
              :aria-pressed="jenisTransaksi === opt.value"
              @click="jenisTransaksi = opt.value"
            >
              <span class="material-symbols-outlined text-[18px] align-middle mr-1">{{ opt.icon }}</span>
              {{ opt.label }}
            </button>
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label class="label" for="sikap-variabel">Kategori Sikap</label>
            <select id="sikap-variabel" v-model="variabel" class="input" :disabled="saving">
              <option value="">Pilih kategori</option>
              <option v-for="item in variabelList" :key="item" :value="item">{{ item }}</option>
            </select>
          </div>
          <div>
            <label class="label" for="sikap-kategori">Jenis Catatan</label>
            <select id="sikap-kategori" v-model="kategori" class="input" :disabled="saving || !variabel">
              <option value="">Pilih jenis catatan</option>
              <option v-for="item in daftarKategori" :key="item.kode" :value="item.kode">{{ item.label }}</option>
            </select>
          </div>
          <div>
            <label class="label" for="sikap-tanggal">
              Tanggal {{ jenisTransaksi === 'pemulihan' ? 'Pengamatan' : 'Kejadian' }}
            </label>
            <input id="sikap-tanggal" v-model="tanggal" type="date" class="input" :disabled="saving" />
          </div>
          <div v-if="jenisTransaksi === 'pemulihan'">
            <label class="label" for="sikap-ref">Catatan Kejadian Asal</label>
            <select id="sikap-ref" v-model="refSikapId" class="input" :disabled="saving || !variabel">
              <option :value="null">Pilih catatan kejadian</option>
              <option v-for="item in refOptions" :key="item.id" :value="item.id">
                {{ item.tanggal }} &middot; {{ item.kategori }} ({{ Number(item.delta || 0).toFixed(2) }})
              </option>
            </select>
            <p v-if="variabel && !refOptions.length" class="font-label-sm text-status-perhatian mt-1">
              Belum ada catatan kejadian aktif pada variabel ini.
            </p>
          </div>
        </div>

        <div
          v-if="kategoriTerpilih"
          class="rounded-xl border p-3"
          :class="deltaTerpilih == null
            ? 'border-status-perhatian/40 bg-status-perhatian/10'
            : jenisTransaksi === 'pemulihan'
              ? 'border-status-aman/40 bg-status-aman/10'
              : 'border-status-berisiko/30 bg-status-berisiko/10'"
        >
          <p class="font-label-sm text-on-surface-variant dark:text-midnight-muted">
            <template v-if="deltaTerpilih == null">Besaran belum tersedia. Catatan tidak dapat disimpan.</template>
            <template v-else>
              Besaran {{ jenisTransaksi }}:
              <strong class="text-deep-navy dark:text-midnight-text">{{ Number(deltaTerpilih).toFixed(2) }} poin</strong>.
              <span v-if="kategoriTerpilih.sumberDelta === 'bawaan'">
                (nilai sementara, kategori belum disetel khusus)
              </span>
            </template>
          </p>
        </div>

        <div>
          <label class="label" for="sikap-keterangan">
            {{ jenisTransaksi === 'pemulihan' ? 'Bukti/Keterangan Perkembangan' : 'Keterangan Kejadian' }}
          </label>
          <textarea
            id="sikap-keterangan"
            v-model="keterangan"
            class="input min-h-24"
            maxlength="2000"
            :disabled="saving"
            :placeholder="butuhKeterangan ? 'Wajib diisi. Jelaskan kejadian/perkembangan secara jelas.' : 'Tambahkan keterangan bila perlu.'"
          ></textarea>
          <p v-if="butuhKeterangan && !keterangan.trim()" class="font-label-sm text-status-perhatian mt-1">
            Keterangan wajib diisi untuk kategori Lainnya dan untuk catatan pemulihan.
          </p>
        </div>
      </div>

      <template #footer>
        <button class="btn-secondary" type="button" :disabled="saving" @click="tutupForm">Batal</button>
        <button class="btn-primary" type="button" :disabled="saving || memuatSiswa || !bisaDisimpan" @click="simpan">
          <span v-if="saving" class="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
          <span v-else class="material-symbols-outlined text-[18px]">save</span>
          Simpan Catatan
        </button>
      </template>
    </ModalDialog>

    <!-- Modal detail siswa -->
    <ModalDialog
      v-if="detailOpen && siswaAktif"
      :title="`Detail Sikap — ${siswaAktif.nama}`"
      size="xl"
      @close="tutupDetail"
    >
      <div v-if="memuatSiswa"><LoadingState /></div>
      <div v-else class="space-y-5">
        <div class="flex flex-wrap items-center gap-3 pb-4 border-b border-surface-variant dark:border-midnight-border">
          <span class="w-11 h-11 rounded-full bg-gradient-to-br from-dark-teal to-light-teal text-pure-white flex items-center justify-center font-title-lg shrink-0">
            {{ inisial(siswaAktif.nama) }}
          </span>
          <div>
            <p class="font-title-lg text-deep-navy dark:text-midnight-text">{{ siswaAktif.nama }}</p>
            <p class="font-label-sm text-on-surface-variant dark:text-midnight-muted">
              Absen {{ siswaAktif.nomorAbsen }} &middot; NISN {{ siswaAktif.nisn || '-' }} &middot;
              {{ rekap?.jumlahCatatan ?? 0 }} catatan aktif semester ini
            </p>
          </div>
          <div class="ml-auto text-right">
            <p class="font-label-sm text-on-surface-variant dark:text-midnight-muted">Rata-rata / Predikat</p>
            <p class="font-title-lg text-deep-navy dark:text-midnight-text">
              {{ formatNilai(rekap?.rataRata) }}
              <span v-if="rekap?.predikat" class="badge ml-1" :class="predikatClass(rekap.predikat.kode)">
                {{ rekap.predikat.kode }} &middot; {{ rekap.predikat.label }}
              </span>
            </p>
          </div>
        </div>

        <div class="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <div
            v-for="item in rekap?.detail || []"
            :key="item.variabel"
            class="rounded-xl border border-surface-variant dark:border-midnight-border p-3"
          >
            <div class="flex items-center justify-between gap-2">
              <p class="font-label-sm text-on-surface-variant dark:text-midnight-muted">{{ item.variabel }}</p>
              <p class="font-title-md text-deep-navy dark:text-midnight-text">{{ formatNilai(item.nilai) }}</p>
            </div>
            <div class="mt-2 h-1.5 rounded-full bg-surface-container-high dark:bg-white/10 overflow-hidden">
              <div class="h-full rounded-full transition-all" :class="barClass(item.nilai)" :style="{ width: barWidth(item.nilai) }"></div>
            </div>
            <p class="mt-1 font-label-sm text-on-surface-variant dark:text-midnight-muted">
              {{ item.jumlahPengurangan }} pengurangan &middot; {{ item.jumlahPemulihan }} pemulihan
            </p>
          </div>
        </div>

        <div>
          <h3 class="font-title-lg text-deep-navy dark:text-midnight-text mb-2">Riwayat Catatan</h3>
          <div v-if="riwayat.length" class="table-shell">
            <table class="table-base">
              <thead>
                <tr>
                  <th>Tanggal</th>
                  <th>Variabel</th>
                  <th>Jenis</th>
                  <th>Kategori</th>
                  <th>Perubahan</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="item in riwayat"
                  :key="item.id"
                  class="border-b border-surface-variant dark:border-midnight-border last:border-0"
                >
                  <td>{{ item.tanggal }}</td>
                  <td>{{ labelVariabel(item) }}</td>
                  <td>{{ labelJenis(item) }}</td>
                  <td>{{ labelKategori(item) }}</td>
                  <td>{{ labelDelta(item) }}</td>
                  <td>{{ item.status === 'void' ? 'Dibatalkan' : 'Aktif' }}</td>
                  <td>
                    <button
                      v-if="item.status !== 'void' && !item.legacy"
                      class="btn-secondary !py-1 !px-2 text-xs"
                      type="button"
                      :disabled="saving"
                      @click="batalkan(item)"
                    >
                      Batalkan
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <p v-else class="font-body-md text-on-surface-variant dark:text-midnight-muted">
            Belum ada catatan sikap pada semester ini.
          </p>
        </div>
      </div>

      <template #footer>
        <button class="btn-secondary" type="button" :disabled="saving" @click="tutupDetail">Tutup</button>
      </template>
    </ModalDialog>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import api from '../../services/api'
import { useGuruKelas } from '../../composables/useGuruKelas'
import { useToastStore } from '../../stores/toast'
import LoadingState from '../../components/LoadingState.vue'
import ModalDialog from '../../components/ModalDialog.vue'

const { params } = useGuruKelas()
const toast = useToastStore()

const variabelList = ['Jujur', 'Disiplin', 'Tanggung Jawab', 'Santun', 'Peduli', 'Kerja Sama']
const jenisOptions = [
  { value: 'pengurangan', label: 'Catatan Kejadian', icon: 'remove_circle' },
  { value: 'pemulihan', label: 'Catatan Perkembangan', icon: 'trending_up' }
]

const rows = ref([])
const cari = ref('')
const filterStatus = ref('')
const selectedId = ref(null)
const siswaAktif = ref(null)
const formOpen = ref(false)
const detailOpen = ref(false)

const jenisTransaksi = ref('pengurangan')
const variabel = ref('')
const kategori = ref('')
const tanggal = ref(hariIni())
const keterangan = ref('')
const refSikapId = ref(null)

const loading = ref(true)
const memuatSiswa = ref(false)
const saving = ref(false)
const rekap = ref(null)
const riwayat = ref([])
const konfigurasi = ref({ pengurangan: {}, pemulihan: {} })

let muatSeq = 0

function hariIni() {
  return new Date().toISOString().slice(0, 10)
}

function inisial(nama) {
  return String(nama || '?')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((kata) => kata.charAt(0))
    .join('')
    .toUpperCase()
}

function formatNilai(value) {
  const angka = Number(value)
  return Number.isFinite(angka) ? angka.toFixed(2) : '-'
}

function predikatClass(kode) {
  if (kode === 'SB') return 'bg-status-aman/15 text-status-aman'
  if (kode === 'B') return 'bg-ice-white text-dark-teal dark:bg-white/10 dark:text-light-teal'
  if (kode === 'C') return 'bg-status-perhatian/20 text-yellow-700 dark:text-yellow-300'
  if (kode === 'K') return 'bg-status-berisiko/15 text-status-berisiko'
  return 'bg-surface-container-low text-on-surface-variant dark:bg-white/10 dark:text-midnight-muted'
}

function barClass(nilai) {
  const angka = Number(nilai)
  if (!Number.isFinite(angka)) return 'bg-outline-variant/60'
  if (angka >= 3.51) return 'bg-status-aman'
  if (angka >= 2.51) return 'bg-dark-teal'
  if (angka >= 1.51) return 'bg-status-perhatian'
  return 'bg-status-berisiko'
}

function barWidth(nilai) {
  const angka = Number(nilai)
  if (!Number.isFinite(angka)) return '0%'
  const persen = (angka / 4) * 100
  return `${Math.min(100, Math.max(0, persen))}%`
}

function ringkasanSiswa(row) {
  const detail = row.skor?.detail || {}
  const abk = Boolean(row.skor?.abk)
  return {
    abk,
    rata: abk ? null : detail.rataRataSikap ?? null,
    predikat: abk ? null : detail.predikatSikap || null,
    jumlah: abk ? 0 : Number(detail.jumlahCatatanSikap || 0),
    pengurangan: abk ? 0 : Number(detail.totalPenguranganSikap || 0),
    pemulihan: abk ? 0 : Number(detail.totalPemulihanSikap || 0)
  }
}

const daftar = computed(() =>
  rows.value.map((row) => ({ ...row, ringkas: ringkasanSiswa(row) }))
)

const statistik = computed(() => {
  const nonAbk = daftar.value.filter((item) => !item.ringkas.abk)
  const sudah = nonAbk.filter((item) => item.ringkas.jumlah > 0).length
  return {
    total: daftar.value.length,
    sudah,
    belum: nonAbk.length - sudah,
    abk: daftar.value.length - nonAbk.length
  }
})

const filterOptions = computed(() => [
  { value: '', label: 'Semua', count: daftar.value.length },
  { value: 'belum', label: 'Belum dicatat', count: statistik.value.belum },
  { value: 'sudah', label: 'Sudah dicatat', count: statistik.value.sudah }
])

const filtered = computed(() => {
  const q = cari.value.trim().toLowerCase()
  return daftar.value.filter((item) => {
    if (filterStatus.value === 'belum' && (item.ringkas.abk || item.ringkas.jumlah > 0)) return false
    if (filterStatus.value === 'sudah' && (item.ringkas.abk || item.ringkas.jumlah === 0)) return false
    if (!q) return true
    return (
      String(item.siswa.nama || '').toLowerCase().includes(q) ||
      String(item.siswa.nisn || '').includes(q)
    )
  })
})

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

function labelKategori(item) {
  if (!item.variabel) return item.kategori || '-'
  const sumber = item.jenisTransaksi === 'pemulihan' ? konfigurasi.value.pemulihan : konfigurasi.value.pengurangan
  const aturan = (sumber?.[item.variabel] || []).find((k) => k.kode === item.kategori || k.label === item.kategori)
  return aturan?.label || item.kategori
}

const daftarKategori = computed(() => {
  if (!variabel.value) return []
  const sumber = jenisTransaksi.value === 'pemulihan' ? konfigurasi.value.pemulihan : konfigurasi.value.pengurangan
  return sumber?.[variabel.value] || []
})

const kategoriTerpilih = computed(() =>
  daftarKategori.value.find((item) => item.kode === kategori.value) || null
)
const deltaTerpilih = computed(() => {
  const nilai = Number(kategoriTerpilih.value?.delta)
  return Number.isFinite(nilai) && nilai > 0 ? nilai : null
})
const butuhKeterangan = computed(() =>
  /^lainnya/i.test(kategori.value) || jenisTransaksi.value === 'pemulihan'
)

const refOptions = computed(() =>
  riwayat.value.filter(
    (item) =>
      item.status !== 'void' &&
      item.jenisTransaksi === 'pengurangan' &&
      item.variabel === variabel.value
  )
)

const bisaDisimpan = computed(() => {
  if (!siswaAktif.value || !tanggal.value) return false
  if (jenisTransaksi.value === 'pemulihan') {
    if (!variabel.value || !kategori.value || !refSikapId.value) return false
  } else if (!variabel.value || !kategori.value) {
    return false
  }
  if (deltaTerpilih.value == null) return false
  if (butuhKeterangan.value && !keterangan.value.trim()) return false
  return true
})

watch(variabel, () => {
  kategori.value = ''
  refSikapId.value = null
})
watch(jenisTransaksi, () => {
  kategori.value = ''
  refSikapId.value = null
})

function resetForm() {
  jenisTransaksi.value = 'pengurangan'
  variabel.value = ''
  kategori.value = ''
  tanggal.value = hariIni()
  keterangan.value = ''
  refSikapId.value = null
}

async function muatDataSikap(id) {
  const seq = ++muatSeq
  memuatSiswa.value = true
  try {
    const { data } = await api.get(`/guru/sikap/${id}`)
    if (seq !== muatSeq) return
    rekap.value = data.rekap || null
    riwayat.value = data.list || []
    if (data.konfigurasi) konfigurasi.value = data.konfigurasi
  } catch (e) {
    if (seq === muatSeq) {
      toast.error(e.response?.data?.message || 'Gagal memuat catatan sikap siswa.')
    }
  } finally {
    if (seq === muatSeq) memuatSiswa.value = false
  }
}

function bukaForm(item) {
  siswaAktif.value = item.siswa
  selectedId.value = item.siswa.id
  resetForm()
  rekap.value = null
  riwayat.value = []
  formOpen.value = true
  muatDataSikap(item.siswa.id)
}

function bukaDetail(item) {
  siswaAktif.value = item.siswa
  selectedId.value = item.siswa.id
  rekap.value = null
  riwayat.value = []
  detailOpen.value = true
  muatDataSikap(item.siswa.id)
}

function tutupForm() {
  if (saving.value) return
  formOpen.value = false
  selectedId.value = null
}

function tutupDetail() {
  if (saving.value) return
  detailOpen.value = false
  selectedId.value = null
}

async function load({ silent = false } = {}) {
  if (!silent) loading.value = true
  try {
    const { data } = await api.get('/guru/siswa', { params: params() })
    rows.value = data.list || []
  } catch (e) {
    toast.error(e.response?.data?.message || 'Gagal memuat daftar siswa.')
  } finally {
    if (!silent) loading.value = false
  }
}

async function simpan() {
  if (!bisaDisimpan.value) {
    toast.error('Lengkapi data catatan terlebih dahulu.')
    return
  }
  if (!siswaAktif.value) return
  saving.value = true
  try {
    const { data } = await api.post('/guru/sikap', {
      daftar: [{
        siswaId: siswaAktif.value.id,
        variabel: variabel.value,
        kategori: kategori.value,
        jenisTransaksi: jenisTransaksi.value,
        catatan: keterangan.value,
        tanggal: tanggal.value,
        ...(jenisTransaksi.value === 'pemulihan' ? { refSikapId: refSikapId.value } : {})
      }]
    })
    toast.success(data?.message || 'Catatan sikap berhasil disimpan.')
    formOpen.value = false
    selectedId.value = null
    await load({ silent: true })
  } catch (e) {
    toast.error(e.response?.data?.message || 'Gagal menyimpan catatan sikap.')
  } finally {
    saving.value = false
  }
}

async function batalkan(item) {
  const alasan = window.prompt('Alasan pembatalan catatan ini:')
  if (!alasan || !alasan.trim()) return
  if (!siswaAktif.value) return
  saving.value = true
  try {
    const { data } = await api.patch(`/guru/sikap/${item.id}/void`, { alasan: alasan.trim() })
    toast.success(data?.message || 'Catatan dibatalkan.')
    await Promise.all([muatDataSikap(siswaAktif.value.id), load({ silent: true })])
  } catch (e) {
    toast.error(e.response?.data?.message || 'Gagal membatalkan catatan.')
  } finally {
    saving.value = false
  }
}

onMounted(load)
</script>
