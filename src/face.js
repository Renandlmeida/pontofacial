import * as faceapi from 'face-api.js'

let modelsPromise = null

export function loadModels() {
  modelsPromise ??= (async () => {
    await Promise.all([
      faceapi.nets.tinyFaceDetector.loadFromUri('/models'),
      faceapi.nets.faceLandmark68Net.loadFromUri('/models'),
      faceapi.nets.faceRecognitionNet.loadFromUri('/models'),
    ])
    await warmup()
  })()
  return modelsPromise
}

// Compila os shaders WebGL do TensorFlow com uma imagem de rosto de teste,
// evitando a demora de 2-5s na primeira detecção real
async function warmup() {
  try {
    const img = new Image()
    img.src = '/sample-face.png'
    await img.decode()
    const canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = 512
    const ctx = canvas.getContext('2d')
    ctx.drawImage(img, 0, 0, 512, 512)
    await detect(canvas, FAST_OPTS())
    await detect(canvas, SENSITIVE_OPTS())
  } catch {
    // warmup é best-effort
  }
}

// Dois níveis de detector:
// - FAST: inputSize menor = rápido, usado a cada frame
// - SENSITIVE: inputSize maior + threshold baixo = pega ângulos fechados e baixa luz,
//   mas é mais lento — só roda quando o FAST falha (no máximo 1x a cada 400ms)
const FAST_OPTS = () => new faceapi.TinyFaceDetectorOptions({ inputSize: 224, scoreThreshold: 0.3 })
const SENSITIVE_OPTS = () => new faceapi.TinyFaceDetectorOptions({ inputSize: 416, scoreThreshold: 0.15 })

let lastSensitiveRun = 0

async function detect(video, opts, withDescriptor = true) {
  let detection = faceapi.detectSingleFace(video, opts).withFaceLandmarks()
  if (withDescriptor) detection = detection.withFaceDescriptor()
  return detection
}

// Retorna { detected, descriptor, landmarks }
// withDescriptor=false pula a rede de reconhecimento (bem mais leve) — usado durante o liveness
export async function analyzeFace(video, canvas, { withDescriptor = true } = {}) {
  let detection = await detect(video, FAST_OPTS(), withDescriptor)

  if (!detection) {
    const now = performance.now()
    if (now - lastSensitiveRun > 400) {
      lastSensitiveRun = now
      detection = await detect(video, SENSITIVE_OPTS(), withDescriptor)
    }
  }

  const landmarks = detection?.landmarks?.positions || null
  const descriptor = detection?.descriptor ? Array.from(detection.descriptor) : null

  if (!canvas) {
    return { detected: !!detection, descriptor, landmarks }
  }

  const ctx = canvas.getContext('2d')
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  if (!detection) return { detected: false, descriptor: null, landmarks: null }

  const resized = faceapi.resizeResults(detection, { width: canvas.width, height: canvas.height })
  faceapi.draw.drawDetections(canvas, resized)
  faceapi.draw.drawFaceLandmarks(canvas, resized)

  return { detected: true, descriptor, landmarks }
}

// Para o cadastro: usa o detector sensível direto para máxima qualidade
export async function getFaceDescriptor(video) {
  const detection = await detect(video, SENSITIVE_OPTS())
  return detection ? Array.from(detection.descriptor) : null
}
