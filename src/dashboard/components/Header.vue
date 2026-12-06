<script setup lang="ts">
const emit = defineEmits<{ toggle: []; search: [string] }>()

const onSearch = (e: Event) => {
  emit('search', (e.target as HTMLInputElement).value)
}
</script>

<template>
  <header class="sticky top-0 z-20 flex h-16 items-center gap-4 border-b border-slate-200 bg-white/90 px-4 backdrop-blur sm:px-6">
    <button
      class="rounded-lg p-2 text-slate-500 hover:bg-slate-100 lg:hidden"
      @click="emit('toggle')"
      aria-label="Abrir menu"
    >
      <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h16" /></svg>
    </button>

    <!-- Search -->
    <div class="relative w-full max-w-md">
      <svg class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" /></svg>
      <input
        type="search"
        placeholder="Buscar funcionários, departamentos…"
        class="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-4 text-sm text-slate-700 placeholder-slate-400 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100"
        @input="onSearch"
      />
    </div>

    <div class="ml-auto flex items-center gap-2">
      <button class="relative rounded-lg p-2 text-slate-500 hover:bg-slate-100" aria-label="Notificações">
        <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" /></svg>
        <span class="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-blue-600 ring-2 ring-white"></span>
      </button>

      <div class="mx-1 hidden h-8 w-px bg-slate-200 sm:block"></div>

      <!-- Profile -->
      <button class="flex items-center gap-3 rounded-lg px-2 py-1.5 hover:bg-slate-100">
        <div class="flex h-9 w-9 items-center justify-center rounded-full bg-blue-900 text-xs font-bold text-white">AD</div>
        <div class="hidden text-left sm:block">
          <p class="text-sm font-medium leading-tight text-slate-800">Admin Demo</p>
          <p class="text-xs leading-tight text-slate-500">Administrador</p>
        </div>
        <svg class="hidden h-4 w-4 text-slate-400 sm:block" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6" /></svg>
      </button>
    </div>
  </header>
</template>
