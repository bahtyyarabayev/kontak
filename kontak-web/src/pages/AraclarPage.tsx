import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import SiteNavbar from '../components/SiteNavbar'
import SiteFooter from '../components/SiteFooter'
import { ARACLAR, ARACLAR_BASLIK, ARACLAR_ACIKLAMA } from '../araclar/icerik'
import { sayfaBilgisiAyarla } from '../rehber/sayfaBilgisi'

export default function AraclarPage() {
  useEffect(() => sayfaBilgisiAyarla(ARACLAR_BASLIK, ARACLAR_ACIKLAMA), [])

  return (
    <div className="font-sans text-gray-900 bg-white min-h-screen flex flex-col">
      <SiteNavbar />
      <main className="flex-1 pt-16">
        <section className="py-16 bg-gray-50">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
            <h1 className="text-3xl sm:text-4xl font-black text-gray-900 mb-3">Ücretsiz Araçlar</h1>
            <p className="text-gray-500 mb-10 max-w-2xl">
              Konaklama işletmecileri için günlük hesapları kolaylaştıran hesaplayıcılar. Üyelik gerekmez,
              girdiğiniz rakamlar yalnızca tarayıcınızda işlenir ve hiçbir yere gönderilmez.
            </p>

            <div className="grid gap-5 sm:grid-cols-2">
              {ARACLAR.map(a => (
                <Link key={a.slug} to={`/araclar/${a.slug}`}
                  className="flex flex-col bg-white rounded-2xl border border-gray-100 shadow-sm p-6 hover:border-blue-200 hover:shadow-md transition-all">
                  <div className="w-10 h-10 rounded-xl gradient-bg flex items-center justify-center mb-4">
                    <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                        d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                    </svg>
                  </div>
                  <h2 className="font-bold text-gray-900 text-lg leading-snug mb-2">{a.kisaAd}</h2>
                  <p className="text-sm text-gray-500 leading-relaxed flex-1">{a.ozet}</p>
                  <p className="text-sm font-semibold text-blue-700 mt-4">Hesapla →</p>
                </Link>
              ))}
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  )
}
