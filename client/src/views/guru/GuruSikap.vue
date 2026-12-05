<template>
  <div class="space-y-6">
    <div>
      <h1 class="page-title">Catatan Sikap</h1>
      <p class="page-subtitle">Catat kejadian dan perkembangan perilaku pada rubrik enam variabel.</p>
      <p class="font-label-sm text-on-surface-variant dark:text-ice-white/60 mt-1">
        Guru tidak mengisi nilai harian. Catatan kejadian mengurangi variabel terkait, sedangkan catatan
        perkembangan/perbaikan dapat memulihkan nilai berdasarkan bukti pengamatan. Nilai setiap variabel memakai
        skala 1,00&ndash;4,00.
      </p>
    </div>

    <div v-if="loading"><LoadingState /></div>

    <template v-else>
      <div class="card p-5 space-y-4">
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label class="label" for="sikap-siswa">Siswa</label>
            <select id="sikap-siswa" v-model="siswaId" class="input" :disabled="saving">
              <option :value="null">Pilih siswa</option>
              <option v-for="row in rows" :key="row.siswa.id" :value="row.siswa.id">
                {{ row.siswa.nomorAbsen }}. {{ row.siswa.nama }}
              </option>
            </select>
          </div>
          <div>
            <label class="label" for="sikap-jenis">Jenis Catatan</label>
            <select id="sikap-jenis" v-model="jenisTransaksi" class="input" :disabled="saving">
              <option value="pengurangan">Catatan kejadian (pengurangan)</option>
              <option value="pemulihan">Catatan perkembangan (pemulihan)</option>
            </select>
          </div>
          <div>
            <label class="label" for="sikap-variabel">Variabel Sikap</label>
            <select id="sikap-variabel" v-model="variabel" class="input" :disabled="saving">
              <option value="">Pilih variabel</option>
              <option v-for="item in variabelList" :key="item" :value="item">{{ item }}</option>
            </select>
          </div>
          <div>
            <label class="label" for="sikap-kategori">Kategori</label>
            <select id="sikap-kategori" v-model="kategori" class="input" :disabled="saving || !variabel">
              <option value="">Pilih kategori</option>
              <option v-for="item in daftarKategori" :key="item.kode" :value="item.kode">{{ item.label }}</option>
            </select>
            <p v-if="kategoriTerpilih" class="font-label-sm mt-1" :class="deltaTerpilih == null ? 'text-status-perhatian' : 'text-on-surface-variant dark:text-ice-white/60'">
              <template v-if="deltaTerpilih == null">Besaran belum tersedia. Catatan tidak dapat disimpan.</template>
              <template v-else>
                Besaran {{ jenisTransaksi }}: {{ Number(deltaTerpilih).toFixed(2) }} poin.
                <span v-if="kategoriTerpilih.sumberDelta === 'bawaan'" class="text-status-perhatian">
                  (nilai sementara, kategori belum disetel khusus)
                </span>
              </template>
            </p>
          </div>
          <div>
            <label class="label" for="sikap-tanggal">Tanggal {{ jenisTransaksi === 'pemulihan' ? 'Pengamatan' : 'Kejadian' }}</label>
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

        <div class="flex items-center justify-between gap-4 flex-wrap">
          <p class="font-label-sm text-on-surface-variant dark:text-ice-white/60">
            {{ rows.length }} siswa terdaftar di kelas ini.
          </p>
          <button class="btn-primary" type="button" :disabled="saving || !bisaDisimpan" @click="simpan">
            <span v-if="saving" class="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
            <span v-else class="material-symbols-outlined text-[18px]">save</span>
            Simpan Catatan
          </button>
        </div>
      </div>

      <div v-if="siswaId" class="card p-5 space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 class="font-title-lg text-deep-navy dark:text-ice-white">Ringkasan Sikap</h2>
            <p class="font-label-sm text-on-surface-variant dark:text-ice-white/60">
              {{ rekap?.jumlahCatatan ?? 0 }} catatan aktif pada semester ini.
            </p>
          </div>
          <div class="text-right">
            <p class="font-label-sm text-on-surface-variant dark:text-ice-white/60">Rata-rata / Predikat</p>
            <p class="font-title-lg text-deep-navy dark:text-ice-white">
              {{ rekap?.rataRata != null ? Number(rekap.rataRata).toFixed(2) : '-' }}
              <span v-if="rekap?.predikat" class="badge ml-1">{{ rekap.predikat.kode }} &middot; {{ rekap.predikat.label }}</span>
            </p>
          </div>
        </div>

        <div class="grid grid-cols-2 md:grid-cols-3 gap-3">
          <div v-for="item in rekap?.detail || []" :key="item.variabel" class="rounded-xl border border-surface-variant dark:border-white/10 p-3">
            <p class="font-label-sm text-on-surface-variant dark:text-ice-white/60">{{ item.variabel }}</p>
            <p class="font-title-md text-deep-navy dark:text-ice-white">{{ Number(item.nilai).toFixed(2) }}</p>
            <p class="font-body-sm text-on-surface-variant dark:text-ice-white/50">
              {{ item.jumlahPengurangan }} pengurangan &middot; {{ item.jumlahPemulihan }} pemulihan
            </p>
          </div>
        </div>

        <div v-if="riwayat.length" class="overflow-auto">
          <table class="w-full text-left">
            <thead>
              <tr class="border-b border-surface-variant dark:border-white/10">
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
              <tr v-for="item in riwayat" :key="item.id" class="border-b border-surface-variant dark:border-white/10 last:border-0">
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
        <p v-else class="font-body-md text-on-surface-variant dark:text-ice-white/60">
          Belum ada catatan sikap pada semester ini.
        </p>
      </div>
    </template>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import api from '../../services/api'
import { useGuruKelas } from '../../composables/useGuruKelas'
import { useToastStore } from '../../stores/toast'
import LoadingState from '../../components/LoadingState.vue'

const { params } = useGuruKelas()
const toast = useToastStore()

const variabelList = ['Jujur', 'Disiplin', 'Tanggung Jawab', 'Santun', 'Peduli', 'Kerja Sama']

const rows = ref([])
const siswaId = ref(null)
const jenisTransaksi = ref('pengurangan')
const variabel = ref('')
const kategori = ref('')
const tanggal = ref(new Date().toISOString().slice(0, 10))
const keterangan = ref('')
const refSikapId = ref(null)

const loading = ref(true)
const saving = ref(false)
const rekap = ref(null)
const riwayat = ref([])
const konfigurasi = ref({ pengurangan: {}, pemulihan: {} })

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
  if (!siswaId.value || !tanggal.value) return false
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
watch(siswaId, (value) => {
  kategori.value = ''
  refSikapId.value = null
  if (value) loadSiswa()
  else {
    rekap.value = null
    riwayat.value = []
  }
})

async function load() {
  loading.value = true
  try {
    const { data } = await api.get('/guru/siswa', { params: params() })
    rows.value = data.list || []
  } catch (e) {
    toast.error(e.response?.data?.message || 'Gagal memuat daftar siswa.')
  } finally {
    loading.value = false
  }
}

async function loadSiswa() {
  try {
    const { data } = await api.get(`/guru/sikap/${siswaId.value}`)
    rekap.value = data.rekap || null
    riwayat.value = data.list || []
    if (data.konfigurasi) konfigurasi.value = data.konfigurasi
  } catch (e) {
    toast.error(e.response?.data?.message || 'Gagal memuat catatan sikap siswa.')
  }
}

async function simpan() {
  if (!bisaDisimpan.value) {
    toast.error('Lengkapi data catatan terlebih dahulu.')
    return
  }
  saving.value = true
  try {
    const { data } = await api.post('/guru/sikap', {
      daftar: [{
        siswaId: siswaId.value,
        variabel: variabel.value,
        kategori: kategori.value,
        jenisTransaksi: jenisTransaksi.value,
        catatan: keterangan.value,
        tanggal: tanggal.value,
        ...(jenisTransaksi.value === 'pemulihan' ? { refSikapId: refSikapId.value } : {})
      }]
    })
    toast.success(data?.message || 'Catatan sikap berhasil disimpan.')
    keterangan.value = ''
    refSikapId.value = null
    await loadSiswa()
  } catch (e) {
    toast.error(e.response?.data?.message || 'Gagal menyimpan catatan sikap.')
  } finally {
    saving.value = false
  }
}

async function batalkan(item) {
  const alasan = window.prompt('Alasan pembatalan catatan ini:')
  if (!alasan || !alasan.trim()) return
  saving.value = true
  try {
    const { data } = await api.patch(`/guru/sikap/${item.id}/void`, { alasan: alasan.trim() })
    toast.success(data?.message || 'Catatan dibatalkan.')
    await loadSiswa()
  } catch (e) {
    toast.error(e.response?.data?.message || 'Gagal membatalkan catatan.')
  } finally {
    saving.value = false
  }
}

onMounted(load)
</script>
