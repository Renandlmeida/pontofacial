<script setup>
import { onMounted, computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { loadModels } from './face'
import { USE_MOCK, seedDemoData } from './api'
import { authUser, funcUser, funcLoggedIn, logout, logoutFuncionario } from './auth'
import {
  BrandLogo,
  IconScanFace,
  IconUserPlus,
  IconUsers,
  IconDashboard,
  IconChart,
  IconLogin,
  IconClock,
} from './components/Icons'

const route = useRoute()

const themeStorageKey = 'pontofacial-theme'
const darkMode = ref(localStorage.getItem(themeStorageKey) === 'dark')

const applyTheme = () => {
  document.documentElement.dataset.theme = darkMode.value ? 'dark' : 'light'
  localStorage.setItem(themeStorageKey, darkMode.value ? 'dark' : 'light')
}

applyTheme()

const toggleTheme = () => {
  darkMode.value = !darkMode.value
  applyTheme()
}

const isActive = (path, exact = false) =>
  exact ? route.path === path : route.path.startsWith(path)

// Rotas "bare" (ex.: login) renderizam fora do shell da plataforma
const isBare = computed(() => Boolean(route.meta.bare))
const isAdmin = computed(() => Boolean(authUser.email))
const sessionUser = computed(() =>
  authUser.email ? { nome: authUser.nome, role: 'admin' } : funcUser.id ? { nome: funcUser.nome, role: 'func' } : null
)

const router = useRouter()
const handleLogout = () => {
  if (authUser.email) logout()
  else logoutFuncionario()
  router.push('/')
}

// Aquece o cache dos modelos de IA em background ao abrir o app
onMounted(() => {
  loadModels().catch(() => {})
  if (USE_MOCK) seedDemoData()
})
</script>

<template>
  <div v-if="isBare" class="bare-screen">
    <button
      type="button"
      class="theme-toggle auth-theme-toggle"
      :aria-pressed="darkMode"
      :aria-label="darkMode ? 'Ativar modo claro' : 'Ativar modo escuro'"
      @click="toggleTheme"
    >
      <span class="theme-toggle-icon" aria-hidden="true">{{ darkMode ? '☀' : '☾' }}</span>
      {{ darkMode ? 'Claro' : 'Escuro' }}
    </button>
    <router-view />
  </div>

  <template v-else>
  <a class="skip-link" href="#conteudo-principal">Ir para o conteúdo principal</a>

  <header class="topbar">
    <div class="topbar-inner">
      <router-link to="/" class="brand" aria-label="PontoFacial — Bater ponto">
        <span class="brand-mark">
          <BrandLogo :size="24" />
        </span>
        <span class="brand-text">
          <span class="brand-name" translate="no">PontoFacial</span>
          <span class="brand-sub">Gente &amp; Jornada</span>
        </span>
      </router-link>

      <nav class="topbar-nav" aria-label="Navegação principal">
        <template v-if="funcLoggedIn">
          <router-link
            to="/meus-registros"
            class="topbar-link"
            :class="{ active: isActive('/meus-registros') }"
          >
            <IconLogin :size="17" />
            <span>Entrar</span>
          </router-link>
        </template>
        <template v-if="isAdmin">
          <router-link
            to="/cadastro"
            class="topbar-link"
            :class="{ active: isActive('/cadastro') }"
          >
            <IconUserPlus :size="17" />
            <span>Cadastro</span>
          </router-link>
          <router-link
            to="/funcionarios"
            class="topbar-link"
            :class="{ active: isActive('/funcionarios') }"
          >
            <IconUsers :size="17" />
            <span>Equipe</span>
          </router-link>
          <router-link
            to="/relatorios"
            class="topbar-link"
            :class="{ active: isActive('/relatorios') }"
          >
            <IconChart :size="17" />
            <span>Relatórios</span>
          </router-link>
          <router-link
            to="/dashboard"
            class="topbar-link"
            :class="{ active: isActive('/dashboard') }"
          >
            <IconDashboard :size="17" />
            <span>Visão geral</span>
          </router-link>
          <router-link
            to="/admin"
            class="topbar-link"
            :class="{ active: isActive('/admin') }"
          >
            <IconDashboard :size="17" />
            <span>Administração</span>
          </router-link>
        </template>
        <router-link
          v-if="!funcLoggedIn && !isAdmin"
          to="/login"
          class="topbar-link"
          :class="{ active: isActive('/login') }"
        >
          <IconLogin :size="17" />
          <span>Entrar</span>
        </router-link>
      </nav>

      <div class="topbar-meta">
        <button
          type="button"
          class="theme-toggle"
          :aria-pressed="darkMode"
          :aria-label="darkMode ? 'Ativar modo claro' : 'Ativar modo escuro'"
          @click="toggleTheme"
        >
          <span class="theme-toggle-icon" aria-hidden="true">{{ darkMode ? '☀' : '☾' }}</span>
          {{ darkMode ? 'Claro' : 'Escuro' }}
        </button>
        <span
          v-if="sessionUser"
          class="session-chip"
          :title="sessionUser.role === 'admin' ? 'Sessão de administrador' : 'Sessão de funcionário'"
        >
          <span class="session-avatar" aria-hidden="true">{{ sessionUser.nome?.slice(0, 1) }}</span>
          <span class="session-name">{{ sessionUser.nome }}</span>
          <button type="button" class="session-logout" @click="handleLogout" aria-label="Sair">
            Sair
          </button>
        </span>
        <span
          class="env-pill"
          :title="
            USE_MOCK
              ? 'Modo demonstração ativo: registros armazenados localmente no navegador'
              : 'Conectado ao servidor corporativo'
          "
        >
          <span class="env-dot" :class="{ live: !USE_MOCK }" aria-hidden="true" />
          {{ USE_MOCK ? 'Modo Demo · Local' : 'Servidor Conectado' }}
        </span>
      </div>
    </div>
  </header>

  <main id="conteudo-principal" class="main-content">
    <router-view />
  </main>
  </template>
</template>
