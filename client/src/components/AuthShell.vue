<template>
  <div class="min-h-screen lg:grid lg:grid-cols-2">
    <!-- Panel kiri: visual (disembunyikan di mobile) -->
    <div class="relative overflow-hidden bg-deep-navy text-white hidden lg:flex flex-col justify-end p-6 lg:p-12">
      <div class="absolute inset-0 bg-cover bg-center pointer-events-none" style="background-image: url('/background-landing.jpeg')"></div>
      <div class="absolute inset-0 bg-gradient-to-t from-deep-navy via-deep-navy/70 to-deep-navy/30 pointer-events-none"></div>
      <div class="absolute inset-0 bg-gradient-to-r from-deep-navy/40 to-transparent pointer-events-none"></div>

      <router-link to="/" class="relative z-10 flex items-center gap-2.5 w-fit mb-auto">
        <img src="/logo.svg" alt="SD Negeri 4 Keling" width="40" height="40" class="w-10 h-10 shrink-0 drop-shadow" />
        <span class="font-headline-md">SD Negeri 4 Keling</span>
      </router-link>

      <div class="relative z-10 max-w-md">
        <p class="font-label-md uppercase tracking-[0.18em] text-light-teal mb-4">
          Sistem Monitoring Siswa
        </p>
        <h1 class="font-display-hero text-[42px] leading-tight">
          SD Negeri 4 Keling
        </h1>
        <p class="font-body-lg text-ice-white/80 mt-4 max-w-sm">
          Monitoring perkembangan nilai akademik, kehadiran, dan catatan sikap siswa secara langsung.
        </p>
      </div>

      <p class="relative z-10 mt-10 flex items-center gap-2 font-label-sm text-ice-white/60">
        <span class="material-symbols-outlined text-[18px]">verified_user</span>
        Sistem Monitoring Perkembangan Siswa &middot; SD Negeri 4 Keling
      </p>
    </div>

    <!-- Panel kanan: form -->
    <div class="relative flex flex-col items-center justify-center min-h-[100svh] lg:min-h-0 overflow-y-auto px-4 py-8 lg:py-10 lg:px-12 bg-background dark:bg-midnight">
      <div class="lg:hidden absolute inset-0 bg-gradient-to-br from-deep-navy via-[#06306a] to-dark-teal pointer-events-none"></div>
      <div class="lg:hidden absolute inset-0 pointer-events-none" style="background-image: repeating-linear-gradient(0deg, rgba(255,255,255,0.06) 0 1px, transparent 1px 32px), repeating-linear-gradient(90deg, rgba(255,255,255,0.06) 0 1px, transparent 1px 32px);"></div>
      <div class="lg:hidden absolute -top-24 -right-24 w-80 h-80 rounded-full bg-light-teal/20 blur-3xl pointer-events-none"></div>
      <div class="lg:hidden absolute bottom-0 -left-24 w-96 h-96 rounded-full bg-light-teal/10 blur-3xl pointer-events-none"></div>
      <div class="relative w-full max-w-md flex flex-col">
        <router-link to="/" class="lg:hidden flex items-center justify-center gap-2.5 mb-6 w-full">
          <img src="/logo.svg" alt="SD Negeri 4 Keling" width="36" height="36" class="w-9 h-9 shrink-0 drop-shadow" />
          <span class="font-headline-md text-white">SD Negeri 4 Keling</span>
        </router-link>
        <slot />
      </div>
    </div>
  </div>
</template>

<style scoped>
.float-in {
  animation: floatIn 0.8s ease-out both;
}
@keyframes floatIn {
  from {
    opacity: 0;
    transform: translateY(16px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
</style>
