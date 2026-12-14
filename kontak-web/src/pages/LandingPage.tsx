import { useState } from 'react'
import { Link } from 'react-router-dom'
import SiteNavbar from '../components/SiteNavbar'
import SiteFooter from '../components/SiteFooter'
import ReklamAlani from '../components/ReklamAlani'
import SssBolumu from '../components/SssBolumu'
import { REKLAM_SLOT } from '../lib/reklam'
import { usePricing } from '../hooks/usePricing'
import { YAZILAR } from '../rehber/yazilar'
import { ARACLAR } from '../araclar/icerik'

const PLAN_META = [
  { id: 'free' as const, emoji:'🆓', name:'Ücretsiz', limit:'3 oda', color:'border-gray-200', btn:'border-2 border-gray-300 text-gray-600 hover:border-blue-700 hover:text-blue-700', badgeColor:'', trial:false,
    features:['3 oda','Toplam 15 rezervasyon','Takvim görünümü'], missing:['Mali rapor','PDF/Excel çıktısı','Müşteri geçmişi','WhatsApp entegrasyon','Öncelikli destek'] },
  { id: 'starter' as const, emoji:'🌱', name:'Başlangıç', limit:'10 odaya kadar', color:'border-2 border-green-400', btn:'bg-green-500 text-white hover:bg-green-600', badgeColor:'bg-green-500 text-white', trial:true,
    features:['10 oda','Ayda 100 rezervasyon hakkı','Mali rapor','PDF/Excel çıktısı','Müşteri geçmişi'], missing:['WhatsApp entegrasyon','Öncelikli destek'] },
  { id: 'basic' as const, emoji:'⭐', name:'Temel', limit:'20 odaya kadar', color:'gradient-bg', btn:'bg-white text-blue-700 hover:bg-blue-50', badgeColor:'bg-yellow-400 text-yellow-900', trial:false,
    features:['20 oda','Ayda 200 rezervasyon hakkı','Mali rapor','PDF/Excel çıktısı','Müşteri geçmişi','WhatsApp entegrasyon'], missing:['Öncelikli destek'] },
  { id: 'pro' as const, emoji:'🚀', name:'Pro', limit:'30 odaya kadar', color:'border-2 border-purple-400', btn:'border-2 border-purple-400 text-purple-700 hover:bg-purple-50', badgeColor:'', trial:false,
    features:['30 oda','Ayda 450 rezervasyon hakkı','Mali rapor','PDF/Excel çıktısı','Müşteri geçmişi','WhatsApp entegrasyon'], missing:['Öncelikli destek'] },
  { id: 'full' as const, emoji:'💎', name:'Full', limit:'Sınırsız oda', color:'border-2 border-orange-400', btn:'bg-orange-500 text-white hover:bg-orange-600', badgeColor:'bg-orange-500 text-white', trial:false,
    features:['Sınırsız oda','Sınırsız rezervasyon','Mali rapor','PDF/Excel çıktısı','Müşteri geçmişi','WhatsApp entegrasyon','Öncelikli destek'], missing:[] },
]

export default function LandingPage() {
  const [yearlySelected, setYearlySelected] = useState(true)
  const { pricing } = usePricing()

  const PAKETLER = PLAN_META.map(p => {
    const price = p.id === 'free' ? { monthly: 0, yearly: 0, badge: '' } : pricing[p.id]
    return { ...p, monthlyPrice: price.monthly, yearlyTotal: price.yearly, badge: price.badge }
  })

  return (
    <div className="font-sans text-gray-900 bg-white">
      <SiteNavbar />

      {/* HERO */}
      <section className="gradient-bg min-h-screen flex items-center pt-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-24 w-full">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <div>
              <div className="inline-flex items-center gap-2 bg-white/10 text-white text-xs font-semibold px-3 py-1.5 rounded-full mb-6 border border-white/20">
                <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></span>
                Pansiyon ve otel rezervasyon programı
              </div>
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-white leading-tight mb-6">
                Pansiyon ve otel{' '}<br />rezervasyonları,{' '}<br />
                <span style={{ background: 'linear-gradient(135deg, #60a5fa, #a5b4fc)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                  kolaylaştı.
                </span>
              </h1>
              <p className="text-blue-100 text-lg leading-relaxed mb-10 max-w-md">
                Pansiyon, apart, bungalov ve butik oteller için ücretsiz rezervasyon programı.
                Odalarınızı, misafirlerinizi ve kaporalarınızı tek bir yerden, web ve mobilden yönetin.
              </p>
              <div className="flex flex-col sm:flex-row gap-4">
                <Link to="/kayit"
                  className="inline-flex items-center justify-center gap-2 bg-white text-blue-700 font-bold px-8 py-4 rounded-2xl hover:bg-blue-50 transition-colors shadow-lg text-base">
                  Hemen Başlayın
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                  </svg>
                </Link>
                <a href="#nasil-calisir"
                  className="inline-flex items-center justify-center gap-2 border border-white/30 text-white font-semibold px-8 py-4 rounded-2xl hover:bg-white/10 transition-colors text-base">
                  Nasıl çalışır?
                </a>
              </div>
              <div className="flex items-center gap-6 mt-10 text-blue-200 text-sm">
                <div className="flex items-center gap-1.5">
                  <svg className="w-4 h-4 text-green-400" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                  Kredi kartı gerekmez
                </div>
                <div className="flex items-center gap-1.5">
                  <svg className="w-4 h-4 text-green-400" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                  Mobil ile senkron
                </div>
              </div>
            </div>

            {/* Dashboard Mockup */}
            <div className="hidden lg:block">
              <div className="bg-white/10 backdrop-blur rounded-3xl p-1.5 border border-white/20 shadow-2xl">
                <div className="bg-white rounded-2xl overflow-hidden">
                  <div className="gradient-bg px-5 py-4 flex items-center justify-between">
                    <div>
                      <p className="text-blue-200 text-xs">Bugün</p>
                      <p className="text-white font-bold text-sm">22 Haziran 2026</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-3 p-4">
                    {[['5','Oda','bg-blue-50','text-blue-700'],['12','Rezervasyon','bg-green-50','text-green-600'],['3','Bugün Giriş','bg-orange-50','text-orange-500']].map(([n,l,bg,tc]) => (
                      <div key={l} className={`${bg} rounded-xl p-3 text-center`}>
                        <p className={`text-2xl font-black ${tc}`}>{n}</p>
                        <p className="text-xs text-gray-500 mt-0.5">{l}</p>
                      </div>
                    ))}
                  </div>
                  <div className="px-4 pb-4 space-y-2">
                    <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Aktif Rezervasyonlar</p>
                    {[
                      ['AY','Ahmet Yılmaz','Deniz Manzaralı · 3 gece','bg-blue-600','Ödendi','bg-green-100 text-green-700'],
                      ['FK','Fatma Kaya','Suit Oda · 5 gece','bg-purple-500','Kapora','bg-yellow-100 text-yellow-700'],
                      ['MÖ','Mehmet Öztürk','Villa · 7 gece','bg-orange-400','Beklemede','bg-blue-100 text-blue-700'],
                    ].map(([ini,name,detail,color,status,statusColor]) => (
                      <div key={name} className="flex items-center gap-3 bg-gray-50 rounded-xl p-3">
                        <div className={`w-8 h-8 rounded-full ${color} flex items-center justify-center text-white text-xs font-bold`}>{ini}</div>
                        <div className="flex-1">
                          <p className="text-sm font-semibold text-gray-800">{name}</p>
                          <p className="text-xs text-gray-400">{detail}</p>
                        </div>
                        <span className={`text-xs ${statusColor} px-2 py-0.5 rounded-full font-medium`}>{status}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ÖZELLİKLER */}
      <section id="ozellikler" className="py-24 bg-gray-50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-black text-gray-900 mb-4">İhtiyacınız olan her şey</h2>
            <p className="text-gray-500 text-lg max-w-xl mx-auto">Küçük pansiyondan büyük otele, her ölçekte çalışan rezervasyon yönetim sistemi.</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              { icon: '📅', title: 'Takvim Görünümü', desc: 'Tüm rezervasyonlarınızı aylık takvimde görün. Doluluk oranını tek bakışta anlayın.' },
              { icon: '🏠', title: 'Oda Yönetimi', desc: 'Oda, daire, villa, stüdyo — tüm mülk türlerini ekleyin, düzenleyin, takip edin.' },
              { icon: '🔔', title: 'Günlük Hatırlatmalar', desc: 'Her sabah 08:00\'de o gün giriş ve çıkış yapacak misafirler için bildirim alın.' },
              { icon: '📱', title: 'Mobil Senkronizasyon', desc: 'Web ve mobil uygulama aynı veriye bağlı. Her şey anlık güncellenir.' },
              { icon: '💳', title: 'Ödeme Takibi', desc: 'Kapora, tam ödeme, beklemedeki rezervasyonları ayrı ayrı takip edin.' },
              { icon: '💬', title: 'WhatsApp Entegrasyonu', desc: 'Rezervasyon kaydedilince müşteriye otomatik WhatsApp mesajı gönderin.' },
            ].map(f => (
              <div key={f.title} className="bg-white rounded-2xl p-6 border border-gray-100 hover:-translate-y-1 hover:shadow-xl transition-all duration-200">
                <div className="text-3xl mb-4">{f.icon}</div>
                <h3 className="font-bold text-lg text-gray-900 mb-2">{f.title}</h3>
                <p className="text-gray-500 text-sm leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* NASIL ÇALIŞIR */}
      <section id="nasil-calisir" className="py-24 bg-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-black text-gray-900 mb-4">3 adımda başlayın</h2>
            <p className="text-gray-500 text-lg">Kurulum yok, kart bilgisi yok. Dakikalar içinde hazır.</p>
          </div>
          <div className="space-y-10 max-w-xl mx-auto">
            {[
              { n: '1', title: 'Hesap oluşturun', desc: 'E-posta adresinizle ücretsiz kayıt olun.' },
              { n: '2', title: 'Odalarınızı ekleyin', desc: 'Oda, daire, villa — tüm türler desteklenir.' },
              { n: '3', title: 'Rezervasyonları yönetin', desc: 'Misafir bilgileri, ödeme durumu, giriş-çıkış tarihleri — hepsi tek ekranda.' },
            ].map(s => (
              <div key={s.n} className="flex items-start gap-5">
                <div className="w-14 h-14 gradient-bg rounded-2xl flex items-center justify-center text-white font-black text-xl shadow-lg flex-shrink-0">{s.n}</div>
                <div className="pt-1">
                  <h3 className="text-xl font-bold text-gray-900 mb-1.5">{s.title}</h3>
                  <p className="text-gray-500">{s.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FİYATLAR */}
      <section id="fiyatlar" className="py-24 bg-gray-50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-8">
            <h2 className="text-3xl sm:text-4xl font-black text-gray-900 mb-4">Sade fiyatlandırma</h2>
            <p className="text-gray-500 text-lg">Gizli ücret yok. İstediğiniz zaman iptal edin.</p>
          </div>

          <div className="flex justify-center mb-8">
            <div className="inline-flex items-center gap-1 bg-gray-100 rounded-xl p-1">
              {([[true, 'Yıllık  💰 İndirim'], [false, 'Aylık']] as const).map(([isYearly, label]) => (
                <button key={label} onClick={() => setYearlySelected(isYearly)}
                  className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
                    yearlySelected === isYearly ? 'bg-blue-700 text-white shadow' : 'text-gray-500 hover:text-gray-700'
                  }`}>
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-10">
            {PAKETLER.map(p => {
              const isFree = p.monthlyPrice === 0
              const price = yearlySelected ? `₺${p.yearlyTotal}` : `₺${p.monthlyPrice}`
              const sub = isFree ? '' : yearlySelected ? '/yıl' : '/ay'
              const subPrice = isFree ? '' : yearlySelected ? `~₺${p.monthlyPrice}/ay · yıllık` : `₺${p.yearlyTotal}/yıl`
              return (
              <div key={p.name} className={`bg-white rounded-2xl p-5 ${p.color} flex flex-col relative hover:-translate-y-1 hover:shadow-xl transition-all duration-200`}>
                {p.badge && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <span className={`${p.badgeColor} text-xs font-bold px-3 py-1 rounded-full whitespace-nowrap`}>{p.badge}</span>
                  </div>
                )}
                <div className={`mb-4 ${p.badge ? 'mt-2' : ''}`}>
                  <div className="text-2xl mb-1">{p.emoji}</div>
                  <h3 className={`font-extrabold ${p.color === 'gradient-bg' ? 'text-white' : 'text-gray-900'}`}>{p.name}</h3>
                  <p className={`text-xs mt-0.5 ${p.color === 'gradient-bg' ? 'text-blue-200' : 'text-gray-400'}`}>{p.limit}</p>
                </div>
                <div className="mb-4">
                  <div>
                    <span className={`text-3xl font-black ${p.color === 'gradient-bg' ? 'text-white' : 'text-gray-900'}`}>{price}</span>
                    <span className={`text-xs ml-1 ${p.color === 'gradient-bg' ? 'text-blue-200' : 'text-gray-400'}`}>{sub}</span>
                  </div>
                  {subPrice && (
                    <p className={`text-xs mt-0.5 ${p.color === 'gradient-bg' ? 'text-blue-200' : 'text-gray-400'}`}>{subPrice}</p>
                  )}
                </div>
                <ul className="space-y-1.5 text-xs flex-1 mb-5">
                  {p.features.map(f => (
                    <li key={f} className={`flex gap-1.5 items-center ${p.color === 'gradient-bg' ? 'text-blue-100' : 'text-gray-500'}`}>
                      <span className="text-green-400 font-bold">✓</span>{f}
                    </li>
                  ))}
                  {p.missing.map(f => (
                    <li key={f} className={`flex gap-1.5 items-center ${p.color === 'gradient-bg' ? 'text-blue-300/50' : 'text-gray-300'}`}>
                      <span>✗</span>{f}
                    </li>
                  ))}
                </ul>
                <Link to="/kayit" className={`block text-center font-bold py-2.5 rounded-xl transition-colors text-sm ${p.btn}`}>
                  {p.trial ? '7 Gün Ücretsiz Dene' : p.name === 'Ücretsiz' ? 'Başla' : 'Bu Planı Seç →'}
                </Link>
              </div>
              )
            })}
          </div>
          <p className="text-center text-gray-400 text-xs">Aylık paket 30 gün, yıllık paket 1 yıl geçerlidir • Yıllık pakette 12 katı rezervasyon hakkı • Kullanılmayan hak yeni paketle birikir</p>
        </div>
      </section>

      <SssBolumu />

      {/* Ücretsiz araçlar */}
      <section className="py-16 bg-gray-50">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="text-2xl sm:text-3xl font-black text-gray-900 mb-2">Ücretsiz Araçlar</h2>
              <p className="text-gray-500">Üyelik gerektirmeyen hesaplayıcılar</p>
            </div>
            <Link to="/araclar" className="text-sm font-semibold text-blue-700 hover:underline whitespace-nowrap">Tüm araçlar →</Link>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {ARACLAR.map(a => (
              <Link key={a.slug} to={`/araclar/${a.slug}`}
                className="block bg-white rounded-2xl border border-gray-100 p-5 hover:border-blue-200 hover:shadow-md transition-all">
                <p className="font-bold text-gray-900 leading-snug mb-2">{a.kisaAd}</p>
                <p className="text-sm text-gray-500 leading-relaxed line-clamp-3">{a.ozet}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Rehber */}
      <section className="py-16 bg-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="text-2xl sm:text-3xl font-black text-gray-900 mb-2">Rehberden</h2>
              <p className="text-gray-500">Konaklama işletmeleri için pratik bilgiler</p>
            </div>
            <Link to="/rehber" className="text-sm font-semibold text-blue-700 hover:underline whitespace-nowrap">Tüm yazılar →</Link>
          </div>
          <div className="grid gap-5 md:grid-cols-3">
            {YAZILAR.slice(0, 3).map(y => (
              <Link key={y.slug} to={`/rehber/${y.slug}`}
                className="block bg-gray-50 rounded-2xl border border-gray-100 p-5 hover:border-blue-200 hover:shadow-md transition-all">
                <p className="text-xs font-semibold text-blue-700 mb-2">{y.kategori}</p>
                <p className="font-bold text-gray-900 leading-snug mb-2">{y.baslik}</p>
                <p className="text-sm text-gray-500 leading-relaxed line-clamp-3">{y.ozet}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <ReklamAlani slot={REKLAM_SLOT.anaSayfa} className="max-w-5xl mx-auto px-4 py-8" />

      {/* CTA */}
      <section className="gradient-bg py-20">
        <div className="max-w-3xl mx-auto px-4 text-center">
          <h2 className="text-3xl sm:text-4xl font-black text-white mb-4">Hemen başlamaya hazır mısınız?</h2>
          <p className="text-blue-200 text-lg mb-8">Ücretsiz hesap açın, dakikalar içinde ilk rezervasyonunuzu ekleyin.</p>
          <Link to="/kayit"
            className="inline-flex items-center gap-2 bg-white text-blue-700 font-bold px-10 py-4 rounded-2xl hover:bg-blue-50 transition-colors shadow-lg text-base">
            Ücretsiz Hesap Aç
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
            </svg>
          </Link>
        </div>
      </section>

      <SiteFooter />
    </div>
  )
}
