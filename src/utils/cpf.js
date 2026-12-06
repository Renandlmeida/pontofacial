// Utilitários de CPF, telefone e constantes de cadastro.

export function apenasDigitos(valor) {
  return String(valor ?? '').replace(/\D/g, '')
}

export function formatarCPF(valor) {
  const d = apenasDigitos(valor).slice(0, 11)
  return d
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d{1,2})$/, '$1-$2')
}

// Máscara progressiva de telefone brasileiro: (21) 98812-5125
export function formatarTelefone(valor) {
  const d = apenasDigitos(valor).slice(0, 11)
  if (!d) return ''
  const ddd = d.slice(0, 2)
  const rest = d.slice(2)
  if (d.length <= 2) return `(${ddd}`
  if (rest.length <= 4) return `(${ddd}) ${rest}`
  if (d.length <= 10) return `(${ddd}) ${rest.slice(0, 4)}-${rest.slice(4)}`
  return `(${ddd}) ${rest.slice(0, 5)}-${rest.slice(5)}`
}

// Valida os dígitos verificadores do CPF (algoritmo oficial da Receita)
export function cpfValido(cpf) {
  const d = apenasDigitos(cpf)
  if (d.length !== 11) return false
  if (/^(\d)\1{10}$/.test(d)) return false

  const digito = (base, pesoInicial) => {
    let soma = 0
    for (let i = 0; i < base.length; i++) {
      soma += Number(base[i]) * (pesoInicial - i)
    }
    const resto = (soma * 10) % 11
    return resto === 10 ? 0 : resto
  }

  const d1 = digito(d.slice(0, 9), 10)
  const d2 = digito(d.slice(0, 9) + d1, 11)
  return d === `${d.slice(0, 9)}${d1}${d2}`
}

// Código de uso único exibido ao administrador após o cadastro (mock local)
export function gerarSenhaTemporaria(tamanho = 8) {
  return crypto.randomUUID().replaceAll('-', '').slice(0, tamanho).toUpperCase()
}

export const JORNADAS = [
  { value: 'clt_44', label: 'CLT — 44h semanais' },
  { value: 'meio_periodo', label: 'Meio período — 20h/semana' },
  { value: 'escala_12x36', label: 'Escala 12x36' },
  { value: 'pj', label: 'PJ / Contrato' },
  { value: 'estagio', label: 'Estágio' },
]

export const TIPOS_ACESSO = [
  { value: 'facial', label: 'Biometria facial' },
  { value: 'codigo', label: 'Código funcional' },
  { value: 'ambos', label: 'Facial + Código' },
]

export const DEPARTAMENTOS = [
  'Operações',
  'Tecnologia',
  'Logística',
  'Financeiro',
  'Recursos Humanos',
  'Comercial',
  'Administrativo',
]
