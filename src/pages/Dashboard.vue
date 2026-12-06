<script setup>
import { ref, computed, onMounted } from 'vue'
import { listEmployees, listPunchesRange, seedDemoData, USE_MOCK } from '../api'
import {
  getInitials,
  formatTimeBR,
  formatMethodLabel,
  isFacialMethod,
} from '../utils/format'
import {
  IconUsers,
  IconClock,
  IconChart,
  IconRefresh,
  IconUserPlus,
  IconAlertCircle,
  IconCheckCircle,
} from '../components/Icons'

const isoDay = (d) => d.toISOString().slice(0, 10)
const today = isoDay(new Date())

// Jornada padrão: entrada até 8h30 sem ser considerado atraso
const LIMITE_ENTRADA = 8 * 60 + 30

const employees = ref([])
const punches = ref([])
const loading = ref(true)
const error = ref(null)

const fetchData = async () => {
  const [emps, todays] = await Promise.all([
    listEmployees(),
    listPunchesRange(today, today),
  ])
  return {
    employees: emps,
    punches: [...todays].sort((a, b) => a.criadoEm.localeCompare(b.criadoEm)),
  }
}

const load = async () => {
  loading.value = true
  error.value = null
  try {
    if (USE_MOCK) await seedDemoData()
    const data = await fetchData()
    employees.value = data.employees
    punches.value = data.punches
  } catch (err) {
    error.value = err.message
  } finally {
    loading.value = false
  }
}

onMounted(load)

// Batidas de hoje agrupadas por funcionário (ordem cronológica)
const punchesByEmp = computed(() => {
  const map = new Map()
  for (const p of punches.value) {
    if (!map.has(p.funcionarioId)) map.set(p.funcionarioId, [])
    map.get(p.funcionarioId).push(p)
  }
  return map
})

const firstEntradaAt = (list) => {
  const e = list.find((p) => p.tipo === 'entrada')
  if (!e) return null
  const d = new Date(e.criadoEm)
  return d.getHours() * 60 + d.getMinutes()
}

// Status de cada funcionário hoje
const equipeHoje = computed(() =>
  employees.value.map((e) => {
    const list = punchesByEmp.value.get(e.id) || []
    const last = list[list.length - 1] || null
    const entradaMin = firstEntradaAt(list)
    const status = !last ? 'ausente' : last.tipo === 'entrada' ? 'dentro' : 'fora'
    const atrasado = entradaMin !== null && entradaMin > LIMITE_ENTRADA
    return {
      ...e,
      status,
      atrasado,
      ultimaBatida: last,
      batidas: list.length,
    }
  })
)

const kpis = computed(() => ({
  naEmpresa: equipeHoje.value.filter((e) => e.status === 'dentro').length,
  entradas: punches.value.filter((p) => p.tipo === 'entrada').length,
  saidas: punches.value.filter((p) => p.tipo === 'saida').length,
  atrasos: equipeHoje.value.filter((e) => e.atrasado).length,
  semRegistro: equipeHoje.value.filter((e) => e.status === 'ausente').length,
}))

const pendencias = computed(() =>
  equipeHoje.value.filter((e) => e.status === 'ausente' || e.atrasado)
)

const feedHoje = computed(() =>
  [...punches.value].sort((a, b) => b.criadoEm.localeCompare(a.criadoEm))
)

const deptStats = computed(() => {
  const map = new Map()
  for (const e of employees.value) {
    const dep = e.departamento || 'Sem departamento'
    map.set(dep, (map.get(dep) || 0) + 1)
  }
  return [...map.entries()]
    .map(([departamento, total]) => ({ departamento, total }))
    .sort((a, b) => b.total - a.total || a.departamento.localeCompare(b.departamento, 'pt-BR'))
})

const statusLabel = { dentro: 'Na empresa', fora: 'Saiu', ausente: 'Sem registro' }
const statusClass = { dentro: 'ok', fora: 'info', ausente: 'warn' }
</script>

<template>
  <div class="page-shell">
    <div class="page-header">
      <div>
        <p class="page-eyebrow">Visão geral</p>
        <h1 class="page-title">Como está a casa agora.</h1>
        <p class="page-subtitle">Quem está na empresa, quem falta e o que precisa de atenção hoje.</p>
      </div>
      <div class="page-actions">
        <button type="button" class="btn btn-secondary" :disabled="loading" @click="load">
          <IconRefresh :size="16" />
          {{ loading ? 'Atualizando…' : 'Atualizar' }}
        </button>
        <router-link to="/relatorios" class="btn btn-secondary">Ver relatórios</router-link>
        <router-link to="/cadastro" class="btn btn-primary">
          <IconUserPlus :size="16" />
          Novo funcionário
        </router-link>
      </div>
    </div>

    <div v-if="error" class="alert error" role="alert">
      <div class="alert-body">
        <span class="alert-icon"><IconAlertCircle :size="18" /></span>
        <span>{{ error }}</span>
      </div>
    </div>

    <!-- KPIs do dia -->
    <section class="kpi-grid" aria-label="Resumo de hoje">
      <div class="kpi-card">
        <div>
          <p class="kpi-label">Na empresa agora</p>
          <p class="kpi-value">{{ kpis.naEmpresa }}</p>
          <p class="kpi-sub">Última batida foi entrada</p>
        </div>
        <div class="kpi-icon green"><IconUsers :size="20" /></div>
      </div>
      <div class="kpi-card">
        <div>
          <p class="kpi-label">Entradas hoje</p>
          <p class="kpi-value">{{ kpis.entradas }}</p>
          <p class="kpi-sub">Marcações de entrada</p>
        </div>
        <div class="kpi-icon"><IconClock :size="20" /></div>
      </div>
      <div class="kpi-card">
        <div>
          <p class="kpi-label">Saídas hoje</p>
          <p class="kpi-value">{{ kpis.saidas }}</p>
          <p class="kpi-sub">Marcações de saída</p>
        </div>
        <div class="kpi-icon slate"><IconClock :size="20" /></div>
      </div>
      <div class="kpi-card">
        <div>
          <p class="kpi-label">Atrasos hoje</p>
          <p class="kpi-value">{{ kpis.atrasos }}</p>
          <p class="kpi-sub">Entrada após 8h30</p>
        </div>
        <div class="kpi-icon" :class="kpis.atrasos ? 'slate' : 'green'"><IconChart :size="20" /></div>
      </div>
    </section>

    <div v-if="loading" class="empty-state">
      <p class="empty-title">Carregando visão geral…</p>
    </div>

    <template v-else>
      <!-- Status da equipe + pendências -->
      <section class="view-grid">
        <div class="panel" aria-label="Status da equipe hoje">
          <div class="panel-header">
            <div class="panel-title-group">
              <div>
                <h2 class="panel-title">Equipe hoje</h2>
                <p class="panel-subtitle">Situação de cada pessoa no dia de hoje.</p>
              </div>
              <span class="count-pill">{{ equipeHoje.length }}</span>
            </div>
          </div>

          <div v-if="equipeHoje.length === 0" class="empty-state">
            <p class="empty-title">Nenhum funcionário cadastrado</p>
            <p class="empty-desc">Cadastre a equipe para acompanhar o ponto diário.</p>
          </div>

          <ul v-else class="today-status-list">
            <li v-for="e in equipeHoje" :key="e.id" class="today-status-item">
              <span class="avatar" aria-hidden="true">{{ getInitials(e.nome) }}</span>
              <div class="today-status-main">
                <strong>{{ e.nome }}</strong>
                <span>{{ e.cargo || 'Colaborador' }}<template v-if="e.ultimaBatida"> · última batida {{ formatTimeBR(e.ultimaBatida.criadoEm) }}</template></span>
              </div>
              <div class="today-status-side">
                <span v-if="e.atrasado" class="badge saida">Atrasado</span>
                <span class="status-pill" :class="statusClass[e.status]">{{ statusLabel[e.status] }}</span>
              </div>
            </li>
          </ul>
        </div>

        <div class="panel" aria-label="Pendências do dia">
          <div class="panel-header">
            <div class="panel-title-group">
              <div>
                <h2 class="panel-title">Pendências do dia</h2>
                <p class="panel-subtitle">Quem ainda não bateu ponto ou chegou atrasado.</p>
              </div>
              <span class="count-pill">{{ pendencias.length }}</span>
            </div>
          </div>

          <div v-if="pendencias.length === 0" class="empty-state">
            <div class="empty-icon"><IconCheckCircle :size="20" /></div>
            <p class="empty-title">Tudo em dia</p>
            <p class="empty-desc">Todos bateram ponto no horário.</p>
          </div>

          <ul v-else class="today-status-list">
            <li v-for="e in pendencias" :key="e.id" class="today-status-item">
              <span class="avatar" aria-hidden="true">{{ getInitials(e.nome) }}</span>
              <div class="today-status-main">
                <strong>{{ e.nome }}</strong>
                <span>{{ e.cargo || 'Colaborador' }}</span>
              </div>
              <span class="badge" :class="e.status === 'ausente' ? 'saida' : 'neutral'">
                {{ e.status === 'ausente' ? 'Sem registro' : 'Atrasado' }}
              </span>
            </li>
          </ul>
        </div>
      </section>

      <!-- Batidas de hoje -->
      <section class="panel" aria-label="Batidas de hoje">
        <div class="panel-header">
          <div class="panel-title-group">
            <div>
              <h2 class="panel-title">Batidas de hoje</h2>
              <p class="panel-subtitle">Todas as marcações registradas até agora.</p>
            </div>
            <span class="count-pill">{{ feedHoje.length }}</span>
          </div>
        </div>

        <div v-if="feedHoje.length === 0" class="empty-state">
          <div class="empty-icon"><IconClock :size="20" /></div>
          <p class="empty-title">Nenhuma batida hoje</p>
          <p class="empty-desc">Os registros do dia aparecerão aqui em tempo real.</p>
        </div>

        <div v-else class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Horário</th>
                <th>Profissional</th>
                <th>Tipo</th>
                <th>Método</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="p in feedHoje" :key="p.id">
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
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <!-- Departamentos -->
      <section class="panel" aria-label="Equipe por departamento">
        <div class="panel-header">
          <div class="panel-title-group">
            <div>
              <h2 class="panel-title">Equipe por departamento</h2>
              <p class="panel-subtitle">Distribuição da base ativa de funcionários.</p>
            </div>
            <span class="count-pill">{{ employees.length }}</span>
          </div>
        </div>

        <div v-if="deptStats.length === 0" class="empty-state">
          <p class="empty-title">Sem dados de departamento</p>
        </div>

        <div v-else class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Departamento</th>
                <th class="num">Pessoas</th>
                <th class="num">% da equipe</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="d in deptStats" :key="d.departamento">
                <td>{{ d.departamento }}</td>
                <td class="num">{{ d.total }}</td>
                <td class="num">{{ employees.length ? Math.round((d.total / employees.length) * 100) : 0 }}%</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </template>
  </div>
</template>

<style scoped>
.today-status-list {
  list-style: none;
  margin: 0;
  padding: 0 18px 14px;
  display: flex;
  flex-direction: column;
}
.today-status-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 0;
  border-bottom: 1px dashed var(--border);
}
.today-status-item:last-child {
  border-bottom: none;
}
.today-status-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}
.today-status-main strong {
  font-size: 14px;
  color: var(--text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.today-status-main span {
  font-size: 12px;
  color: var(--muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.today-status-side {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}
</style>
