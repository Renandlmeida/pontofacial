import { createRouter, createWebHistory } from 'vue-router'
import { isLoggedIn, funcLoggedIn, anySession } from './auth'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    // Tela inicial: login (padrão funcionário)
    { path: '/', component: () => import('./pages/Login.vue'), meta: { guest: true, bare: true } },
    // Alias legado da tela de login
    { path: '/login', redirect: (to) => ({ path: '/', query: to.query }) },
    // Terminal de ponto: requer sessão (admin ou funcionário), sem barra lateral
    { path: '/ponto', component: () => import('./pages/Ponto.vue'), meta: { requiresSession: true, bare: true } },
    // Áreas administrativas: somente admin
    { path: '/cadastro', component: () => import('./pages/Cadastro.vue'), meta: { requiresAuth: true } },
    { path: '/admin', component: () => import('./pages/Admin.vue'), meta: { requiresAuth: true } },
    { path: '/relatorios', component: () => import('./pages/Relatorios.vue'), meta: { requiresAuth: true } },
    { path: '/dashboard', component: () => import('./pages/Dashboard.vue'), meta: { requiresAuth: true } },
    { path: '/funcionarios', component: () => import('./pages/Funcionarios.vue'), meta: { requiresAuth: true } },
    // Histórico do funcionário (opcional - requer login de funcionário)
    { path: '/meus-registros', component: () => import('./pages/MeusRegistros.vue'), meta: { requiresFuncSession: true } },
  ],
})

router.beforeEach((to) => {
  const needsAdmin = to.matched.some((r) => r.meta.requiresAuth)
  const needsFuncSession = to.matched.some((r) => r.meta.requiresFuncSession)
  const needsSession = to.matched.some((r) => r.meta.requiresSession)

  // Rotas que exigem qualquer sessão (ex.: terminal de ponto)
  if (needsSession && !anySession()) {
    return { path: '/', query: { redirect: to.fullPath } }
  }

  // Se a rota requer admin e o usuário está logado como funcionário, redireciona para meus registros
  if (needsAdmin && funcLoggedIn() && !isLoggedIn()) {
    return { path: '/meus-registros' }
  }

  if (needsAdmin && !isLoggedIn()) {
    return { path: '/', query: { redirect: to.fullPath, role: 'admin' } }
  }

  // Se a rota requer funcionário e ninguém está logado, redireciona para login
  if (needsFuncSession && !funcLoggedIn()) {
    return { path: '/', query: { redirect: to.fullPath, role: 'funcionario' } }
  }

  if (to.meta.guest && (isLoggedIn() || funcLoggedIn())) {
    return { path: isLoggedIn() ? '/admin' : '/ponto' }
  }
})

export default router
