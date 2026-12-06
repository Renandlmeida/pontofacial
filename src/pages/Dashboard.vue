<script setup lang="ts">
import { ref } from 'vue'
import Sidebar from '../dashboard/components/Sidebar.vue'
import Header from '../dashboard/components/Header.vue'
import StatCard from '../dashboard/components/StatCard.vue'
import BarChart from '../dashboard/components/BarChart.vue'
import LineChart from '../dashboard/components/LineChart.vue'
import RecordsTable from '../dashboard/components/RecordsTable.vue'
import { employees, kpis, recentRecords, hoursWorked, attendanceRate, departmentShare } from '../dashboard/data'

const sidebarOpen = ref(false)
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
  <div class="min-h-screen bg-slate-50 text-slate-800">
    <Sidebar :open="sidebarOpen" @close="sidebarOpen = false" />

    <div class="lg:pl-64">
      <Header @toggle="sidebarOpen = !sidebarOpen" @search="onSearch" />

      <main class="mx-auto max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8">
        <!-- Page heading -->
        <div class="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 class="text-2xl font-bold tracking-tight text-slate-900">Dashboard</h1>
            <p class="mt-1 text-sm text-slate-500">Visão geral da gestão de ponto — sexta-feira, 5 de dezembro</p>
          </div>
          <div class="flex gap-2">
            <button class="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50">
              Exportar
            </button>
            <button class="rounded-lg bg-blue-900 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-blue-800">
              + Novo funcionário
            </button>
          </div>
        </div>

        <!-- KPI cards -->
        <section class="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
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
        <section class="mb-6 grid grid-cols-1 gap-4 xl:grid-cols-3">
          <div class="xl:col-span-2">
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
        <section class="mb-6 grid grid-cols-1 gap-4 xl:grid-cols-3">
          <BarChart
            title="Distribuição por departamento"
            subtitle="Participação de cada área no total de funcionários"
            :data="departmentShare"
            unit="%"
          />
          <div class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm xl:col-span-2">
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
      </main>
    </div>
  </div>
</template>
