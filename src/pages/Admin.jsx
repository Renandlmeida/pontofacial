import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { listEmployees, deleteEmployee, listPunches, seedDemoData, USE_MOCK } from '../api'
import ConfirmModal from '../components/ConfirmModal'
import { getInitials, formatTimeBR, formatMethodLabel, isFacialMethod } from '../utils/format'
import {
  IconUsers,
  IconClock,
  IconShieldCheck,
  IconUserPlus,
  IconRefresh,
  IconSearch,
  IconTrash,
  IconAlertCircle,
  IconScanFace,
  IconCheckCircle,
} from '../components/Icons'

export default function Admin() {
  const [employees, setEmployees] = useState([])
  const [punches, setPunches] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [feedback, setFeedback] = useState(null)
  const [punchQuery, setPunchQuery] = useState('')
  const [empQuery, setEmpQuery] = useState('')
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const fetchDashboard = useCallback(async () => {
    const [emps, punchList] = await Promise.all([listEmployees(), listPunches()])
    return {
      emps,
      punchList: [...punchList].sort((a, b) => b.criadoEm.localeCompare(a.criadoEm)),
    }
  }, [])

  useEffect(() => {
    let active = true
    fetchDashboard()
      .then(({ emps, punchList }) => {
        if (!active) return
        setEmployees(emps)
        setPunches(punchList)
        setError(null)
      })
      .catch((err) => {
        if (active) setError(err.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [fetchDashboard])

  const handleRefresh = async () => {
    setLoading(true)
    setError(null)
    try {
      const { emps, punchList } = await fetchDashboard()
      setEmployees(emps)
      setPunches(punchList)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleSeedDemo = async () => {
    setLoading(true)
    setError(null)
    try {
      await seedDemoData()
      const { emps, punchList } = await fetchDashboard()
      setEmployees(emps)
      setPunches(punchList)
      setFeedback('Dados de demonstração carregados com sucesso.')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const confirmDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await deleteEmployee(deleteTarget.id)
      const { emps, punchList } = await fetchDashboard()
      setEmployees(emps)
      setPunches(punchList)
      setFeedback(`Profissional ${deleteTarget.nome} removido.`)
      setDeleteTarget(null)
    } catch (err) {
      setError(err.message)
    } finally {
      setDeleting(false)
    }
  }

  const filteredPunches = useMemo(() => {
    const q = punchQuery.trim().toLowerCase()
    if (!q) return punches
    return punches.filter(
      (p) =>
        p.nome.toLowerCase().includes(q) ||
        String(p.tipo).toLowerCase().includes(q) ||
        formatMethodLabel(p.metodo).toLowerCase().includes(q)
    )
  }, [punches, punchQuery])

  const filteredEmployees = useMemo(() => {
    const q = empQuery.trim().toLowerCase()
    if (!q) return employees
    return employees.filter(
      (e) =>
        e.nome.toLowerCase().includes(q) ||
        String(e.cargo || '').toLowerCase().includes(q) ||
        String(e.codigo).toLowerCase().includes(q)
    )
  }, [employees, empQuery])

  const withBiometrics = useMemo(
    () => employees.filter((e) => Boolean(e.faceDescriptor)).length,
    [employees]
  )

  const latestPunchTime = punches.length > 0 ? formatTimeBR(punches[0].criadoEm) : '—'

  return (
    <div className="page-shell">
      <div className="page-header">
        <div>
          <h1 className="page-title">Painel Administrativo</h1>
          <p className="page-subtitle">
            Monitoramento das marcações de hoje e gerenciamento da base de colaboradores.
          </p>
        </div>
        <div className="page-actions">
          {USE_MOCK && employees.length === 0 && (
            <button type="button" className="btn btn-secondary" disabled={loading} onClick={handleSeedDemo}>
              Popular dados de exemplo
            </button>
          )}
          <button type="button" className="btn btn-secondary" disabled={loading} onClick={handleRefresh}>
            <IconRefresh size={16} />
            {loading ? 'Atualizando…' : 'Atualizar'}
          </button>
          <Link to="/cadastro" className="btn btn-primary">
            <IconUserPlus size={16} />
            Novo profissional
          </Link>
        </div>
      </div>

      {error && (
        <div className="alert error" role="alert">
          <div className="alert-body">
            <span className="alert-icon">
              <IconAlertCircle size={18} />
            </span>
            <span>{error}</span>
          </div>
        </div>
      )}

      {feedback && (
        <div className="alert success" role="status" aria-live="polite">
          <div className="alert-body">
            <span className="alert-icon">
              <IconCheckCircle size={18} />
            </span>
            <span>{feedback}</span>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setFeedback(null)}>
            Fechar
          </button>
        </div>
      )}

      {/* KPI Strip */}
      <section className="kpi-grid" aria-label="Indicadores operacionais">
        <div className="kpi-card">
          <div>
            <p className="kpi-label">Registros hoje</p>
            <p className="kpi-value">{punches.length}</p>
            <p className="kpi-sub">Batidas computadas no dia</p>
          </div>
          <div className="kpi-icon">
            <IconClock size={20} />
          </div>
        </div>

        <div className="kpi-card">
          <div>
            <p className="kpi-label">Colaboradores</p>
            <p className="kpi-value">{employees.length}</p>
            <p className="kpi-sub">Cadastrados no sistema</p>
          </div>
          <div className="kpi-icon slate">
            <IconUsers size={20} />
          </div>
        </div>

        <div className="kpi-card">
          <div>
            <p className="kpi-label">Com biometria facial</p>
            <p className="kpi-value">
              {withBiometrics}/{employees.length}
            </p>
            <p className="kpi-sub">
              {employees.length > 0
                ? `${Math.round((withBiometrics / employees.length) * 100)}% da equipe habilitada`
                : 'Nenhum colaborador'}
            </p>
          </div>
          <div className="kpi-icon green">
            <IconShieldCheck size={20} />
          </div>
        </div>

        <div className="kpi-card">
          <div>
            <p className="kpi-label">Última marcação</p>
            <p className="kpi-value mono">{latestPunchTime}</p>
            <p className="kpi-sub">{punches.length > 0 ? punches[0].nome : 'Aguardando registros'}</p>
          </div>
          <div className="kpi-icon slate">
            <IconScanFace size={20} />
          </div>
        </div>
      </section>

      {/* Today's Punches Table */}
      <section className="panel" aria-label="Registros de hoje">
        <div className="panel-header">
          <div className="panel-title-group">
            <div>
              <h2 className="panel-title">Registros de Hoje</h2>
              <p className="panel-subtitle">Linha do tempo das entradas e saídas registradas na data atual.</p>
            </div>
            <span className="count-pill">{filteredPunches.length}</span>
          </div>

          <div className="search-wrap">
            <span className="search-icon">
              <IconSearch size={15} />
            </span>
            <input
              type="search"
              className="search-input"
              aria-label="Filtrar registros de hoje"
              placeholder="Buscar profissional ou método…"
              value={punchQuery}
              onChange={(e) => setPunchQuery(e.target.value)}
            />
          </div>
        </div>

        {filteredPunches.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">
              <IconClock size={20} />
            </div>
            <p className="empty-title">
              {punches.length === 0 ? 'Nenhum registro efetuado hoje' : 'Nenhum registro corresponde à busca'}
            </p>
            <p className="empty-desc">
              {punches.length === 0
                ? 'As marcações realizadas no terminal aparecerão aqui em tempo real.'
                : 'Tente limpar ou ajustar o termo pesquisado.'}
            </p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Horário</th>
                  <th>Profissional</th>
                  <th>Tipo</th>
                  <th>Método de Validação</th>
                </tr>
              </thead>
              <tbody>
                {filteredPunches.map((p) => (
                  <tr key={p.id}>
                    <td className="mono">{formatTimeBR(p.criadoEm)}</td>
                    <td>
                      <div className="emp-cell">
                        <span className="avatar" aria-hidden="true">
                          {getInitials(p.nome)}
                        </span>
                        <span className="emp-name">{p.nome}</span>
                      </div>
                    </td>
                    <td>
                      <span className={`badge ${p.tipo}`}>
                        {p.tipo === 'entrada' ? 'Entrada' : 'Saída'}
                      </span>
                    </td>
                    <td>
                      <span className={`badge ${isFacialMethod(p.metodo) ? 'facial' : 'neutral'}`}>
                        {formatMethodLabel(p.metodo)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Employees Table */}
      <section className="panel" aria-label="Profissionais cadastrados">
        <div className="panel-header">
          <div className="panel-title-group">
            <div>
              <h2 className="panel-title">Profissionais Cadastrados</h2>
              <p className="panel-subtitle">Colaboradores autorizados a registrar ponto por biometria ou código.</p>
            </div>
            <span className="count-pill">{filteredEmployees.length}</span>
          </div>

          <div className="search-wrap">
            <span className="search-icon">
              <IconSearch size={15} />
            </span>
            <input
              type="search"
              className="search-input"
              aria-label="Filtrar profissionais cadastrados"
              placeholder="Buscar nome, cargo ou código…"
              value={empQuery}
              onChange={(e) => setEmpQuery(e.target.value)}
            />
          </div>
        </div>

        {filteredEmployees.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">
              <IconUsers size={20} />
            </div>
            <p className="empty-title">
              {employees.length === 0 ? 'Nenhum profissional cadastrado' : 'Nenhum profissional encontrado'}
            </p>
            <p className="empty-desc">
              {employees.length === 0
                ? 'Cadastre colaboradores manualmente ou carregue os dados de demonstração.'
                : 'Nenhum registro corresponde ao filtro informado.'}
            </p>
            {employees.length === 0 && (
              <div className="page-actions">
                <Link to="/cadastro" className="btn btn-primary btn-sm">
                  <IconUserPlus size={15} />
                  Cadastrar profissional
                </Link>
                {USE_MOCK && (
                  <button type="button" className="btn btn-secondary btn-sm" onClick={handleSeedDemo}>
                    Popular dados de exemplo
                  </button>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Profissional</th>
                  <th>Cargo / Função</th>
                  <th>Código</th>
                  <th>Biometria Facial</th>
                  <th className="actions-col">Ações</th>
                </tr>
              </thead>
              <tbody>
                {filteredEmployees.map((e) => (
                  <tr key={e.id}>
                    <td>
                      <div className="emp-cell">
                        <span className="avatar" aria-hidden="true">
                          {getInitials(e.nome)}
                        </span>
                        <span className="emp-name">{e.nome}</span>
                      </div>
                    </td>
                    <td>{e.cargo || '—'}</td>
                    <td>
                      <span className="code-badge">{e.codigo}</span>
                    </td>
                    <td>
                      <span className={`badge ${e.faceDescriptor ? 'entrada' : 'neutral'}`}>
                        {e.faceDescriptor ? 'Cadastrada' : 'Não cadastrada'}
                      </span>
                    </td>
                    <td className="actions-col">
                      <button
                        type="button"
                        className="btn btn-danger-outline btn-sm"
                        onClick={() => setDeleteTarget(e)}
                        aria-label={`Excluir ${e.nome}`}
                      >
                        <IconTrash size={14} />
                        Excluir
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Remover profissional"
        description={
          deleteTarget
            ? `Tem certeza que deseja excluir ${deleteTarget.nome} (código ${deleteTarget.codigo})? Esta ação remove o vínculo biométrico do terminal.`
            : ''
        }
        confirmLabel="Excluir profissional"
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  )
}
