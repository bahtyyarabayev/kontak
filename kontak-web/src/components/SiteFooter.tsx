import { Link } from 'react-router-dom'
import { cerezTercihleriniAc } from '../lib/izleme'

export default function SiteFooter() {
  return (
    <footer className="bg-gray-900 py-12">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-xl gradient-bg flex items-center justify-center">
              <span className="text-white font-black text-xs">K</span>
            </div>
            <span className="font-extrabold text-lg text-white">KonTak</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-2 text-sm text-gray-400">
            <Link to="/hakkimizda" className="hover:text-white transition-colors">Hakkımızda</Link>
            <a href="/#sss" className="hover:text-white transition-colors">SSS</a>
            <Link to="/araclar" className="hover:text-white transition-colors">Araçlar</Link>
            <Link to="/rehber" className="hover:text-white transition-colors">Rehber</Link>
            <Link to="/gizlilik" className="hover:text-white transition-colors">Gizlilik</Link>
            <Link to="/kullanim-sartlari" className="hover:text-white transition-colors">Kullanım Şartları</Link>
            <Link to="/hesap-silme" className="hover:text-white transition-colors">Hesap Silme</Link>
            <Link to="/iletisim" className="hover:text-white transition-colors">İletişim</Link>
            <button onClick={cerezTercihleriniAc} className="hover:text-white transition-colors">Çerez Tercihleri</button>
          </div>
        </div>
        <div className="border-t border-gray-800 mt-6 pt-6 flex flex-col md:flex-row items-center justify-between gap-2">
          <p className="text-gray-500 text-sm">© 2026 KonTak. Tüm hakları saklıdır.</p>
          <p className="text-gray-500 text-sm">destek.kontak@gmail.com</p>
        </div>
      </div>
    </footer>
  )
}
