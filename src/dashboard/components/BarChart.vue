<script setup lang="ts">
import { computed } from 'vue'
import type { BarDatum } from '../data'

const props = defineProps<{
  title: string
  subtitle?: string
  data: BarDatum[]
  unit?: string
  colorClass?: string
}>()

const W = 560
const H = 220
const PAD = { top: 16, right: 8, bottom: 28, left: 44 }

const max = computed(() => Math.max(...props.data.map((d) => d.value), 1))

const innerW = W - PAD.left - PAD.right
const innerH = H - PAD.top - PAD.bottom

const barWidth = computed(() => innerW / props.data.length)
const barGap = 10

const yOf = (v: number) => PAD.top + innerH - (v / max.value) * innerH

const bars = computed(() =>
  props.data.map((d, i) => ({
    ...d,
    x: PAD.left + i * barWidth.value + barGap / 2,
    width: Math.max(barWidth.value - barGap, 4),
    y: yOf(d.value),
    height: PAD.top + innerH - yOf(d.value),
  }))
)

const ticks = computed(() => {
  const steps = 4
  return Array.from({ length: steps + 1 }, (_, i) => ({
    v: (max.value / steps) * i,
    y: PAD.top + innerH - (innerH / steps) * i,
  }))
})

const formatValue = (v: number) =>
  props.unit === 'h' ? `${v}h` : v >= 1000 ? `${(v / 1000).toFixed(1)}k` : String(v)
</script>

<template>
  <div class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
    <div class="mb-4 flex items-start justify-between">
      <div>
        <h3 class="text-sm font-semibold text-slate-800">{{ title }}</h3>
        <p v-if="subtitle" class="mt-0.5 text-xs text-slate-400">{{ subtitle }}</p>
      </div>
      <span v-if="unit" class="rounded-md bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-500">{{ unit }}</span>
    </div>

    <svg :viewBox="`0 0 ${W} ${H}`" class="w-full" role="img" :aria-label="title">
      <!-- gridlines -->
      <g v-for="t in ticks" :key="t.y">
        <line :x1="PAD.left" :x2="W - PAD.right" :y1="t.y" :y2="t.y" stroke="#E2E8F0" stroke-width="1" />
        <text :x="PAD.left - 8" :y="t.y + 4" text-anchor="end" font-size="10" fill="#94A3B8">{{ formatValue(Math.round(t.v)) }}</text>
      </g>

      <!-- bars -->
      <g v-for="b in bars" :key="b.label">
        <rect
          :x="b.x"
          :y="b.y"
          :width="b.width"
          :height="Math.max(b.height, 2)"
          rx="4"
          :fill="b.value === 0 ? '#E2E8F0' : '#1D4ED8'"
          class="transition-opacity hover:opacity-80"
        />
        <text :x="b.x + b.width / 2" :y="H - 10" text-anchor="middle" font-size="11" fill="#64748B">{{ b.label }}</text>
        <title>{{ b.label }}: {{ formatValue(b.value) }}</title>
      </g>
    </svg>
  </div>
</template>
