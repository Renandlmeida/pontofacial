import { reactive } from 'vue'
import { autenticarFuncionario } from './api'

// Autenticação.
// - Real: quando VITE_AUTH_URL está definido, o login é feito via API Django
//   (JWT): POST /auth/admin e POST /auth/funcionario.
// - Mock: sem VITE_AUTH_URL, usa credenciais locais (demonstração).
// Duas sessões independentes em sessionStorage — expiram ao fechar o navegador.
// TODO: enviar o access token nas chamadas autenticadas da API (api.js).

const AUTH_BASE = (import.meta.env.VITE_AUTH_URL || '').replace(/\/+$/, '')
export const AUTH_REAL = Boolean(AUTH_BASE)

const ADMIN_SESSION_KEY = 'pontofacial_admin_session'
const FUNC_SESSION_KEY = 'pontofacial_func_session'

const ADMIN_CREDENTIALS = {
  email: 'superadmin@example.com',
  senha: 'admin123',
}

export const ADMIN_PROFILE = {
  nome: 'Super Admin',
  cargo: 'Administrador do Sistema',
}

// Estado reativo compartilhado entre páginas
export const authUser = reactive({ email: null, nome: null })
export const funcUser = reactive({ id: null, nome: null, cargo: null, cpf: null, departamento: null, tipoAcesso: null })

// Tokens JWT da sessão ativa (não reativos — uso interno + getAccessToken)
const tokens = {
  admin: { access: null, refresh: null },
  func: { access: null, refresh: null },
}

function persist(key, data) {
  sessionStorage.setItem(key, JSON.stringify(data))
}

function restore(key, target, pick, bag) {
  try {
    const raw = sessionStorage.getItem(key)
    if (!raw) return
    const data = JSON.parse(raw)
    Object.assign(target, pick(data))
    if (data.access) bag.access = data.access
    if (data.refresh) bag.refresh = data.refresh
  } catch {
    sessionStorage.removeItem(key)
  }
}

restore(ADMIN_SESSION_KEY, authUser, (u) => ({ email: u.email, nome: u.nome }), tokens.admin)
restore(
  FUNC_SESSION_KEY,
  funcUser,
  (u) => ({
    id: u.id,
    nome: u.nome,
    cargo: u.cargo,
    cpf: u.cpf,
    departamento: u.departamento,
    tipoAcesso: u.tipoAcesso,
  }),
  tokens.func
)

export function isLoggedIn() {
  return Boolean(authUser.email)
}

export function funcLoggedIn() {
  return Boolean(funcUser.id)
}

export function anySession() {
  return isLoggedIn() || funcLoggedIn()
}

// Access token da sessão ativa (admin tem precedência)
export function getAccessToken() {
  if (isLoggedIn()) return tokens.admin.access
  if (funcLoggedIn()) return tokens.func.access
  return null
}

// Renova o access token via /auth/refresh. Retorna o novo token ou null.
export async function refreshAccessToken() {
  if (!AUTH_REAL) return getAccessToken()
  const isAdmin = isLoggedIn()
  const bag = isAdmin ? tokens.admin : tokens.func
  const key = isAdmin ? ADMIN_SESSION_KEY : FUNC_SESSION_KEY
  if (!bag.refresh) return null
  try {
    const res = await fetch(`${AUTH_BASE}/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh: bag.refresh }),
    })
    if (!res.ok) return null
    const data = await res.json()
    bag.access = data.access
    try {
      const raw = JSON.parse(sessionStorage.getItem(key) || '{}')
      raw.access = data.access
      sessionStorage.setItem(key, JSON.stringify(raw))
    } catch {
      /* sessão já removida */
    }
    return data.access
  } catch {
    return null
  }
}

// ---------- chamadas HTTP de autenticação ----------

async function authRequest(path, body) {
  let res
  try {
    res = await fetch(`${AUTH_BASE}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
  } catch {
    throw new Error('Não foi possível conectar ao servidor de autenticação. Verifique se o backend está no ar.')
  }
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error(data.detail || data.message || data.error || `Erro ${res.status}`)
  }
  return data
}

// ---------- admin ----------

export async function login(email, senha) {
  if (AUTH_REAL) {
    const data = await authRequest('/admin', {
      email: String(email || '').trim(),
      senha,
    })
    const user = {
      email: data.usuario?.email || String(email || '').trim().toLowerCase(),
      nome: data.usuario?.nome || ADMIN_PROFILE.nome,
      access: data.access,
      refresh: data.refresh,
      loginEm: new Date().toISOString(),
    }
    persist(ADMIN_SESSION_KEY, user)
    tokens.admin = { access: data.access, refresh: data.refresh }
    Object.assign(authUser, { email: user.email, nome: user.nome })
    return user
  }

  // Simula latência de rede enquanto não há backend
  await new Promise((r) => setTimeout(r, 350))

  const normalized = String(email || '').trim().toLowerCase()
  if (normalized !== ADMIN_CREDENTIALS.email || senha !== ADMIN_CREDENTIALS.senha) {
    throw new Error('E-mail ou senha inválidos. Verifique as credenciais e tente novamente.')
  }

  const user = {
    email: ADMIN_CREDENTIALS.email,
    nome: ADMIN_PROFILE.nome,
    loginEm: new Date().toISOString(),
  }
  persist(ADMIN_SESSION_KEY, user)
  Object.assign(authUser, user)
  return user
}

export function logout() {
  sessionStorage.removeItem(ADMIN_SESSION_KEY)
  tokens.admin = { access: null, refresh: null }
  authUser.email = null
  authUser.nome = null
}

// ---------- funcionário ----------

export async function loginFuncionario(cpf, senha) {
  if (AUTH_REAL) {
    const data = await authRequest('/funcionario', { cpf, senha })
    const session = {
      id: data.id,
      nome: data.nome,
      cargo: data.cargo,
      departamento: data.departamento,
      cpf: data.cpf,
      tipoAcesso: data.tipoAcesso,
      access: data.access,
      refresh: data.refresh,
      loginEm: new Date().toISOString(),
    }
    persist(FUNC_SESSION_KEY, session)
    tokens.func = { access: data.access, refresh: data.refresh }
    Object.assign(funcUser, session)
    return session
  }

  const funcionario = await autenticarFuncionario(cpf, senha)
  const session = { ...funcionario, loginEm: new Date().toISOString() }
  persist(FUNC_SESSION_KEY, session)
  Object.assign(funcUser, session)
  return session
}

export function logoutFuncionario() {
  sessionStorage.removeItem(FUNC_SESSION_KEY)
  tokens.func = { access: null, refresh: null }
  funcUser.id = null
  funcUser.nome = null
  funcUser.cargo = null
  funcUser.cpf = null
  funcUser.departamento = null
  funcUser.tipoAcesso = null
}
