/**
 * Konfigurasi terpusat modul Sikap (rubrik 6 variabel, skala 1.00-4.00).
 *
 * PENTING:
 * - Besaran di bawah adalah nilai operasional sementara berbasis tingkat
 *   keparahan (ringan/sedang/berat), bukan angka resmi nasional. Sekolah dapat
 *   mengubahnya kapan saja.
 * - Kategori yang belum disetel khusus memakai DELTA_BAWAAN_SIKAP agar
 *   pencatatan tetap berjalan; transaksi menyimpan delta sebagai snapshot.
 * - Nilai awal 4.00 per variabel per semester adalah konstanta konfigurasi
 *   yang mudah diubah.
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

/**
 * Nilai cadangan operasional bila suatu kategori belum disetel khusus.
 * Dipakai agar pencatatan tetap berjalan tanpa menunggu seluruh kategori
 * lengkap. Nilai ini bukan angka resmi sekolah dan dapat diubah kapan saja.
 */
export const DELTA_BAWAAN_SIKAP = Object.freeze({
  pengurangan: 0.25,
  pemulihan: 0.25
})

// Skema besaran berbasis tingkat keparahan: ringan 0,25 (¼ level),
// sedang 0,50 (½ level), berat 1,00 (1 level penuh dari skala 1,00-4,00).
// Nilai ini adalah operasional sementara sampai disahkan sekolah.
export const KATEGORI_SIKAP_PER_VARIABEL = Object.freeze({
  Jujur: Object.freeze([
    { kode: 'ketidakjujuran', label: 'Ketidakjujuran/berbohong', delta: 0.5 },
    { kode: 'menyontek', label: 'Menyontek', delta: 0.5 },
    { kode: 'lainnya_jujur', label: 'Lainnya (Jujur)', delta: 0.25 }
  ]),
  Disiplin: Object.freeze([
    { kode: 'terlambat', label: 'Terlambat', delta: 0.25 },
    { kode: 'tidak_mematuhi_tata_tertib', label: 'Tidak mematuhi tata tertib', delta: 0.5 },
    { kode: 'lainnya_disiplin', label: 'Lainnya (Disiplin)', delta: 0.25 }
  ]),
  'Tanggung Jawab': Object.freeze([
    { kode: 'tidak_mengerjakan_tugas', label: 'Tidak mengerjakan tugas', delta: 0.25 },
    { kode: 'tidak_menyelesaikan_kewajiban', label: 'Tidak menyelesaikan kewajiban', delta: 0.5 },
    { kode: 'lainnya_tanggung_jawab', label: 'Lainnya (Tanggung Jawab)', delta: 0.25 }
  ]),
  Santun: Object.freeze([
    { kode: 'berbicara_kasar', label: 'Berbicara kasar', delta: 0.5 },
    { kode: 'tidak_sopan', label: 'Tidak sopan kepada guru/teman', delta: 0.5 },
    { kode: 'lainnya_santun', label: 'Lainnya (Santun)', delta: 0.25 }
  ]),
  Peduli: Object.freeze([
    { kode: 'perundungan', label: 'Perundungan/menyakiti teman', delta: 1 },
    { kode: 'mengganggu_teman', label: 'Mengganggu teman/tidak peduli', delta: 0.5 },
    { kode: 'lainnya_peduli', label: 'Lainnya (Peduli)', delta: 0.25 }
  ]),
  'Kerja Sama': Object.freeze([
    { kode: 'tidak_mau_bekerja_sama', label: 'Tidak mau bekerja sama', delta: 0.5 },
    { kode: 'menghambat_kelompok', label: 'Menghambat kerja kelompok', delta: 0.5 },
    { kode: 'lainnya_kerja_sama', label: 'Lainnya (Kerja Sama)', delta: 0.25 }
  ])
})

// Pemulihan memakai besaran konservatif; dibatasi sisa pengurangan terkait.
export const KATEGORI_PEMULIHAN_PER_VARIABEL = Object.freeze(
  Object.fromEntries(VARIABEL_SIKAP.map((v) => [v, Object.freeze([
    { kode: 'perbaikan_perilaku', label: 'Menunjukkan perbaikan perilaku', delta: 0.25 },
    { kode: 'lainnya_pemulihan', label: 'Lainnya (Pemulihan)', delta: 0.25 }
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

export function sumberDeltaAturan(aturan, jenisTransaksi = 'pengurangan') {
  if (!aturan) return null
  const nilai = Number(aturan.delta)
  if (Number.isFinite(nilai) && nilai > 0) return 'konfigurasi'
  return Number(DELTA_BAWAAN_SIKAP[jenisTransaksi] ?? DELTA_BAWAAN_SIKAP.pengurangan) > 0
    ? 'bawaan'
    : null
}

export function deltaDariAturan(aturan, jenisTransaksi = 'pengurangan') {
  if (!aturan) return null
  const nilai = Number(aturan.delta)
  if (Number.isFinite(nilai) && nilai > 0) return nilai
  const cadangan = Number(
    DELTA_BAWAAN_SIKAP[jenisTransaksi] ?? DELTA_BAWAAN_SIKAP.pengurangan
  )
  return Number.isFinite(cadangan) && cadangan > 0 ? cadangan : null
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
