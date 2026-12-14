import { useState } from 'react'
import { Link } from 'react-router-dom'

const LINKLER = [
  { ad: 'Özellikler', href: '/#ozellikler' },
  { ad: 'Nasıl Çalışır?', href: '/#nasil-calisir' },
  { ad: 'Fiyatlar', href: '/#fiyatlar' },
  { ad: 'SSS', href: '/#sss' },
]

export default function SiteNavbar() {
  const [menuAcik, setMenuAcik] = useState(false)
  const kapat = () => setMenuAcik(false)
  const anaSayfa = () => { kapat(); window.scrollTo(0, 0) }

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 border-b border-gray-100 shadow-sm"
         style={{ backdropFilter: 'blur(12px)', background: 'rgba(255,255,255,0.92)' }}>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 relative">
        <div className="flex items-center justify-between h-16">
          <Link to="/" onClick={anaSayfa} className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl gradient-bg flex items-center justify-center shadow">
              <span className="text-white font-black text-sm">K</span>
            </div>
            <span className="font-extrabold text-xl text-blue-800">KonTak</span>
          </Link>
          <div className="hidden lg:flex items-center gap-6 xl:gap-8 text-sm font-medium text-gray-600">
            <Link to="/" onClick={anaSayfa} className="hover:text-blue-700 transition-colors">Ana Sayfa</Link>
            {LINKLER.map(l => (
              <a key={l.href} href={l.href} className="hover:text-blue-700 transition-colors">{l.ad}</a>
            ))}
            <Link to="/araclar" className="hover:text-blue-700 transition-colors">Araçlar</Link>
            <Link to="/rehber" className="hover:text-blue-700 transition-colors">Rehber</Link>
            <Link to="/iletisim" className="hover:text-blue-700 transition-colors">İletişim</Link>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <Link to="/giris" className="hidden min-[380px]:inline-block text-sm font-semibold text-blue-700 hover:text-blue-900 transition-colors px-2 sm:px-3 py-2">
              Giriş Yap
            </Link>
            <Link to="/kayit" className="text-sm font-semibold text-white gradient-bg px-4 py-2 rounded-xl hover:opacity-90 transition-opacity shadow-sm">
              Kayıt Ol
            </Link>
            <button type="button" onClick={() => setMenuAcik(a => !a)}
              aria-label={menuAcik ? 'Menüyü kapat' : 'Menüyü aç'} aria-expanded={menuAcik}
              className="lg:hidden w-10 h-10 flex items-center justify-center rounded-xl text-blue-800 hover:bg-blue-50 transition-colors">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                {menuAcik
                  ? <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  : <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />}
              </svg>
            </button>
          </div>
        </div>

        {menuAcik && (
          <div className="lg:hidden absolute right-4 top-16 mt-1 w-60 gradient-bg rounded-2xl shadow-xl py-2 text-white font-semibold">
            <Link to="/" onClick={anaSayfa} className="block px-5 py-3 hover:bg-white/10">Ana Sayfa</Link>
            {LINKLER.map(l => (
              <a key={l.href} href={l.href} onClick={kapat} className="block px-5 py-3 hover:bg-white/10">{l.ad}</a>
            ))}
            <Link to="/araclar" onClick={kapat} className="block px-5 py-3 hover:bg-white/10">Araçlar</Link>
            <Link to="/rehber" onClick={kapat} className="block px-5 py-3 hover:bg-white/10">Rehber</Link>
            <Link to="/iletisim" onClick={kapat} className="block px-5 py-3 hover:bg-white/10">İletişim</Link>
            <Link to="/giris" onClick={kapat} className="min-[380px]:hidden block px-5 py-3 mt-1 border-t border-white/20 hover:bg-white/10">Giriş Yap</Link>
          </div>
        )}
      </div>
    </nav>
  )
}
