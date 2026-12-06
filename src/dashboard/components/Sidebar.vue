<script setup lang="ts">
import { useRoute } from 'vue-router'

defineProps<{ open: boolean }>()
const emit = defineEmits<{ close: [] }>()

const route = useRoute()

interface NavItem {
  label: string
  to: string
  icon: string
}

const navItems: NavItem[] = [
  { label: 'Dashboard', to: '/dashboard', icon: 'grid' },
  { label: 'Funcionários', to: '/funcionarios', icon: 'users' },
  { label: 'Escalas', to: '#', icon: 'calendar' },
  { label: 'Aprovações', to: '#', icon: 'check' },
  { label: 'Relatórios', to: '/relatorios', icon: 'chart' },
  { label: 'Configurações', to: '#', icon: 'settings' },
]

const isActive = (to: string) => to !== '#' && route.path.startsWith(to)

const iconPaths: Record<string, string[]> = {
  grid: ['M4 4h7v7H4z', 'M13 4h7v7h-7z', 'M4 13h7v7H4z', 'M13 13h7v7h-7z'],
  users:
    'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M22 21v-2a4 4 0 0 0-3-3.87 M16 3.13a4 4 0 0 1 0 7.75'.split(' M'),
  calendar: ['M8 2v4', 'M16 2v4', 'M3 10h18', 'M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z'],
  check: ['M9 11l3 3L22 4', 'M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11'],
  chart: ['M3 3v18h18', 'M18 17V9', 'M13 17V5', 'M8 17v-3'],
  settings:
    'M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z'.split(' M'),
}

const iconFor = (name: string) => iconPaths[name] || []
</script>

<template>
  <!-- Mobile backdrop -->
  <div
    v-if="open"
    class="fixed inset-0 z-30 bg-slate-950/60 lg:hidden"
    @click="emit('close')"
  ></div>

  <aside
    class="fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-[#0B1B33] text-slate-300 transition-transform duration-300 lg:translate-x-0"
    :class="open ? 'translate-x-0' : '-translate-x-full'"
  >
    <!-- Brand -->
    <div class="flex h-16 items-center gap-3 border-b border-white/10 px-5">
      <div class="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600">
        <svg class="h-5 w-5 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M12 2 4 6v6c0 5 3.5 8.5 8 10 4.5-1.5 8-5 8-10V6l-8-4z" />
          <path d="m9 12 2 2 4-4" />
        </svg>
      </div>
      <div>
        <p class="text-sm font-semibold tracking-tight text-white">PontoFlow</p>
        <p class="text-[11px] uppercase tracking-wider text-slate-400">Gestão de Ponto</p>
      </div>
      <button class="ml-auto text-slate-400 hover:text-white lg:hidden" @click="emit('close')" aria-label="Fechar menu">
        <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12" /></svg>
      </button>
    </div>

    <!-- Nav -->
    <nav class="flex-1 space-y-1 overflow-y-auto px-3 py-4">
      <p class="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">Principal</p>
      <component
        :is="item.to === '#' ? 'button' : 'router-link'"
        v-for="item in navItems"
        :key="item.label"
        :to="item.to === '#' ? undefined : item.to"
        class="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors"
        :class="
          isActive(item.to)
            ? 'bg-blue-600/15 text-white'
            : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'
        "
        :type="item.to === '#' ? 'button' : undefined"
        @click="item.to === '#' ? null : emit('close')"
      >
        <svg class="h-[18px] w-[18px] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <path v-for="d in iconFor(item.icon)" :key="d" :d="d" />
        </svg>
        {{ item.label }}
        <span
          v-if="item.label === 'Aprovações'"
          class="ml-auto rounded-full bg-blue-600 px-2 py-0.5 text-[10px] font-semibold text-white"
        >3</span>
      </component>
    </nav>

    <!-- Footer -->
    <div class="border-t border-white/10 p-4">
      <div class="flex items-center gap-3 rounded-lg bg-white/5 p-3">
        <div class="flex h-9 w-9 items-center justify-center rounded-full bg-blue-700 text-xs font-bold text-white">AD</div>
        <div class="min-w-0">
          <p class="truncate text-sm font-medium text-white">Admin Demo</p>
          <p class="truncate text-xs text-slate-400">administrador@empresa.com</p>
        </div>
      </div>
    </div>
  </aside>
</template>
