<script setup lang="ts">
import { computed } from 'vue'
import type { LineDatum } from '../data'

const props = withDefaults(defineProps<{
  title: string
  subtitle?: string
  data: LineDatum[]
  unit?: string
  min?: number
  max?: number
  tickSuffix?: string
}>(), { tickSuffix: '%' })

const W = 560
const H = 220
const PAD = { top: 16, right: 16, bottom: 28, left: 44 }

const minV = computed(() => props.min ?? Math.min(...props.data.map((d) => d.value)) * 0.9)
const maxV = computed(() => props.max ?? Math.max(...props.data.map((d) => d.value)) * 1.05)

const innerW = W - PAD.left - PAD.right
const innerH = H - PAD.top - PAD.bottom

const xOf = (i: number) => PAD.left + (innerW / (props.data.length - 1)) * i
const yOf = (v: number) => PAD.top + innerH - ((v - minV.value) / (maxV.value - minV.value)) * innerH

const points = computed(() => props.data.map((d, i) => ({ x: xOf(i), y: yOf(d.value), ...d })))

const linePath = computed(() => points.value.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' '))
const areaPath = computed(
  () => `${linePath.value} L ${points.value[points.value.length - 1].x} ${PAD.top + innerH} L ${points.value[0].x} ${PAD.top + innerH} Z`
)

const ticks = computed(() => {
  const steps = 4
  return Array.from({ length: steps + 1 }, (_, i) => {
    const v = minV.value + ((maxV.value - minV.value) / steps) * i
    return { v, y: PAD.top + innerH - (innerH / steps) * i }
  })
})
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
      <defs>
        <linearGradient id="freqFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#285E40" stop-opacity="0.18" />
          <stop offset="100%" stop-color="#285E40" stop-opacity="0.02" />
        </linearGradient>
      </defs>

      <g v-for="t in ticks" :key="t.y">
        <line :x1="PAD.left" :x2="W - PAD.right" :y1="t.y" :y2="t.y" stroke="#E5DDCF" stroke-width="1" />
        <text :x="PAD.left - 8" :y="t.y + 4" text-anchor="end" font-size="10" fill="#918674">{{ t.v.toFixed(0) }}{{ tickSuffix }}</text>
      </g>

      <path :d="areaPath" fill="url(#freqFill)" />
      <path :d="linePath" fill="none" stroke="#285E40" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" />

      <g v-for="p in points" :key="p.label">
        <circle :cx="p.x" :cy="p.y" r="3.5" fill="#fffdf8" stroke="#285E40" stroke-width="2">
          <title>{{ p.label }}: {{ p.value.toFixed(1) }}%</title>
        </circle>
        <text :x="p.x" :y="H - 10" text-anchor="middle" font-size="11" fill="#777568">{{ p.label }}</text>
      </g>
    </svg>
  </div>
</template>
