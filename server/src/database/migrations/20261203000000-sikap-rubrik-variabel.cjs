'use strict'

/**
 * Migrasi aditif modul sikap rubrik 6 variabel (skala 1.00-4.00).
 *
 * Tidak menghapus/mengubah kolom lama. Data lama tetap utuh sebagai arsip
 * (variabel/jenisTransaksi/delta NULL pada baris legacy).
 *
 * @type {import('sequelize-cli').Migration}
 */
module.exports = {
  async up(queryInterface, Sequelize) {
    const table = await queryInterface.describeTable('sikap')

    const add = async (name, spec) => {
      if (!table[name]) await queryInterface.addColumn('sikap', name, spec)
    }

    await add('variabel', { type: Sequelize.STRING(30), allowNull: true })
    await add('jenisTransaksi', { type: Sequelize.STRING(20), allowNull: true }) // pengurangan|pemulihan
    await add('delta', { type: Sequelize.DECIMAL(4, 2), allowNull: true })
    await add('refSikapId', {
      type: Sequelize.INTEGER,
      allowNull: true,
      references: { model: 'sikap', key: 'id' },
      onUpdate: 'CASCADE',
      onDelete: 'SET NULL'
    })
    await add('status', { type: Sequelize.STRING(20), allowNull: false, defaultValue: 'aktif' }) // aktif|void
    await add('alasanVoid', { type: Sequelize.TEXT, allowNull: true })
    await add('voidBy', {
      type: Sequelize.INTEGER,
      allowNull: true,
      references: { model: 'users', key: 'id' },
      onUpdate: 'CASCADE',
      onDelete: 'SET NULL'
    })
    await add('voidAt', { type: Sequelize.DATE, allowNull: true })

    const indexes = await queryInterface.showIndex('sikap').catch(() => [])
    const names = new Set(indexes.map((i) => i.name))
    if (!names.has('sikap_siswa_ta_variabel_tanggal')) {
      await queryInterface.addIndex('sikap', ['siswaId', 'tahunAjaranId', 'variabel', 'tanggal'], {
        name: 'sikap_siswa_ta_variabel_tanggal'
      })
    }
    if (!names.has('sikap_ref')) {
      await queryInterface.addIndex('sikap', ['refSikapId'], { name: 'sikap_ref' })
    }
  },

  async down(queryInterface) {
    const table = await queryInterface.describeTable('sikap')
    const dropIndex = async (name) => {
      const indexes = await queryInterface.showIndex('sikap').catch(() => [])
      if (indexes.some((i) => i.name === name)) await queryInterface.removeIndex('sikap', name)
    }
    await dropIndex('sikap_siswa_ta_variabel_tanggal')
    await dropIndex('sikap_ref')
    for (const col of ['voidAt', 'voidBy', 'alasanVoid', 'status', 'refSikapId', 'delta', 'jenisTransaksi', 'variabel']) {
      if (table[col]) await queryInterface.removeColumn('sikap', col)
    }
  }
}
