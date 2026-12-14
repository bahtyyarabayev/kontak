import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import SiteNavbar from '../components/SiteNavbar'
import SiteFooter from '../components/SiteFooter'
import BlokGoster from '../components/BlokGoster'
import { tarihYaz } from '../rehber/yazilar'
import { sayfaBilgisiAyarla } from '../rehber/sayfaBilgisi'
import {
  HAKKIMIZDA_ACIKLAMA, HAKKIMIZDA_BASLIK, HAKKIMIZDA_BLOKLAR, HAKKIMIZDA_GIRIS, HAKKIMIZDA_TARIH,
} from '../sayfalar/hakkimizda'

export default function HakkimizdaPage() {
  useEffect(() => sayfaBilgisiAyarla(HAKKIMIZDA_BASLIK, HAKKIMIZDA_ACIKLAMA), [])

  return (
    <div className="font-sans text-gray-900 bg-white min-h-screen flex flex-col">
      <SiteNavbar />
      <main className="flex-1 pt-16">
        <section className="py-12 sm:py-16 bg-gray-50">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
            <h1 className="text-3xl sm:text-4xl font-black text-gray-900 mb-4">Hakkımızda</h1>
            <p className="text-gray-600 text-base sm:text-lg leading-relaxed">{HAKKIMIZDA_GIRIS}</p>
          </div>
        </section>

        <article className="py-12 sm:py-16">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="space-y-5 text-gray-700 text-base sm:text-lg leading-relaxed">
              {HAKKIMIZDA_BLOKLAR.map((b, i) => <BlokGoster key={i} blok={b} />)}
            </div>
            <p className="text-sm text-gray-400 mt-8">Son güncelleme: {tarihYaz(HAKKIMIZDA_TARIH)} · KonTak Ekibi</p>

            <div className="flex flex-wrap gap-3 mt-8">
              <Link to="/iletisim" className="inline-block gradient-bg text-white font-bold px-6 py-3 rounded-xl hover:opacity-90 text-sm">
                İletişim Formu
              </Link>
              <Link to="/kayit" className="inline-block bg-white border border-gray-200 text-blue-700 font-bold px-6 py-3 rounded-xl hover:border-blue-300 text-sm">
                Ücretsiz Hesap Aç
              </Link>
            </div>
          </div>
        </article>
      </main>
      <SiteFooter />
    </div>
  )
}
