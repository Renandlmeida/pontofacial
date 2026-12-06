<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { login, loginFuncionario } from '../auth'
import { formatarCPF, cpfValido } from '../utils/cpf'
import { IconLogin, IconShieldCheck, IconUsers } from '../components/Icons'
import { seedDemoData, USE_MOCK } from '../api'

const router = useRouter()
const route = useRoute()

onMounted(() => {
  if (USE_MOCK) seedDemoData()
})

const tab = ref(route.query.role === 'admin' ? 'admin' : 'funcionario')

const adminForm = ref({ email: '', senha: '' })
const funcForm = ref({ cpf: '', senha: '' })
const loading = ref(false)
const error = ref(null)

const isAdmin = computed(() => tab.value === 'admin')

const safeRedirect = () => {
  const r = route.query.redirect
  return typeof r === 'string' && r.startsWith('/') ? r : null
}

// Garante a navegação pós-login: se o router falhar, força carregamento da rota
const goTo = async (dest) => {
  try {
    const failure = await router.push(dest)
    if (failure) window.location.assign(dest)
  } catch {
    window.location.assign(dest)
  }
}

const onCpfInput = (e) => {
  funcForm.value.cpf = formatarCPF(e.target.value)
}

const handleSubmit = async () => {
  error.value = null
  loading.value = true
  try {
    if (isAdmin.value) {
      if (!adminForm.value.email.trim() || !adminForm.value.senha) {
        error.value = 'Informe e-mail e senha.'
        return
      }
      await login(adminForm.value.email, adminForm.value.senha)
      await goTo(safeRedirect() || '/admin')
    } else {
      if (!funcForm.value.cpf.trim() || !funcForm.value.senha) {
        error.value = 'Informe CPF e senha.'
        return
      }
      if (!cpfValido(funcForm.value.cpf)) {
        error.value = 'CPF inválido. Verifique os dígitos.'
        return
      }
      await loginFuncionario(funcForm.value.cpf, funcForm.value.senha)
      await goTo(safeRedirect() || '/')
    }
  } catch (err) {
    error.value = err.message
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="auth-screen">
    <div class="auth-card">
      <div class="auth-brand">
        <span class="brand-mark">
          <svg width="26" height="26" viewBox="0 0 48 48" fill="none" aria-hidden="true">
            <path d="M12 17V13.5C12 12.6716 12.6716 12 13.5 12H17" stroke="#38BDF8" stroke-width="3" stroke-linecap="round" />
            <path d="M31 12H34.5C35.3284 12 36 12.6716 36 13.5V17" stroke="#38BDF8" stroke-width="3" stroke-linecap="round" />
            <path d="M12 31V34.5C12 35.3284 12.6716 36 13.5 36H17" stroke="#38BDF8" stroke-width="3" stroke-linecap="round" />
            <path d="M31 36H34.5C35.3284 36 36 35.3284 36 34.5V31" stroke="#38BDF8" stroke-width="3" stroke-linecap="round" />
            <circle cx="24" cy="21" r="4.5" stroke="#F8FAFC" stroke-width="2.5" />
            <path d="M16.5 32C17.8 28.8 20.6 27 24 27C27.4 27 30.2 28.8 31.5 32" stroke="#10B981" stroke-width="2.7" stroke-linecap="round" />
          </svg>
        </span>
        <div>
          <p class="auth-title">PontoFacial</p>
          <p class="auth-sub">Gente &amp; Jornada</p>
        </div>
      </div>

      <div class="auth-intro">
        <h1>Bem-vindo de volta.</h1>
        <p>Escolha como você quer entrar.</p>
      </div>

      <!-- Tabs -->
      <div class="auth-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          :aria-selected="isAdmin"
          class="auth-tab"
          :class="{ active: isAdmin }"
          @click="tab = 'admin'; error = null"
        >
          <IconShieldCheck :size="15" />
          Administrador
        </button>
        <button
          type="button"
          role="tab"
          :aria-selected="!isAdmin"
          class="auth-tab"
          :class="{ active: !isAdmin }"
          @click="tab = 'funcionario'; error = null"
        >
          <IconUsers :size="15" />
          Funcionário
        </button>
      </div>

      <div v-if="error" class="alert error" role="alert">
        <div class="alert-body">
          <span>{{ error }}</span>
        </div>
      </div>

      <form class="auth-form" novalidate @submit.prevent="handleSubmit">
        <template v-if="isAdmin">
          <div class="field">
            <label class="field-label" for="login-email">E-mail</label>
            <input
              id="login-email"
              v-model="adminForm.email"
              type="email"
              class="input"
              placeholder="seu@email.com"
              autocomplete="username"
            />
          </div>
          <div class="field">
            <label class="field-label" for="login-senha">Senha</label>
            <input
              id="login-senha"
              v-model="adminForm.senha"
              type="password"
              class="input"
              placeholder="••••••••"
              autocomplete="current-password"
            />
          </div>
        </template>
        <template v-else>
          <div class="field">
            <label class="field-label" for="login-cpf">CPF</label>
            <input
              id="login-cpf"
              :value="funcForm.cpf"
              class="input mono"
              placeholder="000.000.000-00"
              inputmode="numeric"
              autocomplete="username"
              @input="onCpfInput"
            />
          </div>
          <div class="field">
            <label class="field-label" for="login-func-senha">Senha</label>
            <input
              id="login-func-senha"
              v-model="funcForm.senha"
              type="password"
              class="input"
              placeholder="Senha temporária"
              autocomplete="current-password"
            />
            <span class="input-hint">Use o CPF e a senha temporária gerada pelo administrador no cadastro.</span>
          </div>
        </template>
        <button type="submit" class="btn btn-primary btn-lg btn-full" :disabled="loading">
          <span v-if="loading" class="spinner-sm" aria-hidden="true"></span>
          <IconLogin v-else :size="18" />
          {{ loading ? 'Autenticando…' : 'Entrar' }}
        </button>
      </form>

      <p class="auth-hint">
        <IconShieldCheck :size="14" />
        {{ isAdmin ? 'Área restrita a administradores.' : 'O acesso é liberado apenas para funcionários cadastrados pelo administrador.' }}
      </p>

      <router-link to="/" class="auth-back">← Voltar ao terminal de ponto</router-link>
    </div>
  </div>
</template>
