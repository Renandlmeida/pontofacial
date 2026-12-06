<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import {
  listFuncionarios,
  createFuncionario,
  updateFuncionario,
  deleteFuncionario,
  setFuncionarioAtivo,
  resetFuncionarioSenha,
  USE_MOCK,
} from '../api'
import { JORNADAS, TIPOS_ACESSO, formatarCPF } from '../utils/cpf'
import { getInitials, formatDateBR } from '../utils/format'
import FuncionarioModal from '../components/FuncionarioModal.vue'
import CredenciaisModal from '../components/CredenciaisModal.vue'
import ConfirmModal from '../components/ConfirmModal.vue'
import {
  IconUserPlus,
  IconRefresh,
  IconSearch,
  IconTrash,
  IconAlertCircle,
  IconCheckCircle,
  IconUsers,
  IconEye,
} from '../components/Icons'

const funcionarios = ref([])
const departamentos = ref([])
const loading = ref(true)
const error = ref(null)
const feedback = ref(null)

const filters = ref({ busca: '', departamento: '', status: '' })

const modal = ref({ open: false, mode: 'create', funcionario: null, apiError: '' })
const deleteTarget = ref(null)
const deleting = ref(false)

const askDelete = (f) => {
  deleteTarget.value = f
}
const cancelDelete = () => {
  deleteTarget.value = null
}
const credentials = ref({ open: false, nome: '', credencial: null })
const formSaving = ref(false)

const jornadaLabel = (v) => JORNADAS.find((j) => j.value === v)?.label || v || '—'
const acessoLabel = (v) => TIPOS_ACESSO.find((t) => t.value === v)?.label || v || '—'

const fetchFuncionarios = async () => {
  const list = await listFuncionarios({
    busca: filters.value.busca,
    departamento: filters.value.departamento,
    status: filters.value.status,
  })
  funcionarios.value = list
  const deps = new Set(list.map((f) => f.departamento).filter(Boolean))
  departamentos.value = [...deps].sort((a, b) => a.localeCompare(b, 'pt-BR'))
}

onMounted(async () => {
  try {
    await fetchFuncionarios()
    error.value = null
  } catch (err) {
    error.value = err.message
  } finally {
    loading.value = false
  }
})

let searchTimer = null
watch(
  () => filters.value.busca,
  () => {
    clearTimeout(searchTimer)
    searchTimer = setTimeout(() => fetchFuncionarios().catch((e) => (error.value = e.message)), 300)
  }
)
watch([() => filters.value.departamento, () => filters.value.status], () => {
  fetchFuncionarios().catch((e) => (error.value = e.message))
})

const openCreate = () => {
  modal.value = { open: true, mode: 'create', funcionario: null, apiError: '' }
}
const openEdit = (f) => {
  modal.value = { open: true, mode: 'edit', funcionario: f, apiError: '' }
}
const openView = (f) => {
  modal.value = { open: true, mode: 'view', funcionario: f, apiError: '' }
}
const closeModal = () => {
  modal.value.open = false
}

const handleSave = async (payload) => {
  modal.value.apiError = ''
  formSaving.value = true
  try {
    if (modal.value.mode === 'create') {
      const { funcionario, credencial } = await createFuncionario(payload)
      modal.value.open = false
      credentials.value = { open: true, nome: funcionario.nome, credencial }
      feedback.value = `Funcionário ${funcionario.nome} cadastrado com sucesso.`
    } else {
      await updateFuncionario(modal.value.funcionario.id, payload)
      modal.value.open = false
      feedback.value = 'Alterações salvas com sucesso.'
    }
    await fetchFuncionarios()
  } catch (err) {
    modal.value.apiError = err.message
  } finally {
    formSaving.value = false
  }
}

const handleToggleAtivo = async (f) => {
  error.value = null
  try {
    await setFuncionarioAtivo(f.id, !f.ativo)
    feedback.value = f.ativo
      ? `${f.nome} desativado com sucesso.`
      : `${f.nome} reativado com sucesso.`
    await fetchFuncionarios()
  } catch (err) {
    error.value = err.message
  }
}

const handleResetSenha = async (f) => {
  try {
    const { credencial } = await resetFuncionarioSenha(f.id)
    modal.value.open = false
    credentials.value = { open: true, nome: f.nome, credencial }
  } catch (err) {
    error.value = err.message
  }
}

const confirmDelete = async () => {
  if (!deleteTarget.value) return
  deleting.value = true
  try {
    await deleteFuncionario(deleteTarget.value.id)
    feedback.value = `Funcionário ${deleteTarget.value.nome} excluído.`
    deleteTarget.value = null
    await fetchFuncionarios()
  } catch (err) {
    error.value = err.message
  } finally {
    deleting.value = false
  }
}

const activeCount = computed(() => funcionarios.value.filter((f) => f.ativo).length)
</script>

<template>
  <div class="page-shell">
    <div class="page-header">
      <div>
        <p class="page-eyebrow">{{ activeCount }} pessoas</p>
        <h1 class="page-title">A equipe.</h1>
        <p class="page-subtitle">
          Quem faz a empresa acontecer, todos os dias.
        </p>
      </div>
      <div class="page-actions">
        <button type="button" class="btn btn-secondary" :disabled="loading" @click="fetchFuncionarios">
          <IconRefresh :size="16" />
          Atualizar
        </button>
        <button type="button" class="btn btn-primary" @click="openCreate">
          <IconUserPlus :size="16" />
          Novo funcionário
        </button>
      </div>
    </div>

    <div v-if="error" class="alert error" role="alert">
      <div class="alert-body">
        <span class="alert-icon"><IconAlertCircle :size="18" /></span>
        <span>{{ error }}</span>
      </div>
    </div>

    <div v-if="feedback" class="alert success" role="status" aria-live="polite">
      <div class="alert-body">
        <span class="alert-icon"><IconCheckCircle :size="18" /></span>
        <span>{{ feedback }}</span>
      </div>
      <button type="button" class="btn btn-secondary btn-sm" @click="feedback = null">Fechar</button>
    </div>

    <!-- Filtros -->
    <section class="panel" aria-label="Filtros de funcionários">
      <div class="toolbar">
        <div class="filter-group">
          <div class="search-wrap" style="min-width: 240px;">
            <span class="search-icon"><IconSearch :size="15" /></span>
            <input
              v-model="filters.busca"
              type="search"
              class="search-input"
              placeholder="Buscar por nome, CPF, e-mail…"
              aria-label="Buscar funcionários"
            />
          </div>
          <label class="filter-field">
            <span>Departamento</span>
            <select v-model="filters.departamento" class="filter-input">
              <option value="">Todos</option>
              <option v-for="d in departamentos" :key="d" :value="d">{{ d }}</option>
            </select>
          </label>
          <label class="filter-field">
            <span>Status</span>
            <select v-model="filters.status" class="filter-input">
              <option value="">Todos</option>
              <option value="ativo">Ativos</option>
              <option value="inativo">Inativos</option>
            </select>
          </label>
        </div>
        <span class="count-pill">{{ funcionarios.length }}{{ activeCount ? ` · ${activeCount} ativos` : '' }}</span>
      </div>
    </section>

    <!-- Tabela -->
    <section class="panel" aria-label="Lista de funcionários">
      <div v-if="loading" class="empty-state">
        <div class="empty-icon"><IconUsers :size="20" /></div>
        <p class="empty-title">Carregando funcionários…</p>
      </div>

      <div v-else-if="funcionarios.length === 0" class="empty-state">
        <div class="empty-icon"><IconUsers :size="20" /></div>
        <p class="empty-title">Nenhum funcionário encontrado</p>
        <p class="empty-desc">Ajuste os filtros ou cadastre um novo colaborador.</p>
        <div class="page-actions">
          <button type="button" class="btn btn-primary btn-sm" @click="openCreate">
            <IconUserPlus :size="15" /> Cadastrar funcionário
          </button>
        </div>
      </div>

      <div v-else class="employee-roster">
        <article v-for="f in funcionarios" :key="f.id" class="employee-card">
          <div class="employee-card-heading">
            <div class="employee-identity">
              <span class="avatar" aria-hidden="true">{{ getInitials(f.nome) }}</span>
              <div class="employee-name-block">
                <h2 class="employee-name">{{ f.nome }}</h2>
                <p class="employee-role">{{ f.cargo || 'Colaborador' }}<span v-if="f.departamento"> · {{ f.departamento }}</span></p>
              </div>
            </div>
            <span class="badge" :class="f.ativo ? 'entrada' : 'neutral'">{{ f.ativo ? 'Ativo' : 'Inativo' }}</span>
          </div>

          <div class="employee-card-details">
            <div><span>CPF</span><strong class="mono">{{ formatarCPF(f.cpf) }}</strong></div>
            <div><span>Jornada</span><strong>{{ jornadaLabel(f.jornada) }}</strong></div>
            <div><span>Acesso</span><strong>{{ acessoLabel(f.tipoAcesso) }}</strong></div>
            <div><span>Admissão</span><strong>{{ f.dataAdmissao ? formatDateBR(f.dataAdmissao) : '—' }}</strong></div>
          </div>

          <div v-if="f.email" class="employee-card-email">{{ f.email }}</div>

          <div class="employee-card-actions">
            <button type="button" class="btn btn-secondary btn-sm" @click="openView(f)" :aria-label="`Visualizar ${f.nome}`" title="Visualizar"><IconEye :size="14" /><span>Ver perfil</span></button>
            <button type="button" class="btn btn-secondary btn-sm" @click="openEdit(f)" :aria-label="`Editar ${f.nome}`" title="Editar"><svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" /></svg><span>Editar</span></button>
            <button type="button" class="btn btn-secondary btn-sm" @click="handleToggleAtivo(f)" :aria-label="f.ativo ? `Desativar ${f.nome}` : `Reativar ${f.nome}`" :title="f.ativo ? 'Desativar' : 'Reativar'"><svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v10" /><path d="M18.36 6.64a9 9 0 1 1-12.73 0" /></svg><span>{{ f.ativo ? 'Afastar' : 'Reativar' }}</span></button>
            <button type="button" class="btn btn-danger-outline btn-sm" @click="askDelete(f)" :aria-label="`Excluir ${f.nome}`" title="Excluir"><IconTrash :size="14" /><span>Excluir</span></button>
          </div>
        </article>
      </div>
    </section>

    <FuncionarioModal
      :open="modal.open"
      :funcionario="modal.funcionario"
      :mode="modal.mode"
      :api-error="modal.apiError"
      :submitting="formSaving"
      @save="handleSave"
      @cancel="closeModal"
      @edit="(f) => { modal.mode = 'edit' }"
      @reset-senha="handleResetSenha(modal.funcionario)"
    />

    <CredenciaisModal
      :open="credentials.open"
      :nome="credentials.nome"
      :credencial="credentials.credencial"
      @close="credentials.open = false"
    />

    <ConfirmModal
      :open="Boolean(deleteTarget)"
      title="Excluir funcionário"
      :description="deleteTarget ? `Excluir ${deleteTarget.nome} (CPF ${formatarCPF(deleteTarget.cpf)})? O histórico de ponto é mantido, mas o acesso será revogado.` : ''"
      confirm-label="Excluir funcionário"
      :loading="deleting"
      :on-confirm="confirmDelete"
      :on-cancel="cancelDelete"
    />
  </div>
</template>
