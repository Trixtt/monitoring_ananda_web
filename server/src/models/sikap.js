import { DataTypes } from 'sequelize'
import sequelize from '../config/database.js'

// Riwayat transaksi sikap rubrik 6 variabel (skala 1.00-4.00).
//
// Kolom lama (jenis, kategori, pengurangan, catatan, kehadiranId) tetap
// dipertahankan sebagai arsip/legacy dan untuk kategori Bolos. Baris baru
// menyimpan variabel, jenis transaksi, delta desimal, snapshot konfigurasi,
// referensi kejadian asal (pemulihan), dan status void.
const Sikap = sequelize.define(
  'Sikap',
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    // Kolom legacy: tetap NOT NULL agar cocok dengan skema lama. Baris baru
    // mengisi 'sosial' sebagai placeholder internal, bukan aspek penilaian.
    jenis: { type: DataTypes.ENUM('spiritual', 'sosial'), allowNull: false, defaultValue: 'sosial' },
    kategori: { type: DataTypes.STRING(100), allowNull: false },
    pengurangan: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    catatan: { type: DataTypes.TEXT, allowNull: true },
    tanggal: { type: DataTypes.DATEONLY, defaultValue: DataTypes.NOW },
    guruId: { type: DataTypes.INTEGER, allowNull: true },
    kehadiranId: { type: DataTypes.INTEGER, allowNull: true },
    variabel: { type: DataTypes.STRING(30), allowNull: true },
    jenisTransaksi: { type: DataTypes.STRING(20), allowNull: true },
    delta: { type: DataTypes.DECIMAL(4, 2), allowNull: true },
    refSikapId: { type: DataTypes.INTEGER, allowNull: true },
    status: { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'aktif' },
    alasanVoid: { type: DataTypes.TEXT, allowNull: true },
    voidBy: { type: DataTypes.INTEGER, allowNull: true },
    voidAt: { type: DataTypes.DATE, allowNull: true }
  },
  { tableName: 'sikap' }
)

export default Sikap
