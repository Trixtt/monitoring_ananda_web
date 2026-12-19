<template>
  <AuthShell>
    <div class="mb-8 lg:hidden text-center">
      <p class="font-headline-lg text-white mb-1">Lupa Password</p>
      <p class="font-label-md text-ice-white/80">Hubungi admin sekolah untuk reset password</p>
    </div>

    <div class="card p-6 md:p-8">
      <h1 class="font-headline-lg text-deep-navy dark:text-midnight-text hidden lg:block">Lupa Password</h1>
      <p class="page-subtitle mb-6 hidden lg:block">Hubungi admin sekolah untuk mereset password Anda</p>

      <div class="rounded-xl bg-ice-white dark:bg-white/5 border border-light-teal/40 dark:border-midnight-border p-4 mb-6 space-y-3">
        <p class="font-label-md text-deep-navy dark:text-midnight-text flex items-center gap-2">
          <span class="material-symbols-outlined text-[18px] text-dark-teal" data-fill="true">key</span>
          Langkah pemulihan
        </p>
        <ol class="space-y-2 font-body-md text-on-surface-variant dark:text-midnight-muted text-sm">
          <li class="flex gap-2"><span class="text-dark-teal dark:text-light-teal font-bold">1.</span> Hubungi wali kelas atau admin sekolah.</li>
          <li class="flex gap-2"><span class="text-dark-teal dark:text-light-teal font-bold">2.</span> Admin akan mereset password akun Anda.</li>
          <li class="flex gap-2"><span class="text-dark-teal dark:text-light-teal font-bold">3.</span> Login kembali dan buat password baru.</li>
        </ol>
        <p class="font-label-sm text-on-surface-variant dark:text-midnight-muted pt-2 border-t border-surface-variant dark:border-midnight-border">
          Password awal hanya diberikan sekali oleh admin sekolah. Demi keamanan, password sementara wajib diganti saat pertama kali masuk. Admin tidak dapat melihat password lama Anda.
        </p>
      </div>

      <router-link to="/login" class="btn-secondary w-full">
        <span class="material-symbols-outlined text-[18px]">arrow_back</span>
        Kembali ke Halaman Masuk
      </router-link>
    </div>

    <div class="mt-5 flex items-center justify-center">
      <router-link to="/" class="font-label-sm text-on-surface-variant dark:text-midnight-muted hover:text-dark-teal dark:hover:text-light-teal">Beranda</router-link>
    </div>
  </AuthShell>
</template>

<script setup>
import AuthShell from '../../components/AuthShell.vue'
</script>
