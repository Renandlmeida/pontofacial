<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import Camera from '../components/Camera.vue'
import { loadModels, analyzeFace } from '../face'
import { punch } from '../api'
import { authUser, funcLoggedIn, logout, logoutFuncionario } from '../auth'
import { formatTimeBR, isFacialMethod } from '../utils/format'
import {
  IconLogin,
  IconLogout,
  IconAlertCircle,
  IconShieldCheck,
  IconScanFace,
  IconUserPlus,
  IconDashboard,
  IconClock,
} from '../components/Icons'

const router = useRouter()
const isAdmin = computed(() => Boolean(authUser.email))
const isFunc = computed(() => funcLoggedIn())

const handleLogout = () => {
  if (authUser.email) logout()
  else logoutFuncionario()
  router.push('/')
}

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
  <div class="page-shell kiosk-page-shell terminal-showcase">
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
            <IconAlertCircle :size="18" />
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
          <div class="kiosk-admin-actions">
            <template v-if="isAdmin">
              <router-link to="/cadastro" class="btn btn-secondary btn-sm"><IconUserPlus :size="14" /> Cadastrar profissional</router-link>
              <router-link to="/admin" class="btn btn-secondary btn-sm"><IconDashboard :size="14" /> Painel admin</router-link>
            </template>
            <router-link v-else-if="isFunc" to="/meus-registros" class="btn btn-secondary btn-sm"><IconClock :size="14" /> Meus registros</router-link>
            <button type="button" class="btn btn-secondary btn-sm" @click="handleLogout"><IconLogin :size="14" /> Ir para login</button>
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

<style scoped>
:global(.bare-screen:has(.terminal-showcase) .auth-theme-toggle) {
  color: #141212;
  background: rgba(255, 255, 255, 0.9);
  border-color: rgba(20, 18, 18, 0.14);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
}

:global(.bare-screen:has(.terminal-showcase) .auth-theme-toggle:hover) {
  background: #ffffff;
  border-color: rgba(20, 18, 18, 0.25);
}

:global(:root[data-theme='dark'] .bare-screen:has(.terminal-showcase) .auth-theme-toggle) {
  color: rgba(255, 255, 255, 0.88);
  background: rgba(18, 16, 16, 0.65);
  border-color: rgba(255, 255, 255, 0.18);
}

:global(:root[data-theme='dark'] .bare-screen:has(.terminal-showcase) .auth-theme-toggle:hover) {
  color: #ffffff;
  background: rgba(28, 25, 25, 0.88);
  border-color: rgba(255, 255, 255, 0.3);
}

.terminal-showcase {
  --term-bg: #f4f5fa;
  --term-bg-grad:
    radial-gradient(circle at 82% 18%, rgba(240, 100, 42, 0.10), transparent 46%),
    radial-gradient(circle at 14% 82%, rgba(66, 71, 105, 0.08), transparent 46%);
  --term-card-bg: rgba(255, 255, 255, 0.92);
  --term-card-border: rgba(20, 18, 18, 0.10);
  --term-surface: rgba(20, 18, 18, 0.04);
  --term-surface-hover: rgba(20, 18, 18, 0.08);
  --term-border: rgba(20, 18, 18, 0.10);
  --term-text: #141212;
  --term-muted: rgba(20, 18, 18, 0.58);
  --term-subtle: rgba(20, 18, 18, 0.44);
  --term-shadow: 0 18px 46px rgba(17, 31, 46, 0.09);
  --term-entrada-bg: #141212;
  --term-entrada-hover: #272424;
  --term-entrada-text: #ffffff;
  --term-entrada-sub: rgba(255, 255, 255, 0.72);
  --term-entrada-icon-bg: rgba(240, 100, 42, 0.22);
  --term-entrada-icon: #fb923c;
  --term-saida-bg: rgba(240, 100, 42, 0.10);
  --term-saida-hover: rgba(240, 100, 42, 0.16);
  --term-saida-border: rgba(240, 100, 42, 0.35);
  --term-saida-text: #9a3412;
  --term-saida-sub: rgba(154, 52, 18, 0.75);
  --term-saida-icon-bg: rgba(240, 100, 42, 0.16);
  --term-saida-icon: #ea580c;
  --term-btn-dark-bg: #141212;
  --term-btn-dark-hover: #272424;
  --term-btn-dark-text: #ffffff;
  --term-select-bg: #ffffff;
  --term-ok-text: #15803d;
  --term-err-text: #b91c1c;

  position: relative;
  min-height: 100vh;
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 28px 24px;
  background-color: var(--term-bg);
  background-image: var(--term-bg-grad);
  font-family: var(--font-sans);
  overflow-x: hidden;
  transition: background-color 0.2s ease;
}

:global(:root[data-theme='dark']) .terminal-showcase {
  --term-bg: #100e0f;
  --term-bg-grad:
    radial-gradient(circle at 82% 18%, rgba(240, 100, 42, 0.14), transparent 46%),
    radial-gradient(circle at 14% 82%, rgba(66, 71, 105, 0.18), transparent 46%);
  --term-card-bg: rgba(20, 18, 18, 0.90);
  --term-card-border: rgba(255, 255, 255, 0.14);
  --term-surface: rgba(255, 255, 255, 0.045);
  --term-surface-hover: rgba(255, 255, 255, 0.09);
  --term-border: rgba(255, 255, 255, 0.10);
  --term-text: #ffffff;
  --term-muted: rgba(255, 255, 255, 0.58);
  --term-subtle: rgba(255, 255, 255, 0.42);
  --term-shadow: 0 20px 50px rgba(0, 0, 0, 0.45);
  --term-entrada-bg: #ffffff;
  --term-entrada-hover: #f3f4f6;
  --term-entrada-text: #141212;
  --term-entrada-sub: rgba(20, 18, 18, 0.64);
  --term-entrada-icon-bg: rgba(240, 100, 42, 0.12);
  --term-entrada-icon: #f0642a;
  --term-saida-bg: rgba(240, 100, 42, 0.16);
  --term-saida-hover: rgba(240, 100, 42, 0.24);
  --term-saida-border: rgba(240, 100, 42, 0.42);
  --term-saida-text: #ffffff;
  --term-saida-sub: rgba(255, 255, 255, 0.68);
  --term-saida-icon-bg: rgba(240, 100, 42, 0.24);
  --term-saida-icon: #fdba74;
  --term-btn-dark-bg: #ffffff;
  --term-btn-dark-hover: #f3f4f6;
  --term-btn-dark-text: #141212;
  --term-select-bg: #1a1818;
  --term-ok-text: #6ee7b7;
  --term-err-text: #fca5a5;
}

.terminal-showcase .kiosk-layout-two {
  width: 100%;
  max-width: 1180px;
  gap: 20px;
  align-items: stretch;
  overflow: visible;
}

.terminal-showcase .kiosk-camera-section {
  background: var(--term-card-bg);
  backdrop-filter: blur(18px);
  -webkit-backdrop-filter: blur(18px);
  border: 1px solid var(--term-card-border);
  border-radius: 20px;
  padding: 16px;
  gap: 12px;
  box-shadow: var(--term-shadow);
  transition: background-color 0.2s ease, border-color 0.2s ease;
}

.terminal-showcase .camera-wrapper {
  min-height: 400px;
  border-radius: 14px;
  border: 1px solid var(--term-border);
  background: #0c0b0c;
}

.terminal-showcase .camera-overlay-message {
  top: auto;
  bottom: 52px;
  left: 50%;
  transform: translateX(-50%);
  flex-direction: row;
  gap: 8px;
  padding: 8px 16px;
  border-radius: 999px;
  background: rgba(20, 18, 18, 0.82);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(240, 100, 42, 0.42);
  color: #fdba74;
  font-size: 13px;
  font-weight: 500;
  white-space: nowrap;
  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.45);
}

.terminal-showcase .camera-status-bar {
  background: var(--term-surface);
  border: 1px solid var(--term-border);
  border-radius: 12px;
  padding: 10px 14px;
  color: var(--term-text);
  font-size: 13px;
}

.terminal-showcase .camera-status-pill {
  background: var(--term-surface);
  border: 1px solid var(--term-border);
  color: var(--term-muted);
  font-size: 11.5px;
  padding: 4px 10px;
}

.terminal-showcase .camera-status-pill.ready {
  background: rgba(79, 191, 139, 0.16);
  border-color: rgba(79, 191, 139, 0.42);
  color: var(--term-ok-text);
}

.terminal-showcase .kiosk-actions-section {
  background: var(--term-card-bg);
  backdrop-filter: blur(18px);
  -webkit-backdrop-filter: blur(18px);
  border: 1px solid var(--term-card-border);
  border-radius: 20px;
  padding: 24px;
  gap: 16px;
  color: var(--term-text);
  box-shadow: var(--term-shadow);
  overflow: visible;
  transition: background-color 0.2s ease, border-color 0.2s ease, color 0.2s ease;
}

.terminal-showcase .kiosk-greeting {
  gap: 6px;
}

.terminal-showcase .greeting-eyebrow {
  margin: 0;
  font-family: var(--font-sans);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: #f0642a;
}

.terminal-showcase .kiosk-time {
  font-family: var(--font-sans);
  font-size: clamp(38px, 3.8vw, 52px);
  font-weight: 600;
  line-height: 1.02;
  letter-spacing: -0.03em;
  color: var(--term-text);
  font-variant-numeric: tabular-nums;
}

.terminal-showcase .kiosk-date {
  margin: 2px 0 6px;
  font-size: 13px;
  color: var(--term-muted);
}

.terminal-showcase .status-pill {
  background: var(--term-surface);
  border-color: var(--term-border);
  color: var(--term-text);
  font-size: 11.5px;
  padding: 5px 10px;
}

.terminal-showcase .status-pill.ok {
  background: rgba(47, 158, 107, 0.12);
  border-color: rgba(47, 158, 107, 0.35);
  color: var(--term-ok-text);
}

.terminal-showcase .status-pill.info {
  background: rgba(240, 100, 42, 0.12);
  border-color: rgba(240, 100, 42, 0.35);
  color: #f0642a;
}

.terminal-showcase .status-pill.warn {
  background: rgba(245, 158, 11, 0.14);
  border-color: rgba(245, 158, 11, 0.35);
  color: #d97706;
}

.terminal-showcase .status-pill.error {
  background: rgba(224, 104, 94, 0.14);
  border-color: rgba(224, 104, 94, 0.35);
  color: var(--term-err-text);
}

.terminal-showcase .kiosk-admin-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 6px;
}

.terminal-showcase .kiosk-admin-actions .btn-secondary {
  background: var(--term-surface);
  border: 1px solid var(--term-border);
  color: var(--term-text);
  min-height: 34px;
  font-size: 12px;
}

.terminal-showcase .kiosk-admin-actions .btn-secondary:hover {
  background: var(--term-surface-hover);
  border-color: rgba(240, 100, 42, 0.4);
}

.terminal-showcase .today-records {
  background: var(--term-surface);
  border: 1px solid var(--term-border);
  border-radius: 12px;
  padding: 14px 16px;
}

.terminal-showcase .today-records-title {
  margin: 0 0 4px;
  font-family: var(--font-mono);
  font-size: 10px;
  letter-spacing: 0.14em;
  color: var(--term-subtle);
}

.terminal-showcase .today-records p {
  margin: 4px 0 0;
  font-size: 12.5px;
  color: var(--term-muted);
}

.terminal-showcase .today-records .record-success {
  color: var(--term-ok-text);
  font-size: 14px;
}

.terminal-showcase .today-records .record-error {
  color: var(--term-err-text);
  font-size: 14px;
}

.terminal-showcase .kiosk-quick-actions {
  margin-top: 0;
  gap: 10px;
}

.terminal-showcase .kiosk-btn {
  padding: 14px;
  border-radius: 12px;
  border: 1px solid transparent;
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.14);
  transition: transform 0.15s ease, box-shadow 0.15s ease, background-color 0.15s ease;
}

.terminal-showcase .kiosk-btn.entrada {
  background: var(--term-entrada-bg);
  color: var(--term-entrada-text);
}

.terminal-showcase .kiosk-btn.entrada:hover:not(:disabled) {
  background: var(--term-entrada-hover);
  transform: translateY(-1px);
  box-shadow: 0 10px 24px rgba(0, 0, 0, 0.22);
}

.terminal-showcase .kiosk-btn.entrada .kiosk-btn-icon {
  background: var(--term-entrada-icon-bg);
  color: var(--term-entrada-icon);
}

.terminal-showcase .kiosk-btn.entrada .kiosk-btn-sub {
  color: var(--term-entrada-sub);
}

.terminal-showcase .kiosk-btn.saida {
  background: var(--term-saida-bg);
  border-color: var(--term-saida-border);
  color: var(--term-saida-text);
}

.terminal-showcase .kiosk-btn.saida:hover:not(:disabled) {
  background: var(--term-saida-hover);
  border-color: rgba(240, 100, 42, 0.65);
  transform: translateY(-1px);
}

.terminal-showcase .kiosk-btn.saida .kiosk-btn-icon {
  background: var(--term-saida-icon-bg);
  color: var(--term-saida-icon);
}

.terminal-showcase .kiosk-btn.saida .kiosk-btn-sub {
  color: var(--term-saida-sub);
}

.terminal-showcase .kiosk-code-card {
  background: var(--term-surface);
  border: 1px solid var(--term-border);
  border-radius: 14px;
  padding: 14px 16px;
}

.terminal-showcase .kiosk-code-form label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  font-weight: 500;
  color: var(--term-muted);
  margin-bottom: 10px;
}

.terminal-showcase .code-form {
  display: grid;
  grid-template-columns: 1fr auto auto;
  gap: 8px;
}

.terminal-showcase .code-input,
.terminal-showcase .code-select {
  height: 40px;
  border-radius: 8px;
  border: 1px solid var(--term-border);
  background: var(--term-surface);
  color: var(--term-text);
  font-size: 13px;
  padding: 0 12px;
}

.terminal-showcase .code-select option {
  background: var(--term-select-bg);
  color: var(--term-text);
}

.terminal-showcase .code-input::placeholder {
  color: var(--term-subtle);
}

.terminal-showcase .code-input:focus,
.terminal-showcase .code-select:focus {
  outline: none;
  border-color: rgba(240, 100, 42, 0.65);
  box-shadow: 0 0 0 3px rgba(240, 100, 42, 0.16);
}

.terminal-showcase .kiosk-code-form .btn-dark {
  min-height: 40px;
  border-radius: 8px;
  background: var(--term-btn-dark-bg);
  color: var(--term-btn-dark-text);
  font-size: 12.5px;
  font-weight: 600;
  border: none;
  padding: 0 14px;
}

.terminal-showcase .kiosk-code-form .btn-dark:hover:not(:disabled) {
  background: var(--term-btn-dark-hover);
}

.terminal-showcase .kiosk-code-form .btn-dark:disabled {
  opacity: 0.45;
}

@media (max-width: 1024px) {
  .terminal-showcase .kiosk-layout-two {
    grid-template-columns: 1fr;
  }

  .terminal-showcase .camera-wrapper {
    min-height: 320px;
  }
}

@media (max-width: 600px) {
  .terminal-showcase {
    padding: 16px 12px;
  }

  .terminal-showcase .kiosk-quick-actions {
    grid-template-columns: 1fr;
  }

  .terminal-showcase .code-form {
    grid-template-columns: 1fr;
  }
}
</style>
