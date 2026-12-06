export type EmployeeStatus = 'active' | 'remote' | 'vacation' | 'leave'

export interface Employee {
  id: string
  name: string
  role: string
  department: string
  status: EmployeeStatus
  avatarColor: string
}

export type PunchType = 'entrada' | 'saida'
export type PunchStatus = 'ok' | 'atraso' | 'extra'

export interface PunchRecord {
  id: string
  employeeName: string
  department: string
  type: PunchType
  time: string
  method: 'facial' | 'codigo' | 'app'
  status: PunchStatus
}

export interface BarDatum {
  label: string
  value: number
}

export interface LineDatum {
  label: string
  value: number
}

export const employees: Employee[] = [
  { id: 'e1', name: 'Ana Beatriz Costa', role: 'Gerente de Operações', department: 'Operações', status: 'active', avatarColor: 'bg-blue-600' },
  { id: 'e2', name: 'Carlos Eduardo Lima', role: 'Analista de Sistemas', department: 'Tecnologia', status: 'active', avatarColor: 'bg-slate-700' },
  { id: 'e3', name: 'Mariana Souza Almeida', role: 'Coordenadora de RH', department: 'Recursos Humanos', status: 'remote', avatarColor: 'bg-blue-800' },
  { id: 'e4', name: 'Rafael Mendes Rocha', role: 'Técnico de Segurança', department: 'Operações', status: 'active', avatarColor: 'bg-sky-700' },
  { id: 'e5', name: 'Juliana Ferreira Dias', role: 'Supervisora Logística', department: 'Logística', status: 'active', avatarColor: 'bg-indigo-700' },
  { id: 'e6', name: 'Pedro Henrique Alves', role: 'Desenvolvedor Front-end', department: 'Tecnologia', status: 'vacation', avatarColor: 'bg-slate-600' },
  { id: 'e7', name: 'Camila Rodrigues Pinto', role: 'Analista Financeiro', department: 'Financeiro', status: 'active', avatarColor: 'bg-blue-700' },
  { id: 'e8', name: 'Lucas Gabriel Martins', role: 'Operador de Produção', department: 'Operações', status: 'leave', avatarColor: 'bg-slate-500' },
]

export const kpis = {
  totalEmployees: 128,
  workingNow: 94,
  absentToday: 7,
  lateToday: 12,
}

export const recentRecords: PunchRecord[] = [
  { id: 'r1', employeeName: 'Ana Beatriz Costa', department: 'Operações', type: 'entrada', time: '08:02', method: 'facial', status: 'ok' },
  { id: 'r2', employeeName: 'Carlos Eduardo Lima', department: 'Tecnologia', type: 'entrada', time: '08:14', method: 'facial', status: 'atraso' },
  { id: 'r3', employeeName: 'Mariana Souza Almeida', department: 'Recursos Humanos', type: 'entrada', time: '08:29', method: 'app', status: 'ok' },
  { id: 'r4', employeeName: 'Rafael Mendes Rocha', department: 'Operações', type: 'entrada', time: '08:45', method: 'codigo', status: 'ok' },
  { id: 'r5', employeeName: 'Ana Beatriz Costa', department: 'Operações', type: 'saida', time: '12:05', method: 'facial', status: 'ok' },
  { id: 'r6', employeeName: 'Juliana Ferreira Dias', department: 'Logística', type: 'entrada', time: '09:01', method: 'facial', status: 'ok' },
  { id: 'r7', employeeName: 'Camila Rodrigues Pinto', department: 'Financeiro', type: 'entrada', time: '08:52', method: 'facial', status: 'atraso' },
  { id: 'r8', employeeName: 'Pedro Henrique Alves', department: 'Tecnologia', type: 'entrada', time: '08:07', method: 'facial', status: 'ok' },
  { id: 'r9', employeeName: 'Lucas Gabriel Martins', department: 'Operações', type: 'entrada', time: '07:58', method: 'codigo', status: 'ok' },
  { id: 'r10', employeeName: 'Ana Beatriz Costa', department: 'Operações', type: 'entrada', time: '13:08', method: 'facial', status: 'ok' },
]

export const hoursWorked: BarDatum[] = [
  { label: 'Seg', value: 342 },
  { label: 'Ter', value: 368 },
  { label: 'Qua', value: 355 },
  { label: 'Qui', value: 381 },
  { label: 'Sex', value: 329 },
  { label: 'Sáb', value: 96 },
  { label: 'Dom', value: 0 },
]

export const attendanceRate: LineDatum[] = [
  { label: 'S1', value: 94.2 },
  { label: 'S2', value: 95.8 },
  { label: 'S3', value: 93.1 },
  { label: 'S4', value: 96.4 },
  { label: 'S5', value: 95.0 },
  { label: 'S6', value: 97.2 },
  { label: 'S7', value: 96.8 },
  { label: 'S8', value: 98.1 },
]

export const departmentShare: BarDatum[] = [
  { label: 'Operações', value: 46 },
  { label: 'Tecnologia', value: 22 },
  { label: 'Logística', value: 14 },
  { label: 'Financeiro', value: 10 },
  { label: 'RH', value: 8 },
]
