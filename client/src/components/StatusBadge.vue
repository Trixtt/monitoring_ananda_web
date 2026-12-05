<template>
  <span class="badge" :class="info.bg + ' ' + info.text" :title="provisional ? 'Hasil berdasarkan data yang sudah ada dan dapat berubah saat data lain dilengkapi.' : ''">
    <span class="w-1.5 h-1.5 rounded-full" :class="info.dot"></span>
    {{ info.label }}<span v-if="provisional" class="ml-1 opacity-80">(sementara)</span>
  </span>
</template>

<script setup>
import { computed } from 'vue'
import { kategoriInfo } from '../utils/format'

const props = defineProps({
  kode: { type: String, default: 'aman' },
  provisional: { type: Boolean, default: false }
})

const info = computed(() => kategoriInfo(props.kode))
</script>
