import { Op } from 'sequelize'
import { Sikap, Kehadiran } from '../models/index.js'
import {
  VARIABEL_SIKAP,
  KATEGORI_SIKAP_PER_VARIABEL,
  KATEGORI_PEMULIHAN_PER_VARIABEL,
  DELTA_BAWAAN_SIKAP,
  cariAturanKategori,
  deltaDariAturan,
  sumberDeltaAturan,
  isKategoriLainnya,
  hitungRekapSikap,
  formatSkorSikap
} from '../config/sikap.js'

export function whereRentangSikap(rentang) {
  if (!rentang) return {}
  const tanggal = {}
  if (rentang.mulai) tanggal[Op.gte] = rentang.mulai
  if (rentang.akhir) tanggal[Op.lte] = rentang.akhir
  return Reflect.ownKeys(tanggal).length ? { tanggal } : {}
}

export function transaksiSikapPublic(row) {
  if (!row) return null
  return {
    id: row.id,
    tanggal: row.tanggal,
    variabel: row.variabel || null,
    jenisTransaksi: row.jenisTransaksi || null,
    kategori: row.kategori,
    delta: row.delta != null ? formatSkorSikap(row.delta) : null,
    keterangan: row.catatan || null,
    refSikapId: row.refSikapId || null,
    status: row.status || 'aktif',
    alasanVoid: row.alasanVoid || null,
    voidAt: row.voidAt || null,
    // Baris lama (sebelum rubrik 6 variabel) tetap dikirim sebagai arsip.
    // Bolos bukan legacy: ia transaksi baru tanpa variabel (informasi kehadiran).
    legacy: !row.variabel && !row.jenisTransaksi,
    bolos: row.kategori === 'Bolos',
    // Kompatibilitas tampilan lama; bukan sumber perhitungan baru.
    aspek: row.jenis || null
  }
}

function kategoriEfektif(sumber, jenisTransaksi) {
  return Object.fromEntries(
    Object.entries(sumber).map(([variabel, daftar]) => [
      variabel,
      daftar.map((item) => ({
        ...item,
        delta: deltaDariAturan(item, jenisTransaksi),
        sumberDelta: sumberDeltaAturan(item, jenisTransaksi)
      }))
    ])
  )
}

export function konfigurasiSikap() {
  return {
    variabel: VARIABEL_SIKAP,
    pengurangan: kategoriEfektif(KATEGORI_SIKAP_PER_VARIABEL, 'pengurangan'),
    pemulihan: kategoriEfektif(KATEGORI_PEMULIHAN_PER_VARIABEL, 'pemulihan'),
    deltaBawaan: DELTA_BAWAAN_SIKAP
  }
}

export async function ambilTransaksiSikap({ siswaId, tahunAjaranId, rentang, transaction = null }) {
  const where = { siswaId, ...whereRentangSikap(rentang) }
  if (tahunAjaranId != null) where.tahunAjaranId = tahunAjaranId
  return Sikap.findAll({
    where,
    order: [['tanggal', 'ASC'], ['createdAt', 'ASC'], ['id', 'ASC']],
    transaction
  })
}

export async function rekapSikapSiswa({ siswaId, tahunAjaranId, rentang, transaction = null }) {
  const rows = await ambilTransaksiSikap({ siswaId, tahunAjaranId, rentang, transaction })
  return { rows, rekap: hitungRekapSikap(rows) }
}

export function aturanUntukItem(item) {
  const jenisTransaksi = item.jenisTransaksi === 'pemulihan' ? 'pemulihan' : 'pengurangan'
  const aturan = cariAturanKategori({
    variabel: item.variabel,
    kategori: item.kategori,
    jenisTransaksi
  })
  return { jenisTransaksi, aturan }
}

/**
 * Validasi aturan bisnis item sebelum disimpan. Mengembalikan objek
 * { status, message, aturan, jenisTransaksi, delta }.
 */
export function validasiItemSikap(item) {
  const kategori = String(item.kategori || '').trim()
  const jenisTransaksi = item.jenisTransaksi === 'pemulihan' ? 'pemulihan' : 'pengurangan'

  // Bolos tetap dicatat sebagai informasi kehadiran, bukan variabel sikap.
  if (kategori === 'Bolos') {
    if (jenisTransaksi === 'pemulihan') {
      return { status: 400, message: 'Kategori Bolos tidak dapat dipulihkan sebagai transaksi sikap.' }
    }
    return { status: 200, jenisTransaksi, aturan: null, delta: 0, bolos: true }
  }

  if (!VARIABEL_SIKAP.includes(item.variabel)) {
    return { status: 400, message: 'Variabel sikap wajib dipilih dari enam variabel resmi.' }
  }

  const aturan = cariAturanKategori({ variabel: item.variabel, kategori, jenisTransaksi })
  if (!aturan) {
    return {
      status: 400,
      message: `Kategori "${kategori}" tidak terdaftar untuk variabel ${item.variabel}.`
    }
  }

  if (isKategoriLainnya(aturan) && !String(item.catatan || '').trim()) {
    return { status: 400, message: 'Keterangan wajib diisi untuk kategori Lainnya.' }
  }

  // Validasi referensi lebih dulu agar pesan tidak tertutup status belum dikonfigurasi.
  if (jenisTransaksi === 'pemulihan' && !item.refSikapId) {
    return { status: 400, message: 'Pemulihan wajib mengacu pada catatan kejadian sebelumnya.' }
  }

  const delta = deltaDariAturan(aturan, jenisTransaksi)
  if (delta == null) {
    return {
      status: 422,
      message: `Besaran ${jenisTransaksi} untuk kategori "${aturan.label}" pada variabel ${item.variabel} belum dikonfigurasi. Hubungi Kepala Sekolah/Admin.`,
      belumDikonfigurasi: true,
      aturan
    }
  }

  return {
    status: 200,
    jenisTransaksi,
    aturan,
    delta,
    sumberDelta: sumberDeltaAturan(aturan, jenisTransaksi),
    bolos: false
  }
}

export async function cariKejadianAsal({ refSikapId, siswaId, tahunAjaranId, transaction = null }) {
  return Sikap.findOne({
    where: {
      id: refSikapId,
      siswaId,
      tahunAjaranId,
      jenisTransaksi: 'pengurangan',
      status: 'aktif'
    },
    transaction
  })
}

export async function sisaPemulihan(ref, transaction = null) {
  const rows = await Sikap.findAll({
    where: {
      refSikapId: ref.id,
      jenisTransaksi: 'pemulihan',
      status: 'aktif'
    },
    transaction
  })
  const terpakai = rows.reduce((jumlah, item) => jumlah + Number(item.delta || 0), 0)
  return Math.max(0, Number(ref.delta || 0) - terpakai)
}

/**
 * Cari presensi alpa yang cocok untuk kategori Bolos.
 * Tidak memakai fallback tahun ajaran: presensi harus memiliki tahunAjaranId aktif.
 */
export async function cariPresensiBolos({ siswaId, tanggal, tahunAjaranId, transaction = null }) {
  return Kehadiran.findOne({
    where: { siswaId, tanggal, status: 'alpa', tahunAjaranId },
    order: [['id', 'ASC']],
    transaction
  })
}
