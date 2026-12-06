import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import Camera from '../components/Camera'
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

function formatClock(date) {
  return new Intl.DateTimeFormat('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(date)
}

function formatLongDate(date) {
  return new Intl.DateTimeFormat('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date)
}

export default function Ponto() {
  const [now, setNow] = useState(() => new Date())
  const [camStatus, setCamStatus] = useState('connecting')
  const [modelsOk, setModelsOk] = useState(false)
  const [modelsError, setModelsError] = useState(false)
  const [faceDetected, setFaceDetected] = useState(false)
  const [codigo, setCodigo] = useState('')
  const [loading, setLoading] = useState(false)
  const [activeTipo, setActiveTipo] = useState(null)
  const [result, setResult] = useState(null)
  const [challenge, setChallenge] = useState(null) // { kind, label } | { failed: true }

  const descriptorRef = useRef(null)
  const landmarksRef = useRef(null)
  const sessionRef = useRef(new LivenessSession())
  const pendingTipo = useRef(null)
  const livenessOk = useRef(false)
  const autoRetried = useRef(false)
  const videoEl = useRef(null)

  const livenessActive = Boolean(challenge && !challenge.failed)
  const DEBUG =
    typeof window !== 'undefined' &&
    (new URLSearchParams(window.location.search).has('debug') ||
      localStorage.getItem('pontoDebug') === '1')
  const [debugInfo, setDebugInfo] = useState(null)
  const debugCanvasRef = useRef(null)

  // Relógio em tempo real para terminal kiosk
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(id)
  }, [])

  // Pré-carrega os modelos de IA assim que a página abre
  useEffect(() => {
    let active = true
    loadModels()
      .then(() => {
        if (active) setModelsOk(true)
      })
      .catch(() => {
        if (active) {
          setModelsError(true)
          setResult({ ok: false, msg: 'Falha ao carregar módulos de reconhecimento facial.' })
        }
      })
    return () => {
      active = false
    }
  }, [])

  const doPunch = useCallback(
    async (tipo, viaFace, liveness) => {
      setLoading(true)
      setActiveTipo(tipo)
      setResult(null)
      try {
        const res = await punch({
          tipo,
          codigo: codigo.trim() || undefined,
          faceDescriptor: viaFace ? descriptorRef.current : undefined,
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
        setResult({
          ok: true,
          title: `${tipoLabel} registrada às ${hora}`,
          msg: `${res.funcionario.nome} • Método: ${metodo}`,
        })
        setCodigo('')
        livenessOk.current = false
      } catch (err) {
        setResult({
          ok: false,
          title: 'Não foi possível registrar o ponto',
          msg: err.message,
        })
        livenessOk.current = false
      } finally {
        setLoading(false)
        setActiveTipo(null)
      }
    },
    [codigo]
  )

  const onFrame = useCallback(
    async (video, canvas) => {
      if (!modelsOk) return
      // durante o desafio de vivacidade, pula o descritor facial (bem mais leve)
      const watching = sessionRef.current.phase === 'watching'
      const { detected, descriptor, landmarks } = await analyzeFace(video, canvas, {
        withDescriptor: !watching,
      })
      setFaceDetected(detected)
      if (descriptor) descriptorRef.current = descriptor
      landmarksRef.current = landmarks

      const session = sessionRef.current
      if (session.phase === 'watching') {
        const status = session.update(computeMetrics(landmarks))
        if (DEBUG) {
          const s = sessionRef.current
          // sparkline ao vivo do EAR suavizado
          const cvs = debugCanvasRef.current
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
              i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)
            })
            ctx.stroke()
          }
          // resumo estável (mín/máx da janela)
          const hst = s.earHistory
          if (hst && hst.length) {
            setDebugInfo(
              `kind=${s.kind} | min=${Math.min(...hst).toFixed(3)} max=${Math.max(...hst).toFixed(3)} base=${(s.earBase || 0).toFixed(3)} closed=${s.wasClosed} | turn=${s.lastMetrics?.turnRatio?.toFixed(2)} mouth=${s.lastMetrics?.mouthRatio?.toFixed(3)}`
            )
          }
        }
        if (status === 'success') {
          livenessOk.current = true
          autoRetried.current = false
          setChallenge(null)
          // captura o descritor uma única vez agora que o desafio passou
          if (videoEl.current) {
            descriptorRef.current = (await getFaceDescriptor(videoEl.current)) || descriptorRef.current
          }
          doPunch(pendingTipo.current, true, true)
        } else if (status === 'fail') {
          if (!autoRetried.current) {
            autoRetried.current = true
            const kind = session.start()
            setChallenge({ kind, label: CHALLENGE_LABELS[kind] })
          } else {
            setChallenge({ failed: true })
            livenessOk.current = false
          }
        }
      }
    },
    [modelsOk, doPunch]
  )

  const handlePunch = (tipo) => {
    setResult(null)
    const viaCode = Boolean(codigo.trim())

    if (!viaCode && descriptorRef.current) {
      if (!livenessOk.current && sessionRef.current.phase !== 'watching') {
        autoRetried.current = false
        const kind = sessionRef.current.start()
        pendingTipo.current = tipo
        setChallenge({ kind, label: CHALLENGE_LABELS[kind] })
        return
      }
      doPunch(tipo, true, livenessOk.current)
      return
    }

    if (!viaCode) {
      setResult({
        ok: false,
        title: 'Identificação necessária',
        msg: 'Posicione seu rosto em frente à câmera ou informe seu código funcional.',
      })
      return
    }
    doPunch(tipo, false, false)
  }

  const frameState = livenessActive
    ? 'challenge'
    : faceDetected
      ? 'detected'
      : camStatus === 'error'
        ? 'error'
        : 'idle'

  const hudRight = (
    <span className={`hud-badge ${livenessActive ? 'warn' : faceDetected ? 'ok' : ''}`}>
      <IconScanFace size={14} />
      {!modelsOk
        ? modelsError
          ? 'Erro na IA'
          : 'Carregando IA…'
        : livenessActive
          ? 'Prova de vida'
          : faceDetected
            ? 'Rosto identificado'
            : 'Aguardando rosto'}
    </span>
  )

  return (
    <div className="page-shell">
      <div className="page-header">
        <div>
          <h1 className="page-title">Terminal de Registro de Ponto</h1>
          <p className="page-subtitle">
            Posicione-se diante da câmera e toque em <strong>Entrada</strong> ou <strong>Saída</strong> para registrar.
          </p>
        </div>
        <div className="page-actions">
          <Link to="/cadastro" className="btn btn-secondary btn-sm">
            <IconUserPlus size={15} />
            Cadastrar profissional
          </Link>
          <Link to="/admin" className="btn btn-secondary btn-sm">
            <IconDashboard size={15} />
            Painel admin
          </Link>
        </div>
      </div>

      <div className="kiosk-grid">
        {/* Left: Optical Stage & Telemetry */}
        <section className="panel kiosk-stage" aria-label="Estação biométrica de câmera">
          <div className="kiosk-stage-top">
            <div className="kiosk-clock">
              <span className="kiosk-time" aria-live="off">
                {formatClock(now)}
              </span>
              <span className="kiosk-date">{formatLongDate(now)}</span>
            </div>

            <div className="telemetry-strip">
              <span
                className={`status-pill ${
                  camStatus === 'ready' ? 'ok' : camStatus === 'error' ? 'error' : 'warn'
                }`}
              >
                <span className={`status-dot ${camStatus === 'ready' ? 'pulse' : ''}`} aria-hidden="true" />
                {camStatus === 'ready'
                  ? 'Câmera pronta'
                  : camStatus === 'error'
                    ? 'Câmera offline'
                    : 'Conectando câmera'}
              </span>

              <span className={`status-pill ${modelsOk ? 'info' : modelsError ? 'error' : 'warn'}`}>
                <IconShieldCheck size={14} />
                {modelsOk ? 'IA biométrica ativa' : modelsError ? 'Falha na IA' : 'Carregando IA…'}
              </span>
            </div>
          </div>

          <Camera
            onFrame={onFrame}
            overlay
            interval={livenessActive ? 70 : 200}
            videoRef={videoEl}
            onStatusChange={setCamStatus}
            frameState={frameState}
            hudRight={hudRight}
            label={
              livenessActive
                ? 'Execute o movimento solicitado para confirmar vivacidade'
                : faceDetected
                  ? 'Rosto enquadrado — selecione Entrada ou Saída'
                  : 'Mantenha o rosto centralizado e bem iluminado'
            }
          />

          {challenge && !challenge.failed && (
            <div className="liveness-card" role="status" aria-live="assertive">
              <div className="liveness-left">
                <div className="liveness-icon">
                  <IconEye size={20} />
                </div>
                <div>
                  <p className="liveness-title">{challenge.label}</p>
                  <p className="liveness-sub">Verificação antifraude em andamento…</p>
                  {DEBUG && (
                    <>
                      <canvas ref={debugCanvasRef} className="debug-spark" width={280} height={44} />
                      {debugInfo && <p className="debug-metrics">{debugInfo}</p>}
                    </>
                  )}
                </div>
              </div>
              <span className="spinner-sm" aria-hidden="true" />
            </div>
          )}

          {challenge?.failed && (
            <div className="alert error" role="alert">
              <div className="alert-body">
                <span className="alert-icon">
                  <IconAlertCircle size={18} />
                </span>
                <div>
                  <strong>Verificação de vivacidade não concluída.</strong> Ajuste a iluminação e tente novamente.
                </div>
              </div>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setChallenge(null)}>
                Fechar
              </button>
            </div>
          )}

          <div className={`scan-readout ${faceDetected ? 'ready' : ''}`} aria-live="polite">
            <span>
              {!modelsOk
                ? 'Preparando módulos de reconhecimento facial…'
                : faceDetected
                  ? 'Biometria facial detectada. Pronto para registrar marcação.'
                  : 'Nenhum rosto detectado no enquadramento da câmera.'}
            </span>
            <span className="count-pill">{faceDetected ? 'Detectado' : 'Em espera'}</span>
          </div>
        </section>

        {/* Right: Touch Action Console */}
        <section className="panel kiosk-console" aria-label="Ações de registro de ponto">
          <div className="console-header">
            <h2>Registrar Marcação</h2>
            <p>Toque na operação desejada para confirmar sua batida de ponto.</p>
          </div>

          <div className="kiosk-actions">
            <button
              type="button"
              className="kiosk-btn entrada"
              disabled={loading || livenessActive}
              onClick={() => handlePunch('entrada')}
            >
              <span className="kiosk-btn-left">
                <span className="kiosk-btn-icon">
                  {loading && activeTipo === 'entrada' ? (
                    <span className="spinner-sm" aria-hidden="true" />
                  ) : (
                    <IconLogin size={24} />
                  )}
                </span>
                <span>
                  <span className="kiosk-btn-title">
                    {loading && activeTipo === 'entrada' ? 'Registrando Entrada…' : 'Entrada'}
                  </span>
                  <span className="kiosk-btn-sub">Início de expediente ou retorno de intervalo</span>
                </span>
              </span>
            </button>

            <button
              type="button"
              className="kiosk-btn saida"
              disabled={loading || livenessActive}
              onClick={() => handlePunch('saida')}
            >
              <span className="kiosk-btn-left">
                <span className="kiosk-btn-icon">
                  {loading && activeTipo === 'saida' ? (
                    <span className="spinner-sm" aria-hidden="true" />
                  ) : (
                    <IconLogout size={24} />
                  )}
                </span>
                <span>
                  <span className="kiosk-btn-title">
                    {loading && activeTipo === 'saida' ? 'Registrando Saída…' : 'Saída'}
                  </span>
                  <span className="kiosk-btn-sub">Pausa para intervalo ou encerramento do turno</span>
                </span>
              </span>
            </button>
          </div>

          {result && (
            <div className={`alert ${result.ok ? 'success' : 'error'}`} role="status" aria-live="polite">
              <div className="alert-body">
                <span className="alert-icon">
                  {result.ok ? <IconCheckCircle size={20} /> : <IconAlertCircle size={20} />}
                </span>
                <div>
                  {result.title && (
                    <div>
                      <strong>{result.title}</strong>
                    </div>
                  )}
                  <div>{result.msg}</div>
                </div>
              </div>
            </div>
          )}

          <div className="kiosk-divider">
            <span>Alternativa por código</span>
          </div>

          <form
            className="code-section"
            onSubmit={(e) => {
              e.preventDefault()
              handlePunch('entrada')
            }}
          >
            <label htmlFor="kiosk-codigo" className="code-label">
              Código funcional do colaborador
            </label>
            <div className="code-form">
              <input
                id="kiosk-codigo"
                name="codigo"
                className="code-input"
                placeholder="Ex.: 1001…"
                value={codigo}
                onChange={(e) => setCodigo(e.target.value)}
                inputMode="numeric"
                autoComplete="off"
                spellCheck={false}
              />
              <button
                type="submit"
                className="btn btn-dark btn-lg"
                disabled={loading || livenessActive || !codigo.trim()}
              >
                {loading ? 'Validando…' : 'Bater ponto'}
              </button>
            </div>
            <p className="code-hint">
              Informe o código acima e toque em <strong>Entrada</strong> ou <strong>Saída</strong>, ou pressione{' '}
              <strong>Bater ponto</strong> para entrada rápida.
            </p>
          </form>
        </section>
      </div>
    </div>
  )
}
