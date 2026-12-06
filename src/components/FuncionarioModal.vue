<script setup>
import { ref, reactive, watch, computed } from 'vue'
import {
  formatarCPF,
  formatarTelefone,
  cpfValido,
  JORNADAS,
  TIPOS_ACESSO,
  DEPARTAMENTOS,
} from '../utils/cpf'

const props = defineProps({
  open: Boolean,
  // null = cadastro; objeto = edição ou visualização
  funcionario: { type: Object, default: null },
  mode: { type: String, default: 'create' }, // 'create' | 'edit' | 'view'
  apiError: { type: String, default: '' },
  submitting: Boolean,
})

const emit = defineEmits(['save', 'cancel', 'reset-senha', 'edit'])

const todayStr = new Date().toISOString().slice(0, 10)

const emptyForm = () => ({
  nome: '',
  cpf: '',
  email: '',
  telefone: '',
  cargo: '',
  departamento: '',
  dataAdmissao: '',
  jornada: 'clt_44',
  entradaAte: '',
  tipoAcesso: 'ambos',
  ativo: true,
})

const form = reactive(emptyForm())
const errors = reactive({})
const saving = computed(() => props.submitting)
const localError = ref(null)

watch(
  () => props.apiError,
  (e) => {
    localError.value = e || null
  },
  { immediate: true }
)

const isView = computed(() => props.mode === 'view')
const title = computed(() =>
  props.mode === 'create' ? 'Novo funcionário' : props.mode === 'edit' ? 'Editar funcionário' : 'Detalhes do funcionário'
)

watch(
  () => props.open,
  (open) => {
    if (!open) return
    localError.value = null
    Object.keys(errors).forEach((k) => delete errors[k])
    if (props.funcionario) {
      Object.assign(form, {
        nome: props.funcionario.nome || '',
        cpf: formatarCPF(props.funcionario.cpf || ''),
        email: props.funcionario.email || '',
        telefone: props.funcionario.telefone || '',
        cargo: props.funcionario.cargo || '',
        departamento: props.funcionario.departamento || '',
        dataAdmissao: props.funcionario.dataAdmissao || '',
        jornada: props.funcionario.jornada || 'clt_44',
        entradaAte: props.funcionario.entradaAte || '',
        tipoAcesso: props.funcionario.tipoAcesso || 'ambos',
        ativo: props.funcionario.ativo !== false,
      })
    } else {
      Object.assign(form, emptyForm())
    }
  },
  { immediate: true }
)

const onCpfInput = (e) => {
  form.cpf = formatarCPF(e.target.value)
}

const onTelefoneInput = (e) => {
  form.telefone = formatarTelefone(e.target.value)
}

const validate = () => {
  Object.keys(errors).forEach((k) => delete errors[k])
  let ok = true
  if (!form.nome.trim()) {
    errors.nome = 'Nome completo é obrigatório.'
    ok = false
  }
  if (!form.cpf.trim()) {
    errors.cpf = 'CPF é obrigatório.'
    ok = false
  } else if (!cpfValido(form.cpf)) {
    errors.cpf = 'CPF inválido. Verifique os dígitos.'
    ok = false
  }
  if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
    errors.email = 'E-mail inválido.'
    ok = false
  }
  return ok
}

const handleSave = () => {
  if (isView.value || !validate()) return
  localError.value = null
  emit('save', { ...form })
}

const jornadaLabel = computed(() => JORNADAS.find((j) => j.value === form.jornada)?.label || form.jornada)
const acessoLabel = computed(() => TIPOS_ACESSO.find((t) => t.value === form.tipoAcesso)?.label || form.tipoAcesso)

const viewFields = computed(() => [
  { label: 'Nome completo', value: form.nome },
  { label: 'CPF', value: form.cpf },
  { label: 'E-mail', value: form.email || '—' },
  { label: 'Telefone', value: form.telefone || '—' },
  { label: 'Cargo', value: form.cargo || '—' },
  { label: 'Departamento', value: form.departamento || '—' },
  { label: 'Data de admissão', value: form.dataAdmissao || '—' },
  { label: 'Jornada', value: jornadaLabel.value },
  { label: 'Entrada até', value: form.entradaAte || 'Padrão da jornada' },
  { label: 'Tipo de acesso', value: acessoLabel.value },
  { label: 'Status', value: form.ativo ? 'Ativo' : 'Inativo' },
])
</script>

<template>
  <div v-if="open" class="modal-backdrop" role="dialog" aria-modal="true" @click.self="!saving && emit('cancel')">
    <div class="modal-card modal-card-form">
      <div class="modal-header">
        <div>
          <h3 class="modal-title">{{ title }}</h3>
          <p class="modal-desc">
            {{ isView ? 'Dados cadastrais e de acesso do funcionário.' : 'Preencha os dados do colaborador. CPF e senha temporária serão usados no terminal de ponto.' }}
          </p>
        </div>
        <button type="button" class="modal-close" aria-label="Fechar" @click="emit('cancel')">×</button>
      </div>

      <div v-if="localError" class="alert error" role="alert">
        <div class="alert-body">
          <span>{{ localError }}</span>
        </div>
      </div>

      <!-- Visualização -->
      <dl v-if="isView" class="view-grid">
        <div v-for="f in viewFields" :key="f.label" class="view-item">
          <dt>{{ f.label }}</dt>
          <dd>{{ f.value }}</dd>
        </div>
      </dl>

      <!-- Formulário -->
      <form v-else class="form-grid" novalidate @submit.prevent="handleSave">
        <div class="field">
          <label class="field-label" for="f-nome">Nome completo <span class="req">*</span></label>
          <input id="f-nome" v-model="form.nome" class="input" placeholder="Ex.: Mariana Souza Almeida" autocomplete="off" />
          <span v-if="errors.nome" class="field-error">{{ errors.nome }}</span>
        </div>

        <div class="field">
          <label class="field-label" for="f-cpf">CPF <span class="req">*</span></label>
          <input id="f-cpf" :value="form.cpf" class="input mono" placeholder="000.000.000-00" inputmode="numeric" autocomplete="off" @input="onCpfInput" />
          <span v-if="errors.cpf" class="field-error">{{ errors.cpf }}</span>
        </div>

        <div class="field">
          <label class="field-label" for="f-email">E-mail</label>
          <input id="f-email" v-model="form.email" type="email" class="input" placeholder="nome@empresa.com" autocomplete="off" />
          <span v-if="errors.email" class="field-error">{{ errors.email }}</span>
        </div>

        <div class="field">
          <label class="field-label" for="f-telefone">Telefone</label>
          <input id="f-telefone" :value="form.telefone" class="input mono" placeholder="(21) 98812-5125" inputmode="tel" autocomplete="off" @input="onTelefoneInput" />
        </div>

        <div class="field">
          <label class="field-label" for="f-cargo">Cargo</label>
          <input id="f-cargo" v-model="form.cargo" class="input" placeholder="Ex.: Analista de Sistemas" autocomplete="off" />
        </div>

        <div class="field">
          <label class="field-label" for="f-departamento">Departamento</label>
          <input id="f-departamento" v-model="form.departamento" class="input" list="departamentos-list" placeholder="Ex.: Tecnologia" autocomplete="off" />
          <datalist id="departamentos-list">
            <option v-for="d in DEPARTAMENTOS" :key="d" :value="d" />
          </datalist>
        </div>

        <div class="field">
          <label class="field-label" for="f-admissao">Data de admissão</label>
          <input id="f-admissao" v-model="form.dataAdmissao" type="date" class="input" :max="todayStr" />
        </div>

        <div class="field">
          <label class="field-label" for="f-jornada">Jornada de trabalho</label>
          <select id="f-jornada" v-model="form.jornada" class="input">
            <option v-for="j in JORNADAS" :key="j.value" :value="j.value">{{ j.label }}</option>
          </select>
        </div>

        <div class="field">
          <label class="field-label" for="f-entrada">Horário limite de entrada</label>
          <input id="f-entrada" v-model="form.entradaAte" type="time" class="input" />
          <span class="input-hint">Vazio usa o padrão da jornada. Entradas após esse horário contam como atraso.</span>
        </div>

        <div class="field">
          <label class="field-label" for="f-acesso">Tipo de acesso</label>
          <select id="f-acesso" v-model="form.tipoAcesso" class="input">
            <option v-for="t in TIPOS_ACESSO" :key="t.value" :value="t.value">{{ t.label }}</option>
          </select>
        </div>

        <div v-if="props.mode !== 'create'" class="field field-check">
          <label class="check-label">
            <input v-model="form.ativo" type="checkbox" class="check-input" />
            Funcionário ativo
          </label>
        </div>
      </form>

      <div class="modal-actions">
        <template v-if="isView">
          <button type="button" class="btn btn-secondary" @click="emit('cancel')">Fechar</button>
          <button type="button" class="btn btn-dark" @click="emit('reset-senha')">Redefinir senha</button>
          <button type="button" class="btn btn-primary" @click="emit('edit', props.funcionario)">Editar</button>
        </template>
        <template v-else>
          <button type="button" class="btn btn-secondary" :disabled="saving" @click="emit('cancel')">Cancelar</button>
          <button type="button" class="btn btn-primary" :disabled="saving" @click="handleSave">
            <span v-if="saving" class="spinner-sm" aria-hidden="true"></span>
            {{ props.mode === 'create' ? 'Cadastrar funcionário' : 'Salvar alterações' }}
          </button>
        </template>
      </div>
    </div>
  </div>
</template>
