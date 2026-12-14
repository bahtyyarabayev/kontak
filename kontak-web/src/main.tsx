import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

// Sayfa boyanmadan önce karanlık mod sınıfı uygulanır — aksi halde açık temayla
// bir an için yanıp sönme (flash) olur.
if (localStorage.getItem('kontak_dark_mode') === '1') {
  document.documentElement.classList.add('dark')
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
