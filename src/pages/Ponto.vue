<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import Camera from '../components/Camera.vue'
import { loadModels, analyzeFace, getFaceDescriptor } from '../face'
import { punch } from '../api'
import { authUser } from '../auth'
import { formatTimeBR, isFacialMethod } from '../utils/format'
import {
  IconLogin,
  IconLogout,
  IconAlertCircle,
  IconShieldCheck,
  IconScanFace,
  IconUserPlus,
  IconDashboard,
} from '../components/Icons'

const isAdmin = computed(() => Boolean(authUser.email))

const now = ref(new Date())
const camStatus = ref('connecting')
const modelsOk = ref(false)
const modelsError = ref(false)
const faceDetected = ref(false)
const codigo = ref('')
const loading = ref(false)
const activeTipo = ref(null)
const result = ref(null)
const codigoTipo = ref('entrada') // 'entrada' ou 'saida' para seleção manual

const cameraRef = ref(null)
let descriptorVal = null
let landmarksVal = null

const DEBUG =
  typeof window !== 'undefined' &&
  (new URLSearchParams(window.location.search).has('debug') ||
    localStorage.getItem('pontoDebug') === '1')
const debugInfo = ref(null)
const debugCanvasRef = ref(null)

const formatClock = (date) =>
  new Intl.DateTimeFormat('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(date)

const formatLongDate = (date) =>
  new Intl.DateTimeFormat('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date)

const getGreeting = (date) => {
  const hour = date.getHours()
  if (hour < 12) return 'Bom dia'
  if (hour < 18) return 'Boa tarde'
  return 'Boa noite'
}

// Relógio em tempo real para terminal kiosk
let clockId = null
onMounted(() => {
  clockId = setInterval(() => {
    now.value = new Date()
  }, 1000)
})
onBeforeUnmount(() => clearInterval(clockId))

// Pré-carrega os modelos de IA assim que a página abre
onMounted(() => {
  loadModels()
    .then(() => {
      modelsOk.value = true
    })
    .catch(() => {
      modelsError.value = true
      result.value = { ok: false, msg: 'Falha ao carregar módulos de reconhecimento facial.' }
    })
})

// Captura a localização do terminal (best-effort: se negada/indisponível, registra sem GPS)
const getLocalizacao = () =>
  new Promise((resolve) => {
    if (!navigator.geolocation) return resolve(null)
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        resolve({
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
          precisao: Math.round(pos.coords.accuracy),
        }),
      () => resolve(null),
      { enableHighAccuracy: false, timeout: 4000, maximumAge: 60000 }
    )
  })

const doPunch = async (tipo, viaFace) => {
  loading.value = true
  activeTipo.value = tipo
  result.value = null
  try {
    const localizacao = await getLocalizacao()
    const res = await punch({
      tipo,
      codigo: codigo.value.trim() || undefined,
      faceDescriptor: viaFace ? descriptorVal : undefined,
      localizacao,
    })
    const hora = formatTimeBR(res.registro.criadoEm)
    const metodo = isFacialMethod(res.registro.metodo)
      ? 'Biometria facial'
      : 'Código funcional'
    const tipoLabel = tipo === 'entrada' ? 'Entrada' : 'Saída'
    result.value = {
      ok: true,
      title: `${tipoLabel} registrada às ${hora}`,
      msg: `${res.funcionario.nome} • Método: ${metodo}`,
    }
    codigo.value = ''
  } catch (err) {
    result.value = {
      ok: false,
      title: 'Não foi possível registrar o ponto',
      msg: err.message,
    }
  } finally {
    loading.value = false
    activeTipo.value = null
  }
}

const onFrame = async (video, canvas) => {
  if (!modelsOk.value) return
  const { detected, descriptor, landmarks } = await analyzeFace(video, canvas, {
    withDescriptor: true,
  })
  faceDetected.value = detected
  if (descriptor) descriptorVal = descriptor
  landmarksVal = landmarks
}

const handlePunch = (tipo) => {
  result.value = null
  const viaCode = Boolean(codigo.value.trim())

  // Se tem código, bate direto
  if (viaCode) {
    doPunch(tipo, false)
    return
  }

  // Se tem biometria, bate direto
  if (descriptorVal) {
    doPunch(tipo, true)
    return
  }

  result.value = {
    ok: false,
    title: 'Identificação necessária',
    msg: 'Posicione seu rosto em frente à câmera ou informe seu código funcional.',
  }
}

const frameState = computed(() =>
  faceDetected.value
    ? 'detected'
    : camStatus.value === 'error'
      ? 'error'
      : 'idle'
)
</script>

<template>
  <div class="page-shell kiosk-page-shell">
    <div class="kiosk-layout-two">
      <!-- Coluna esquerda: Câmera -->
      <section class="kiosk-camera-section" aria-label="Estação biométrica de câmera">
        <div class="camera-wrapper">
          <Camera
            ref="cameraRef"
            :on-frame="onFrame"
            :on-status-change="(s) => (camStatus = s)"
            overlay
            :interval="200"
            :frame-state="frameState"
            class="kiosk-camera"
            :label="
              faceDetected
                ? 'Rosto enquadrado — selecione Entrada ou Saída'
                : 'Mantenha o rosto centralizado'
            "
          >
            <template #hud-right>
              <span class="hud-badge" :class="faceDetected ? 'ok' : ''">
                <IconScanFace :size="14" />
                {{ !modelsOk ? (modelsError ? 'Erro na IA' : 'Carregando IA…') : faceDetected ? 'Rosto identificado' : 'Aguardando rosto' }}
              </span>
            </template>
          </Camera>
          <div v-if="!faceDetected && camStatus === 'ready'" class="camera-overlay-message">
            <IconAlertCircle :size="32" />
            <span>Profissional não identificado</span>
          </div>
        </div>
        <div class="camera-status-bar">
          <span class="camera-status-text">
            {{ camStatus === 'ready' ? 'Câmera ativa' : camStatus === 'error' ? 'Câmera indisponível' : 'Conectando câmera' }}
          </span>
          <span class="camera-status-pill" :class="{ ready: faceDetected }">
            {{ faceDetected ? 'Rosto detectado' : 'Nenhum rosto detectado no enquadramento.' }}
          </span>
        </div>
      </section>

      <!-- Coluna direita: Ações -->
      <section class="kiosk-actions-section" aria-label="Registro de ponto">
        <header class="kiosk-greeting">
          <p class="greeting-eyebrow">{{ getGreeting(now) }}, que bom ver você</p>
          <div class="kiosk-time" aria-live="off">{{ formatClock(now) }}</div>
          <p class="kiosk-date">{{ formatLongDate(now) }}</p>
          <div class="telemetry-strip">
            <span class="status-pill" :class="camStatus === 'ready' ? 'ok' : camStatus === 'error' ? 'error' : 'warn'">
              <span class="status-dot" :class="{ pulse: camStatus === 'ready' }" aria-hidden="true" />
              {{ camStatus === 'ready' ? 'Câmera ativa' : camStatus === 'error' ? 'Sem câmera' : 'Conectando câmera' }}
            </span>
            <span class="status-pill" :class="modelsOk ? 'info' : modelsError ? 'error' : 'warn'">
              <IconShieldCheck :size="14" />
              {{ modelsOk ? 'IA biométrica ativa' : modelsError ? 'Falha na IA' : 'Carregando IA…' }}
            </span>
          </div>
          <div v-if="isAdmin" class="kiosk-admin-actions">
            <router-link to="/cadastro" class="btn btn-secondary btn-sm"><IconUserPlus :size="14" /> Cadastrar profissional</router-link>
            <router-link to="/admin" class="btn btn-secondary btn-sm"><IconDashboard :size="14" /> Painel admin</router-link>
          </div>
          <div class="kiosk-message-stack">
            <div v-if="loading" class="alert info" role="status" aria-live="assertive">
              <div class="alert-body">
                <span class="alert-icon"><IconScanFace :size="18" /></span>
                <span>Processando… Registrando ponto</span>
              </div>
            </div>
          </div>
        </header>

        <section class="today-records" aria-live="polite">
          <p class="today-records-title">REGISTROS DE HOJE</p>
          <template v-if="result">
            <strong :class="result.ok ? 'record-success' : 'record-error'">{{ result.title }}</strong>
            <p>{{ result.msg }}</p>
          </template>
          <p v-else>Nenhum registro ainda. Escolha uma das opções abaixo.</p>
        </section>

        <div class="kiosk-quick-actions" aria-label="Ações de registro de ponto">
          <button type="button" class="kiosk-btn entrada" :disabled="loading" @click="handlePunch('entrada')">
            <span class="kiosk-btn-icon"><span v-if="loading && activeTipo === 'entrada'" class="spinner-sm" aria-hidden="true"></span><IconLogin v-else :size="19" /></span>
            <span class="kiosk-action-copy"><span class="kiosk-btn-title">{{ loading && activeTipo === 'entrada' ? 'Registrando entrada…' : 'Registrar entrada' }}</span><span class="kiosk-btn-sub">Início do expediente ou retorno</span></span>
          </button>
          <button type="button" class="kiosk-btn saida" :disabled="loading" @click="handlePunch('saida')">
            <span class="kiosk-btn-icon"><span v-if="loading && activeTipo === 'saida'" class="spinner-sm" aria-hidden="true"></span><IconLogout v-else :size="19" /></span>
            <span class="kiosk-action-copy"><span class="kiosk-btn-title">{{ loading && activeTipo === 'saida' ? 'Registrando saída…' : 'Registrar saída' }}</span><span class="kiosk-btn-sub">Intervalo ou fim do turno</span></span>
          </button>
        </div>

        <div class="kiosk-code-card">
          <form class="kiosk-code-form" @submit.prevent="handlePunch(codigoTipo)">
            <label for="kiosk-codigo"><IconShieldCheck :size="15" /> <span>Sem reconhecimento? Use seu código</span></label>
            <div class="code-form">
              <input id="kiosk-codigo" v-model="codigo" name="codigo" class="code-input" placeholder="Código funcional" inputmode="numeric" autocomplete="off" spellcheck="false" />
              <select v-model="codigoTipo" class="code-select">
                <option value="entrada">Entrada</option>
                <option value="saida">Saída</option>
              </select>
              <button type="submit" class="btn btn-dark" :disabled="loading || !codigo.trim()">{{ loading ? 'Validando…' : 'Confirmar' }}</button>
            </div>
          </form>
        </div>

      </section>
    </div>
  </div>
</template>
