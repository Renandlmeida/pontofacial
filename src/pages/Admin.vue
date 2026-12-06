<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { logout, authUser } from '../auth'
import { listEmployees, deleteEmployee, listPunches, seedDemoData, USE_MOCK } from '../api'
import ConfirmModal from '../components/ConfirmModal.vue'
import { getInitials, formatTimeBR, formatMethodLabel, isFacialMethod } from '../utils/format'
import {
  IconUsers,
  IconClock,
  IconShieldCheck,
  IconUserPlus,
  IconRefresh,
  IconSearch,
  IconTrash,
  IconAlertCircle,
  IconScanFace,
  IconCheckCircle,
  IconLogout,
} from '../components/Icons'

const router = useRouter()

const employees = ref([])
const punches = ref([])
const loading = ref(true)
const error = ref(null)
const feedback = ref(null)
const punchQuery = ref('')
const empQuery = ref('')
const deleteTarget = ref(null)
const deleting = ref(false)

const fetchDashboard = async () => {
  const [emps, punchList] = await Promise.all([listEmployees(), listPunches()])
  return {
    emps,
    punchList: [...punchList].sort((a, b) => b.criadoEm.localeCompare(a.criadoEm)),
  }
}

onMounted(async () => {
  try {
    const { emps, punchList } = await fetchDashboard()
    employees.value = emps
    punches.value = punchList
    error.value = null
  } catch (err) {
    error.value = err.message
  } finally {
    loading.value = false
  }
})

const handleRefresh = async () => {
  loading.value = true
  error.value = null
  try {
    const { emps, punchList } = await fetchDashboard()
    employees.value = emps
    punches.value = punchList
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
    await seedDemoData({ force: true })
    const { emps, punchList } = await fetchDashboard()
    employees.value = emps
    punches.value = punchList
    feedback.value = 'Dados de demonstração carregados com sucesso.'
  } catch (err) {
    error.value = err.message
  } finally {
    loading.value = false
  }
}

const confirmDelete = async () => {
  if (!deleteTarget.value) return
  deleting.value = true
  try {
    await deleteEmployee(deleteTarget.value.id)
    const { emps, punchList } = await fetchDashboard()
    employees.value = emps
    punches.value = punchList
    feedback.value = `Profissional ${deleteTarget.value.nome} removido.`
    deleteTarget.value = null
  } catch (err) {
    error.value = err.message
  } finally {
    deleting.value = false
  }
}

const filteredPunches = computed(() => {
  const q = punchQuery.value.trim().toLowerCase()
  if (!q) return punches.value
  return punches.value.filter(
    (p) =>
      p.nome.toLowerCase().includes(q) ||
      String(p.tipo).toLowerCase().includes(q) ||
      formatMethodLabel(p.metodo).toLowerCase().includes(q)
  )
})

const filteredEmployees = computed(() => {
  const q = empQuery.value.trim().toLowerCase()
  if (!q) return employees.value
  return employees.value.filter(
    (e) =>
      e.nome.toLowerCase().includes(q) ||
      String(e.cargo || '').toLowerCase().includes(q) ||
      String(e.codigo).toLowerCase().includes(q)
  )
})

const withBiometrics = computed(
  () => employees.value.filter((e) => Boolean(e.faceDescriptor)).length
)

const latestPunchTime = computed(() =>
  punches.value.length > 0 ? formatTimeBR(punches.value[0].criadoEm) : '—'
)

const handleLogout = () => {
  logout()
  router.push('/')
}
</script>

<template>
  <div class="page-shell">
    <div class="page-header">
      <div>
        <p class="page-eyebrow">Administração</p>
        <h1 class="page-title">O livro de ponto, aberto.</h1>
        <p class="page-subtitle">
          Cada batida fica registrada com hora e forma de registro. Nada se apaga, nada se ajusta escondido.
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
        <router-link to="/cadastro" class="btn btn-primary">
          <IconUserPlus :size="16" />
          Novo profissional
        </router-link>
        <button type="button" class="btn btn-secondary" @click="handleLogout">
          <IconLogout :size="16" />
          Sair{{ authUser.nome ? ` (${authUser.nome})` : '' }}
        </button>
      </div>
    </div>

    <div v-if="error" class="alert error" role="alert">
      <div class="alert-body">
        <span class="alert-icon">
          <IconAlertCircle :size="18" />
        </span>
        <span>{{ error }}</span>
      </div>
    </div>

    <div v-if="feedback" class="alert success" role="status" aria-live="polite">
      <div class="alert-body">
        <span class="alert-icon">
          <IconCheckCircle :size="18" />
        </span>
        <span>{{ feedback }}</span>
      </div>
      <button type="button" class="btn btn-secondary btn-sm" @click="feedback = null">
        Fechar
      </button>
    </div>

    <!-- KPI Strip -->
    <section class="kpi-grid" aria-label="Indicadores operacionais">
      <div class="kpi-card">
        <div>
          <p class="kpi-label">Registros hoje</p>
          <p class="kpi-value">{{ punches.length }}</p>
          <p class="kpi-sub">Batidas computadas no dia</p>
        </div>
        <div class="kpi-icon">
          <IconClock :size="20" />
        </div>
      </div>

      <div class="kpi-card">
        <div>
          <p class="kpi-label">Colaboradores</p>
          <p class="kpi-value">{{ employees.length }}</p>
          <p class="kpi-sub">Cadastrados no sistema</p>
        </div>
        <div class="kpi-icon slate">
          <IconUsers :size="20" />
        </div>
      </div>

      <div class="kpi-card">
        <div>
          <p class="kpi-label">Com biometria facial</p>
          <p class="kpi-value">{{ withBiometrics }}/{{ employees.length }}</p>
          <p class="kpi-sub">
            {{ employees.length > 0
              ? `${Math.round((withBiometrics / employees.length) * 100)}% da equipe habilitada`
              : 'Nenhum colaborador' }}
          </p>
        </div>
        <div class="kpi-icon green">
          <IconShieldCheck :size="20" />
        </div>
      </div>

      <div class="kpi-card">
        <div>
          <p class="kpi-label">Última marcação</p>
          <p class="kpi-value mono">{{ latestPunchTime }}</p>
          <p class="kpi-sub">{{ punches.length > 0 ? punches[0].nome : 'Aguardando registros' }}</p>
        </div>
        <div class="kpi-icon slate">
          <IconScanFace :size="20" />
        </div>
      </div>
    </section>

    <!-- Today's Punches Table -->
    <section class="panel" aria-label="Registros de hoje">
      <div class="panel-header">
        <div class="panel-title-group">
          <div>
            <h2 class="panel-title">Registros de Hoje</h2>
            <p class="panel-subtitle">Linha do tempo das entradas e saídas registradas na data atual.</p>
          </div>
          <span class="count-pill">{{ filteredPunches.length }}</span>
        </div>

        <div class="search-wrap">
          <span class="search-icon">
            <IconSearch :size="15" />
          </span>
          <input
            v-model="punchQuery"
            type="search"
            class="search-input"
            aria-label="Filtrar registros de hoje"
            placeholder="Buscar profissional ou método…"
          />
        </div>
      </div>

      <div v-if="filteredPunches.length === 0" class="empty-state">
        <div class="empty-icon">
          <IconClock :size="20" />
        </div>
        <p class="empty-title">
          {{ punches.length === 0 ? 'Nenhum registro efetuado hoje' : 'Nenhum registro corresponde à busca' }}
        </p>
        <p class="empty-desc">
          {{
            punches.length === 0
              ? 'As marcações realizadas no terminal aparecerão aqui em tempo real.'
              : 'Tente limpar ou ajustar o termo pesquisado.'
          }}
        </p>
      </div>

      <div v-else class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Horário</th>
              <th>Profissional</th>
              <th>Tipo</th>
              <th>Método de Validação</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="p in filteredPunches" :key="p.id">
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

    <!-- Employees Table -->
    <section class="panel" aria-label="Profissionais cadastrados">
      <div class="panel-header">
        <div class="panel-title-group">
          <div>
            <h2 class="panel-title">Profissionais Cadastrados</h2>
            <p class="panel-subtitle">Colaboradores autorizados a registrar ponto por biometria ou código.</p>
          </div>
          <span class="count-pill">{{ filteredEmployees.length }}</span>
        </div>

        <div class="search-wrap">
          <span class="search-icon">
            <IconSearch :size="15" />
          </span>
          <input
            v-model="empQuery"
            type="search"
            class="search-input"
            aria-label="Filtrar profissionais cadastrados"
            placeholder="Buscar nome, cargo ou código…"
          />
        </div>
      </div>

      <div v-if="filteredEmployees.length === 0" class="empty-state">
        <div class="empty-icon">
          <IconUsers :size="20" />
        </div>
        <p class="empty-title">
          {{ employees.length === 0 ? 'Nenhum profissional cadastrado' : 'Nenhum profissional encontrado' }}
        </p>
        <p class="empty-desc">
          {{
            employees.length === 0
              ? 'Cadastre colaboradores manualmente ou carregue os dados de demonstração.'
              : 'Nenhum registro corresponde ao filtro informado.'
          }}
        </p>
        <div v-if="employees.length === 0" class="page-actions">
          <router-link to="/cadastro" class="btn btn-primary btn-sm">
            <IconUserPlus :size="15" />
            Cadastrar profissional
          </router-link>
          <button v-if="USE_MOCK" type="button" class="btn btn-secondary btn-sm" @click="handleSeedDemo">
            Popular dados de exemplo
          </button>
        </div>
      </div>

      <div v-else class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Profissional</th>
              <th>Cargo / Função</th>
              <th>Código</th>
              <th>Biometria Facial</th>
              <th class="actions-col">Ações</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="e in filteredEmployees" :key="e.id">
              <td>
                <div class="emp-cell">
                  <span class="avatar" aria-hidden="true">{{ getInitials(e.nome) }}</span>
                  <span class="emp-name">{{ e.nome }}</span>
                </div>
              </td>
              <td>{{ e.cargo || '—' }}</td>
              <td>
                <span class="code-badge">{{ e.codigo }}</span>
              </td>
              <td>
                <span class="badge" :class="e.faceDescriptor ? 'entrada' : 'neutral'">
                  {{ e.faceDescriptor ? 'Cadastrada' : 'Não cadastrada' }}
                </span>
              </td>
              <td class="actions-col">
                <button
                  type="button"
                  class="btn btn-danger-outline btn-sm"
                  @click="deleteTarget = e"
                  :aria-label="`Excluir ${e.nome}`"
                >
                  <IconTrash :size="14" />
                  Excluir
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <ConfirmModal
      :open="Boolean(deleteTarget)"
      title="Remover profissional"
      :description="
        deleteTarget
          ? `Tem certeza que deseja excluir ${deleteTarget.nome} (código ${deleteTarget.codigo})? Esta ação remove o vínculo biométrico do terminal.`
          : ''
      "
      confirm-label="Excluir profissional"
      :loading="deleting"
      :on-confirm="confirmDelete"
      :on-cancel="() => (deleteTarget = null)"
    />
  </div>
</template>
