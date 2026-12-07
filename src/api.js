// Cliente da API do backend.
// Configure VITE_API_URL no arquivo .env (ex.: VITE_API_URL=http://localhost:3000/api)
// Enquanto o backend não existir, deixe VITE_API_URL vazio para usar o modo mock
// (dados salvos no localStorage do navegador).

import { apenasDigitos, cpfValido, gerarSenhaTemporaria } from './utils/cpf'

const BASE = import.meta.env.VITE_API_URL || ''
export const USE_MOCK = !BASE || import.meta.env.VITE_MOCK === 'true'

// ---------- tokens JWT ----------
const LS_ACCESS = 'pontofacial_access_token'
const LS_REFRESH = 'pontofacial_refresh_token'

export function setTokens({ access, refresh }) {
  if (access) localStorage.setItem(LS_ACCESS, access)
  if (refresh) localStorage.setItem(LS_REFRESH, refresh)
}

export function clearTokens() {
  localStorage.removeItem(LS_ACCESS)
  localStorage.removeItem(LS_REFRESH)
}

function getAccessToken() {
  return localStorage.getItem(LS_ACCESS)
}

async function refreshAccessToken() {
  const refresh = localStorage.getItem(LS_REFRESH)
  if (!refresh) return false
  try {
    const res = await fetch(`${BASE}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh }),
    })
    if (!res.ok) return false
    const data = await res.json()
    if (data.access) localStorage.setItem(LS_ACCESS, data.access)
    return Boolean(data.access)
  } catch {
    return false
  }
}

// ---------- helpers ----------

const LS_KEY = 'sistema_ponto_mock'
// Incrementar quando o formato dos dados mudar — dados antigos são descartados
const LS_VERSION = 2

function loadMock() {
  try {
    const state = JSON.parse(localStorage.getItem(LS_KEY)) || {}
    if (state.v !== LS_VERSION) {
      return { employees: [], punches: [], funcionarios: [] }
    }
    // employees e funcionarios são a mesma lista unificada;
    // usa employees como fonte (funcionarios é mantido por compatibilidade)
    const unified = state.employees?.length ? state.employees : state.funcionarios || []
    // Remove duplicatas por id ou CPF (dados antigos podiam estar corrompidos)
    const seenIds = new Set()
    const seenCpfs = new Set()
    const deduped = unified.filter((e) => {
      if (!e || seenIds.has(e.id)) return false
      const cpf = e.cpf ? apenasDigitos(e.cpf) : null
      if (cpf && seenCpfs.has(cpf)) return false
      seenIds.add(e.id)
      if (cpf) seenCpfs.add(cpf)
      return true
    })
    return {
      employees: deduped,
      punches: state.punches || [],
      funcionarios: deduped,
    }
  } catch {
    return { employees: [], punches: [], funcionarios: [] }
  }
}

function saveMock(state) {
  // Sincroniza employees e funcionarios (mesma lista unificada)
  const unified = state.employees || state.funcionarios || []
  localStorage.setItem(LS_KEY, JSON.stringify({
    v: LS_VERSION,
    employees: unified,
    punches: state.punches || [],
    funcionarios: unified,
  }))
}

const uid = () => Math.random().toString(36).slice(2) + Date.now().toString(36)
const today = () => new Date().toISOString().slice(0, 10)

function descriptorDistance(a, b) {
  // distância euclidiana entre descritores faciais (128 floats)
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return Infinity
  let sum = 0
  for (let i = 0; i < a.length; i++) sum += (a[i] - b[i]) ** 2
  return Math.sqrt(sum)
}

function matchFaceMock(descriptor) {
  const { employees } = loadMock()
  let best = null
  let bestDist = Infinity
  for (const emp of employees) {
    if (!emp.faceDescriptor) continue
    const d = descriptorDistance(descriptor, emp.faceDescriptor)
    if (d < bestDist) {
      bestDist = d
      best = emp
    }
  }
  // limiar usual do face-api.js: ~0.6
  return best && bestDist < 0.6 ? best : null
}

// ---------- API real ----------

async function req(path, options = {}, retry = true) {
  const token = getAccessToken()
  const res = await fetch(`${BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
    ...options,
  })
  // Token expirado: tenta renovar uma vez e repete a chamada
  if (res.status === 401 && retry && (await refreshAccessToken())) {
    return req(path, options, false)
  }
  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    throw new Error(body.detail || body.message || body.error || `Erro ${res.status}`)
  }
  return res.json()
}

// ---------- funções públicas (mock ou real) ----------

export async function listEmployees() {
  if (USE_MOCK) return loadMock().employees
  // Backend separa Funcionario (RH) de Employee (ponto); a listagem unificada
  // usa /funcionarios, que tem todos os campos que as telas precisam
  const list = await req('/funcionarios')
  return list.map(mapFuncionarioApi)
}

export async function createEmployee({ nome, cargo, codigo, faceDescriptor }) {
  if (USE_MOCK) {
    const state = loadMock()
    const emp = { id: uid(), nome, cargo, codigo, faceDescriptor }
    state.employees.push(emp)
    saveMock(state)
    return emp
  }
  return req('/employees', { method: 'POST', body: JSON.stringify({ nome, cargo, codigo, faceDescriptor }) })
}

export async function deleteEmployee(id) {
  if (USE_MOCK) {
    const state = loadMock()
    state.employees = state.employees.filter((e) => e.id !== id)
    state.funcionarios = state.employees // mesma referência
    saveMock(state)
    return
  }
  // A lista unificada vem de /funcionarios — exclui por lá
  return req(`/funcionarios/${id}`, { method: 'DELETE' })
}

export async function punch({ tipo, codigo, faceDescriptor, liveness, localizacao }) {
  if (USE_MOCK) {
    const state = loadMock()
    let emp = null
    let metodo = null
    if (faceDescriptor) {
      emp = matchFaceMock(faceDescriptor)
      if (emp) metodo = liveness ? 'facial+liveness' : 'facial'
    }
    if (!emp && codigo) {
      emp = state.employees.find((e) => e.codigo === codigo || e.id.slice(-4) === codigo)
      if (emp) metodo = 'codigo'
    }
    if (!emp) throw new Error('Profissional não identificado')
    const reg = {
      id: uid(),
      funcionarioId: emp.id,
      nome: emp.nome,
      tipo,
      metodo,
      criadoEm: new Date().toISOString(),
      localizacao: localizacao || null,
    }
    state.punches.push(reg)
    saveMock(state)
    return { funcionario: emp, registro: reg }
  }
  const punch = await req('/punches', { method: 'POST', body: JSON.stringify({ tipo, codigo, faceDescriptor, liveness, localizacao }) })
  // Backend retorna o Punch direto; normaliza para o formato { funcionario, registro }
  return {
    funcionario: { id: punch.funcionarioId, nome: punch.nome },
    registro: punch,
  }
}

export async function listPunches(data = today()) {
  if (USE_MOCK) {
    return loadMock().punches.filter((p) => p.criadoEm.slice(0, 10) === data)
  }
  return req(`/punches?data=${data}`)
}

// Período: de/ate no formato YYYY-MM-DD
export async function listPunchesRange(de, ate) {
  if (USE_MOCK) {
    return loadMock().punches.filter((p) => {
      const d = p.criadoEm.slice(0, 10)
      return d >= de && d <= ate
    })
  }
  return req(`/punches?de=${de}&ate=${ate}`)
}

export async function seedDemoData({ force = false } = {}) {
  if (!USE_MOCK) return
  // Só semeia se ainda não houver dados — não sobrescreve o que o usuário criou
  const existing = loadMock()
  if (!force && (existing.employees.length > 0 || existing.punches.length > 0)) return
  const now = new Date()
  const dayAt = (daysAgo, hour, minute) => {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - daysAgo, hour, minute, 0)
    return d.toISOString()
  }

  const demoEmployees = [
    { id: 'demo-1', nome: 'Ana Beatriz Costa', cargo: 'Gerente de Operações', codigo: '1001', faceDescriptor: [0.1], cpf: '11144477735', departamento: 'Operações', jornada: 'clt_44', tipoAcesso: 'ambos', ativo: true, senhaHash: 'mock:123456' },
    { id: 'demo-2', nome: 'Carlos Eduardo Lima', cargo: 'Analista de Sistemas', codigo: '1002', faceDescriptor: [0.2], cpf: '12345678909', departamento: 'Tecnologia', jornada: 'clt_44', tipoAcesso: 'ambos', ativo: true, senhaHash: 'mock:123456' },
    { id: 'demo-3', nome: 'Mariana Souza Almeida', cargo: 'Coordenadora de RH', codigo: '1003', faceDescriptor: [0.3], cpf: '39053344705', departamento: 'RH', jornada: 'clt_44', tipoAcesso: 'ambos', ativo: true, senhaHash: 'mock:123456' },
    { id: 'demo-4', nome: 'Rafael Mendes Rocha', cargo: 'Técnico de Segurança', codigo: '1004', faceDescriptor: null, cpf: '71428793860', departamento: 'Operações', jornada: 'clt_44', tipoAcesso: 'codigo', ativo: true, senhaHash: 'mock:123456' },
    { id: 'demo-5', nome: 'Juliana Ferreira Dias', cargo: 'Supervisora Logística', codigo: '1005', faceDescriptor: [0.5], cpf: '98765432100', departamento: 'Logística', jornada: 'clt_44', tipoAcesso: 'facial', ativo: true, senhaHash: 'mock:123456' },
  ]

  const demoPunches = [
    { id: 'p-1', funcionarioId: 'demo-1', nome: 'Ana Beatriz Costa', tipo: 'entrada', metodo: 'facial+liveness', criadoEm: dayAt(0, 8, 2) },
    { id: 'p-2', funcionarioId: 'demo-2', nome: 'Carlos Eduardo Lima', tipo: 'entrada', metodo: 'facial+liveness', criadoEm: dayAt(0, 8, 14) },
    { id: 'p-3', funcionarioId: 'demo-3', nome: 'Mariana Souza Almeida', tipo: 'entrada', metodo: 'facial+liveness', criadoEm: dayAt(0, 8, 29) },
    { id: 'p-4', funcionarioId: 'demo-4', nome: 'Rafael Mendes Rocha', tipo: 'entrada', metodo: 'codigo', criadoEm: dayAt(0, 8, 45) },
    { id: 'p-5', funcionarioId: 'demo-1', nome: 'Ana Beatriz Costa', tipo: 'saida', metodo: 'facial+liveness', criadoEm: dayAt(0, 12, 5) },
    { id: 'p-6', funcionarioId: 'demo-1', nome: 'Ana Beatriz Costa', tipo: 'entrada', metodo: 'facial+liveness', criadoEm: dayAt(0, 13, 8) },
    { id: 'p-7', funcionarioId: 'demo-5', nome: 'Juliana Ferreira Dias', tipo: 'entrada', metodo: 'facial+liveness', criadoEm: dayAt(0, 9, 1) },
    // Dias anteriores para enriquecer relatórios
    { id: 'p-8', funcionarioId: 'demo-1', nome: 'Ana Beatriz Costa', tipo: 'entrada', metodo: 'facial+liveness', criadoEm: dayAt(1, 8, 0) },
    { id: 'p-9', funcionarioId: 'demo-1', nome: 'Ana Beatriz Costa', tipo: 'saida', metodo: 'facial+liveness', criadoEm: dayAt(1, 17, 15) },
    { id: 'p-10', funcionarioId: 'demo-2', nome: 'Carlos Eduardo Lima', tipo: 'entrada', metodo: 'facial+liveness', criadoEm: dayAt(1, 8, 10) },
    { id: 'p-11', funcionarioId: 'demo-2', nome: 'Carlos Eduardo Lima', tipo: 'saida', metodo: 'facial+liveness', criadoEm: dayAt(1, 17, 30) },
    { id: 'p-12', funcionarioId: 'demo-3', nome: 'Mariana Souza Almeida', tipo: 'entrada', metodo: 'facial+liveness', criadoEm: dayAt(1, 8, 25) },
    { id: 'p-13', funcionarioId: 'demo-3', nome: 'Mariana Souza Almeida', tipo: 'saida', metodo: 'facial+liveness', criadoEm: dayAt(1, 17, 40) },
    { id: 'p-14', funcionarioId: 'demo-4', nome: 'Rafael Mendes Rocha', tipo: 'entrada', metodo: 'codigo', criadoEm: dayAt(1, 8, 40) },
    { id: 'p-15', funcionarioId: 'demo-4', nome: 'Rafael Mendes Rocha', tipo: 'saida', metodo: 'codigo', criadoEm: dayAt(1, 17, 50) },
  ]

  // Dados unificados - mesma lista para employees e funcionarios
  const unifiedData = [...demoEmployees, {
    id: 'func-demo-1',
    nome: 'Teste Funcionário',
    cpf: '52998224725',
    email: 'teste@example.com',
    telefone: '(11) 99999-9999',
    cargo: 'Analista',
    departamento: 'TI',
    dataAdmissao: '2024-01-15',
    jornada: 'clt_44',
    tipoAcesso: 'ambos',
    ativo: true,
    senhaHash: 'mock:123456',
    codigo: '9999',
    faceDescriptor: null,
    criadoEm: new Date().toISOString(),
  }]

  saveMock({
    employees: unifiedData,
    punches: demoPunches,
    funcionarios: unifiedData,
  })
}

// ---------- funcionários (RH) ----------
// Modelo pensado para o backend Django Ninja + PostgreSQL:
// GET    /funcionarios?busca=&departamento=&status=
// POST   /funcionarios                      -> { funcionario, credencial }
// PATCH  /funcionarios/:id                  -> atualiza dados
// DELETE /funcionarios/:id
// POST   /funcionarios/:id/redefinir-senha  -> { credencial }

function normalizeFuncionario(f) {
  return {
    id: f.id,
    nome: f.nome,
    cpf: apenasDigitos(f.cpf || ''),
    email: f.email || '',
    telefone: f.telefone || '',
    cargo: f.cargo || '',
    departamento: f.departamento || '',
    dataAdmissao: f.dataAdmissao || null,
    jornada: f.jornada || '',
    entradaAte: f.entradaAte || null,
    tipoAcesso: f.tipoAcesso || 'ambos',
    ativo: f.ativo !== false,
    criadoEm: f.criadoEm || new Date().toISOString(),
    // Campos para bater ponto
    codigo: f.codigo || f.id.slice(-4),
    faceDescriptor: f.faceDescriptor || null,
    // Credencial de login (mock)
    senhaHash: f.senhaHash || null,
  }
}

function findFuncionario(state, id) {
  return state.funcionarios.find((f) => f.id === id)
}

// ---------- conversão frontend (camelCase) <-> API Django (snake_case) ----------

const API_TO_FRONT = {
  data_admissao: 'dataAdmissao',
  tipo_acesso: 'tipoAcesso',
  criado_em: 'criadoEm',
  entrada_ate: 'entradaAte',
  face_descriptor: 'faceDescriptor',
}

const FRONT_TO_API = {
  dataAdmissao: 'data_admissao',
  tipoAcesso: 'tipo_acesso',
  entradaAte: 'entrada_ate',
  faceDescriptor: 'face_descriptor',
}

function mapFuncionarioApi(f) {
  if (!f) return f
  const out = { ...f }
  for (const [snake, camel] of Object.entries(API_TO_FRONT)) {
    if (out[camel] === undefined && out[snake] !== undefined) out[camel] = out[snake]
    delete out[snake]
  }
  return normalizeFuncionario(out)
}

function toApiFuncionario(payload) {
  const out = {}
  for (const [k, v] of Object.entries(payload)) {
    if (v === undefined) continue
    out[FRONT_TO_API[k] || k] = v
  }
  return out
}

function assertCpfUnico(state, cpf, excludeId = null) {
  const digits = apenasDigitos(cpf)
  const dup = state.funcionarios.find((f) => f.cpf === digits && f.id !== excludeId)
  if (dup) throw new Error('Já existe um funcionário cadastrado com este CPF.')
}

function validateFuncionarioPayload(data, { partial = false } = {}) {
  const out = {}
  const fields = [
    'nome', 'cpf', 'email', 'telefone', 'cargo', 'departamento',
    'dataAdmissao', 'jornada', 'entradaAte', 'tipoAcesso', 'codigo',
  ]
  for (const k of fields) {
    if (data[k] !== undefined) out[k] = typeof data[k] === 'string' ? data[k].trim() : data[k]
  }
  if (data.ativo !== undefined) out.ativo = Boolean(data.ativo)
  if (data.faceDescriptor !== undefined) out.faceDescriptor = data.faceDescriptor

  if (!partial || out.nome !== undefined) {
    if (!out.nome) throw new Error('Nome completo é obrigatório.')
  }
  if (!partial || out.cpf !== undefined) {
    if (!cpfValido(out.cpf)) throw new Error('CPF inválido. Verifique os dígitos informados.')
    out.cpf = apenasDigitos(out.cpf)
  }
  if (out.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(out.email)) {
    throw new Error('E-mail inválido.')
  }
  return out
}

export async function listFuncionarios({ busca = '', departamento = '', status = '' } = {}) {
  if (USE_MOCK) {
    const q = busca.trim().toLowerCase()
    return loadMock().funcionarios
      .map(normalizeFuncionario)
      .filter((f) => {
        if (departamento && f.departamento !== departamento) return false
        if (status === 'ativo' && !f.ativo) return false
        if (status === 'inativo' && f.ativo) return false
        if (!q) return true
        return [f.nome, f.cpf, f.email, f.telefone, f.cargo]
          .some((v) => String(v || '').toLowerCase().includes(q))
      })
      .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
  }
  const params = new URLSearchParams()
  if (busca) params.set('busca', busca)
  if (departamento) params.set('departamento', departamento)
  if (status) params.set('status', status)
  const qs = params.toString()
  const list = await req(`/funcionarios${qs ? `?${qs}` : ''}`)
  return list.map(mapFuncionarioApi)
}

export async function createFuncionario(data) {
  const payload = validateFuncionarioPayload(data)
  if (USE_MOCK) {
    const state = loadMock()
    assertCpfUnico(state, payload.cpf)
    const senhaTemporaria = gerarSenhaTemporaria()
    const func = normalizeFuncionario({
      ...payload,
      id: uid(),
      senhaHash: `mock:${senhaTemporaria}`, // apenas para demo local; backend usará hash real
      codigo: payload.codigo || uid().slice(-4), // código para bater ponto
      faceDescriptor: payload.faceDescriptor || null,
    })
    state.employees.push(func)
    state.funcionarios = state.employees // mesma referência
    saveMock(state)
    return {
      funcionario: func,
      credencial: { cpf: func.cpf, senhaTemporaria },
    }
  }
  const res = await req('/funcionarios', { method: 'POST', body: JSON.stringify(toApiFuncionario(data)) })
  return {
    funcionario: mapFuncionarioApi(res.funcionario),
    credencial: {
      cpf: res.credencial?.cpf || '',
      senhaTemporaria: res.credencial?.senha_temporaria || res.credencial?.senhaTemporaria || '',
    },
  }
}

export async function updateFuncionario(id, data) {
  const payload = validateFuncionarioPayload(data, { partial: true })
  if (USE_MOCK) {
    const state = loadMock()
    const func = findFuncionario(state, id)
    if (!func) throw new Error('Funcionário não encontrado.')
    if (payload.cpf !== undefined) assertCpfUnico(state, payload.cpf, id)
    Object.assign(func, payload)
    saveMock(state)
    return normalizeFuncionario(func)
  }
  const res = await req(`/funcionarios/${id}`, { method: 'PATCH', body: JSON.stringify(toApiFuncionario(payload)) })
  return mapFuncionarioApi(res)
}

export async function deleteFuncionario(id) {
  if (USE_MOCK) {
    const state = loadMock()
    const idx = state.employees.findIndex((f) => f.id === id)
    if (idx === -1) throw new Error('Funcionário não encontrado.')
    state.employees.splice(idx, 1)
    state.funcionarios = state.employees // mesma referência
    saveMock(state)
    return
  }
  return req(`/funcionarios/${id}`, { method: 'DELETE' })
}

export async function setFuncionarioAtivo(id, ativo) {
  return updateFuncionario(id, { ativo })
}

export async function resetFuncionarioSenha(id) {
  if (USE_MOCK) {
    const state = loadMock()
    const func = findFuncionario(state, id)
    if (!func) throw new Error('Funcionário não encontrado.')
    const senhaTemporaria = gerarSenhaTemporaria()
    func.senhaHash = `mock:${senhaTemporaria}`
    saveMock(state)
    return { credencial: { cpf: func.cpf, senhaTemporaria } }
  }
  const res = await req(`/funcionarios/${id}/redefinir-senha`, { method: 'POST' })
  return {
    credencial: {
      cpf: res.cpf || '',
      senhaTemporaria: res.senha_temporaria || res.senhaTemporaria || '',
    },
  }
}

// ---------- autenticação de funcionário ----------
// POST /auth/funcionario { cpf, senha } -> perfil do funcionário
// No mock, a senha temporária é comparada com o hash simulado salvo no cadastro.

export async function autenticarFuncionario(cpf, senha) {
  const digits = apenasDigitos(cpf)
  if (USE_MOCK) {
    const func = loadMock().funcionarios.find((f) => f.cpf === digits)
    if (!func) {
      throw new Error('CPF não cadastrado na plataforma. Procure o administrador.')
    }
    if (func.ativo === false) {
      throw new Error('Acesso desativado. Procure o administrador.')
    }
    if (!func.senhaHash || !func.senhaHash.startsWith('mock:')) {
      throw new Error('Credenciais não configuradas. Peça a redefinição de senha ao administrador.')
    }
    if (func.senhaHash !== `mock:${senha}`) {
      throw new Error('Senha incorreta. Verifique e tente novamente.')
    }
    const f = normalizeFuncionario(func)
    return { id: f.id, nome: f.nome, cargo: f.cargo, departamento: f.departamento, cpf: f.cpf, tipoAcesso: f.tipoAcesso }
  }
  const res = await req('/auth/funcionario', {
    method: 'POST',
    body: JSON.stringify({ cpf: digits, senha }),
  })
  setTokens(res)
  return {
    id: res.id,
    nome: res.nome,
    cargo: res.cargo,
    departamento: res.departamento,
    cpf: res.cpf,
    tipoAcesso: res.tipoAcesso,
  }
}

// ---------- autenticação admin ----------
// POST /auth/admin { email, senha } -> { access, refresh, usuario }

export async function loginAdmin(email, senha) {
  const res = await req('/auth/admin', {
    method: 'POST',
    body: JSON.stringify({ email: String(email || '').trim(), senha }),
  })
  setTokens(res)
  return res.usuario || { email, nome: null }
}
