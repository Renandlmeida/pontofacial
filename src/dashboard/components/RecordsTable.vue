<script setup lang="ts">
import { computed } from 'vue'
import type { PunchRecord, PunchType, PunchStatus } from '../data'
import { getInitials } from '../../utils/format'

const props = defineProps<{
  records: PunchRecord[]
}>()

const typeLabel: Record<PunchType, string> = { entrada: 'Entrada', saida: 'Saída' }
const typeClass: Record<PunchType, string> = {
  entrada: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  saida: 'bg-slate-100 text-slate-600 ring-slate-500/20',
}
const methodLabel: Record<PunchRecord['method'], string> = {
  facial: 'Biometria facial',
  codigo: 'Código',
  app: 'Aplicativo',
}
const statusLabel: Record<PunchStatus, string> = {
  ok: 'No horário',
  atraso: 'Atrasado',
  extra: 'Extra',
}
const statusClass: Record<PunchStatus, string> = {
  ok: 'bg-emerald-50 text-emerald-700',
  atraso: 'bg-amber-50 text-amber-700',
  extra: 'bg-blue-50 text-blue-700',
}

const rows = computed(() => props.records)
</script>

<template>
  <div class="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
    <div class="flex items-center justify-between border-b border-slate-100 px-5 py-4">
      <div>
        <h3 class="text-sm font-semibold text-slate-800">Registros recentes</h3>
        <p class="mt-0.5 text-xs text-slate-400">Últimas marcações de ponto registradas</p>
      </div>
      <span class="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">{{ rows.length }} hoje</span>
    </div>

    <div class="overflow-x-auto">
      <table class="w-full text-sm">
        <thead>
          <tr class="border-b border-slate-100 text-left text-xs font-medium uppercase tracking-wide text-slate-400">
            <th class="px-5 py-3">Funcionário</th>
            <th class="px-5 py-3">Departamento</th>
            <th class="px-5 py-3">Tipo</th>
            <th class="px-5 py-3">Horário</th>
            <th class="px-5 py-3">Método</th>
            <th class="px-5 py-3 text-right">Status</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-50">
          <tr v-for="r in rows" :key="r.id" class="transition-colors hover:bg-slate-50/60">
            <td class="px-5 py-3">
              <div class="flex items-center gap-3">
                <span class="flex h-8 w-8 items-center justify-center rounded-full bg-blue-900/90 text-[11px] font-semibold text-white">
                  {{ getInitials(r.employeeName) }}
                </span>
                <span class="font-medium text-slate-800">{{ r.employeeName }}</span>
              </div>
            </td>
            <td class="px-5 py-3 text-slate-500">{{ r.department }}</td>
            <td class="px-5 py-3">
              <span class="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset" :class="typeClass[r.type]">
                {{ typeLabel[r.type] }}
              </span>
            </td>
            <td class="px-5 py-3 font-mono text-slate-600">{{ r.time }}</td>
            <td class="px-5 py-3 text-slate-500">{{ methodLabel[r.method] }}</td>
            <td class="px-5 py-3 text-right">
              <span class="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium" :class="statusClass[r.status]">
                {{ statusLabel[r.status] }}
              </span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
