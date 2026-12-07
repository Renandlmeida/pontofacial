<script setup>
import { ref, reactive, onMounted } from 'vue'
import Camera from '../components/Camera.vue'
import { loadModels, analyzeFace, getFaceDescriptor } from '../face'
import { createFuncionario } from '../api'
import { DEPARTAMENTOS, JORNADAS, TIPOS_ACESSO, formatarTelefone } from '../utils/cpf'
import {
  IconCamera,
  IconCheckCircle,
  IconAlertCircle,
  IconScanFace,
  IconDashboard,
  IconShieldCheck,
} from '../components/Icons'

const form = reactive({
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
  codigo: '',
})
const faceDescriptor = ref(null)
const faceDetected = ref(false)
const modelsOk = ref(false)
const capturing = ref(false)
const saving = ref(false)
const msg = ref(null)
const cameraRef = ref(null)
const credencial = ref(null)

// Carrega os modelos de IA para desenhar os pontos do rosto em tempo real
onMounted(() => {
  loadModels()
    .then(() => {
      modelsOk.value = true
    })
    .catch(() => {})
})

const onFrame = async (video, canvas) => {
  if (!modelsOk.value) return
  const { detected } = await analyzeFace(video, canvas, { withDescriptor: false })
  faceDetected.value = detected
}

const captureFace = async () => {
  const video = cameraRef.value?.getVideo()
  if (!video) return
  capturing.value = true
  msg.value = null
  try {
    await loadModels()
    const desc = await getFaceDescriptor(video)
    if (desc) {
      faceDescriptor.value = desc
      msg.value = { ok: true, text: 'Biometria facial capturada com sucesso e pronta para vínculo.' }
    } else {
      msg.value = { ok: false, text: 'Nenhum rosto detectado. Centralize o rosto na câmera e tente novamente.' }
    }
  } catch {
    msg.value = { ok: false, text: 'Erro ao carregar módulos de reconhecimento facial.' }
  } finally {
    capturing.value = false
  }
}

const onTelefoneInput = (e) => {
  form.telefone = formatarTelefone(e.target.value)
}

const handleSubmit = async () => {
  if (!form.nome.trim() || !form.cpf.trim()) {
    msg.value = { ok: false, text: 'Preencha os campos obrigatórios: nome completo e CPF.' }
    return
  }
  saving.value = true
  msg.value = null
  try {
    const result = await createFuncionario({
      nome: form.nome.trim(),
      cpf: form.cpf.trim(),
      email: form.email.trim(),
      telefone: form.telefone.trim(),
      cargo: form.cargo.trim(),
      departamento: form.departamento,
      jornada: form.jornada,
      entradaAte: form.entradaAte || undefined,
      tipoAcesso: form.tipoAcesso,
      codigo: form.codigo.trim() || undefined,
      faceDescriptor: faceDescriptor.value,
    })
    credencial.value = result.credencial
    msg.value = {
      ok: true,
      text: `Funcionário ${form.nome.trim()} cadastrado com sucesso!`,
    }
    // Limpa formulário
    Object.keys(form).forEach(key => {
      if (key === 'jornada') form[key] = 'clt_44'
      else if (key === 'tipoAcesso') form[key] = 'ambos'
      else if (key === 'entradaAte') form[key] = ''
      else form[key] = ''
    })
    faceDescriptor.value = null
  } catch (err) {
    msg.value = { ok: false, text: err.message }
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="page-shell">
    <div class="page-header">
      <div>
        <p class="page-eyebrow">Novo colaborador</p>
        <h1 class="page-title">Bem-vindo à equipe.</h1>
        <p class="page-subtitle">
          Dois passos: o rosto (opcional) e os dados. Em poucos minutos a pessoa já está pronta para bater ponto.
        </p>
      </div>
      <div class="page-actions">
        <router-link to="/ponto" class="btn btn-secondary btn-sm">
          <IconScanFace :size="15" />
          Ir para o terminal
        </router-link>
        <router-link to="/admin" class="btn btn-secondary btn-sm">
          <IconDashboard :size="15" />
          Painel admin
        </router-link>
      </div>
    </div>

    <div class="cadastro-grid">
      <!-- Left: Biometric Capture -->
      <section class="panel" aria-label="Captura biométrica">
        <div class="panel-header">
          <div class="panel-title-group">
            <div>
              <h2 class="panel-title">01 · O rosto</h2>
              <p class="panel-subtitle">Olhe diretamente para a câmera em ambiente iluminado.</p>
            </div>
          </div>
          <span class="badge" :class="faceDescriptor ? 'entrada' : 'neutral'">
            {{ faceDescriptor ? 'Capturada' : 'Pendente' }}
          </span>
        </div>

        <div class="panel-body capture-box">
          <Camera
            ref="cameraRef"
            :on-frame="onFrame"
            :interval="200"
            overlay
            :frame-state="faceDescriptor || faceDetected ? 'detected' : 'idle'"
            label="Posicione o rosto dentro dos guias para captura"
          >
            <template #hud-right>
              <span class="hud-badge" :class="{ ok: faceDescriptor }">
                <IconShieldCheck :size="14" />
                {{ faceDescriptor ? 'Biometria capturada' : faceDetected ? 'Rosto detectado' : 'Aguardando rosto' }}
              </span>
            </template>
          </Camera>

          <div class="capture-actions">
            <button
              type="button"
              class="btn btn-lg"
              :class="faceDescriptor ? 'btn-secondary' : 'btn-dark'"
              :disabled="capturing"
              @click="captureFace"
            >
              <template v-if="capturing">
                <span class="spinner-sm" aria-hidden="true"></span>
                Analisando rosto…
              </template>
              <template v-else>
                <IconCamera :size="18" />
                {{ faceDescriptor ? 'Recapturar rosto' : 'Capturar rosto' }}
              </template>
            </button>

            <span class="input-hint">
              {{
                faceDescriptor
                  ? 'Descritor de 128 pontos gerado e pronto para salvar.'
                  : 'Opcional — sem captura, o colaborador usará código funcional.'
              }}
            </span>
          </div>
        </div>
      </section>

      <!-- Right: Employee Details Form -->
      <section class="panel" aria-label="Dados cadastrais do profissional">
        <div class="panel-header">
          <div>
            <h2 class="panel-title">02 · Os dados</h2>
            <p class="panel-subtitle">Informações de identificação e código de acesso.</p>
          </div>
        </div>

        <div class="panel-body">
          <form class="form-grid" novalidate @submit.prevent="handleSubmit">
            <div class="field">
              <label for="emp-nome" class="field-label">
                Nome completo <span class="req">*</span>
              </label>
              <input
                id="emp-nome"
                v-model="form.nome"
                name="nome"
                class="input"
                placeholder="Ex.: Mariana Souza Almeida…"
                autocomplete="off"
                required
              />
            </div>

            <div class="field">
              <label for="emp-cpf" class="field-label">
                CPF <span class="req">*</span>
              </label>
              <input
                id="emp-cpf"
                v-model="form.cpf"
                name="cpf"
                class="input mono"
                placeholder="000.000.000-00"
                inputmode="numeric"
                autocomplete="off"
                required
              />
            </div>

            <div class="field">
              <label for="emp-email" class="field-label">E-mail</label>
              <input
                id="emp-email"
                v-model="form.email"
                name="email"
                type="email"
                class="input"
                placeholder="email@empresa.com"
                autocomplete="off"
              />
            </div>

            <div class="field">
              <label for="emp-telefone" class="field-label">Telefone</label>
              <input
                id="emp-telefone"
                :value="form.telefone"
                name="telefone"
                class="input"
                placeholder="(21) 98812-5125"
                inputmode="tel"
                autocomplete="off"
                @input="onTelefoneInput"
              />
            </div>

            <div class="field">
              <label for="emp-cargo" class="field-label">Cargo / Função</label>
              <input
                id="emp-cargo"
                v-model="form.cargo"
                name="cargo"
                class="input"
                placeholder="Ex.: Analista Administrativo…"
                autocomplete="off"
              />
            </div>

            <div class="field">
              <label for="emp-departamento" class="field-label">Departamento</label>
              <select v-model="form.departamento" class="input">
                <option value="">Selecione…</option>
                <option v-for="d in DEPARTAMENTOS" :key="d" :value="d">{{ d }}</option>
              </select>
            </div>

            <div class="field">
              <label for="emp-admissao" class="field-label">Data de admissão</label>
              <input
                id="emp-admissao"
                v-model="form.dataAdmissao"
                name="dataAdmissao"
                type="date"
                class="input"
              />
            </div>

            <div class="field">
              <label for="emp-jornada" class="field-label">Jornada de trabalho</label>
              <select v-model="form.jornada" class="input">
                <option v-for="j in JORNADAS" :key="j.value" :value="j.value">{{ j.label }}</option>
              </select>
            </div>

            <div class="field">
              <label for="emp-entrada" class="field-label">Horário limite de entrada</label>
              <input
                id="emp-entrada"
                v-model="form.entradaAte"
                name="entradaAte"
                type="time"
                class="input"
              />
              <span class="input-hint">Opcional — vazio usa o padrão da jornada.</span>
            </div>

            <div class="field">
              <label for="emp-tipo-acesso" class="field-label">Tipo de acesso</label>
              <select v-model="form.tipoAcesso" class="input">
                <option v-for="t in TIPOS_ACESSO" :key="t.value" :value="t.value">{{ t.label }}</option>
              </select>
            </div>

            <div class="field">
              <label for="emp-codigo" class="field-label">
                Código de ponto
              </label>
              <input
                id="emp-codigo"
                v-model="form.codigo"
                name="codigo"
                class="input mono"
                placeholder="Ex.: 1042…"
                inputmode="numeric"
                autocomplete="off"
                spellcheck="false"
              />
              <span class="input-hint">Opcional — gerado automaticamente se não informado.</span>
            </div>

            <div class="biometric-summary" :class="{ captured: faceDescriptor }">
              <span>Vínculo biométrico facial</span>
              <strong>{{ faceDescriptor ? 'Biometria vinculada' : 'Não capturada' }}</strong>
            </div>

            <div v-if="credencial" class="alert success" role="status" aria-live="polite">
              <div class="alert-body">
                <span class="alert-icon"><IconCheckCircle :size="18" /></span>
                <div>
                  <strong>Credenciais geradas:</strong><br>
                  CPF: {{ credencial.cpf }}<br>
                  Senha temporária: <strong class="mono">{{ credencial.senhaTemporaria }}</strong>
                </div>
              </div>
            </div>

            <div v-if="msg" class="alert" :class="msg.ok ? 'success' : 'error'" role="status" aria-live="polite">
              <div class="alert-body">
                <span class="alert-icon">
                  <IconCheckCircle v-if="msg.ok" :size="18" />
                  <IconAlertCircle v-else :size="18" />
                </span>
                <span>{{ msg.text }}</span>
              </div>
            </div>

            <button type="submit" class="btn btn-primary btn-lg btn-full" :disabled="saving">
              <template v-if="saving">
                <span class="spinner-sm" aria-hidden="true"></span>
                Salvando cadastro…
              </template>
              <template v-else>Cadastrar funcionário</template>
            </button>
          </form>
        </div>
      </section>
    </div>
  </div>
</template>
