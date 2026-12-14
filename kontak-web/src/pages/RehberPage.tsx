import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import SiteNavbar from '../components/SiteNavbar'
import SiteFooter from '../components/SiteFooter'
import { YAZILAR, tarihYaz } from '../rehber/yazilar'
import { sayfaBilgisiAyarla } from '../rehber/sayfaBilgisi'

export default function RehberPage() {
  useEffect(() => sayfaBilgisiAyarla(
    'Rehber – Konaklama İşletmeleri İçin Yazılar | KonTak',
    'Pansiyon, apart ve butik oteller için rezervasyon takibi, fiyatlandırma, KVKK ve misafir iletişimi üzerine pratik rehberler.',
  ), [])

  return (
    <div className="font-sans text-gray-900 bg-white min-h-screen flex flex-col">
      <SiteNavbar />
      <main className="flex-1 pt-16">
        <section className="py-16 bg-gray-50">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
            <h1 className="text-3xl sm:text-4xl font-black text-gray-900 mb-3">Rehber</h1>
            <p className="text-gray-500 mb-10 max-w-2xl">
              Pansiyon, apart ve butik otel işletmecileri için rezervasyon yönetimi, fiyatlandırma,
              mevzuat ve misafir deneyimi üzerine pratik yazılar.
            </p>

            <div className="grid gap-5 sm:grid-cols-2">
              {YAZILAR.map(y => (
                <Link key={y.slug} to={`/rehber/${y.slug}`}
                  className="block bg-white rounded-2xl border border-gray-100 shadow-sm p-6 hover:border-blue-200 hover:shadow-md transition-all">
                  <p className="text-xs font-semibold text-blue-700 mb-2">{y.kategori}</p>
                  <h2 className="font-bold text-gray-900 text-lg leading-snug mb-2">{y.baslik}</h2>
                  <p className="text-sm text-gray-500 leading-relaxed mb-4">{y.ozet}</p>
                  <p className="text-xs text-gray-400">{tarihYaz(y.tarih)} · {y.okumaDk} dk okuma</p>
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
