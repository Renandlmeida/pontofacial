import { createRouter, createWebHistory } from 'vue-router'
import Ponto from './pages/Ponto.vue'
import Cadastro from './pages/Cadastro.vue'
import Admin from './pages/Admin.vue'
import Relatorios from './pages/Relatorios.vue'
import Dashboard from './pages/Dashboard.vue'
import Funcionarios from './pages/Funcionarios.vue'
import Login from './pages/Login.vue'
import { isLoggedIn, funcLoggedIn } from './auth'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    // Terminal de ponto: acesso somente para funcionário autenticado
    { path: '/', component: Ponto, meta: { requiresFuncSession: true } },
    // Áreas administrativas: somente admin
    { path: '/cadastro', component: Cadastro, meta: { requiresAuth: true } },
    { path: '/admin', component: Admin, meta: { requiresAuth: true } },
    { path: '/relatorios', component: Relatorios, meta: { requiresAuth: true } },
    { path: '/dashboard', component: Dashboard, meta: { requiresAuth: true } },
    { path: '/funcionarios', component: Funcionarios, meta: { requiresAuth: true } },
    { path: '/login', component: Login, meta: { guest: true, bare: true } },
  ],
})

router.beforeEach((to) => {
  const needsAdmin = to.matched.some((r) => r.meta.requiresAuth)
  const needsFuncSession = to.matched.some((r) => r.meta.requiresFuncSession)

  // Se a rota requer funcionário e o usuário está logado como admin, redireciona para admin
  if (needsFuncSession && isLoggedIn() && !funcLoggedIn()) {
    return { path: '/admin' }
  }

  // Se a rota requer funcionário e ninguém está logado, redireciona para login
  if (needsFuncSession && !funcLoggedIn()) {
    return { path: '/login', query: { redirect: to.fullPath, role: 'funcionario' } }
  }

  // Se a rota requer admin e o usuário está logado como funcionário, redireciona para ponto
  if (needsAdmin && funcLoggedIn() && !isLoggedIn()) {
    return { path: '/' }
  }

  if (needsAdmin && !isLoggedIn()) {
    return { path: '/login', query: { redirect: to.fullPath, role: 'admin' } }
  }

  if (to.meta.guest && (isLoggedIn() || funcLoggedIn())) {
    return { path: isLoggedIn() ? '/admin' : '/' }
  }
})

export default router
