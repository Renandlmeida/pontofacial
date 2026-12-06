<script setup lang="ts">
import { computed } from 'vue'

interface Props {
  title: string
  value: string | number
  subtitle?: string
  icon: string
  trend?: { value: string; positive?: boolean }
  accent?: 'blue' | 'green' | 'amber' | 'red' | 'slate'
}

const props = withDefaults(defineProps<Props>(), {
  accent: 'blue',
})

const accentClasses: Record<string, string> = {
  blue: 'bg-blue-50 text-blue-700',
  green: 'bg-emerald-50 text-emerald-700',
  amber: 'bg-amber-50 text-amber-700',
  red: 'bg-red-50 text-red-700',
  slate: 'bg-slate-100 text-slate-600',
}

const iconClass = computed(() => accentClasses[props.accent] || accentClasses.blue)

const icons: Record<string, string> = {
  users:
    'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M22 21v-2a4 4 0 0 0-3-3.87 M16 3.13a4 4 0 0 1 0 7.75',
  clock:
    'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z M12 6v6l4 2',
  alert:
    'M12 9v4 M12 17h.01 M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z',
  calendar:
    'M8 2v4 M16 2v4 M3 10h18 M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z',
}

const iconPath = computed(() => icons[props.icon] || icons.users)
</script>

<template>
  <div class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
    <div class="flex items-start justify-between">
      <div class="min-w-0">
        <p class="text-sm font-medium text-slate-500">{{ title }}</p>
        <p class="mt-1 text-3xl font-bold tracking-tight text-slate-900">{{ value }}</p>
        <p v-if="subtitle" class="mt-1 text-xs text-slate-400">{{ subtitle }}</p>
      </div>
      <div class="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg" :class="iconClass">
        <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <path :d="iconPath" />
        </svg>
      </div>
    </div>
    <div v-if="trend" class="mt-3 flex items-center gap-1.5 text-xs">
      <span
        class="inline-flex items-center rounded-full px-2 py-0.5 font-semibold"
        :class="trend.positive ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'"
      >
        {{ trend.positive ? '↑' : '↓' }} {{ trend.value }}
      </span>
      <span class="text-slate-400">vs. semana anterior</span>
    </div>
  </div>
</template>
