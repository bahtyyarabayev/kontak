// Sadece build sırasında (scripts/prerender.ts) kullanılır: ana sayfayı statik HTML'e çizer.
// Tarayıcı paketine girmez.
import { renderToString } from 'react-dom/server'
import { StaticRouter } from 'react-router-dom'
import LandingPage from '../pages/LandingPage'

export function anasayfaHtml() {
  return renderToString(
    <StaticRouter location="/">
      <LandingPage />
    </StaticRouter>,
  )
}
