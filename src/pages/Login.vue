<script setup>
import { ref, computed } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { login, loginFuncionario } from '../auth'
import { formatarCPF, cpfValido } from '../utils/cpf'
import { IconScanFace, IconShieldCheck, IconUsers } from '../components/Icons'

const router = useRouter()
const route = useRoute()

const tab = ref(route.query.role === 'admin' ? 'admin' : 'funcionario')

const adminForm = ref({ email: '', senha: '' })
const funcForm = ref({ cpf: '', senha: '' })
const loading = ref(false)
const error = ref(null)
const forgotHint = ref(false)
const rememberMe = ref(false)

const isAdmin = computed(() => tab.value === 'admin')

const switchTab = (next) => {
  tab.value = next
  error.value = null
  forgotHint.value = false
}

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
  forgotHint.value = false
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
  <div class="login-showcase">
    <div class="login-card">
      <div class="login-panel">
        <header class="login-brand" aria-label="PontoFacial">
          <img src="/logo.png" alt="PontoFacial" class="login-brand-logo" width="28" height="28" />
          <span class="login-brand-text" translate="no">
            Ponto<span class="login-brand-accent">Facial</span>
          </span>
        </header>

        <div class="login-body">
          <div class="login-intro">
            <h1 class="login-title">Entrar</h1>
            <p class="login-subtitle">
              {{
                isAdmin
                  ? 'Acesse o painel administrativo para gerenciar equipe e relatórios.'
                  : 'Entre com seu CPF e senha temporária para acessar seu ponto.'
              }}
            </p>
          </div>

          <div class="login-tabs" role="tablist" aria-label="Tipo de acesso">
            <button
              type="button"
              role="tab"
              :aria-selected="!isAdmin"
              class="login-tab"
              :class="{ active: !isAdmin }"
              @click="switchTab('funcionario')"
            >
              <IconUsers :size="14" />
              Funcionário
            </button>
            <button
              type="button"
              role="tab"
              :aria-selected="isAdmin"
              class="login-tab"
              :class="{ active: isAdmin }"
              @click="switchTab('admin')"
            >
              <IconShieldCheck :size="14" />
              Administrador
            </button>
          </div>

          <div v-if="error" class="login-alert error" role="alert">
            {{ error }}
          </div>

          <div v-if="forgotHint" class="login-alert info" role="status">
            {{
              isAdmin
                ? 'Contate o responsável pelo sistema para redefinir a senha administrativa.'
                : 'Solicite uma nova senha temporária ao administrador no painel da equipe.'
            }}
          </div>

          <form class="login-form" novalidate @submit.prevent="handleSubmit">
            <template v-if="isAdmin">
              <div class="login-field">
                <label class="sr-only" for="login-email">E-mail</label>
                <input
                  id="login-email"
                  v-model="adminForm.email"
                  type="email"
                  class="login-input"
                  placeholder="E-mail corporativo"
                  autocomplete="username"
                />
              </div>
              <div class="login-field">
                <label class="sr-only" for="login-senha">Senha</label>
                <input
                  id="login-senha"
                  v-model="adminForm.senha"
                  type="password"
                  class="login-input"
                  placeholder="Sua senha"
                  autocomplete="current-password"
                />
              </div>
            </template>

            <template v-else>
              <div class="login-field">
                <label class="sr-only" for="login-cpf">CPF</label>
                <input
                  id="login-cpf"
                  :value="funcForm.cpf"
                  class="login-input mono"
                  placeholder="CPF (000.000.000-00)"
                  inputmode="numeric"
                  autocomplete="username"
                  @input="onCpfInput"
                />
              </div>
              <div class="login-field">
                <label class="sr-only" for="login-func-senha">Senha</label>
                <input
                  id="login-func-senha"
                  v-model="funcForm.senha"
                  type="password"
                  class="login-input"
                  placeholder="Senha temporária"
                  autocomplete="current-password"
                />
              </div>
            </template>

            <div class="login-meta">
              <label class="login-remember">
                <input v-model="rememberMe" type="checkbox" class="login-checkbox" />
                <span>Lembrar-me</span>
              </label>
              <button
                type="button"
                class="login-forgot"
                @click="forgotHint = !forgotHint"
              >
                Esqueci minha senha
              </button>
            </div>

            <button type="submit" class="login-submit" :disabled="loading">
              <span v-if="loading" class="login-spinner" aria-hidden="true"></span>
              <span>{{ loading ? 'Autenticando…' : 'Acessar Conta' }}</span>
            </button>
          </form>

          <div class="login-divider">
            <span>ou acesso rápido</span>
          </div>

          <router-link to="/ponto" class="login-secondary-btn">
            <IconScanFace :size="16" />
            <span>Terminal de Ponto</span>
          </router-link>
        </div>

        <footer class="login-footer">
          <template v-if="isAdmin">
            É colaborador?
            <button type="button" class="login-footer-link" @click="switchTab('funcionario')">
              Entrar com CPF
            </button>
          </template>
          <template v-else>
            É administrador?
            <button type="button" class="login-footer-link" @click="switchTab('admin')">
              Entrar como Admin
            </button>
          </template>
        </footer>
      </div>

      <div class="login-visual" aria-hidden="true"></div>
    </div>
  </div>
</template>

<style scoped>
:global(.bare-screen:has(.login-showcase) .auth-theme-toggle) {
  color: #141212;
  background: rgba(255, 255, 255, 0.85);
  border-color: rgba(255, 255, 255, 0.6);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
}

:global(.bare-screen:has(.login-showcase) .auth-theme-toggle:hover) {
  background: #ffffff;
  border-color: #ffffff;
}

:global(:root[data-theme='dark'] .bare-screen:has(.login-showcase) .auth-theme-toggle) {
  color: rgba(255, 255, 255, 0.88);
  background: rgba(18, 16, 16, 0.62);
  border-color: rgba(255, 255, 255, 0.18);
}

:global(:root[data-theme='dark'] .bare-screen:has(.login-showcase) .auth-theme-toggle:hover) {
  color: #ffffff;
  background: rgba(28, 25, 25, 0.84);
  border-color: rgba(255, 255, 255, 0.3);
}

.login-showcase {
  --login-panel-bg: rgba(255, 255, 255, 0.90);
  --login-panel-border: rgba(20, 18, 18, 0.08);
  --login-card-border: rgba(255, 255, 255, 0.45);
  --login-text: #141212;
  --login-muted: rgba(20, 18, 18, 0.62);
  --login-subtle: rgba(20, 18, 18, 0.45);
  --login-surface: rgba(20, 18, 18, 0.045);
  --login-surface-hover: rgba(20, 18, 18, 0.08);
  --login-border: rgba(20, 18, 18, 0.11);
  --login-tab-active: #ffffff;
  --login-tab-shadow: 0 2px 6px rgba(20, 18, 18, 0.08);
  --login-btn-bg: #141212;
  --login-btn-text: #ffffff;
  --login-btn-hover: #272424;
  --login-spinner-track: rgba(255, 255, 255, 0.25);
  --login-alert-error-bg: rgba(200, 85, 75, 0.12);
  --login-alert-error-border: rgba(200, 85, 75, 0.35);
  --login-alert-error-text: #b43c32;
  --login-alert-info-bg: rgba(240, 100, 42, 0.12);
  --login-alert-info-border: rgba(240, 100, 42, 0.32);
  --login-alert-info-text: #b84414;

  position: relative;
  min-height: 100vh;
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 28px 24px;
  background-color: #100e0f;
  background-image: url('/login-bg.jpg');
  background-size: cover;
  background-position: center center;
  background-repeat: no-repeat;
  font-family: var(--font-sans);
  overflow: hidden;
}

:global(:root[data-theme='dark'] .login-showcase) {
  --login-panel-bg: rgba(20, 18, 18, 0.94);
  --login-panel-border: rgba(255, 255, 255, 0.08);
  --login-card-border: rgba(255, 255, 255, 0.2);
  --login-text: #ffffff;
  --login-muted: rgba(255, 255, 255, 0.54);
  --login-subtle: rgba(255, 255, 255, 0.42);
  --login-surface: rgba(255, 255, 255, 0.06);
  --login-surface-hover: rgba(255, 255, 255, 0.1);
  --login-border: rgba(255, 255, 255, 0.09);
  --login-tab-active: rgba(255, 255, 255, 0.11);
  --login-tab-shadow: none;
  --login-btn-bg: #ffffff;
  --login-btn-text: #141212;
  --login-btn-hover: #f3f4f6;
  --login-spinner-track: rgba(20, 18, 18, 0.25);
  --login-alert-error-bg: rgba(224, 104, 94, 0.14);
  --login-alert-error-border: rgba(224, 104, 94, 0.35);
  --login-alert-error-text: #fca5a5;
  --login-alert-info-bg: rgba(240, 100, 42, 0.14);
  --login-alert-info-border: rgba(240, 100, 42, 0.34);
  --login-alert-info-text: #fdba74;
}

.login-showcase::before {
  content: '';
  position: absolute;
  inset: 0;
  background: radial-gradient(circle at 65% 48%, transparent 28%, rgba(8, 7, 8, 0.42) 100%);
  pointer-events: none;
}

.login-card {
  position: relative;
  z-index: 1;
  width: 100%;
  max-width: 980px;
  min-height: 580px;
  display: grid;
  grid-template-columns: minmax(360px, 428px) 1fr;
  border-radius: 22px;
  overflow: hidden;
  border: 1px solid var(--login-card-border);
  box-shadow:
    0 32px 84px rgba(0, 0, 0, 0.58),
    inset 0 1px 0 rgba(255, 255, 255, 0.12);
  transition: border-color 0.2s ease;
}

.login-panel {
  background: var(--login-panel-bg);
  backdrop-filter: blur(18px);
  -webkit-backdrop-filter: blur(18px);
  padding: 34px 38px 30px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 24px;
  border-right: 1px solid var(--login-panel-border);
  color: var(--login-text);
  transition: background-color 0.2s ease, color 0.2s ease, border-color 0.2s ease;
}

.login-brand {
  display: inline-flex;
  align-items: center;
  gap: 9px;
}

.login-brand-logo {
  width: 28px;
  height: 28px;
  border-radius: 8px;
  object-fit: cover;
  flex-shrink: 0;
}

.login-brand-text {
  font-size: 15.5px;
  font-weight: 700;
  letter-spacing: -0.025em;
  color: var(--login-text);
}

.login-brand-accent {
  color: #f0642a;
}

.login-body {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.login-intro {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.login-title {
  margin: 0;
  font-family: var(--font-sans);
  font-size: 24px;
  font-weight: 600;
  line-height: 1.15;
  letter-spacing: -0.025em;
  color: var(--login-text);
}

.login-subtitle {
  margin: 0;
  font-size: 12.5px;
  line-height: 1.48;
  color: var(--login-muted);
}

.login-tabs {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 4px;
  padding: 3px;
  border-radius: 10px;
  background: var(--login-surface);
  border: 1px solid var(--login-border);
}

.login-tab {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: 32px;
  border: none;
  border-radius: 7px;
  background: transparent;
  color: var(--login-muted);
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  transition: background-color 0.16s ease, color 0.16s ease, box-shadow 0.16s ease;
}

.login-tab:hover {
  color: var(--login-text);
}

.login-tab.active {
  background: var(--login-tab-active);
  color: var(--login-text);
  font-weight: 600;
  box-shadow: var(--login-tab-shadow);
}

.login-alert {
  padding: 10px 12px;
  border-radius: 8px;
  font-size: 12px;
  line-height: 1.45;
}

.login-alert.error {
  background: var(--login-alert-error-bg);
  border: 1px solid var(--login-alert-error-border);
  color: var(--login-alert-error-text);
}

.login-alert.info {
  background: var(--login-alert-info-bg);
  border: 1px solid var(--login-alert-info-border);
  color: var(--login-alert-info-text);
}

.login-form {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.login-field {
  width: 100%;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

.login-input {
  width: 100%;
  height: 42px;
  padding: 0 14px;
  border-radius: 8px;
  border: 1px solid var(--login-border);
  background: var(--login-surface);
  color: var(--login-text);
  font-size: 13px;
  transition: border-color 0.16s ease, background-color 0.16s ease, box-shadow 0.16s ease;
}

.login-input::placeholder {
  color: var(--login-subtle);
}

.login-input:focus {
  outline: none;
  border-color: rgba(240, 100, 42, 0.7);
  background: var(--login-surface-hover);
  box-shadow: 0 0 0 3px rgba(240, 100, 42, 0.16);
}

.login-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin: 4px 0 6px;
}

.login-remember {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: var(--login-muted);
  cursor: pointer;
  user-select: none;
}

.login-checkbox {
  appearance: none;
  -webkit-appearance: none;
  width: 15px;
  height: 15px;
  border-radius: 4px;
  border: 1px solid var(--login-border);
  background: var(--login-surface);
  cursor: pointer;
  display: grid;
  place-items: center;
  transition: background-color 0.14s ease, border-color 0.14s ease;
}

.login-checkbox:checked {
  background: #f0642a;
  border-color: #f0642a;
}

.login-checkbox:checked::after {
  content: '';
  width: 4px;
  height: 8px;
  border: solid #ffffff;
  border-width: 0 1.8px 1.8px 0;
  transform: rotate(45deg) translate(-0.5px, -0.5px);
}

.login-forgot {
  padding: 0;
  border: none;
  background: none;
  font-size: 12px;
  color: var(--login-muted);
  cursor: pointer;
  transition: color 0.15s ease;
}

.login-forgot:hover {
  color: #f0642a;
}

.login-submit {
  width: 100%;
  height: 44px;
  border: none;
  border-radius: 10px;
  background: var(--login-btn-bg);
  color: var(--login-btn-text);
  font-size: 13.5px;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  cursor: pointer;
  transition: background-color 0.16s ease, transform 0.14s ease, box-shadow 0.16s ease, opacity 0.16s ease;
}

.login-submit:hover:not(:disabled) {
  background: var(--login-btn-hover);
  transform: translateY(-1px);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.25);
}

.login-submit:active:not(:disabled) {
  transform: translateY(0);
}

.login-submit:disabled {
  opacity: 0.65;
  cursor: not-allowed;
}

.login-spinner {
  width: 15px;
  height: 15px;
  border-radius: 50%;
  border: 2px solid var(--login-spinner-track);
  border-top-color: var(--login-btn-text);
  animation: loginSpin 0.7s linear infinite;
}

@keyframes loginSpin {
  to {
    transform: rotate(360deg);
  }
}

.login-divider {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 2px;
  font-size: 11.5px;
  color: var(--login-subtle);
}

.login-divider::before,
.login-divider::after {
  content: '';
  flex: 1;
  height: 1px;
  background: var(--login-border);
}

.login-secondary-btn {
  width: 100%;
  height: 40px;
  border-radius: 9px;
  border: 1px solid var(--login-border);
  background: var(--login-surface);
  color: var(--login-text);
  font-size: 12.5px;
  font-weight: 500;
  text-decoration: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  transition: background-color 0.16s ease, border-color 0.16s ease, color 0.16s ease;
}

.login-secondary-btn:hover {
  background: var(--login-surface-hover);
  border-color: rgba(240, 100, 42, 0.45);
}

.login-footer {
  text-align: center;
  font-size: 12px;
  color: var(--login-muted);
}

.login-footer-link {
  padding: 0;
  margin-left: 4px;
  border: none;
  background: none;
  color: #f0642a;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.login-footer-link:hover {
  text-decoration: underline;
}

.login-visual {
  background: linear-gradient(145deg, rgba(255, 255, 255, 0.03) 0%, rgba(255, 255, 255, 0.01) 100%);
  box-shadow: inset 1px 0 0 rgba(255, 255, 255, 0.04);
}

@media (max-width: 820px) {
  .login-card {
    grid-template-columns: 1fr;
    max-width: 440px;
    min-height: auto;
  }

  .login-panel {
    border-right: none;
    padding: 32px 26px 26px;
  }

  .login-visual {
    display: none;
  }
}

@media (max-width: 480px) {
  .login-showcase {
    padding: 20px 16px;
  }

  .login-panel {
    padding: 28px 20px 24px;
  }
}
</style>
