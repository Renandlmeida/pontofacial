<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import Camera from '../components/Camera.vue'
import { loadModels, analyzeFace, getFaceDescriptor } from '../face'
import { LivenessSession, computeMetrics, CHALLENGE_LABELS } from '../liveness'
import { punch } from '../api'
import {
  IconLogin,
  IconLogout,
  IconCheckCircle,
  IconAlertCircle,
  IconEye,
  IconShieldCheck,
  IconScanFace,
  IconUserPlus,
  IconDashboard,
} from '../components/Icons'

const now = ref(new Date())
const camStatus = ref('connecting')
const modelsOk = ref(false)
const modelsError = ref(false)
const faceDetected = ref(false)
const codigo = ref('')
const loading = ref(false)
const activeTipo = ref(null)
const result = ref(null)
const challenge = ref(null) // { kind, label } | { failed: true }

const cameraRef = ref(null)
let descriptorVal = null
let landmarksVal = null
const session = new LivenessSession()
let pendingTipo = null
let livenessOk = false
let autoRetried = false

const livenessActive = computed(() => Boolean(challenge.value && !challenge.value.failed))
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

const doPunch = async (tipo, viaFace, liveness) => {
  loading.value = true
  activeTipo.value = tipo
  result.value = null
  try {
    const res = await punch({
      tipo,
      codigo: codigo.value.trim() || undefined,
      faceDescriptor: viaFace ? descriptorVal : undefined,
      liveness: viaFace ? liveness : undefined,
    })
    const hora = new Intl.DateTimeFormat('pt-BR', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }).format(new Date(res.registro.criadoEm))
    const metodo =
      res.registro.metodo === 'facial+liveness'
        ? 'Biometria facial + vivacidade'
        : res.registro.metodo === 'facial'
          ? 'Biometria facial'
          : 'Código funcional'
    const tipoLabel = tipo === 'entrada' ? 'Entrada' : 'Saída'
    result.value = {
      ok: true,
      title: `${tipoLabel} registrada às ${hora}`,
      msg: `${res.funcionario.nome} • Método: ${metodo}`,
    }
    codigo.value = ''
    livenessOk = false
  } catch (err) {
    result.value = {
      ok: false,
      title: 'Não foi possível registrar o ponto',
      msg: err.message,
    }
    livenessOk = false
  } finally {
    loading.value = false
    activeTipo.value = null
  }
}

const onFrame = async (video, canvas) => {
  if (!modelsOk.value) return
  // durante o desafio de vivacidade, pula o descritor facial (bem mais leve)
  const watching = session.phase === 'watching'
  const { detected, descriptor, landmarks } = await analyzeFace(video, canvas, {
    withDescriptor: !watching,
  })
  faceDetected.value = detected
  if (descriptor) descriptorVal = descriptor
  landmarksVal = landmarks

  if (session.phase === 'watching') {
    const status = session.update(computeMetrics(landmarks))
    if (DEBUG) {
      const s = session
      // sparkline ao vivo do EAR suavizado
      const cvs = debugCanvasRef.value
      const hist = s.earHistory
      if (cvs && hist && hist.length > 1) {
        const ctx = cvs.getContext('2d')
        const w = cvs.width
        const h = cvs.height
        ctx.clearRect(0, 0, w, h)
        const min = Math.min(...hist)
        const max = Math.max(...hist, s.earBase || 0)
        const range = max - min || 0.01
        const yOf = (v) => h - 4 - ((v - min) / range) * (h - 8)
        // linhas de referência: baseline e threshold de "olho fechado"
        if (s.earBase) {
          ctx.strokeStyle = 'rgba(255,255,255,0.15)'
          ctx.setLineDash([3, 3])
          ctx.beginPath()
          ctx.moveTo(0, yOf(s.earBase))
          ctx.lineTo(w, yOf(s.earBase))
          ctx.moveTo(0, yOf(s.earBase * 0.78))
          ctx.lineTo(w, yOf(s.earBase * 0.78))
          ctx.stroke()
          ctx.setLineDash([])
        }
        ctx.strokeStyle = '#4f8cff'
        ctx.lineWidth = 1.5
        ctx.beginPath()
        hist.forEach((v, i) => {
          const x = (i / (hist.length - 1)) * w
          const y = yOf(v)
          if (i === 0) ctx.moveTo(x, y)
          else ctx.lineTo(x, y)
        })
        ctx.stroke()
      }
      // resumo estável (mín/máx da janela)
      const hst = s.earHistory
      if (hst && hst.length) {
        debugInfo.value =
          `kind=${s.kind} | min=${Math.min(...hst).toFixed(3)} max=${Math.max(...hst).toFixed(3)} base=${(s.earBase || 0).toFixed(3)} closed=${s.wasClosed} | turn=${s.lastMetrics?.turnRatio?.toFixed(2)} mouth=${s.lastMetrics?.mouthRatio?.toFixed(3)}`
      }
    }
    if (status === 'success') {
      livenessOk = true
      autoRetried = false
      challenge.value = null
      // captura o descritor uma única vez agora que o desafio passou
      const video = cameraRef.value?.getVideo()
      if (video) {
        descriptorVal = (await getFaceDescriptor(video)) || descriptorVal
      }
      doPunch(pendingTipo, true, true)
    } else if (status === 'fail') {
      if (!autoRetried) {
        autoRetried = true
        const kind = session.start()
        challenge.value = { kind, label: CHALLENGE_LABELS[kind] }
      } else {
        challenge.value = { failed: true }
        livenessOk = false
      }
    }
  }
}

const handlePunch = (tipo) => {
  result.value = null
  const viaCode = Boolean(codigo.value.trim())

  if (!viaCode && descriptorVal) {
    if (!livenessOk && session.phase !== 'watching') {
      autoRetried = false
      const kind = session.start()
      pendingTipo = tipo
      challenge.value = { kind, label: CHALLENGE_LABELS[kind] }
      return
    }
    doPunch(tipo, true, livenessOk)
    return
  }

  if (!viaCode) {
    result.value = {
      ok: false,
      title: 'Identificação necessária',
      msg: 'Posicione seu rosto em frente à câmera ou informe seu código funcional.',
    }
    return
  }
  doPunch(tipo, false, false)
}

const frameState = computed(() =>
  livenessActive.value
    ? 'challenge'
    : faceDetected.value
      ? 'detected'
      : camStatus.value === 'error'
        ? 'error'
        : 'idle'
)
</script>

<template>
  <div class="page-shell">
    <div class="page-header">
      <div>
        <p class="page-eyebrow">Terminal de ponto</p>
        <h1 class="page-title">Bom dia. Que bom ver você.</h1>
        <p class="page-subtitle">
          Fique de frente para a câmera, com o rosto bem iluminado, e escolha se está chegando ou saindo.
        </p>
      </div>
      <div class="page-actions" v-if="isAdmin">
        <router-link to="/cadastro" class="btn btn-secondary btn-sm">
          <IconUserPlus :size="15" />
          Cadastrar profissional
        </router-link>
        <router-link to="/admin" class="btn btn-secondary btn-sm">
          <IconDashboard :size="15" />
          Painel admin
        </router-link>
      </div>
    </div>

    <div class="kiosk-grid">
      <!-- Left: Optical Stage & Telemetry -->
      <section class="panel kiosk-stage" aria-label="Estação biométrica de câmera">
        <div class="kiosk-stage-top">
          <div class="kiosk-clock">
            <span class="kiosk-time" aria-live="off">{{ formatClock(now) }}</span>
            <span class="kiosk-date">{{ formatLongDate(now) }}</span>
          </div>

          <div class="telemetry-strip">
            <span
              class="status-pill"
              :class="camStatus === 'ready' ? 'ok' : camStatus === 'error' ? 'error' : 'warn'"
            >
              <span class="status-dot" :class="{ pulse: camStatus === 'ready' }" aria-hidden="true" />
              {{
                camStatus === 'ready'
                  ? 'Câmera pronta'
                  : camStatus === 'error'
                    ? 'Câmera offline'
                    : 'Conectando câmera'
              }}
            </span>

            <span class="status-pill" :class="modelsOk ? 'info' : modelsError ? 'error' : 'warn'">
              <IconShieldCheck :size="14" />
              {{ modelsOk ? 'IA biométrica ativa' : modelsError ? 'Falha na IA' : 'Carregando IA…' }}
            </span>
          </div>
        </div>

        <Camera
          ref="cameraRef"
          :on-frame="onFrame"
          :on-status-change="(s) => (camStatus = s)"
          overlay
          :interval="livenessActive ? 70 : 200"
          :frame-state="frameState"
          :label="
            livenessActive
              ? 'Execute o movimento solicitado para confirmar vivacidade'
              : faceDetected
                ? 'Rosto enquadrado — selecione Entrada ou Saída'
                : 'Mantenha o rosto centralizado e bem iluminado'
          "
        >
          <template #hud-right>
            <span class="hud-badge" :class="livenessActive ? 'warn' : faceDetected ? 'ok' : ''">
              <IconScanFace :size="14" />
              {{
                !modelsOk
                  ? modelsError
                    ? 'Erro na IA'
                    : 'Carregando IA…'
                  : livenessActive
                    ? 'Prova de vida'
                    : faceDetected
                      ? 'Rosto identificado'
                      : 'Aguardando rosto'
              }}
            </span>
          </template>

          <template #actions>
            <button
              type="button"
              class="kiosk-btn entrada"
              :disabled="loading || livenessActive"
              @click="handlePunch('entrada')"
            >
              <span class="kiosk-btn-left">
                <span class="kiosk-btn-icon">
                  <span v-if="loading && activeTipo === 'entrada'" class="spinner-sm" aria-hidden="true"></span>
                  <IconLogin v-else :size="20" />
                </span>
                <span>
                  <span class="kiosk-btn-title">
                    {{ loading && activeTipo === 'entrada' ? 'Registrando…' : 'Entrada' }}
                  </span>
                  <span class="kiosk-btn-sub">Início de expediente</span>
                </span>
              </span>
            </button>

            <button
              type="button"
              class="kiosk-btn saida"
              :disabled="loading || livenessActive"
              @click="handlePunch('saida')"
            >
              <span class="kiosk-btn-left">
                <span class="kiosk-btn-icon">
                  <span v-if="loading && activeTipo === 'saida'" class="spinner-sm" aria-hidden="true"></span>
                  <IconLogout v-else :size="20" />
                </span>
                <span>
                  <span class="kiosk-btn-title">
                    {{ loading && activeTipo === 'saida' ? 'Registrando…' : 'Saída' }}
                  </span>
                  <span class="kiosk-btn-sub">Intervalo ou fim do dia</span>
                </span>
              </span>
            </button>
          </template>
        </Camera>

        <div v-if="challenge && !challenge.failed" class="liveness-card" role="status" aria-live="assertive">
          <div class="liveness-left">
            <div class="liveness-icon">
              <IconEye :size="20" />
            </div>
            <div>
              <p class="liveness-title">{{ challenge.label }}</p>
              <p class="liveness-sub">Verificação antifraude em andamento…</p>
              <template v-if="DEBUG">
                <canvas ref="debugCanvasRef" class="debug-spark" width="280" height="44"></canvas>
                <p v-if="debugInfo" class="debug-metrics">{{ debugInfo }}</p>
              </template>
            </div>
          </div>
          <span class="spinner-sm" aria-hidden="true"></span>
        </div>

        <div v-if="challenge && challenge.failed" class="alert error" role="alert">
          <div class="alert-body">
            <span class="alert-icon">
              <IconAlertCircle :size="18" />
            </span>
            <div>
              <strong>Verificação de vivacidade não concluída.</strong> Ajuste a iluminação e tente novamente.
            </div>
          </div>
          <button type="button" class="btn btn-secondary btn-sm" @click="challenge = null">
            Fechar
          </button>
        </div>

        <div class="scan-readout" :class="{ ready: faceDetected }" aria-live="polite">
          <span>
            {{
              !modelsOk
                ? 'Preparando módulos de reconhecimento facial…'
                : faceDetected
                  ? 'Biometria facial detectada. Pronto para registrar marcação.'
                  : 'Nenhum rosto detectado no enquadramento da câmera.'
            }}
          </span>
          <span class="count-pill">{{ faceDetected ? 'Detectado' : 'Em espera' }}</span>
        </div>
      </section>

      <!-- Right: Touch Action Console -->
      <section class="panel kiosk-console" aria-label="Ações de registro de ponto">
        <div class="console-header">
          <h2>Registrar Marcação</h2>
          <p>Toque na operação desejada para confirmar sua batida de ponto.</p>
        </div>

        <div v-if="result" class="alert" :class="result.ok ? 'success' : 'error'" role="status" aria-live="polite">
          <div class="alert-body">
            <span class="alert-icon">
              <IconCheckCircle v-if="result.ok" :size="20" />
              <IconAlertCircle v-else :size="20" />
            </span>
            <div>
              <div v-if="result.title">
                <strong>{{ result.title }}</strong>
              </div>
              <div>{{ result.msg }}</div>
            </div>
          </div>
        </div>

        <div class="kiosk-divider">
          <span>Alternativa por código</span>
        </div>

        <form
          class="code-section"
          @submit.prevent="handlePunch('entrada')"
        >
          <label for="kiosk-codigo" class="code-label">
            Código funcional do colaborador
          </label>
          <div class="code-form">
            <input
              id="kiosk-codigo"
              v-model="codigo"
              name="codigo"
              class="code-input"
              placeholder="Ex.: 1001…"
              inputmode="numeric"
              autocomplete="off"
              spellcheck="false"
            />
            <button
              type="submit"
              class="btn btn-dark btn-lg"
              :disabled="loading || livenessActive || !codigo.trim()"
            >
              {{ loading ? 'Validando…' : 'Bater ponto' }}
            </button>
          </div>
          <p class="code-hint">
            Informe o código acima e toque em <strong>Entrada</strong> ou <strong>Saída</strong>, ou pressione{' '}
            <strong>Bater ponto</strong> para entrada rápida.
          </p>
        </form>
      </section>
    </div>
  </div>
</template>
