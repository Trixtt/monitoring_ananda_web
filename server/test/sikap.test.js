import { afterEach, describe, test } from 'node:test'
import assert from 'node:assert/strict'
import { Op } from 'sequelize'
import {
  VARIABEL_SIKAP,
  KATEGORI_SIKAP_PER_VARIABEL,
  KATEGORI_PEMULIHAN_PER_VARIABEL,
  DELTA_BAWAAN_SIKAP,
  NILAI_AWAL_SIKAP,
  predikatSikap,
  normalisasiSikapRataRata,
  hitungRekapSikap,
  cariAturanKategori,
  deltaDariAturan,
  sumberDeltaAturan
} from '../src/config/sikap.js'
import { sikapBulkSchema, sikapVoidSchema } from '../src/validators/index.js'
import { bisaAksesSiswa } from '../src/services/aksesKelas.js'
import { validasiItemSikap, sisaPemulihan } from '../src/services/sikap.js'
import { Sikap, Kehadiran, Siswa, TahunAjaran, User, sequelize } from '../src/models/index.js'
import { guruSikapBulk } from '../src/controllers/guruController.js'
import { ortuSikap } from '../src/controllers/ortuController.js'

const pemulih = []

function ganti(objek, nama, pengganti) {
  const asli = objek[nama]
  objek[nama] = pengganti
  pemulih.push(() => {
    objek[nama] = asli
  })
}

afterEach(() => {
  while (pemulih.length) pemulih.pop()()
})

function buatRes() {
  const res = { statusCode: 200, body: null }
  res.status = (kode) => {
    res.statusCode = kode
    return res
  }
  res.json = (body) => {
    res.body = body
    return res
  }
  return res
}

const wali = { id: 3, role: 'wali_kelas', kelasId: 2 }
const ganjil = { id: 9, nama: '2025/2026', semesterAktif: 'Ganjil' }

function siapkanTahunDanAkses(siswaRows) {
  ganti(TahunAjaran, 'findOne', async () => ganjil)
  ganti(Siswa, 'findAll', async () => siswaRows)
  ganti(User, 'findAll', async () => [])
  ganti(sequelize, 'transaction', async (callback) => callback({}))
}

describe('konfigurasi rubrik sikap', () => {
  test('enam variabel resmi dan nilai awal 4,00', () => {
    assert.deepEqual(VARIABEL_SIKAP, [
      'Jujur',
      'Disiplin',
      'Tanggung Jawab',
      'Santun',
      'Peduli',
      'Kerja Sama'
    ])
    assert.equal(NILAI_AWAL_SIKAP, 4)
  })

  test('semua besaran pengurangan/pemulihan terisi positif', () => {
    for (const variabel of VARIABEL_SIKAP) {
      const daftar = KATEGORI_SIKAP_PER_VARIABEL[variabel]
      const pemulihan = KATEGORI_PEMULIHAN_PER_VARIABEL[variabel]
      assert.ok(Array.isArray(daftar) && daftar.length > 0, variabel)
      assert.ok(Array.isArray(pemulihan) && pemulihan.length > 0, variabel)
      assert.ok(daftar.every((item) => Number.isFinite(item.delta) && item.delta > 0), variabel)
      assert.ok(pemulihan.every((item) => Number.isFinite(item.delta) && item.delta > 0), variabel)
    }
  })

  test('kategori tanpa besaran memakai nilai cadangan dan ditandai', () => {
    assert.equal(deltaDariAturan({ delta: null }), DELTA_BAWAAN_SIKAP.pengurangan)
    assert.equal(
      deltaDariAturan({ delta: null }, 'pemulihan'),
      DELTA_BAWAAN_SIKAP.pemulihan
    )
    assert.equal(sumberDeltaAturan({ delta: null }), 'bawaan')
    assert.equal(sumberDeltaAturan({ delta: 0.5 }), 'konfigurasi')
  })

  test('pencarian aturan berdasarkan kode/label dan jenis transaksi', () => {
    assert.equal(
      cariAturanKategori({ variabel: 'Jujur', kategori: 'ketidakjujuran' })?.label,
      'Ketidakjujuran/berbohong'
    )
    assert.ok(
      cariAturanKategori({ variabel: 'Jujur', kategori: 'perbaikan_perilaku', jenisTransaksi: 'pemulihan' })
    )
    assert.equal(
      cariAturanKategori({ variabel: 'Jujur', kategori: 'perbaikan_perilaku', jenisTransaksi: 'pengurangan' }),
      null
    )
  })

  test('predikat rata-rata skala 1,00-4,00', () => {
    assert.deepEqual(predikatSikap(4), { kode: 'SB', label: 'Sangat Baik' })
    assert.deepEqual(predikatSikap(3.51), { kode: 'SB', label: 'Sangat Baik' })
    assert.deepEqual(predikatSikap(3.5), { kode: 'B', label: 'Baik' })
    assert.deepEqual(predikatSikap(2.51), { kode: 'B', label: 'Baik' })
    assert.deepEqual(predikatSikap(2.5), { kode: 'C', label: 'Cukup' })
    assert.deepEqual(predikatSikap(1.51), { kode: 'C', label: 'Cukup' })
    assert.deepEqual(predikatSikap(1.5), { kode: 'K', label: 'Kurang' })
    assert.equal(predikatSikap(null), null)
  })

  test('normalisasi SAW min-max (rata-rata - 1) / 3', () => {
    assert.equal(normalisasiSikapRataRata(4), 1)
    assert.equal(normalisasiSikapRataRata(2.5), 0.5)
    assert.equal(normalisasiSikapRataRata(1), 0)
    assert.equal(normalisasiSikapRataRata(5), 1)
    assert.equal(normalisasiSikapRataRata(0), 0)
  })
})

describe('hitungRekapSikap', () => {
  test('tanpa transaksi memakai nilai awal 4,00 untuk enam variabel', () => {
    const rekap = hitungRekapSikap([])
    assert.equal(rekap.jumlahCatatan, 0)
    assert.equal(rekap.tanpaCatatan, true)
    assert.equal(rekap.rataRata, 4)
    assert.deepEqual(rekap.variabel, Object.fromEntries(VARIABEL_SIKAP.map((v) => [v, 4])))
  })

  test('pengurangan dan pemulihan hanya memengaruhi variabel terkait dan dibatasi 1-4', () => {
    const rekap = hitungRekapSikap([
      { variabel: 'Jujur', jenisTransaksi: 'pengurangan', delta: 0.5, status: 'aktif' },
      { variabel: 'Jujur', jenisTransaksi: 'pemulihan', delta: 0.2, status: 'aktif' },
      { variabel: 'Disiplin', jenisTransaksi: 'pengurangan', delta: 5, status: 'aktif' }
    ])
    assert.equal(rekap.variabel.Jujur, 3.7)
    assert.equal(rekap.variabel.Disiplin, 1)
    assert.equal(rekap.variabel.Santun, 4)
    assert.equal(rekap.totalPengurangan, 5.5)
    assert.equal(rekap.totalPemulihan, 0.2)
  })

  test('baris void dan baris legacy tidak dihitung', () => {
    const rekap = hitungRekapSikap([
      { variabel: 'Jujur', jenisTransaksi: 'pengurangan', delta: 1, status: 'void' },
      { variabel: null, jenisTransaksi: null, kategori: 'Tidak mengerjakan tugas', pengurangan: 5 },
      { kategori: 'Bolos', jenisTransaksi: 'pengurangan', delta: 0, status: 'aktif' }
    ])
    // Void, baris legacy, dan Bolos (tanpa variabel) tidak masuk rekap.
    assert.equal(rekap.jumlahCatatan, 0)
    assert.equal(rekap.rataRata, 4)
    assert.equal(rekap.totalPengurangan, 0)
  })

  test('transaksi dengan delta tidak valid menandai belum dikonfigurasi', () => {
    const rekap = hitungRekapSikap([
      { variabel: 'Jujur', jenisTransaksi: 'pengurangan', delta: null, status: 'aktif' }
    ])
    assert.equal(rekap.belumDikonfigurasi, true)
    assert.equal(rekap.variabel.Jujur, 4)
  })
})

describe('validasiItemSikap', () => {
  test('menolak variabel di luar enam variabel resmi', () => {
    const hasil = validasiItemSikap({ variabel: 'Pintar', kategori: 'ketidakjujuran' })
    assert.equal(hasil.status, 400)
  })

  test('menerima transaksi skor dengan besaran terkonfigurasi', () => {
    const hasil = validasiItemSikap({ variabel: 'Jujur', kategori: 'ketidakjujuran' })
    assert.equal(hasil.status, 200)
    assert.equal(hasil.delta, 0.5)
    assert.equal(hasil.sumberDelta, 'konfigurasi')
  })

  test('Bolos tidak mengubah skor dan bukan pemulihan', () => {
    const hasil = validasiItemSikap({ kategori: 'Bolos' })
    assert.equal(hasil.status, 200)
    assert.equal(hasil.bolos, true)
    assert.equal(hasil.delta, 0)
    assert.equal(validasiItemSikap({ kategori: 'Bolos', jenisTransaksi: 'pemulihan' }).status, 400)
  })

  test('pemulihan wajib mengacu ke catatan kejadian', () => {
    const hasil = validasiItemSikap({
      variabel: 'Jujur',
      kategori: 'perbaikan_perilaku',
      jenisTransaksi: 'pemulihan'
    })
    assert.equal(hasil.status, 400)
    assert.match(hasil.message, /kejadian sebelumnya/)
  })
})

describe('sisaPemulihan', () => {
  test('mengurangi delta kejadian asal dengan pemulihan aktif', async () => {
    ganti(Sikap, 'findAll', async () => [
      { delta: 0.3, status: 'aktif' },
      { delta: 0.2, status: 'aktif' }
    ])
    const sisa = await sisaPemulihan({ id: 1, delta: 1 })
    assert.equal(sisa, 0.5)
  })
})

describe('validator sikapBulkSchema', () => {
  test('menerima transaksi pengurangan dengan variabel resmi', () => {
    const hasil = sikapBulkSchema.safeParse({
      daftar: [{
        siswaId: 5,
        variabel: 'Jujur',
        kategori: 'ketidakjujuran',
        catatan: 'Tidak jujur saat ulangan',
        tanggal: '2025-10-15'
      }]
    })
    assert.equal(hasil.success, true)
  })

  test('variabel wajib untuk kategori selain Bolos', () => {
    const hasil = sikapBulkSchema.safeParse({
      daftar: [{ siswaId: 5, kategori: 'ketidakjujuran' }]
    })
    assert.equal(hasil.success, false)
    assert.ok(hasil.error.issues.some((i) => i.path.includes('variabel')))
  })

  test('variabel di luar daftar ditolak', () => {
    const hasil = sikapBulkSchema.safeParse({
      daftar: [{ siswaId: 5, variabel: 'Pintar', kategori: 'ketidakjujuran' }]
    })
    assert.equal(hasil.success, false)
  })

  test('kategori Lainnya wajib memiliki keterangan', () => {
    const hasil = sikapBulkSchema.safeParse({
      daftar: [{ siswaId: 5, variabel: 'Jujur', kategori: 'lainnya_jujur' }]
    })
    assert.equal(hasil.success, false)
    assert.ok(hasil.error.issues.some((i) => i.path.includes('catatan')))
  })

  test('pemulihan wajib memiliki refSikapId', () => {
    const hasil = sikapBulkSchema.safeParse({
      daftar: [{
        siswaId: 5,
        variabel: 'Jujur',
        kategori: 'perbaikan_perilaku',
        jenisTransaksi: 'pemulihan',
        catatan: 'Menunjukkan perbaikan'
      }]
    })
    assert.equal(hasil.success, false)
    assert.ok(hasil.error.issues.some((i) => i.path.includes('refSikapId')))
  })

  test('Bolos tidak wajib variabel dan tidak dapat dipulihkan', () => {
    assert.equal(
      sikapBulkSchema.safeParse({ daftar: [{ siswaId: 5, kategori: 'Bolos', tanggal: '2025-10-15' }] }).success,
      true
    )
    assert.equal(
      sikapBulkSchema.safeParse({
        daftar: [{ siswaId: 5, kategori: 'Bolos', jenisTransaksi: 'pemulihan', refSikapId: 1 }]
      }).success,
      false
    )
  })

  test('minimal satu catatan wajib ada', () => {
    assert.equal(sikapBulkSchema.safeParse({ daftar: [] }).success, false)
  })
})

describe('validator sikapVoidSchema', () => {
  test('alasan pembatalan wajib diisi', () => {
    assert.equal(sikapVoidSchema.safeParse({ alasan: '' }).success, false)
    assert.equal(sikapVoidSchema.safeParse({ alasan: 'Salah input' }).success, true)
  })
})

describe('akses wali kelas', () => {
  test('wali kelas hanya dapat mengakses siswa di kelasnya', () => {
    assert.equal(bisaAksesSiswa(wali, { id: 5, kelasId: 2 }), true)
    assert.equal(bisaAksesSiswa(wali, { id: 6, kelasId: 3 }), false)
  })

  test('guruSikapBulk menolak siswa di luar kelas', async () => {
    siapkanTahunDanAkses([{ id: 6, kelasId: 3 }])
    let dibuat = 0
    ganti(Sikap, 'create', async () => {
      dibuat++
      return { id: 1 }
    })

    const res = buatRes()
    await guruSikapBulk(
      {
        user: wali,
        body: {
          daftar: [{
            siswaId: 6,
            variabel: 'Jujur',
            kategori: 'ketidakjujuran',
            tanggal: '2025-10-15'
          }]
        }
      },
      res
    )
    assert.equal(res.statusCode, 403)
    assert.match(res.body.message, /luar kelas/)
    assert.equal(dibuat, 0)
  })
})

describe('guruSikapBulk', () => {
  test('menyimpan transaksi skor dengan besaran terkonfigurasi', async () => {
    siapkanTahunDanAkses([{ id: 5, kelasId: 2, nama: 'Siswa Uji' }])
    ganti(Sikap, 'findOne', async () => null)
    const dibuat = []
    ganti(Sikap, 'create', async (data) => {
      dibuat.push({ ...data, id: 1 })
      return dibuat[0]
    })

    const res = buatRes()
    await guruSikapBulk(
      {
        user: wali,
        body: {
          daftar: [{
            siswaId: 5,
            variabel: 'Jujur',
            kategori: 'ketidakjujuran',
            catatan: 'Tidak jujur saat ulangan',
            tanggal: '2025-10-15'
          }]
        }
      },
      res
    )

    assert.equal(res.statusCode, 200)
    assert.equal(res.body.tersimpan, 1)
    assert.equal(dibuat.length, 1)
    assert.equal(dibuat[0].variabel, 'Jujur')
    assert.equal(dibuat[0].jenisTransaksi, 'pengurangan')
    assert.equal(dibuat[0].delta, 0.5)
  })

  test('menolak kategori yang tidak terdaftar pada variabel', async () => {
    siapkanTahunDanAkses([{ id: 5, kelasId: 2, nama: 'Siswa Uji' }])
    let dibuat = 0
    ganti(Sikap, 'create', async () => {
      dibuat++
      return { id: 1 }
    })

    const res = buatRes()
    await guruSikapBulk(
      {
        user: wali,
        body: {
          daftar: [{
            siswaId: 5,
            variabel: 'Disiplin',
            kategori: 'ketidakjujuran',
            tanggal: '2025-10-15'
          }]
        }
      },
      res
    )

    assert.equal(res.statusCode, 400)
    assert.match(res.body.message, /tidak terdaftar/)
    assert.equal(dibuat, 0)
  })

  test('Bolos hanya dicatat sebagai informasi kehadiran tanpa mengubah skor', async () => {
    siapkanTahunDanAkses([{ id: 5, kelasId: 2, nama: 'Siswa Uji' }])
    ganti(Kehadiran, 'findOne', async (opsi) => {
      assert.equal(opsi.where.siswaId, 5)
      assert.equal(opsi.where.status, 'alpa')
      assert.equal(opsi.where.tanggal, '2025-10-15')
      assert.equal(opsi.where.tahunAjaranId, 9)
      return { id: 77, siswaId: 5, tanggal: '2025-10-15', tahunAjaranId: 9, status: 'alpa' }
    })
    ganti(Sikap, 'findOne', async () => null)
    const dibuat = []
    ganti(Sikap, 'create', async (data) => {
      dibuat.push({ ...data, id: 1 })
      return dibuat[0]
    })

    const res = buatRes()
    await guruSikapBulk(
      {
        user: wali,
        body: { daftar: [{ siswaId: 5, kategori: 'Bolos', tanggal: '2025-10-15' }] }
      },
      res
    )

    assert.equal(res.statusCode, 200)
    assert.equal(dibuat.length, 1)
    assert.equal(dibuat[0].kehadiranId, 77)
    assert.equal(dibuat[0].tahunAjaranId, 9)
    assert.equal(dibuat[0].variabel, null)
    assert.equal(dibuat[0].jenisTransaksi, 'pengurangan')
    assert.equal(dibuat[0].delta, 0)
  })

  test('Bolos ditolak bila tidak ada presensi alpa yang cocok', async () => {
    siapkanTahunDanAkses([{ id: 5, kelasId: 2, nama: 'Siswa Uji' }])
    ganti(Kehadiran, 'findOne', async () => null)
    let dibuat = 0
    ganti(Sikap, 'create', async () => {
      dibuat++
      return { id: 1 }
    })

    const res = buatRes()
    await guruSikapBulk(
      {
        user: wali,
        body: { daftar: [{ siswaId: 5, kategori: 'Bolos', tanggal: '2025-10-15' }] }
      },
      res
    )

    assert.equal(res.statusCode, 400)
    assert.match(res.body.message, /presensi alpa/)
    assert.equal(dibuat, 0)
  })

  test('tanggal kejadian di luar semester aktif ditolak', async () => {
    siapkanTahunDanAkses([{ id: 5, kelasId: 2, nama: 'Siswa Uji' }])
    let dibuat = 0
    ganti(Sikap, 'create', async () => {
      dibuat++
      return { id: 1 }
    })

    const res = buatRes()
    await guruSikapBulk(
      {
        user: wali,
        body: {
          daftar: [{
            siswaId: 5,
            variabel: 'Jujur',
            kategori: 'ketidakjujuran',
            tanggal: '2026-01-15'
          }]
        }
      },
      res
    )

    assert.equal(res.statusCode, 400)
    assert.match(res.body.message, /luar periode/)
    assert.equal(dibuat, 0)
  })
})

describe('ortuSikap', () => {
  test('orang tua hanya membaca transaksi siswa tertaut dan rekap enam variabel', async () => {
    let opsiTerakhir = null
    ganti(TahunAjaran, 'findOne', async () => ganjil)
    ganti(Sikap, 'findAll', async (opsi) => {
      opsiTerakhir = opsi
      return [{
        id: 1,
        tanggal: '2025-10-15',
        variabel: 'Jujur',
        jenisTransaksi: 'pengurangan',
        kategori: 'ketidakjujuran',
        catatan: 'Tidak jujur saat ulangan',
        delta: 0.5,
        status: 'aktif'
      }]
    })

    const res = buatRes()
    await ortuSikap({ user: { role: 'orang_tua', siswaId: 12 } }, res)

    assert.equal(opsiTerakhir.where.siswaId, 12)
    assert.equal(opsiTerakhir.where.tahunAjaranId, 9)
    assert.equal(opsiTerakhir.where.tanggal[Op.gte], '2025-07-14')
    assert.equal(opsiTerakhir.where.tanggal[Op.lte], '2025-12-21')
    assert.equal(res.body.ringkas.rataRata, 3.92)
    assert.deepEqual(res.body.ringkas.predikat, { kode: 'SB', label: 'Sangat Baik' })
    assert.equal(res.body.ringkas.variabel.Jujur, 3.5)
    assert.equal(res.body.list[0].variabel, 'Jujur')
    assert.equal(res.body.list[0].jenisTransaksi, 'pengurangan')
    assert.equal(res.body.list[0].delta, 0.5)
    assert.equal(res.body.list[0].legacy, false)
  })

  test('akun orang tua tanpa siswa tertaut ditolak', async () => {
    const res = buatRes()
    await ortuSikap({ user: { role: 'orang_tua', siswaId: null } }, res)
    assert.equal(res.statusCode, 400)
    assert.equal(res.body.message, 'Akun belum tertaut siswa.')
  })
})
