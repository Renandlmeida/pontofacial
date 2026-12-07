<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { funcUser, logoutFuncionario } from '../auth'
import { listPunchesRange } from '../api'
import { formatTimeBR, formatDateBR, formatMethodLabel, isFacialMethod } from '../utils/format'
import {
  IconClock,
  IconLogout,
  IconScanFace,
  IconAlertCircle,
} from '../components/Icons'

const router = useRouter()
const punches = ref([])
const loading = ref(true)
const error = ref(null)

const today = new Date().toISOString().slice(0, 10)
const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)

onMounted(async () => {
  try {
    const allPunches = await listPunchesRange(weekAgo, today)
    // Filtra apenas registros do funcionário logado
    punches.value = allPunches
      .filter(p => p.funcionarioId === funcUser.id || p.nome === funcUser.nome)
      .sort((a, b) => b.criadoEm.localeCompare(a.criadoEm))
    error.value = null
  } catch (err) {
    error.value = err.message
  } finally {
    loading.value = false
  }
})

const handleLogout = () => {
  logoutFuncionario()
  router.push('/login')
}

const todayPunches = computed(() => {
  return punches.value.filter(p => p.criadoEm.slice(0, 10) === today)
})

const stats = computed(() => {
  const entradas = todayPunches.value.filter(p => p.tipo === 'entrada').length
  const saidas = todayPunches.value.filter(p => p.tipo === 'saida').length
  return { entradas, saidas, total: todayPunches.value.length }
})
</script>

<template>
  <div class="page-shell">
    <div class="page-header">
      <div>
        <p class="page-eyebrow">Meu histórico</p>
        <h1 class="page-title">Olá, {{ funcUser.nome }}.</h1>
        <p class="page-subtitle">Seus registros de ponto dos últimos 7 dias.</p>
      </div>
      <div class="page-actions">
        <router-link to="/ponto" class="btn btn-secondary btn-sm">
          <IconScanFace :size="15" />
          Terminal de ponto
        </router-link>
        <button type="button" class="btn btn-secondary btn-sm" @click="handleLogout">
          <IconLogout :size="15" />
          Sair
        </button>
      </div>
    </div>

    <div v-if="error" class="alert error" role="alert">
      <div class="alert-body">
        <span class="alert-icon"><IconAlertCircle :size="18" /></span>
        <span>{{ error }}</span>
      </div>
    </div>

    <!-- KPIs -->
    <section class="kpi-grid cols-3" aria-label="Resumo do dia">
      <div class="kpi-card">
        <div>
          <p class="kpi-label">Entradas hoje</p>
          <p class="kpi-value">{{ stats.entradas }}</p>
          <p class="kpi-sub">Marcações de entrada</p>
        </div>
        <div class="kpi-icon">
          <IconClock :size="20" />
        </div>
      </div>

      <div class="kpi-card">
        <div>
          <p class="kpi-label">Saídas hoje</p>
          <p class="kpi-value">{{ stats.saidas }}</p>
          <p class="kpi-sub">Marcações de saída</p>
        </div>
        <div class="kpi-icon slate">
          <IconLogout :size="20" />
        </div>
      </div>

      <div class="kpi-card">
        <div>
          <p class="kpi-label">Total hoje</p>
          <p class="kpi-value">{{ stats.total }}</p>
          <p class="kpi-sub">Registros no dia</p>
        </div>
        <div class="kpi-icon green">
          <IconScanFace :size="20" />
        </div>
      </div>
    </section>

    <!-- Lista de registros -->
    <section class="panel" aria-label="Histórico de ponto">
      <div class="panel-header">
        <div class="panel-title-group">
          <div>
            <h2 class="panel-title">Últimos 7 dias</h2>
            <p class="panel-subtitle">Todos os seus registros de ponto.</p>
          </div>
          <span class="count-pill">{{ punches.length }}</span>
        </div>
      </div>

      <div v-if="loading" class="empty-state">
        <div class="empty-icon"><IconClock :size="20" /></div>
        <p class="empty-title">Carregando registros…</p>
      </div>

      <div v-else-if="punches.length === 0" class="empty-state">
        <div class="empty-icon"><IconScanFace :size="20" /></div>
        <p class="empty-title">Nenhum registro encontrado</p>
        <p class="empty-desc">Seus registros de ponto aparecerão aqui após bater ponto no terminal.</p>
        <div class="page-actions">
          <router-link to="/ponto" class="btn btn-primary btn-sm">
            <IconScanFace :size="15" /> Ir para o terminal
          </router-link>
        </div>
      </div>

      <div v-else class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Data</th>
              <th>Horário</th>
              <th>Tipo</th>
              <th>Método</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="p in punches" :key="p.id">
              <td class="mono">{{ formatDateBR(p.criadoEm) }}</td>
              <td class="mono">{{ formatTimeBR(p.criadoEm) }}</td>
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
  </div>
</template>
