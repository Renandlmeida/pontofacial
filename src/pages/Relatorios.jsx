import { useCallback, useEffect, useMemo, useState } from 'react'
import { listPunchesRange, listEmployees, seedDemoData, USE_MOCK } from '../api'
import {
  getInitials,
  formatTimeBR,
  formatDateBR,
  formatMethodLabel,
  isFacialMethod,
} from '../utils/format'
import {
  IconUsers,
  IconClock,
  IconChart,
  IconDownload,
  IconRefresh,
  IconSearch,
  IconAlertCircle,
} from '../components/Icons'

const isoDay = (d) => d.toISOString().slice(0, 10)

function firstOfMonth() {
  const d = new Date()
  return isoDay(new Date(d.getFullYear(), d.getMonth(), 1))
}

function todayStr() {
  return isoDay(new Date())
}

function daysAgoStr(days) {
  const d = new Date()
  d.setDate(d.getDate() - days)
  return isoDay(d)
}

// horas trabalhadas estimadas: última batida - primeira batida de cada dia
function computeStats(punches, employees) {
  const byEmpDay = {}
  for (const p of punches) {
    const day = p.criadoEm.slice(0, 10)
    const key = `${p.funcionarioId}|${day}`
    ;(byEmpDay[key] ??= []).push(p)
  }

  const stats = {}
  for (const key of Object.keys(byEmpDay)) {
    const [empId, day] = key.split('|')
    const list = byEmpDay[key].sort((a, b) => a.criadoEm.localeCompare(b.criadoEm))
    const first = new Date(list[0].criadoEm)
    const last = new Date(list[list.length - 1].criadoEm)
    const hours = (last - first) / 3600000
    const s = (stats[empId] ??= { registros: 0, dias: new Set(), horas: 0 })
    s.registros += list.length
    s.dias.add(day)
    if (list.length >= 2) s.horas += hours
  }

  return employees.map((e) => {
    const s = stats[e.id] || { registros: 0, dias: new Set(), horas: 0 }
    return {
      id: e.id,
      nome: e.nome,
      cargo: e.cargo || '—',
      registros: s.registros,
      dias: s.dias.size,
      horas: s.horas,
    }
  })
}

const fmtHoras = (h) => (h > 0 ? `${h.toFixed(1)}h` : '—')

export default function Relatorios() {
  const [de, setDe] = useState(firstOfMonth)
  const [ate, setAte] = useState(todayStr)
  const [punches, setPunches] = useState([])
  const [employees, setEmployees] = useState([])
  const [query, setQuery] = useState('')
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(true)

  const fetchRange = useCallback(async (start, end) => {
    const [p, emps] = await Promise.all([listPunchesRange(start, end), listEmployees()])
    return {
      punches: [...p].sort((a, b) => b.criadoEm.localeCompare(a.criadoEm)),
      employees: emps,
    }
  }, [])

  useEffect(() => {
    let active = true
    fetchRange(de, ate)
      .then((data) => {
        if (!active) return
        setPunches(data.punches)
        setEmployees(data.employees)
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
  }, [de, ate, fetchRange])

  const handleRefresh = async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await fetchRange(de, ate)
      setPunches(data.punches)
      setEmployees(data.employees)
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
      const data = await fetchRange(de, ate)
      setPunches(data.punches)
      setEmployees(data.employees)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const stats = useMemo(() => computeStats(punches, employees), [punches, employees])

  const filteredStats = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return stats
    return stats.filter(
      (s) => s.nome.toLowerCase().includes(q) || s.cargo.toLowerCase().includes(q)
    )
  }, [stats, query])

  const filteredPunches = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return punches
    return punches.filter(
      (p) =>
        p.nome.toLowerCase().includes(q) ||
        formatMethodLabel(p.metodo).toLowerCase().includes(q)
    )
  }, [punches, query])

  const totais = useMemo(() => {
    const ativos = new Set(punches.map((p) => p.funcionarioId)).size
    const horas = stats.reduce((s, r) => s + r.horas, 0)
    return {
      registros: punches.length,
      profissionais: ativos,
      horas,
      media: ativos > 0 ? horas / ativos : 0,
    }
  }, [punches, stats])

  const exportCsv = () => {
    const header = ['Data', 'Hora', 'Profissional', 'Tipo', 'Método']
    const rows = filteredPunches.map((p) => [
      formatDateBR(p.criadoEm),
      formatTimeBR(p.criadoEm),
      `"${String(p.nome).replaceAll('"', '""')}"`,
      p.tipo === 'entrada' ? 'Entrada' : 'Saída',
      formatMethodLabel(p.metodo),
    ])
    const csv = '\uFEFF' + [header.join(';'), ...rows.map((r) => r.join(';'))].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `relatorio-ponto_${de}_a_${ate}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const today = todayStr()
  const weekStart = daysAgoStr(6)
  const monthStart = firstOfMonth()

  return (
    <div className="page-shell">
      <div className="page-header">
        <div>
          <h1 className="page-title">Relatórios de Ponto</h1>
          <p className="page-subtitle">
            Consolidação de horas trabalhadas, assiduidade e auditoria de marcações por período.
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
          <button
            type="button"
            className="btn btn-primary"
            disabled={filteredPunches.length === 0}
            onClick={exportCsv}
          >
            <IconDownload size={16} />
            Exportar CSV
          </button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <section className="panel" aria-label="Filtros do relatório">
        <div className="toolbar">
          <div className="filter-group">
            <div className="filter-field">
              <span>Período rápido</span>
              <div className="preset-group" role="group" aria-label="Atalhos de período">
                <button
                  type="button"
                  className={`preset-btn ${de === today && ate === today ? 'active' : ''}`}
                  onClick={() => {
                    setDe(today)
                    setAte(today)
                  }}
                >
                  Hoje
                </button>
                <button
                  type="button"
                  className={`preset-btn ${de === weekStart && ate === today ? 'active' : ''}`}
                  onClick={() => {
                    setDe(weekStart)
                    setAte(today)
                  }}
                >
                  7 dias
                </button>
                <button
                  type="button"
                  className={`preset-btn ${de === monthStart && ate === today ? 'active' : ''}`}
                  onClick={() => {
                    setDe(monthStart)
                    setAte(today)
                  }}
                >
                  Este mês
                </button>
              </div>
            </div>

            <label className="filter-field">
              <span>De</span>
              <input
                type="date"
                className="filter-input"
                value={de}
                max={ate}
                onChange={(e) => setDe(e.target.value)}
              />
            </label>

            <label className="filter-field">
              <span>Até</span>
              <input
                type="date"
                className="filter-input"
                value={ate}
                min={de}
                onChange={(e) => setAte(e.target.value)}
              />
            </label>
          </div>

          <div className="search-wrap">
            <span className="search-icon">
              <IconSearch size={15} />
            </span>
            <input
              type="search"
              className="search-input"
              aria-label="Filtrar por profissional"
              placeholder="Filtrar por profissional…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
        </div>
      </section>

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

      {/* KPI Summary Cards */}
      <section className="kpi-grid" aria-label="Resumo consolidado">
        <div className="kpi-card">
          <div>
            <p className="kpi-label">Profissionais ativos</p>
            <p className="kpi-value">{totais.profissionais}</p>
            <p className="kpi-sub">Com registro no período</p>
          </div>
          <div className="kpi-icon slate">
            <IconUsers size={20} />
          </div>
        </div>

        <div className="kpi-card">
          <div>
            <p className="kpi-label">Total de marcações</p>
            <p className="kpi-value">{totais.registros}</p>
            <p className="kpi-sub">Entradas e saídas</p>
          </div>
          <div className="kpi-icon">
            <IconChart size={20} />
          </div>
        </div>

        <div className="kpi-card">
          <div>
            <p className="kpi-label">Horas trabalhadas</p>
            <p className="kpi-value">{fmtHoras(totais.horas)}</p>
            <p className="kpi-sub">Estimativa no período</p>
          </div>
          <div className="kpi-icon green">
            <IconClock size={20} />
          </div>
        </div>

        <div className="kpi-card">
          <div>
            <p className="kpi-label">Média por profissional</p>
            <p className="kpi-value">{fmtHoras(totais.media)}</p>
            <p className="kpi-sub">Carga média registrada</p>
          </div>
          <div className="kpi-icon slate">
            <IconClock size={20} />
          </div>
        </div>
      </section>

      {/* Summary by Employee */}
      <section className="panel" aria-label="Resumo por profissional">
        <div className="panel-header">
          <div className="panel-title-group">
            <div>
              <h2 className="panel-title">Resumo por Profissional</h2>
              <p className="panel-subtitle">
                Consolidado de dias trabalhados e carga horária estimada entre {formatDateBR(de)} e {formatDateBR(ate)}.
              </p>
            </div>
            <span className="count-pill">{filteredStats.length}</span>
          </div>
        </div>

        {filteredStats.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">
              <IconUsers size={20} />
            </div>
            <p className="empty-title">Nenhum dado encontrado no período</p>
            <p className="empty-desc">
              Ajuste o intervalo de datas ou cadastre colaboradores para visualizar o consolidado.
            </p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Profissional</th>
                  <th>Cargo / Função</th>
                  <th className="num">Dias</th>
                  <th className="num">Registros</th>
                  <th className="num">Horas Estimadas</th>
                </tr>
              </thead>
              <tbody>
                {filteredStats.map((s) => (
                  <tr key={s.id}>
                    <td>
                      <div className="emp-cell">
                        <span className="avatar" aria-hidden="true">
                          {getInitials(s.nome)}
                        </span>
                        <span className="emp-name">{s.nome}</span>
                      </div>
                    </td>
                    <td>{s.cargo}</td>
                    <td className="num">{s.dias}</td>
                    <td className="num">{s.registros}</td>
                    <td className="num hours-strong">{fmtHoras(s.horas)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Detailed Punch Log */}
      <section className="panel" aria-label="Registros do período">
        <div className="panel-header">
          <div className="panel-title-group">
            <div>
              <h2 className="panel-title">Histórico Detalhado do Período</h2>
              <p className="panel-subtitle">Auditoria completa das batidas efetuadas no intervalo selecionado.</p>
            </div>
            <span className="count-pill">{filteredPunches.length}</span>
          </div>
        </div>

        {filteredPunches.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">
              <IconClock size={20} />
            </div>
            <p className="empty-title">Nenhum registro no período selecionado</p>
            <p className="empty-desc">
              Tente ampliar o filtro de datas para visualizar batidas anteriores.
            </p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Data</th>
                  <th>Horário</th>
                  <th>Profissional</th>
                  <th>Tipo</th>
                  <th>Método</th>
                </tr>
              </thead>
              <tbody>
                {filteredPunches.map((p) => (
                  <tr key={p.id}>
                    <td className="mono">{formatDateBR(p.criadoEm)}</td>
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
    </div>
  )
}
