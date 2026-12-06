// Detecção de vivacidade (anti-spoofing) usando os 68 landmarks faciais.
// Dois desafios sorteados aleatoriamente:
//  - "blink": piscar os olhos (EAR cai e volta)
//  - "turn": virar a cabeça para um lado (assimetria nariz-olhos muda)

const TIMEOUT_MS = 15000
const BLINK_CLOSE_RATIO = 0.6 // EAR suavizado abaixo de 60% da baseline = olho fechado
const BLINK_OPEN_RATIO = 0.75 // EAR acima de 75% da baseline = olho reaberto
const BLINK_DELTA_RATIO = 0.2 // se EAR cair mais de 20% da baseline, também considera fechado
const TURN_DELTA = 0.15        // desvio de 15% na razão nariz/olhos = cabeça virada

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
const avg = (arr) => arr.reduce((s, p) => s + p, 0) / arr.length

// Eye Aspect Ratio: abertura vertical / largura horizontal do olho
function eyeEAR(points) {
  const v1 = dist(points[1], points[5])
  const v2 = dist(points[2], points[4])
  const h = dist(points[0], points[3])
  return h === 0 ? 1 : (v1 + v2) / (2 * h)
}

function centroid(points) {
  return { x: avg(points.map((p) => p.x)), y: avg(points.map((p) => p.y)) }
}

// Converte os 68 landmarks em métricas de vivacidade
export function computeMetrics(positions) {
  if (!positions || positions.length < 68) return null

  const leftEye = positions.slice(36, 42)
  const rightEye = positions.slice(42, 48)
  const ear = (eyeEAR(leftEye) + eyeEAR(rightEye)) / 2

  const nose = positions[30]
  const leftCenter = centroid(leftEye)
  const rightCenter = centroid(rightEye)
  const turnRatio = dist(nose, leftCenter) / Math.max(dist(nose, rightCenter), 1)

  // abertura da boca (lábios internos 51/57) normalizada pela distância entre os olhos (36/45)
  const mouthOpen = dist(positions[51], positions[57])
  const eyeSpan = dist(positions[36], positions[45])
  const mouthRatio = mouthOpen / Math.max(eyeSpan, 1)

  return { ear, turnRatio, mouthRatio }
}

export const CHALLENGE_LABELS = {
  blink: 'Pisque os olhos',
  turn: 'Vire a cabeça devagar para um lado',
  smile: 'Sorria bem, mostrando os dentes',
}

const CHALLENGES = ['blink', 'turn', 'smile']

export class LivenessSession {
  constructor() {
    this.reset()
  }

  reset() {
    this.phase = 'idle' // idle | watching | success | fail
    this.kind = null
    this.deadline = 0
    this.earSamples = []
    this.earBase = null
    this.earSmooth = null
    this.wasClosed = false
    this.turnSamples = []
    this.turnBase = null
    this.turnCount = 0
    this.smileSamples = []
    this.smileBase = null
    this.smileCount = 0
    this.earHistory = []
  }

  // Retorna o tipo de desafio ('blink' | 'turn')
  start(now = performance.now()) {
    this.reset()
    this.kind = CHALLENGES[Math.floor(Math.random() * CHALLENGES.length)]
    this.phase = 'watching'
    this.deadline = now + TIMEOUT_MS
    return this.kind
  }

  // Retorna 'pending' | 'success' | 'fail'
  update(metrics, now = performance.now()) {
    if (this.phase !== 'watching') return this.phase
    if (now > this.deadline) {
      this.phase = 'fail'
      return 'fail'
    }
    if (!metrics) return 'pending'
    this.lastMetrics = metrics
    this.earHistory.push(metrics.ear)
    if (this.earHistory.length > 120) this.earHistory.shift()
    if (this.kind === 'blink') return this._updateBlink(metrics)
    if (this.kind === 'turn') return this._updateTurn(metrics)
    return this._updateSmile(metrics)
  }

  _updateBlink({ ear }) {
    // suavização exponencial para reduzir jitter dos landmarks
    this.earSmooth = this.earSmooth === null ? ear : this.earSmooth * 0.5 + ear * 0.5
    const earS = this.earSmooth

    if (this.earBase === null) {
      this.earSamples.push(earS)
      if (this.earSamples.length >= 10) {
        // baseline = média da metade superior das amostras (ignora piscadas durante calibração)
        const sorted = [...this.earSamples].sort((a, b) => b - a)
        this.earBase = avg(sorted.slice(0, Math.ceil(sorted.length / 2)))
        this.wasClosed = earS < this.earBase * BLINK_CLOSE_RATIO
      }
      return 'pending'
    }
    const closed = earS < this.earBase * BLINK_CLOSE_RATIO || earS < this.earBase * (1 - BLINK_DELTA_RATIO)
    const open = earS > this.earBase * BLINK_OPEN_RATIO
    if (closed) this.wasClosed = true
    if (this.wasClosed && open) {
      this.phase = 'success'
      return 'success'
    }
    return 'pending'
  }

  _updateTurn({ turnRatio }) {
    if (this.turnBase === null) {
      this.turnSamples.push(turnRatio)
      if (this.turnSamples.length >= 6) {
        this.turnBase = avg(this.turnSamples)
      }
      return 'pending'
    }
    const dev = Math.abs(turnRatio - this.turnBase) / this.turnBase
    if (dev > TURN_DELTA) {
      this.turnCount++
      if (this.turnCount >= 2) {
        this.phase = 'success'
        return 'success'
      }
    } else {
      this.turnCount = 0
    }
    return 'pending'
  }

  // Sorrir mostrando dentes aumenta a abertura da boca em relação à baseline neutra
  _updateSmile({ mouthRatio }) {
    if (this.smileBase === null) {
      this.smileSamples.push(mouthRatio)
      if (this.smileSamples.length >= 6) {
        this.smileBase = avg(this.smileSamples)
      }
      return 'pending'
    }
    if (mouthRatio > this.smileBase * 1.4) {
      this.smileCount++
      if (this.smileCount >= 2) {
        this.phase = 'success'
        return 'success'
      }
    } else {
      this.smileCount = 0
    }
    return 'pending'
  }
}
