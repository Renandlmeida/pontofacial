import { useEffect } from 'react'
import { BrowserRouter, Routes, Route, NavLink, Link } from 'react-router-dom'
import Ponto from './pages/Ponto'
import Cadastro from './pages/Cadastro'
import Admin from './pages/Admin'
import Relatorios from './pages/Relatorios'
import { loadModels } from './face'
import { USE_MOCK } from './api'
import {
  BrandLogo,
  IconScanFace,
  IconUserPlus,
  IconDashboard,
  IconChart,
} from './components/Icons'
import './index.css'

export default function App() {
  // Aquece o cache dos modelos de IA em background ao abrir o app
  useEffect(() => {
    loadModels().catch(() => {})
  }, [])

  return (
    <BrowserRouter>
      <a className="skip-link" href="#conteudo-principal">
        Ir para o conteúdo principal
      </a>

      <header className="topbar">
        <div className="topbar-inner">
          <Link to="/" className="brand" aria-label="PontoFacial — Ir para o terminal de ponto">
            <span className="brand-mark">
              <BrandLogo size={24} />
            </span>
            <span className="brand-text">
              <span className="brand-name" translate="no">
                PontoFacial
              </span>
              <span className="brand-sub">Controle Biométrico</span>
            </span>
          </Link>

          <nav className="topbar-nav" aria-label="Navegação principal">
            <NavLink to="/" end className={({ isActive }) => `topbar-link ${isActive ? 'active' : ''}`}>
              <IconScanFace size={17} />
              <span>Registrar Ponto</span>
            </NavLink>
            <NavLink to="/cadastro" className={({ isActive }) => `topbar-link ${isActive ? 'active' : ''}`}>
              <IconUserPlus size={17} />
              <span>Cadastro</span>
            </NavLink>
            <NavLink to="/admin" className={({ isActive }) => `topbar-link ${isActive ? 'active' : ''}`}>
              <IconDashboard size={17} />
              <span>Painel Admin</span>
            </NavLink>
            <NavLink to="/relatorios" className={({ isActive }) => `topbar-link ${isActive ? 'active' : ''}`}>
              <IconChart size={17} />
              <span>Relatórios</span>
            </NavLink>
          </nav>

          <div className="topbar-meta">
            <span
              className="env-pill"
              title={
                USE_MOCK
                  ? 'Modo demonstração ativo: registros armazenados localmente no navegador'
                  : 'Conectado ao servidor corporativo'
              }
            >
              <span className={`env-dot ${USE_MOCK ? '' : 'live'}`} aria-hidden="true" />
              {USE_MOCK ? 'Modo Demo · Local' : 'Servidor Conectado'}
            </span>
          </div>
        </div>
      </header>

      <main id="conteudo-principal" className="main-content">
        <Routes>
          <Route path="/" element={<Ponto />} />
          <Route path="/cadastro" element={<Cadastro />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="/relatorios" element={<Relatorios />} />
        </Routes>
      </main>
    </BrowserRouter>
  )
}
