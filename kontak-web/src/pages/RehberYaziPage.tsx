import { useEffect } from 'react'
import { Link, useParams } from 'react-router-dom'
import SiteNavbar from '../components/SiteNavbar'
import SiteFooter from '../components/SiteFooter'
import ReklamAlani from '../components/ReklamAlani'
import BlokGoster from '../components/BlokGoster'
import NotFoundPage from './NotFoundPage'
import { REKLAM_SLOT } from '../lib/reklam'
import { YAZILAR, yaziBul, tarihYaz, type Blok } from '../rehber/yazilar'
import { sayfaBilgisiAyarla } from '../rehber/sayfaBilgisi'

// Yazının ortasına yakın ilk ara başlığın önü; reklam paragraf ortasına düşmesin
function reklamYeri(bloklar: Blok[]) {
  const yari = Math.floor(bloklar.length / 2)
  const i = bloklar.findIndex((b, j) => j >= yari && b.tur === 'h2')
  return i === -1 ? yari : i
}

export default function RehberYaziPage() {
  const { slug = '' } = useParams()
  const yazi = yaziBul(slug)

  useEffect(() => {
    // "Diğer yazılar"dan geçişte sayfa aşağıda kalmasın
    window.scrollTo(0, 0)
    if (yazi) return sayfaBilgisiAyarla(`${yazi.baslik} | KonTak Rehber`, yazi.ozet)
  }, [yazi])

  if (!yazi) return <NotFoundPage />

  const ortaReklam = reklamYeri(yazi.bloklar)
  const digerleri = YAZILAR.filter(y => y.slug !== yazi.slug).slice(0, 3)

  return (
    <div className="font-sans text-gray-900 bg-white min-h-screen flex flex-col">
      <SiteNavbar />
      <main className="flex-1 pt-16">
        <article className="py-12 sm:py-16">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
            <nav className="text-sm text-gray-400 mb-6">
              <Link to="/rehber" className="hover:text-blue-700">Rehber</Link>
              <span className="mx-2">/</span>
              <span>{yazi.kategori}</span>
            </nav>
            <h1 className="text-3xl sm:text-4xl font-black text-gray-900 leading-tight mb-4">{yazi.baslik}</h1>
            <p className="text-sm text-gray-400 mb-10">{tarihYaz(yazi.tarih)} · {yazi.okumaDk} dk okuma · KonTak Ekibi</p>

            <div className="space-y-5 text-gray-700 text-base sm:text-lg leading-relaxed">
              {yazi.bloklar.map((b, i) => (
                <div key={i}>
                  {i === ortaReklam && <ReklamAlani slot={REKLAM_SLOT.rehber} className="py-6" />}
                  <BlokGoster blok={b} />
                </div>
              ))}
            </div>

            <ReklamAlani slot={REKLAM_SLOT.rehber} className="py-8" />

            <div className="gradient-bg rounded-2xl p-6 sm:p-8 text-white mt-6">
              <p className="font-black text-xl mb-2">Rezervasyonlarınızı tek takvimde yönetin</p>
              <p className="text-blue-100 text-sm mb-5">
                KonTak ile odalarınızı, rezervasyonlarınızı, kaporaları ve misafir kayıt formlarını
                telefondan ve bilgisayardan takip edin. Ücretsiz planla hemen başlayabilirsiniz.
              </p>
              <Link to="/kayit" className="inline-block bg-white text-blue-700 font-bold px-6 py-3 rounded-xl hover:bg-blue-50 text-sm">
                Ücretsiz Hesap Aç
              </Link>
            </div>
          </div>
        </article>

        <section className="py-12 bg-gray-50">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="text-xl font-black text-gray-900 mb-6">Diğer yazılar</h2>
            <div className="grid gap-5 md:grid-cols-3">
              {digerleri.map(y => (
                <Link key={y.slug} to={`/rehber/${y.slug}`}
                  className="block bg-white rounded-2xl border border-gray-100 shadow-sm p-5 hover:border-blue-200 hover:shadow-md transition-all">
                  <p className="text-xs font-semibold text-blue-700 mb-2">{y.kategori}</p>
                  <p className="font-bold text-gray-900 leading-snug">{y.baslik}</p>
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
