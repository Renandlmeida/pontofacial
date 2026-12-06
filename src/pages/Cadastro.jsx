import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import Camera from '../components/Camera'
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

export default function Cadastro() {
  const [form, setForm] = useState({ nome: '', cargo: '', codigo: '' })
  const [faceDescriptor, setFaceDescriptor] = useState(null)
  const [capturing, setCapturing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState(null)
  const videoRef = useRef(null)

  const captureFace = async () => {
    const video = videoRef.current
    if (!video) return
    setCapturing(true)
    setMsg(null)
    try {
      await loadModels()
      const desc = await getFaceDescriptor(video)
      if (desc) {
        setFaceDescriptor(desc)
        setMsg({ ok: true, text: 'Biometria facial capturada com sucesso e pronta para vínculo.' })
      } else {
        setMsg({ ok: false, text: 'Nenhum rosto detectado. Centralize o rosto na câmera e tente novamente.' })
      }
    } catch {
      setMsg({ ok: false, text: 'Erro ao carregar módulos de reconhecimento facial.' })
    } finally {
      setCapturing(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.nome.trim() || !form.codigo.trim()) {
      setMsg({ ok: false, text: 'Preencha os campos obrigatórios: nome completo e código de ponto.' })
      return
    }
    setSaving(true)
    setMsg(null)
    try {
      await createEmployee({
        nome: form.nome.trim(),
        cargo: form.cargo.trim(),
        codigo: form.codigo.trim(),
        faceDescriptor,
      })
      setMsg({
        ok: true,
        text: `Profissional ${form.nome.trim()} cadastrado com sucesso!`,
      })
      setForm({ nome: '', cargo: '', codigo: '' })
      setFaceDescriptor(null)
    } catch (err) {
      setMsg({ ok: false, text: err.message })
    } finally {
      setSaving(false)
    }
  }

  const hudRight = (
    <span className={`hud-badge ${faceDescriptor ? 'ok' : ''}`}>
      <IconShieldCheck size={14} />
      {faceDescriptor ? 'Biometria capturada' : 'Aguardando captura'}
    </span>
  )

  return (
    <div className="page-shell">
      <div className="page-header">
        <div>
          <h1 className="page-title">Cadastro de Profissional</h1>
          <p className="page-subtitle">
            Registre novos colaboradores e capture o padrão biométrico facial para uso no terminal de ponto.
          </p>
        </div>
        <div className="page-actions">
          <Link to="/" className="btn btn-secondary btn-sm">
            <IconScanFace size={15} />
            Ir para o terminal
          </Link>
          <Link to="/admin" className="btn btn-secondary btn-sm">
            <IconDashboard size={15} />
            Painel admin
          </Link>
        </div>
      </div>

      <div className="cadastro-grid">
        {/* Left: Biometric Capture */}
        <section className="panel" aria-label="Captura biométrica">
          <div className="panel-header">
            <div className="panel-title-group">
              <div>
                <h2 className="panel-title">1. Captura Biométrica Facial</h2>
                <p className="panel-subtitle">Olhe diretamente para a câmera em ambiente iluminado.</p>
              </div>
            </div>
            <span className={`badge ${faceDescriptor ? 'entrada' : 'neutral'}`}>
              {faceDescriptor ? 'Capturada' : 'Pendente'}
            </span>
          </div>

          <div className="panel-body capture-box">
            <Camera
              videoRef={videoRef}
              label="Posicione o rosto dentro dos guias para captura"
              frameState={faceDescriptor ? 'detected' : 'idle'}
              hudRight={hudRight}
            />

            <div className="capture-actions">
              <button
                type="button"
                className={`btn ${faceDescriptor ? 'btn-secondary' : 'btn-dark'} btn-lg`}
                disabled={capturing}
                onClick={captureFace}
              >
                {capturing ? (
                  <>
                    <span className="spinner-sm" aria-hidden="true" />
                    Analisando rosto…
                  </>
                ) : (
                  <>
                    <IconCamera size={18} />
                    {faceDescriptor ? 'Recapturar rosto' : 'Capturar rosto'}
                  </>
                )}
              </button>

              <span className="input-hint">
                {faceDescriptor
                  ? 'Descritor de 128 pontos gerado e pronto para salvar.'
                  : 'Opcional — sem captura, o colaborador usará código funcional.'}
              </span>
            </div>
          </div>
        </section>

        {/* Right: Employee Details Form */}
        <section className="panel" aria-label="Dados cadastrais do profissional">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">2. Dados do Colaborador</h2>
              <p className="panel-subtitle">Informações de identificação e código de acesso.</p>
            </div>
          </div>

          <div className="panel-body">
            <form onSubmit={handleSubmit} className="form-grid" noValidate>
              <div className="field">
                <label htmlFor="emp-nome" className="field-label">
                  Nome completo <span className="req">*</span>
                </label>
                <input
                  id="emp-nome"
                  name="nome"
                  className="input"
                  placeholder="Ex.: Mariana Souza Almeida…"
                  value={form.nome}
                  onChange={(e) => setForm({ ...form, nome: e.target.value })}
                  autoComplete="off"
                  required
                />
              </div>

              <div className="field">
                <label htmlFor="emp-cargo" className="field-label">
                  Cargo / Função
                </label>
                <input
                  id="emp-cargo"
                  name="cargo"
                  className="input"
                  placeholder="Ex.: Analista Administrativo…"
                  value={form.cargo}
                  onChange={(e) => setForm({ ...form, cargo: e.target.value })}
                  autoComplete="off"
                />
              </div>

              <div className="field">
                <label htmlFor="emp-codigo" className="field-label">
                  Código de ponto <span className="req">*</span>
                </label>
                <input
                  id="emp-codigo"
                  name="codigo"
                  className="input mono"
                  placeholder="Ex.: 1042…"
                  value={form.codigo}
                  onChange={(e) => setForm({ ...form, codigo: e.target.value })}
                  inputMode="numeric"
                  autoComplete="off"
                  spellCheck={false}
                  required
                />
                <span className="input-hint">Utilizado como alternativa caso o reconhecimento facial não esteja disponível.</span>
              </div>

              <div className={`biometric-summary ${faceDescriptor ? 'captured' : ''}`}>
                <span>Vínculo biométrico facial</span>
                <strong>{faceDescriptor ? 'Biometria vinculada' : 'Não capturada'}</strong>
              </div>

              {msg && (
                <div className={`alert ${msg.ok ? 'success' : 'error'}`} role="status" aria-live="polite">
                  <div className="alert-body">
                    <span className="alert-icon">
                      {msg.ok ? <IconCheckCircle size={18} /> : <IconAlertCircle size={18} />}
                    </span>
                    <span>{msg.text}</span>
                  </div>
                </div>
              )}

              <button type="submit" className="btn btn-primary btn-lg btn-full" disabled={saving}>
                {saving ? (
                  <>
                    <span className="spinner-sm" aria-hidden="true" />
                    Salvando cadastro…
                  </>
                ) : (
                  'Cadastrar profissional'
                )}
              </button>
            </form>
          </div>
        </section>
      </div>
    </div>
  )
}
