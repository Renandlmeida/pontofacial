<script setup>
import { ref, reactive } from 'vue'
import Camera from '../components/Camera.vue'
import { loadModels, getFaceDescriptor } from '../face'
import { createEmployee } from '../api'
import {
  IconCamera,
  IconCheckCircle,
  IconAlertCircle,
  IconScanFace,
  IconDashboard,
  IconShieldCheck,
} from '../components/Icons'

const form = reactive({ nome: '', cargo: '', codigo: '' })
const faceDescriptor = ref(null)
const capturing = ref(false)
const saving = ref(false)
const msg = ref(null)
const cameraRef = ref(null)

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

const handleSubmit = async () => {
  if (!form.nome.trim() || !form.codigo.trim()) {
    msg.value = { ok: false, text: 'Preencha os campos obrigatórios: nome completo e código de ponto.' }
    return
  }
  saving.value = true
  msg.value = null
  try {
    await createEmployee({
      nome: form.nome.trim(),
      cargo: form.cargo.trim(),
      codigo: form.codigo.trim(),
      faceDescriptor: faceDescriptor.value,
    })
    msg.value = {
      ok: true,
      text: `Profissional ${form.nome.trim()} cadastrado com sucesso!`,
    }
    form.nome = ''
    form.cargo = ''
    form.codigo = ''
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
        <router-link to="/" class="btn btn-secondary btn-sm">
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
            label="Posicione o rosto dentro dos guias para captura"
            :frame-state="faceDescriptor ? 'detected' : 'idle'"
          >
            <template #hud-right>
              <span class="hud-badge" :class="{ ok: faceDescriptor }">
                <IconShieldCheck :size="14" />
                {{ faceDescriptor ? 'Biometria capturada' : 'Aguardando captura' }}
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
              <label for="emp-codigo" class="field-label">
                Código de ponto <span class="req">*</span>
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
                required
              />
              <span class="input-hint">Utilizado como alternativa caso o reconhecimento facial não esteja disponível.</span>
            </div>

            <div class="biometric-summary" :class="{ captured: faceDescriptor }">
              <span>Vínculo biométrico facial</span>
              <strong>{{ faceDescriptor ? 'Biometria vinculada' : 'Não capturada' }}</strong>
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
              <template v-else>Cadastrar profissional</template>
            </button>
          </form>
        </div>
      </section>
    </div>
  </div>
</template>
