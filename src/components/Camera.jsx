import { useEffect, useRef, useState } from 'react'
import { IconCamera, IconCameraOff, IconRefresh } from './Icons'

export default function Camera({
  onFrame,
  overlay = false,
  label = 'Câmera',
  videoRef: externalVideoRef,
  onError,
  onStatusChange,
  interval = 200,
  frameState = 'idle', // 'idle' | 'detected' | 'challenge' | 'error'
  hudRight = null,
}) {
  const localVideoRef = useRef(null)
  const videoRef = externalVideoRef || localVideoRef
  const canvasRef = useRef(null)
  const streamRef = useRef(null)

  const onFrameRef = useRef(onFrame)
  const onErrorRef = useRef(onError)
  const onStatusChangeRef = useRef(onStatusChange)

  useEffect(() => {
    onFrameRef.current = onFrame
    onErrorRef.current = onError
    onStatusChangeRef.current = onStatusChange
  }, [onFrame, onError, onStatusChange])

  const [camState, setCamState] = useState('connecting') // 'connecting' | 'ready' | 'error'
  const [error, setError] = useState(null)
  const [attempt, setAttempt] = useState(0)

  const hasOnFrame = Boolean(onFrame)

  useEffect(() => {
    let cancelled = false

    const notify = (state) => {
      if (cancelled) return
      setCamState(state)
      onStatusChangeRef.current?.(state)
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      const msg = 'Câmera não suportada neste navegador (requer HTTPS ou localhost).'
      queueMicrotask(() => {
        if (cancelled) return
        setError(msg)
        notify('error')
        onErrorRef.current?.('unsupported')
      })
      return () => {
        cancelled = true
      }
    }

    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: 'user', width: 1280, height: 720 } })
      .then((stream) => {
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop())
          return
        }
        streamRef.current = stream
        const video = videoRef.current
        if (video) {
          video.srcObject = stream
          video.play().catch(() => {})
        }
        setError(null)
        notify('ready')
      })
      .catch((err) => {
        if (cancelled) return
        const msg =
          err.name === 'NotAllowedError'
            ? 'Permissão de câmera negada. Libere o acesso nas configurações do navegador e tente novamente.'
            : err.name === 'NotFoundError'
              ? 'Nenhuma câmera conectada ou disponível neste terminal.'
              : `Não foi possível iniciar a câmera: ${err.message}`
        setError(msg)
        notify('error')
        onErrorRef.current?.(err.name)
      })

    return () => {
      cancelled = true
      streamRef.current?.getTracks().forEach((t) => t.stop())
      streamRef.current = null
    }
  }, [videoRef, attempt])

  useEffect(() => {
    if (!hasOnFrame) return
    let busy = false
    const id = setInterval(async () => {
      const video = videoRef.current
      if (busy || !video || video.readyState !== 4) return
      busy = true
      try {
        await onFrameRef.current?.(video, canvasRef.current)
      } catch {
        // ignora falhas pontuais de detecção
      } finally {
        busy = false
      }
    }, interval)
    return () => clearInterval(id)
  }, [hasOnFrame, attempt, interval, videoRef])

  const handleRetry = () => {
    setError(null)
    setCamState('connecting')
    onStatusChangeRef.current?.('connecting')
    setAttempt((a) => a + 1)
  }

  const effectiveFrameState = camState === 'error' ? 'error' : frameState

  return (
    <div className={`camera-frame state-${effectiveFrameState}`}>
      <video ref={videoRef} playsInline muted />
      {overlay && <canvas ref={canvasRef} width={1280} height={720} />}

      {/* Viewfinder corner reticles */}
      <div className="camera-reticle" aria-hidden="true">
        <span className="tl" />
        <span className="tr" />
        <span className="bl" />
        <span className="br" />
      </div>

      {/* Top telemetry HUD */}
      {camState === 'ready' && (
        <div className="camera-hud-top">
          <span className="hud-badge ok" role="status" aria-live="polite">
            <span className="status-dot pulse" aria-hidden="true" />
            Câmera ativa
          </span>
          {hudRight}
        </div>
      )}

      {/* Bottom guidance caption */}
      {camState === 'ready' && label && (
        <div className="camera-hud-bottom">
          <span className="camera-caption">
            <IconCamera size={14} />
            {label}
          </span>
        </div>
      )}

      {/* Connecting / Error Overlays */}
      {camState === 'connecting' && !error && (
        <div className="camera-overlay-msg">
          <div className="camera-overlay-icon loading">
            <span className="spinner-sm" aria-hidden="true" />
          </div>
          <p className="camera-overlay-title">Inicializando sensor de vídeo…</p>
          <p className="camera-overlay-desc">
            Aguarde a liberação da câmera pelo navegador para iniciar o reconhecimento facial.
          </p>
        </div>
      )}

      {error && (
        <div className="camera-overlay-msg" role="alert">
          <div className="camera-overlay-icon">
            <IconCameraOff size={22} />
          </div>
          <p className="camera-overlay-title">Câmera indisponível</p>
          <p className="camera-overlay-desc">{error}</p>
          <button type="button" className="btn btn-secondary" onClick={handleRetry}>
            <IconRefresh size={16} />
            Tentar novamente
          </button>
        </div>
      )}
    </div>
  )
}
