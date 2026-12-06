// Cliente da API do backend.
// Configure VITE_API_URL no arquivo .env (ex.: VITE_API_URL=http://localhost:3000/api)
// Enquanto o backend não existir, deixe VITE_API_URL vazio para usar o modo mock
// (dados salvos no localStorage do navegador).

const BASE = import.meta.env.VITE_API_URL || ''
export const USE_MOCK = !BASE || import.meta.env.VITE_MOCK === 'true'

// ---------- helpers ----------

const LS_KEY = 'sistema_ponto_mock'

function loadMock() {
  try {
    return JSON.parse(localStorage.getItem(LS_KEY)) || { employees: [], punches: [] }
  } catch {
    return { employees: [], punches: [] }
  }
}

function saveMock(state) {
  localStorage.setItem(LS_KEY, JSON.stringify(state))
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

async function req(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  })
  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    throw new Error(body.message || body.error || `Erro ${res.status}`)
  }
  return res.json()
}

// ---------- funções públicas (mock ou real) ----------

export async function listEmployees() {
  if (USE_MOCK) return loadMock().employees
  return req('/employees')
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
    saveMock(state)
    return
  }
  return req(`/employees/${id}`, { method: 'DELETE' })
}

export async function punch({ tipo, codigo, faceDescriptor, liveness }) {
  if (USE_MOCK) {
    const state = loadMock()
    let emp = null
    let metodo = null
    if (faceDescriptor) {
      emp = matchFaceMock(faceDescriptor)
      if (emp) metodo = liveness ? 'facial+liveness' : 'facial'
    }
    if (!emp && codigo) {
      emp = state.employees.find((e) => e.codigo === codigo)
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
    }
    state.punches.push(reg)
    saveMock(state)
    return { funcionario: emp, registro: reg }
  }
  return req('/punches', { method: 'POST', body: JSON.stringify({ tipo, codigo, faceDescriptor, liveness }) })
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

export async function seedDemoData() {
  if (!USE_MOCK) return
  const now = new Date()
  const dayAt = (daysAgo, hour, minute) => {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - daysAgo, hour, minute, 0)
    return d.toISOString()
  }

  const demoEmployees = [
    { id: 'demo-1', nome: 'Ana Beatriz Costa', cargo: 'Gerente de Operações', codigo: '1001', faceDescriptor: [0.1] },
    { id: 'demo-2', nome: 'Carlos Eduardo Lima', cargo: 'Analista de Sistemas', codigo: '1002', faceDescriptor: [0.2] },
    { id: 'demo-3', nome: 'Mariana Souza Almeida', cargo: 'Coordenadora de RH', codigo: '1003', faceDescriptor: [0.3] },
    { id: 'demo-4', nome: 'Rafael Mendes Rocha', cargo: 'Técnico de Segurança', codigo: '1004', faceDescriptor: null },
    { id: 'demo-5', nome: 'Juliana Ferreira Dias', cargo: 'Supervisora Logística', codigo: '1005', faceDescriptor: [0.5] },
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

  saveMock({ employees: demoEmployees, punches: demoPunches })
}
