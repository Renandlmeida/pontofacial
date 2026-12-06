import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// Remove o splash de loading: assim que o React montar, com fallback de segurança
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
