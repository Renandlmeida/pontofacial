<script setup>
import { ref, computed, watch, watchEffect, onMounted, onBeforeUnmount } from 'vue'
import { IconCamera, IconCameraOff, IconRefresh } from './Icons'

const props = defineProps({
  onFrame: Function,
  onError: Function,
  onStatusChange: Function,
  interval: { type: Number, default: 200 },
  frameState: { type: String, default: 'idle' }, // 'idle' | 'detected' | 'challenge' | 'error'
  overlay: Boolean,
  label: { type: String, default: 'Câmera' },
})

const videoEl = ref(null)
const canvasRef = ref(null)
let stream = null

const camState = ref('connecting') // 'connecting' | 'ready' | 'error'
const error = ref(null)
const attempt = ref(0)

const hasOnFrame = computed(() => Boolean(props.onFrame))

const notify = (state) => {
  camState.value = state
  props.onStatusChange?.(state)
}

const stopStream = () => {
  stream?.getTracks().forEach((t) => t.stop())
  stream = null
}

let gen = 0
async function acquire() {
  const my = ++gen
  stopStream()
  camState.value = 'connecting'
  props.onStatusChange?.('connecting')

  if (!navigator.mediaDevices?.getUserMedia) {
    const msg = 'Câmera não suportada neste navegador (requer HTTPS ou localhost).'
    queueMicrotask(() => {
      if (my !== gen) return
      error.value = msg
      notify('error')
      props.onError?.('unsupported')
    })
    return
  }

  try {
    const s = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'user', width: 1280, height: 720 },
    })
    if (my !== gen) {
      s.getTracks().forEach((t) => t.stop())
      return
    }
    stream = s
    const video = videoEl.value
    if (video) {
      video.srcObject = stream
      video.play().catch(() => {})
    }
    error.value = null
    notify('ready')
  } catch (err) {
    if (my !== gen) return
    error.value =
      err.name === 'NotAllowedError'
        ? 'Permissão de câmera negada. Libere o acesso nas configurações do navegador e tente novamente.'
        : err.name === 'NotFoundError'
          ? 'Nenhuma câmera conectada ou disponível neste terminal.'
          : `Não foi possível iniciar a câmera: ${err.message}`
    notify('error')
    props.onError?.(err.name)
  }
}

onMounted(acquire)
watch(attempt, acquire)
onBeforeUnmount(() => {
  gen++
  stopStream()
})

watchEffect((onCleanup) => {
  if (!hasOnFrame.value) return
  let busy = false
  const id = setInterval(async () => {
    const video = videoEl.value
    if (busy || !video || video.readyState !== 4) return
    busy = true
    try {
      await props.onFrame?.(video, canvasRef.value)
    } catch {
      // ignora falhas pontuais de detecção
    } finally {
      busy = false
    }
  }, props.interval)
  onCleanup(() => clearInterval(id))
})

const handleRetry = () => {
  error.value = null
  camState.value = 'connecting'
  props.onStatusChange?.('connecting')
  attempt.value++
}

const effectiveFrameState = computed(() =>
  camState.value === 'error' ? 'error' : props.frameState
)

defineExpose({
  getVideo: () => videoEl.value,
})
</script>

<template>
  <div class="camera-frame" :class="`state-${effectiveFrameState}`">
    <video ref="videoEl" playsinline muted></video>
    <canvas v-if="overlay" ref="canvasRef" width="1280" height="720"></canvas>

    <!-- Viewfinder corner reticles -->
    <div class="camera-reticle" aria-hidden="true">
      <span class="tl" />
      <span class="tr" />
      <span class="bl" />
      <span class="br" />
    </div>

    <!-- Dynamic scanline + state ring -->
    <div class="camera-scanfx" aria-hidden="true">
      <span class="camera-ring" />
      <span class="camera-scanline" />
    </div>

    <!-- Top telemetry HUD -->
    <div v-if="camState === 'ready'" class="camera-hud-top">
      <span class="hud-badge ok" role="status" aria-live="polite">
        <span class="status-dot pulse" aria-hidden="true" />
        Câmera ativa
      </span>
      <slot name="hud-right" />
    </div>

    <!-- Bottom guidance caption -->
    <div v-if="camState === 'ready' && label" class="camera-hud-bottom">
      <span class="camera-caption">
        <IconCamera :size="14" />
        {{ label }}
      </span>
    </div>

    <!-- Connecting / Error Overlays -->
    <div v-if="camState === 'connecting' && !error" class="camera-overlay-msg">
      <div class="camera-overlay-icon loading">
        <span class="spinner-sm" aria-hidden="true" />
      </div>
      <p class="camera-overlay-title">Inicializando sensor de vídeo…</p>
      <p class="camera-overlay-desc">
        Aguarde a liberação da câmera pelo navegador para iniciar o reconhecimento facial.
      </p>
    </div>

    <div v-if="error" class="camera-overlay-msg" role="alert">
      <div class="camera-overlay-icon">
        <IconCameraOff :size="22" />
      </div>
      <p class="camera-overlay-title">Câmera indisponível</p>
      <p class="camera-overlay-desc">{{ error }}</p>
      <button type="button" class="btn btn-secondary" @click="handleRetry">
        <IconRefresh :size="16" />
        Tentar novamente
      </button>
    </div>
  </div>
</template>
