import { Link } from 'react-router-dom'
import SiteNavbar from '../components/SiteNavbar'
import SiteFooter from '../components/SiteFooter'

export default function NotFoundPage() {
  return (
    <div className="font-sans text-gray-900 bg-white min-h-screen flex flex-col">
      <SiteNavbar />
      <main className="flex-1 pt-16 flex items-center justify-center bg-gray-50">
        <div className="text-center px-4 py-24">
          <p className="text-6xl font-black text-blue-700 mb-3">404</p>
          <h1 className="text-2xl font-black text-gray-900 mb-2">Sayfa bulunamadı</h1>
          <p className="text-gray-500 mb-8">Aradığınız sayfa taşınmış ya da hiç var olmamış olabilir.</p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link to="/" className="gradient-bg text-white font-bold px-6 py-3 rounded-xl hover:opacity-90 text-sm">
              Ana sayfaya dön
            </Link>
            <Link to="/panel" className="border border-gray-300 text-gray-700 font-semibold px-6 py-3 rounded-xl hover:bg-white text-sm">
              Panele git
            </Link>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
