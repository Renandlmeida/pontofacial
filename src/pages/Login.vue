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
const rememberMe = ref(false)
const isDark = ref(document.documentElement.getAttribute('data-theme') === 'dark')

const toggleTheme = () => {
  isDark.value = !isDark.value
  document.documentElement.setAttribute('data-theme', isDark.value ? 'dark' : 'light')
}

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
      await goTo(safeRedirect() || '/ponto')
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
    <button type="button" class="auth-theme-toggle" @click="toggleTheme">
      <span class="theme-toggle-icon">{{ isDark ? '☾' : '☀' }}</span>
      <span>{{ isDark ? 'Escuro' : 'Claro' }}</span>
    </button>

    <div class="auth-card">
      <div class="auth-left">
        <div class="auth-brand">
          <span class="brand-mark">
            <img src="/logo.png" alt="PontoFacial Logo" width="48" height="48" />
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

          <div class="auth-actions">
            <label class="checkbox-label">
              <input type="checkbox" v-model="rememberMe" />
              <span>Lembrar-me</span>
            </label>
            <a href="#" class="forgot-link">Esqueci minha senha</a>
          </div>

          <button type="submit" class="btn btn-primary btn-lg btn-full" :disabled="loading">
            <span v-if="loading" class="spinner-sm" aria-hidden="true"></span>
            <IconLogin v-else :size="18" />
            {{ loading ? 'Autenticando…' : 'Entrar' }}
          </button>
        </form>

        <router-link to="/ponto" class="auth-back">← Ir para o terminal de ponto</router-link>
      </div>

      <div class="auth-right">
        <div class="logo-large">
          <img src="/logo.png" alt="PontoFacial Logo" />
        </div>
        <div class="auth-visual-text">
          <h2 class="auth-visual-title">PONTO FACIAL</h2>
          <p class="auth-visual-sub">Seu ponto com um olhar.</p>
          <p class="auth-visual-desc">
            Reconhecimento facial seguro e rápido. Identifique-se com um simples olhar e registre seu ponto em segundos.
          </p>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.auth-screen {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
  padding: 24px;
  background: linear-gradient(135deg, #0F0520 0%, #1A0B2E 40%, #2A1B4A 100%);
}

.auth-card {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(360px, 0.9fr);
  gap: 0;
  max-width: 960px;
  width: 100%;
  background: #2A1F45;
  border-radius: 24px;
  box-shadow: 0 32px 64px rgba(0, 0, 0, 0.4);
  overflow: hidden;
}

.auth-left {
  padding: 48px 40px;
  display: flex;
  flex-direction: column;
  gap: 24px;
  color: #F0EBF8;
}

.auth-left .auth-title,
.auth-left .auth-intro h1,
.auth-left .field-label,
.auth-left .auth-tab,
.auth-left .checkbox-label,
.auth-left .input-hint,
.auth-left .auth-back {
  color: #F0EBF8;
}

.auth-left .auth-sub,
.auth-left .auth-intro p {
  color: #C4B4D8;
}

.auth-left .input {
  background: rgba(255, 255, 255, 0.08);
  border-color: rgba(255, 255, 255, 0.15);
  color: #F0EBF8;
}

.auth-left .input::placeholder {
  color: rgba(196, 180, 216, 0.5);
}

.auth-left .input:focus {
  border-color: var(--accent);
  box-shadow: 0 0 0 3px rgba(255, 127, 77, 0.15);
}

.auth-left .auth-tabs {
  border-color: rgba(255, 255, 255, 0.15);
  background: rgba(255, 255, 255, 0.05);
}

.auth-left .auth-tab {
  color: #C4B4D8;
}

.auth-left .auth-tab.active {
  color: #FFFFFF;
  background: rgba(255, 255, 255, 0.1);
  box-shadow: 0 1px 3px rgba(0,0,0,.1);
}

.auth-left .forgot-link {
  color: var(--accent);
}

.auth-brand .brand-mark {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  overflow: hidden;
  background: rgba(74, 58, 122, 0.3);
  border: 1px solid rgba(107, 91, 168, 0.4);
}

.auth-brand .brand-mark img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.auth-right {
  background: linear-gradient(135deg, #4A3A7A 0%, #6B5BA8 100%);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 48px;
  gap: 40px;
}

.auth-right .logo-large {
  width: 160px;
  height: 160px;
  border-radius: 32px;
  overflow: hidden;
  box-shadow: 0 24px 48px rgba(0, 0, 0, 0.4);
  background: rgba(74, 58, 122, 0.3);
  border: 1px solid rgba(107, 91, 168, 0.4);
}

.auth-right .logo-large img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.auth-graphic {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 32px;
  text-align: center;
}

.face-graphic {
  color: rgba(255, 255, 255, 0.6);
}

.auth-visual-title {
  margin: 0;
  font-family: var(--font-serif);
  font-size: 28px;
  font-weight: 600;
  color: #FFFFFF;
  letter-spacing: -0.02em;
}

.auth-visual-sub {
  margin: 8px 0 0;
  font-size: 16px;
  color: rgba(255, 255, 255, 0.8);
}

.auth-visual-desc {
  margin: 16px 0 0;
  font-size: 14px;
  color: rgba(255, 255, 255, 0.6);
  line-height: 1.6;
  max-width: 280px;
}

.auth-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 12px;
}

.checkbox-label {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: var(--text-secondary);
  cursor: pointer;
}

.checkbox-label input {
  width: 16px;
  height: 16px;
  cursor: pointer;
}

.forgot-link {
  font-size: 13px;
  color: var(--accent);
  text-decoration: none;
}

.forgot-link:hover {
  text-decoration: underline;
}

.auth-form {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.auth-theme-toggle {
  position: fixed;
  top: 24px;
  right: 24px;
  z-index: 10;
}

@media (max-width: 768px) {
  .auth-card {
    grid-template-columns: 1fr;
    max-width: 480px;
  }

  .auth-right {
    display: none;
  }

  .auth-left {
    padding: 32px 24px;
  }
}
</style>
