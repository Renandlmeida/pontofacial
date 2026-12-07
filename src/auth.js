import { reactive } from 'vue'
import { autenticarFuncionario, loginAdmin, USE_MOCK } from './api'

// Autenticação.
// - Real: quando VITE_API_URL está definido, o login é feito via API Django
//   (JWT): POST /auth/admin e POST /auth/funcionario — ver api.js.
// - Mock: sem VITE_API_URL, usa credenciais locais (demonstração).
// Duas sessões independentes em sessionStorage — expiram ao fechar o navegador.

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

function restore(key, target, pick) {
  try {
    const raw = sessionStorage.getItem(key)
    if (raw) {
      const data = JSON.parse(raw)
      Object.assign(target, pick(data))
    }
  } catch {
    sessionStorage.removeItem(key)
  }
}

restore(ADMIN_SESSION_KEY, authUser, (u) => ({ email: u.email, nome: u.nome }))
restore(FUNC_SESSION_KEY, funcUser, (u) => ({
  id: u.id,
  nome: u.nome,
  cargo: u.cargo,
  cpf: u.cpf,
  departamento: u.departamento,
  tipoAcesso: u.tipoAcesso,
}))

export function isLoggedIn() {
  return Boolean(authUser.email)
}

export function funcLoggedIn() {
  return Boolean(funcUser.id)
}

export function anySession() {
  return isLoggedIn() || funcLoggedIn()
}

// ---------- admin ----------

export async function login(email, senha) {
  if (!USE_MOCK) {
    const usuario = await loginAdmin(email, senha)
    const user = {
      email: usuario.email || String(email).trim().toLowerCase(),
      nome: usuario.nome || ADMIN_PROFILE.nome,
      loginEm: new Date().toISOString(),
    }
    sessionStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(user))
    Object.assign(authUser, user)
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
  sessionStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(user))
  Object.assign(authUser, user)
  return user
}

export function logout() {
  sessionStorage.removeItem(ADMIN_SESSION_KEY)
  authUser.email = null
  authUser.nome = null
}

// ---------- funcionário ----------

export async function loginFuncionario(cpf, senha) {
  const funcionario = await autenticarFuncionario(cpf, senha)
  const session = { ...funcionario, loginEm: new Date().toISOString() }
  sessionStorage.setItem(FUNC_SESSION_KEY, JSON.stringify(session))
  Object.assign(funcUser, session)
  return session
}

export function logoutFuncionario() {
  sessionStorage.removeItem(FUNC_SESSION_KEY)
  funcUser.id = null
  funcUser.nome = null
  funcUser.cargo = null
  funcUser.cpf = null
  funcUser.departamento = null
  funcUser.tipoAcesso = null
}
