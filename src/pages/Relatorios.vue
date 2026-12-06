<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { listPunchesRange, listEmployees, seedDemoData, USE_MOCK } from '../api'
import { jornadaMeta } from '../utils/cpf'
import {
  getInitials,
  formatTimeBR,
  formatDateBR,
  formatMethodLabel,
  isFacialMethod,
} from '../utils/format'
import {
  IconUsers,
  IconClock,
  IconChart,
  IconDownload,
  IconRefresh,
  IconSearch,
  IconAlertCircle,
} from '../components/Icons'

const isoDay = (d) => d.toISOString().slice(0, 10)

function firstOfMonth() {
  const d = new Date()
  return isoDay(new Date(d.getFullYear(), d.getMonth(), 1))
}

function todayStr() {
  return isoDay(new Date())
}

function daysAgoStr(days) {
  const d = new Date()
  d.setDate(d.getDate() - days)
  return isoDay(d)
}

// horas trabalhadas estimadas: última batida - primeira batida de cada dia
function computeStats(punches, employees) {
  const byEmpDay = {}
  for (const p of punches) {
    const day = p.criadoEm.slice(0, 10)
    const key = `${p.funcionarioId}|${day}`
    ;(byEmpDay[key] ??= []).push(p)
  }

  const stats = {}
  for (const key of Object.keys(byEmpDay)) {
    const [empId, day] = key.split('|')
    const list = byEmpDay[key].sort((a, b) => a.criadoEm.localeCompare(b.criadoEm))
    const first = new Date(list[0].criadoEm)
    const last = new Date(list[list.length - 1].criadoEm)
    const hours = (last - first) / 3600000
    const s = (stats[empId] ??= { registros: 0, dias: new Set(), horas: 0 })
    s.registros += list.length
    s.dias.add(day)
    if (list.length >= 2) s.horas += hours
  }

  return employees.map((e) => {
    const s = stats[e.id] || { registros: 0, dias: new Set(), horas: 0 }
    const previstas = s.dias.size * jornadaMeta(e.jornada).horasDia
    return {
      id: e.id,
      nome: e.nome,
      cargo: e.cargo || '—',
      registros: s.registros,
      dias: s.dias.size,
      horas: s.horas,
      previstas,
      saldo: s.horas - previstas,
      jornada: jornadaMeta(e.jornada).label,
    }
  })
}

const fmtHoras = (h) => (h > 0 ? `${h.toFixed(1)}h` : '—')
const fmtSaldo = (h) => (h === 0 ? '—' : `${h > 0 ? '+' : ''}${h.toFixed(1)}h`)
const saldoClass = (h) => (h > 0 ? 'facial' : h < 0 ? 'saida' : 'neutral')

const today = todayStr()
const weekStart = daysAgoStr(6)
const monthStart = firstOfMonth()

const de = ref(monthStart)
const ate = ref(today)
const punches = ref([])
const employees = ref([])
const query = ref('')
const error = ref(null)
const loading = ref(true)

const fetchRange = async (start, end) => {
  const [p, emps] = await Promise.all([listPunchesRange(start, end), listEmployees()])
  return {
    punches: [...p].sort((a, b) => b.criadoEm.localeCompare(a.criadoEm)),
    employees: emps,
  }
}

onMounted(async () => {
  try {
    const data = await fetchRange(de.value, ate.value)
    punches.value = data.punches
    employees.value = data.employees
    error.value = null
  } catch (err) {
    error.value = err.message
  } finally {
    loading.value = false
  }
})

// recarrega quando o período muda
let fetching = false
watch([de, ate], async ([start, end]) => {
  if (fetching) return
  fetching = true
  loading.value = true
  error.value = null
  try {
    const data = await fetchRange(start, end)
    punches.value = data.punches
    employees.value = data.employees
  } catch (err) {
    error.value = err.message
  } finally {
    loading.value = false
    fetching = false
  }
})

const handleRefresh = async () => {
  loading.value = true
  error.value = null
  try {
    const data = await fetchRange(de.value, ate.value)
    punches.value = data.punches
    employees.value = data.employees
  } catch (err) {
    error.value = err.message
  } finally {
    loading.value = false
  }
}

const handleSeedDemo = async () => {
  loading.value = true
  error.value = null
  try {
    await seedDemoData()
    const data = await fetchRange(de.value, ate.value)
    punches.value = data.punches
    employees.value = data.employees
  } catch (err) {
    error.value = err.message
  } finally {
    loading.value = false
  }
}

const stats = computed(() => computeStats(punches.value, employees.value))

const filteredStats = computed(() => {
  const q = query.value.trim().toLowerCase()
  if (!q) return stats.value
  return stats.value.filter(
    (s) => s.nome.toLowerCase().includes(q) || s.cargo.toLowerCase().includes(q)
  )
})

const filteredPunches = computed(() => {
  const q = query.value.trim().toLowerCase()
  if (!q) return punches.value
  return punches.value.filter(
    (p) =>
      p.nome.toLowerCase().includes(q) ||
      formatMethodLabel(p.metodo).toLowerCase().includes(q)
  )
})

const totais = computed(() => {
  const ativos = new Set(punches.value.map((p) => p.funcionarioId)).size
  const horas = stats.value.reduce((s, r) => s + r.horas, 0)
  return {
    registros: punches.value.length,
    profissionais: ativos,
    horas,
    media: ativos > 0 ? horas / ativos : 0,
  }
})

const exportCsv = () => {
  const header = ['Data', 'Hora', 'Profissional', 'Tipo', 'Método']
  const rows = filteredPunches.value.map((p) => [
    formatDateBR(p.criadoEm),
    formatTimeBR(p.criadoEm),
    `"${String(p.nome).replaceAll('"', '""')}"`,
    p.tipo === 'entrada' ? 'Entrada' : 'Saída',
    formatMethodLabel(p.metodo),
  ])
  const csv = '﻿' + [header.join(';'), ...rows.map((r) => r.join(';'))].join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `relatorio-ponto_${de.value}_a_${ate.value}.csv`
  a.click()
  URL.revokeObjectURL(url)
}
</script>

<template>
  <div class="page-shell">
    <div class="page-header">
      <div>
        <p class="page-eyebrow">Fechamento</p>
        <h1 class="page-title">Relatórios.</h1>
        <p class="page-subtitle">
          Tudo que o contador e o RH precisam, sem conferir folha por folha.
        </p>
      </div>
      <div class="page-actions">
        <button
          v-if="USE_MOCK && employees.length === 0"
          type="button"
          class="btn btn-secondary"
          :disabled="loading"
          @click="handleSeedDemo"
        >
          Popular dados de exemplo
        </button>
        <button type="button" class="btn btn-secondary" :disabled="loading" @click="handleRefresh">
          <IconRefresh :size="16" />
          {{ loading ? 'Atualizando…' : 'Atualizar' }}
        </button>
        <button
          type="button"
          class="btn btn-primary"
          :disabled="filteredPunches.length === 0"
          @click="exportCsv"
        >
          <IconDownload :size="16" />
          Exportar CSV
        </button>
      </div>
    </div>

    <!-- Filter Toolbar -->
    <section class="panel" aria-label="Filtros do relatório">
      <div class="toolbar">
        <div class="filter-group">
          <div class="filter-field">
            <span>Período rápido</span>
            <div class="preset-group" role="group" aria-label="Atalhos de período">
              <button
                type="button"
                class="preset-btn"
                :class="{ active: de === today && ate === today }"
                @click="de = today; ate = today"
              >
                Hoje
              </button>
              <button
                type="button"
                class="preset-btn"
                :class="{ active: de === weekStart && ate === today }"
                @click="de = weekStart; ate = today"
              >
                7 dias
              </button>
              <button
                type="button"
                class="preset-btn"
                :class="{ active: de === monthStart && ate === today }"
                @click="de = monthStart; ate = today"
              >
                Este mês
              </button>
            </div>
          </div>

          <label class="filter-field">
            <span>De</span>
            <input v-model="de" type="date" class="filter-input" :max="ate" />
          </label>

          <label class="filter-field">
            <span>Até</span>
            <input v-model="ate" type="date" class="filter-input" :min="de" />
          </label>
        </div>

        <div class="search-wrap">
          <span class="search-icon">
            <IconSearch :size="15" />
          </span>
          <input
            v-model="query"
            type="search"
            class="search-input"
            aria-label="Filtrar por profissional"
            placeholder="Filtrar por profissional…"
          />
        </div>
      </div>
    </section>

    <div v-if="error" class="alert error" role="alert">
      <div class="alert-body">
        <span class="alert-icon">
          <IconAlertCircle :size="18" />
        </span>
        <span>{{ error }}</span>
      </div>
    </div>

    <!-- KPI Summary Cards -->
    <section class="kpi-grid" aria-label="Resumo consolidado">
      <div class="kpi-card">
        <div>
          <p class="kpi-label">Profissionais ativos</p>
          <p class="kpi-value">{{ totais.profissionais }}</p>
          <p class="kpi-sub">Com registro no período</p>
        </div>
        <div class="kpi-icon slate">
          <IconUsers :size="20" />
        </div>
      </div>

      <div class="kpi-card">
        <div>
          <p class="kpi-label">Total de marcações</p>
          <p class="kpi-value">{{ totais.registros }}</p>
          <p class="kpi-sub">Entradas e saídas</p>
        </div>
        <div class="kpi-icon">
          <IconChart :size="20" />
        </div>
      </div>

      <div class="kpi-card">
        <div>
          <p class="kpi-label">Horas trabalhadas</p>
          <p class="kpi-value">{{ fmtHoras(totais.horas) }}</p>
          <p class="kpi-sub">Estimativa no período</p>
        </div>
        <div class="kpi-icon green">
          <IconClock :size="20" />
        </div>
      </div>

      <div class="kpi-card">
        <div>
          <p class="kpi-label">Média por profissional</p>
          <p class="kpi-value">{{ fmtHoras(totais.media) }}</p>
          <p class="kpi-sub">Carga média registrada</p>
        </div>
        <div class="kpi-icon slate">
          <IconClock :size="20" />
        </div>
      </div>
    </section>

    <!-- Summary by Employee -->
    <section class="panel" aria-label="Resumo por profissional">
      <div class="panel-header">
        <div class="panel-title-group">
          <div>
            <h2 class="panel-title">Resumo por Profissional</h2>
            <p class="panel-subtitle">
              Consolidado de dias trabalhados e carga horária estimada entre {{ formatDateBR(de) }} e {{ formatDateBR(ate) }}.
            </p>
          </div>
          <span class="count-pill">{{ filteredStats.length }}</span>
        </div>
      </div>

      <div v-if="filteredStats.length === 0" class="empty-state">
        <div class="empty-icon">
          <IconUsers :size="20" />
        </div>
        <p class="empty-title">Nenhum dado encontrado no período</p>
        <p class="empty-desc">
          Ajuste o intervalo de datas ou cadastre colaboradores para visualizar o consolidado.
        </p>
      </div>

      <div v-else class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Profissional</th>
              <th>Cargo / Função</th>
              <th class="num">Dias</th>
              <th class="num">Registros</th>
              <th class="num">Horas Estimadas</th>
              <th class="num">Previstas</th>
              <th class="num">Saldo</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="s in filteredStats" :key="s.id">
              <td>
                <div class="emp-cell">
                  <span class="avatar" aria-hidden="true">{{ getInitials(s.nome) }}</span>
                  <span class="emp-name">{{ s.nome }}</span>
                </div>
              </td>
              <td>
                {{ s.cargo }}
                <div style="font-size: 11px; color: var(--muted)">{{ s.jornada }}</div>
              </td>
              <td class="num">{{ s.dias }}</td>
              <td class="num">{{ s.registros }}</td>
              <td class="num hours-strong">{{ fmtHoras(s.horas) }}</td>
              <td class="num">{{ fmtHoras(s.previstas) }}</td>
              <td class="num">
                <span class="badge" :class="saldoClass(s.saldo)">{{ fmtSaldo(s.saldo) }}</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- Detailed Punch Log -->
    <section class="panel" aria-label="Registros do período">
      <div class="panel-header">
        <div class="panel-title-group">
          <div>
            <h2 class="panel-title">Histórico Detalhado do Período</h2>
            <p class="panel-subtitle">Auditoria completa das batidas efetuadas no intervalo selecionado.</p>
          </div>
          <span class="count-pill">{{ filteredPunches.length }}</span>
        </div>
      </div>

      <div v-if="filteredPunches.length === 0" class="empty-state">
        <div class="empty-icon">
          <IconClock :size="20" />
        </div>
        <p class="empty-title">Nenhum registro no período selecionado</p>
        <p class="empty-desc">
          Tente ampliar o filtro de datas para visualizar batidas anteriores.
        </p>
      </div>

      <div v-else class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Data</th>
              <th>Horário</th>
              <th>Profissional</th>
              <th>Tipo</th>
              <th>Método</th>
              <th>Localização</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="p in filteredPunches" :key="p.id">
              <td class="mono">{{ formatDateBR(p.criadoEm) }}</td>
              <td class="mono">{{ formatTimeBR(p.criadoEm) }}</td>
              <td>
                <div class="emp-cell">
                  <span class="avatar" aria-hidden="true">{{ getInitials(p.nome) }}</span>
                  <span class="emp-name">{{ p.nome }}</span>
                </div>
              </td>
              <td>
                <span class="badge" :class="p.tipo">
                  {{ p.tipo === 'entrada' ? 'Entrada' : 'Saída' }}
                </span>
              </td>
              <td>
                <span class="badge" :class="isFacialMethod(p.metodo) ? 'facial' : 'neutral'">
                  {{ formatMethodLabel(p.metodo) }}
                </span>
              </td>
              <td>
                <span
                  v-if="p.localizacao"
                  class="badge facial"
                  :title="`Precisão: ±${p.localizacao.precisao}m`"
                >GPS</span>
                <span v-else style="color: var(--muted)">—</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>
