import { useEffect, type ComponentType } from 'react'
import { Link, useParams } from 'react-router-dom'
import SiteNavbar from '../components/SiteNavbar'
import SiteFooter from '../components/SiteFooter'
import ReklamAlani from '../components/ReklamAlani'
import BlokGoster from '../components/BlokGoster'
import NotFoundPage from './NotFoundPage'
import { REKLAM_SLOT } from '../lib/reklam'
import { ARACLAR, aracBul } from '../araclar/icerik'
import { tarihYaz, type Blok } from '../rehber/yazilar'
import { sayfaBilgisiAyarla } from '../rehber/sayfaBilgisi'
import DolulukHesaplayici from '../araclar/DolulukHesaplayici'
import KaporaHesaplayici from '../araclar/KaporaHesaplayici'
import SezonFiyatHesaplayici from '../araclar/SezonFiyatHesaplayici'
import VergiHesaplayici from '../araclar/VergiHesaplayici'

const HESAPLAYICILAR: Record<string, ComponentType> = {
  'doluluk-orani-adr-revpar-hesaplama': DolulukHesaplayici,
  'kapora-iptal-iade-hesaplama': KaporaHesaplayici,
  'sezon-fiyati-hesaplama': SezonFiyatHesaplayici,
  'konaklama-vergisi-kdv-hesaplama': VergiHesaplayici,
}

// Açıklamanın ortasına yakın ilk ara başlığın önü; reklam hesaplayıcıdan uzak, paragraf ortasına düşmesin
function reklamYeri(bloklar: Blok[]) {
  const yari = Math.floor(bloklar.length / 2)
  const i = bloklar.findIndex((b, j) => j >= yari && b.tur === 'h2')
  return i === -1 ? yari : i
}

export default function AracPage() {
  const { slug = '' } = useParams()
  const arac = aracBul(slug)
  const Hesaplayici = HESAPLAYICILAR[slug]

  useEffect(() => {
    window.scrollTo(0, 0)
    if (arac) return sayfaBilgisiAyarla(`${arac.baslik} | KonTak`, arac.ozet)
  }, [arac])

  if (!arac || !Hesaplayici) return <NotFoundPage />

  const ortaReklam = reklamYeri(arac.bloklar)
  const digerleri = ARACLAR.filter(a => a.slug !== arac.slug)

  return (
    <div className="font-sans text-gray-900 bg-white min-h-screen flex flex-col">
      <SiteNavbar />
      <main className="flex-1 pt-16">
        <section className="py-12 sm:py-16">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            <nav className="text-sm text-gray-400 mb-6">
              <Link to="/araclar" className="hover:text-blue-700">Ücretsiz Araçlar</Link>
              <span className="mx-2">/</span>
              <span>{arac.kisaAd}</span>
            </nav>
            <h1 className="text-3xl sm:text-4xl font-black text-gray-900 leading-tight mb-4">{arac.baslik}</h1>
            <p className="text-gray-600 text-base sm:text-lg leading-relaxed mb-8 max-w-3xl">{arac.giris}</p>

            <Hesaplayici />
          </div>
        </section>

        <article className="pb-12 sm:pb-16">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="space-y-5 text-gray-700 text-base sm:text-lg leading-relaxed">
              {arac.bloklar.map((b, i) => (
                <div key={i}>
                  {i === ortaReklam && <ReklamAlani slot={REKLAM_SLOT.rehber} className="py-6" />}
                  <BlokGoster blok={b} />
                </div>
              ))}
            </div>
            <p className="text-sm text-gray-400 mt-8">Son güncelleme: {tarihYaz(arac.tarih)} · KonTak Ekibi</p>

            <ReklamAlani slot={REKLAM_SLOT.rehber} className="py-8" />

            <div className="gradient-bg rounded-2xl p-6 sm:p-8 text-white mt-6">
              <p className="font-black text-xl mb-2">Bu hesapları her ay elle yapmayın</p>
              <p className="text-blue-100 text-sm mb-5">
                KonTak'ta rezervasyonlarınızı, kaporaları ve gelirlerinizi tek takvimde tutun; mali rapor
                gece sayısını ve geliri sizin için toplasın. Ücretsiz planla hemen başlayabilirsiniz.
              </p>
              <Link to="/kayit" className="inline-block bg-white text-blue-700 font-bold px-6 py-3 rounded-xl hover:bg-blue-50 text-sm">
                Ücretsiz Hesap Aç
              </Link>
            </div>
          </div>
        </article>

        <section className="py-12 bg-gray-50">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="text-xl font-black text-gray-900 mb-6">Diğer araçlar</h2>
            <div className="grid gap-5 md:grid-cols-3">
              {digerleri.map(a => (
                <Link key={a.slug} to={`/araclar/${a.slug}`}
                  className="block bg-white rounded-2xl border border-gray-100 shadow-sm p-5 hover:border-blue-200 hover:shadow-md transition-all">
                  <p className="font-bold text-gray-900 leading-snug mb-1">{a.kisaAd}</p>
                  <p className="text-sm text-gray-500 line-clamp-2">{a.ozet}</p>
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
