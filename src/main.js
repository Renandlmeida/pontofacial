import { createApp } from 'vue'
import './index.css'
import './tailwind.css'
import './lovable-theme.css'
import App from './App.vue'
import router from './router'

createApp(App).use(router).mount('#root')

// Remove o splash de loading: assim que o Vue montar, com fallback de segurança
function removeSplash() {
  const splash = document.getElementById('splash')
  if (splash) {
    splash.style.opacity = '0'
    setTimeout(() => splash.remove(), 350)
  }
}
requestAnimationFrame(removeSplash)
setTimeout(removeSplash, 4000) // fallback: nunca fica preso
window.addEventListener('load', removeSplash)
