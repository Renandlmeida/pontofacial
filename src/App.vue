<script setup>
import { onMounted, computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { USE_MOCK, seedDemoData } from './api'
import { authUser, funcUser, funcLoggedIn, logout, logoutFuncionario } from './auth'
import {
  IconScanFace,
  IconUserPlus,
  IconUsers,
  IconDashboard,
  IconChart,
  IconShieldCheck,
  IconClock,
  IconLogout,
  IconChevronLeft,
  IconChevronRight,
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

const isActive = (path) => route.path.startsWith(path)

// Rotas "bare" (ex.: login) renderizam fora do shell da plataforma
const isBare = computed(() => Boolean(route.meta.bare))
const isAdmin = computed(() => Boolean(authUser.email))
const isFunc = computed(() => funcLoggedIn())
const sessionUser = computed(() =>
  authUser.email
    ? { nome: authUser.nome, role: 'admin' }
    : funcUser.id
      ? { nome: funcUser.nome, role: 'func' }
      : null
)

const adminNavItems = [
  { label: 'Cadastro', to: '/cadastro', icon: IconUserPlus },
  { label: 'Equipe', to: '/funcionarios', icon: IconUsers },
  { label: 'Relatórios', to: '/relatorios', icon: IconChart },
  { label: 'Visão geral', to: '/dashboard', icon: IconDashboard },
  { label: 'Administração', to: '/admin', icon: IconShieldCheck },
]

const funcNavItems = [
  { label: 'Terminal de ponto', to: '/ponto', icon: IconScanFace },
  { label: 'Meus registros', to: '/meus-registros', icon: IconClock },
]

const navItems = computed(() => {
  if (isAdmin.value) return adminNavItems
  if (isFunc.value) return funcNavItems
  return []
})

const sidebarStorageKey = 'pontofacial-sidebar-collapsed'
const sidebarCollapsed = ref(localStorage.getItem(sidebarStorageKey) === 'collapsed')

const toggleSidebar = () => {
  sidebarCollapsed.value = !sidebarCollapsed.value
  localStorage.setItem(sidebarStorageKey, sidebarCollapsed.value ? 'collapsed' : 'expanded')
}

const router = useRouter()
const handleLogout = () => {
  if (authUser.email) logout()
  else logoutFuncionario()
  router.push('/')
}

// No modo demo, garante dados iniciais na primeira abertura
onMounted(() => {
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

  <div v-else class="app-shell" :class="{ 'sidebar-collapsed': sidebarCollapsed }">
    <a class="skip-link" href="#conteudo-principal">Ir para o conteúdo principal</a>

    <aside class="sidebar" aria-label="Navegação principal">
      <div class="sidebar-inner">
        <div class="sidebar-head">
          <router-link to="/" class="brand sidebar-brand" aria-label="PontoFacial — página inicial">
            <span class="brand-text">
              <span class="brand-name" translate="no">PontoFacial</span>
              <span class="brand-sub">{{ isAdmin ? 'Administração' : 'Ponto eletrônico' }}</span>
            </span>
          </router-link>

          <button
            type="button"
            class="sidebar-toggle"
            :aria-expanded="!sidebarCollapsed"
            aria-controls="navegacao-principal"
            :aria-label="sidebarCollapsed ? 'Expandir menu' : 'Recolher menu'"
            @click="toggleSidebar"
          >
            <IconChevronLeft v-if="!sidebarCollapsed" :size="16" />
            <IconChevronRight v-else :size="16" />
          </button>
        </div>

        <nav id="navegacao-principal" class="sidebar-nav" aria-label="Navegação principal">
          <router-link
            v-for="item in navItems"
            :key="item.to"
            :to="item.to"
            class="side-link"
            :class="{ active: isActive(item.to) }"
            :title="item.label"
            :aria-label="item.label"
          >
            <component :is="item.icon" :size="18" />
            <span class="side-link-label">{{ item.label }}</span>
          </router-link>
        </nav>

        <div class="sidebar-foot">
          <button
            type="button"
            class="theme-toggle sidebar-tool"
            :aria-pressed="darkMode"
            :aria-label="darkMode ? 'Ativar modo claro' : 'Ativar modo escuro'"
            @click="toggleTheme"
          >
            <span class="theme-toggle-icon" aria-hidden="true">{{ darkMode ? '☀' : '☾' }}</span>
            <span class="sidebar-tool-label">{{ darkMode ? 'Claro' : 'Escuro' }}</span>
          </button>

          <span
            v-if="sessionUser"
            class="session-chip"
            :title="sessionUser.role === 'admin' ? 'Sessão de administrador' : 'Sessão de funcionário'"
          >
            <span class="session-avatar" aria-hidden="true">{{ sessionUser.nome?.slice(0, 1) }}</span>
            <span class="session-name">{{ sessionUser.nome }}</span>
            <button type="button" class="session-logout" @click="handleLogout" aria-label="Sair">
              <IconLogout :size="14" />
              <span>Sair</span>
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
            <span class="env-pill-label">{{ USE_MOCK ? 'Modo Demo · Local' : 'Servidor Conectado' }}</span>
          </span>
        </div>
      </div>
    </aside>

    <main id="conteudo-principal" class="main-content">
      <router-view />
    </main>
  </div>
</template>
