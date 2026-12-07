// Cliente da API do backend.
// Configure VITE_API_URL no arquivo .env (ex.: VITE_API_URL=http://localhost:3000/api)

import { apenasDigitos, cpfValido } from './utils/cpf'

const BASE = import.meta.env.VITE_API_URL || ''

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

const today = () => new Date().toISOString().slice(0, 10)

// ---------- funções públicas ----------

export async function listEmployees() {
  // Backend separa Funcionario (RH) de Employee (ponto); a listagem unificada
  // usa /funcionarios, que tem todos os campos que as telas precisam
  const list = await req('/funcionarios')
  return list.map(mapFuncionarioApi)
}

export async function createEmployee({ nome, cargo, codigo, faceDescriptor }) {
  return req('/employees', { method: 'POST', body: JSON.stringify({ nome, cargo, codigo, faceDescriptor }) })
}

export async function deleteEmployee(id) {
  // A lista unificada vem de /funcionarios — exclui por lá
  return req(`/funcionarios/${id}`, { method: 'DELETE' })
}

export async function punch({ tipo, codigo, faceDescriptor, liveness, localizacao }) {
  const punch = await req('/punches', { method: 'POST', body: JSON.stringify({ tipo, codigo, faceDescriptor, liveness, localizacao }) })
  // Backend retorna o Punch direto; normaliza para o formato { funcionario, registro }
  return {
    funcionario: { id: punch.funcionarioId, nome: punch.nome },
    registro: punch,
  }
}

export async function listPunches(data = today()) {
  return req(`/punches?data=${data}`)
}

// Período: de/ate no formato YYYY-MM-DD
export async function listPunchesRange(de, ate) {
  return req(`/punches?de=${de}&ate=${ate}`)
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
  }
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
  const params = new URLSearchParams()
  if (busca) params.set('busca', busca)
  if (departamento) params.set('departamento', departamento)
  if (status) params.set('status', status)
  const qs = params.toString()
  const list = await req(`/funcionarios${qs ? `?${qs}` : ''}`)
  return list.map(mapFuncionarioApi)
}

export async function createFuncionario(data) {
  // Valida os dados no cliente antes de enviar (o backend revalida)
  validateFuncionarioPayload(data)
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
  const res = await req(`/funcionarios/${id}`, { method: 'PATCH', body: JSON.stringify(toApiFuncionario(payload)) })
  return mapFuncionarioApi(res)
}

export async function deleteFuncionario(id) {
  return req(`/funcionarios/${id}`, { method: 'DELETE' })
}

export async function setFuncionarioAtivo(id, ativo) {
  return updateFuncionario(id, { ativo })
}

export async function resetFuncionarioSenha(id) {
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

export async function autenticarFuncionario(cpf, senha) {
  const digits = apenasDigitos(cpf)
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
