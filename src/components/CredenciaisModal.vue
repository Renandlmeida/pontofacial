<script setup>
import { ref } from 'vue'
import { formatarCPF } from '../utils/cpf'
import { IconCheckCircle, IconShieldCheck } from './Icons'

const props = defineProps({
  open: Boolean,
  nome: { type: String, default: '' },
  credencial: { type: Object, default: null }, // { cpf, senhaTemporaria }
})

const emit = defineEmits(['close'])
const copied = ref(false)

const copyCredentials = async () => {
  if (!props.credencial) return
  const text = `CPF: ${formatarCPF(props.credencial.cpf)}\nSenha temporária: ${props.credencial.senhaTemporaria}`
  try {
    await navigator.clipboard.writeText(text)
    copied.value = true
    setTimeout(() => (copied.value = false), 2000)
  } catch {
    // clipboard indisponível (contexto não seguro) — ignora
  }
}
</script>

<template>
  <div v-if="open" class="modal-backdrop" role="dialog" aria-modal="true" @click.self="emit('close')">
    <div class="modal-card">
      <div class="modal-header">
        <div class="modal-icon-success">
          <IconCheckCircle :size="22" />
        </div>
        <div>
          <h3 class="modal-title">Credenciais de acesso criadas</h3>
          <p class="modal-desc">
            {{ nome ? `${nome} pode acessar o terminal com as credenciais abaixo.` : 'Anote as credenciais de acesso abaixo.' }}
          </p>
        </div>
      </div>

      <div v-if="credencial" class="cred-card">
        <div class="cred-row">
          <span class="cred-label">CPF</span>
          <span class="cred-value mono">{{ formatarCPF(credencial.cpf) }}</span>
        </div>
        <div class="cred-row">
          <span class="cred-label">Senha temporária</span>
          <span class="cred-value mono">{{ credencial.senhaTemporaria }}</span>
        </div>
        <p class="cred-hint">
          <IconShieldCheck :size="14" />
          Por segurança, a senha temporária não poderá ser exibida novamente. O funcionário deverá trocá-la no primeiro acesso.
        </p>
      </div>

      <div class="modal-actions">
        <button type="button" class="btn btn-secondary" @click="copyCredentials">
          {{ copied ? 'Copiado!' : 'Copiar credenciais' }}
        </button>
        <button type="button" class="btn btn-primary" @click="emit('close')">Entendi</button>
      </div>
    </div>
  </div>
</template>
