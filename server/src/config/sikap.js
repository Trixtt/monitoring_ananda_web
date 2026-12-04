/**
 * Konfigurasi terpusat modul Sikap (rubrik 6 variabel, skala 1.00-4.00).
 *
 * PENTING (brief 2026-12-03):
 * - Jangan mengarang angka pengurangan/pemulihan. Angka kebijakan harus diisi
 *   oleh sekolah/kepala sekolah.
 * - Selama aturan belum dikonfigurasi, transaksi yang mengubah skor harus
 *   ditolak dengan status "Belum dikonfigurasi".
 * - Nilai awal 4.00 per variabel per semester adalah rancangan awal yang perlu
 *   konfirmasi sekolah; dibuat sebagai konstanta konfigurasi agar mudah diubah.
 */

export const VARIABEL_SIKAP = Object.freeze([
  'Jujur',
  'Disiplin',
  'Tanggung Jawab',
  'Santun',
  'Peduli',
  'Kerja Sama'
])

export const NILAI_AWAL_SIKAP = 4
export const NILAI_MIN_SIKAP = 1
export const NILAI_MAX_SIKAP = 4

export const JENIS_TRANSAKSI_SIKAP = Object.freeze(['pengurangan', 'pemulihan'])

// Contoh pemetaan awal untuk dibahas (BUKAN keputusan final sekolah).
// `delta` null = belum dikonfigurasi.
export const KATEGORI_SIKAP_PER_VARIABEL = Object.freeze({
  Jujur: Object.freeze([
    { kode: 'ketidakjujuran', label: 'Ketidakjujuran/berbohong', delta: null },
    { kode: 'menyontek', label: 'Menyontek', delta: null },
    { kode: 'lainnya_jujur', label: 'Lainnya (Jujur)', delta: null }
  ]),
  Disiplin: Object.freeze([
    { kode: 'terlambat', label: 'Terlambat', delta: null },
    { kode: 'tidak_mematuhi_tata_tertib', label: 'Tidak mematuhi tata tertib', delta: null },
    { kode: 'lainnya_disiplin', label: 'Lainnya (Disiplin)', delta: null }
  ]),
  'Tanggung Jawab': Object.freeze([
    { kode: 'tidak_mengerjakan_tugas', label: 'Tidak mengerjakan tugas', delta: null },
    { kode: 'tidak_menyelesaikan_kewajiban', label: 'Tidak menyelesaikan kewajiban', delta: null },
    { kode: 'lainnya_tanggung_jawab', label: 'Lainnya (Tanggung Jawab)', delta: null }
  ]),
  Santun: Object.freeze([
    { kode: 'berbicara_kasar', label: 'Berbicara kasar', delta: null },
    { kode: 'tidak_sopan', label: 'Tidak sopan kepada guru/teman', delta: null },
    { kode: 'lainnya_santun', label: 'Lainnya (Santun)', delta: null }
  ]),
  Peduli: Object.freeze([
    { kode: 'perundungan', label: 'Perundungan/menyakiti teman', delta: null },
    { kode: 'mengganggu_teman', label: 'Mengganggu teman/tidak peduli', delta: null },
    { kode: 'lainnya_peduli', label: 'Lainnya (Peduli)', delta: null }
  ]),
  'Kerja Sama': Object.freeze([
    { kode: 'tidak_mau_bekerja_sama', label: 'Tidak mau bekerja sama', delta: null },
    { kode: 'menghambat_kelompok', label: 'Menghambat kerja kelompok', delta: null },
    { kode: 'lainnya_kerja_sama', label: 'Lainnya (Kerja Sama)', delta: null }
  ])
})

// Pemulihan juga harus dikonfigurasi; tidak ada default angka.
export const KATEGORI_PEMULIHAN_PER_VARIABEL = Object.freeze(
  Object.fromEntries(VARIABEL_SIKAP.map((v) => [v, Object.freeze([
    { kode: 'perbaikan_perilaku', label: 'Menunjukkan perbaikan perilaku', delta: null },
    { kode: 'lainnya_pemulihan', label: 'Lainnya (Pemulihan)', delta: null }
  ])]))
)

export function isVariabelSikap(value) {
  return VARIABEL_SIKAP.includes(String(value || ''))
}

export function kategoriUntuk(variabel, jenisTransaksi = 'pengurangan') {
  const sumber = jenisTransaksi === 'pemulihan' ? KATEGORI_PEMULIHAN_PER_VARIABEL : KATEGORI_SIKAP_PER_VARIABEL
  return sumber[variabel] || []
}

export function cariAturanKategori({ variabel, kategori, jenisTransaksi = 'pengurangan' }) {
  const daftar = kategoriUntuk(variabel, jenisTransaksi)
  return daftar.find((item) => item.kode === kategori || item.label === kategori) || null
}

export function deltaDariAturan(aturan) {
  const nilai = Number(aturan?.delta)
  return Number.isFinite(nilai) && nilai > 0 ? nilai : null
}

export function isKategoriLainnya(aturan) {
  if (!aturan) return false
  const kode = String(aturan.kode || '').toLowerCase()
  const label = String(aturan.label || '').toLowerCase()
  return kode.startsWith('lainnya') || label.startsWith('lainnya')
}

export function formatSkorSikap(value) {
  const angka = Number(value)
  if (!Number.isFinite(angka)) return null
  return Math.round(angka * 100) / 100
}

export function clampSkorSikap(value) {
  const angka = Number(value)
  if (!Number.isFinite(angka)) return NILAI_AWAL_SIKAP
  return Math.min(NILAI_MAX_SIKAP, Math.max(NILAI_MIN_SIKAP, angka))
}

export function predikatSikap(rataRata) {
  if (rataRata == null) return null
  const nilai = Number(rataRata)
  if (!Number.isFinite(nilai)) return null
  if (nilai >= 3.51) return { kode: 'SB', label: 'Sangat Baik' }
  if (nilai >= 2.51) return { kode: 'B', label: 'Baik' }
  if (nilai >= 1.51) return { kode: 'C', label: 'Cukup' }
  return { kode: 'K', label: 'Kurang' }
}

export function normalisasiSikapRataRata(rataRata) {
  if (rataRata == null) return null
  const nilai = Number(rataRata)
  if (!Number.isFinite(nilai)) return null
  const hasil = (nilai - NILAI_MIN_SIKAP) / (NILAI_MAX_SIKAP - NILAI_MIN_SIKAP)
  return Math.min(1, Math.max(0, hasil))
}

function transaksiAktif(catatan = []) {
  return (Array.isArray(catatan) ? catatan : []).filter((item) => {
    if (!item) return false
    if (String(item.status || 'aktif') === 'void') return false
    return isVariabelSikap(item.variabel)
  })
}

/**
 * Hitung nilai 6 variabel dari transaksi aktif dalam satu periode.
 * @returns {{ variabel: Record<string, number>, detail: Array, rataRata: number|null, predikat: object|null, totalPengurangan: number, totalPemulihan: number, jumlahCatatan: number, belumDikonfigurasi: boolean }}
 */
export function hitungRekapSikap(catatan = []) {
  const aktif = transaksiAktif(catatan)
  const detail = VARIABEL_SIKAP.map((variabel) => {
    const milik = aktif.filter((item) => item.variabel === variabel)
    let pengurangan = 0
    let pemulihan = 0
    let belumDikonfigurasi = false
    for (const item of milik) {
      const delta = Number(item.delta ?? item.pengurangan ?? 0)
      if (!Number.isFinite(delta) || delta <= 0) {
        // transaksi tanpa delta valid menandakan konfigurasi belum siap
        if (item.jenisTransaksi === 'pengurangan' || item.jenisTransaksi === 'pemulihan') belumDikonfigurasi = true
        continue
      }
      if (item.jenisTransaksi === 'pemulihan') pemulihan += delta
      else pengurangan += delta
    }
    const nilai = clampSkorSikap(NILAI_AWAL_SIKAP - pengurangan + pemulihan)
    return {
      variabel,
      nilai: formatSkorSikap(nilai),
      jumlahPengurangan: milik.filter((i) => i.jenisTransaksi !== 'pemulihan').length,
      jumlahPemulihan: milik.filter((i) => i.jenisTransaksi === 'pemulihan').length,
      totalPengurangan: formatSkorSikap(pengurangan),
      totalPemulihan: formatSkorSikap(pemulihan),
      belumDikonfigurasi
    }
  })

  const nilaiList = detail.map((d) => Number(d.nilai))
  const rataRata = nilaiList.length ? formatSkorSikap(nilaiList.reduce((a, b) => a + b, 0) / nilaiList.length) : null
  return {
    variabel: Object.fromEntries(detail.map((d) => [d.variabel, d.nilai])),
    detail,
    rataRata,
    predikat: predikatSikap(rataRata),
    totalPengurangan: formatSkorSikap(detail.reduce((a, d) => a + Number(d.totalPengurangan || 0), 0)),
    totalPemulihan: formatSkorSikap(detail.reduce((a, d) => a + Number(d.totalPemulihan || 0), 0)),
    jumlahCatatan: aktif.length,
    tanpaCatatan: aktif.length === 0,
    // true bila ada transaksi tapi delta tidak valid/konfigurasi belum siap
    belumDikonfigurasi: detail.some((d) => d.belumDikonfigurasi)
  }
}
