<script setup lang="ts">
import { ref } from 'vue'
import StatCard from '../dashboard/components/StatCard.vue'
import BarChart from '../dashboard/components/BarChart.vue'
import LineChart from '../dashboard/components/LineChart.vue'
import RecordsTable from '../dashboard/components/RecordsTable.vue'
import { employees, kpis, recentRecords, hoursWorked, attendanceRate, departmentShare } from '../dashboard/data'

const search = ref('')

const filteredRecords = ref(recentRecords)

const onSearch = (q: string) => {
  search.value = q
  const term = q.trim().toLowerCase()
  filteredRecords.value = term
    ? recentRecords.filter(
        (r) =>
          r.employeeName.toLowerCase().includes(term) ||
          r.department.toLowerCase().includes(term)
      )
    : recentRecords
}
</script>

<template>
  <div class="dashboard-page page-shell">
        <!-- Page heading -->
        <div class="page-header">
          <div>
            <p class="page-eyebrow">Visão geral</p>
            <h1 class="page-title">Como está a casa hoje.</h1>
            <p class="page-subtitle">Um retrato honesto do dia: quem chegou, quem falta e como a semana está indo.</p>
          </div>
          <div class="page-actions dashboard-actions">
            <input v-model="search" class="search-input dashboard-search" type="search" placeholder="Buscar nos registros" aria-label="Buscar nos registros" @input="onSearch(search)" />
            <router-link to="/relatorios" class="btn btn-secondary">Ver relatórios</router-link>
            <router-link to="/cadastro" class="btn btn-primary">+ Novo funcionário</router-link>
          </div>
        </div>

        <!-- KPI cards -->
        <section class="dashboard-kpis">
          <StatCard
            title="Total de funcionários"
            :value="kpis.totalEmployees"
            subtitle="Base ativa da empresa"
            icon="users"
            accent="blue"
            :trend="{ value: '4.2%', positive: true }"
          />
          <StatCard
            title="Trabalhando agora"
            :value="kpis.workingNow"
            subtitle="Marcados como ativos"
            icon="clock"
            accent="green"
            :trend="{ value: '2.1%', positive: true }"
          />
          <StatCard
            title="Ausentes hoje"
            :value="kpis.absentToday"
            subtitle="Sem registro de entrada"
            icon="alert"
            accent="red"
            :trend="{ value: '0.8%', positive: false }"
          />
          <StatCard
            title="Atrasos hoje"
            :value="kpis.lateToday"
            subtitle="Entradas após o horário"
            icon="calendar"
            accent="amber"
            :trend="{ value: '1.4%', positive: true }"
          />
        </section>

        <!-- Charts row -->
        <section class="dashboard-charts">
          <div class="chart-wide">
            <BarChart
              title="Horas trabalhadas"
              subtitle="Total de horas registradas por dia na última semana"
              :data="hoursWorked"
              unit="horas"
            />
          </div>
          <LineChart
            title="Taxa de frequência"
            subtitle="Percentual de assiduidade por semana"
            :data="attendanceRate"
            unit="%"
          />
        </section>

        <!-- Secondary row: departments + employees preview -->
        <section class="dashboard-lower">
          <BarChart
            title="Distribuição por departamento"
            subtitle="Participação de cada área no total de funcionários"
            :data="departmentShare"
            unit="%"
          />
          <div class="team-card">
            <div class="mb-4 flex items-center justify-between">
              <div>
                <h3 class="text-sm font-semibold text-slate-800">Equipe</h3>
                <p class="mt-0.5 text-xs text-slate-400">Funcionários cadastrados no sistema</p>
              </div>
              <router-link to="/admin" class="text-xs font-medium text-blue-700 hover:underline">Ver todos</router-link>
            </div>
            <ul class="divide-y divide-slate-100">
              <li v-for="e in employees.slice(0, 5)" :key="e.id" class="flex items-center gap-3 py-2.5">
                <span class="flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold text-white" :class="e.avatarColor">
                  {{ e.name.split(' ').map((w) => w[0]).slice(0, 2).join('') }}
                </span>
                <div class="min-w-0 flex-1">
                  <p class="truncate text-sm font-medium text-slate-800">{{ e.name }}</p>
                  <p class="truncate text-xs text-slate-400">{{ e.role }} · {{ e.department }}</p>
                </div>
                <span
                  class="rounded-full px-2.5 py-0.5 text-[11px] font-medium"
                  :class="
                    e.status === 'active'
                      ? 'bg-emerald-50 text-emerald-700'
                      : e.status === 'remote'
                        ? 'bg-blue-50 text-blue-700'
                        : 'bg-slate-100 text-slate-500'
                  "
                >
                  {{ e.status === 'active' ? 'Ativo' : e.status === 'remote' ? 'Remoto' : e.status === 'vacation' ? 'Férias' : 'Afastado' }}
                </span>
              </li>
            </ul>
          </div>
        </section>

        <!-- Recent records -->
        <RecordsTable :records="filteredRecords" />
  </div>
</template>
