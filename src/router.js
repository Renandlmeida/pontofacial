import { createRouter, createWebHistory } from 'vue-router'
import Ponto from './pages/Ponto.vue'
import Cadastro from './pages/Cadastro.vue'
import Admin from './pages/Admin.vue'
import Relatorios from './pages/Relatorios.vue'
import Dashboard from './pages/Dashboard.vue'
import Funcionarios from './pages/Funcionarios.vue'
import Login from './pages/Login.vue'
import { isLoggedIn, anySession } from './auth'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    // Terminal de ponto: acesso para funcionário ou admin autenticado
    { path: '/', component: Ponto, meta: { requiresSession: true } },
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
  const needsSession = to.matched.some((r) => r.meta.requiresSession)

  if (needsAdmin && !isLoggedIn()) {
    return { path: '/login', query: { redirect: to.fullPath, role: 'admin' } }
  }
  if (needsSession && !anySession()) {
    return { path: '/login', query: { redirect: to.fullPath, role: 'funcionario' } }
  }
  if (to.meta.guest && anySession()) {
    return { path: isLoggedIn() ? '/admin' : '/' }
  }
})

export default router
