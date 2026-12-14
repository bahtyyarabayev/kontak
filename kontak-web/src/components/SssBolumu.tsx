import { DEFAULT_PRICING } from '../hooks/usePricing'

// Ana sayfadaki "Sıkça Sorulan Sorular" bölümü. Cevaplar <details> içinde olduğu için
// kapalıyken de HTML'de bulunur (Google okur). FAQPage + SoftwareApplication schema da burada.
const SITE = 'https://kontak-rezervasyon.web.app/'

export const SSS: { soru: string; cevap: string }[] = [
  {
    soru: 'KonTak ücretsiz mi?',
    cevap: `Evet. Ücretsiz plan ile 3 odaya kadar tesisinizi ekleyip toplam 15 rezervasyon kaydedebilirsiniz; kayıt için kredi kartı istenmez. Daha fazla oda ve rezervasyon gerektiğinde aylık ${DEFAULT_PRICING.starter.monthly} TL'den başlayan ücretli paketlere geçebilirsiniz.`,
  },
  {
    soru: 'KonTak hangi tesisler için uygun?',
    cevap: 'KonTak; pansiyon, apart otel, bungalov, villa ve butik otel gibi küçük ve orta ölçekli konaklama işletmeleri için tasarlanmış bir rezervasyon programıdır. Oda, daire, villa ya da stüdyo fark etmeksizin tüm birim türlerini ekleyebilirsiniz.',
  },
  {
    soru: 'Kurulum gerekiyor mu?',
    cevap: 'Hayır. KonTak tarayıcıdan çalışır; bilgisayarınıza program kurmanız gerekmez. Android uygulaması da aynı hesaba bağlıdır, web ve mobilde yaptığınız değişiklikler anında senkronize olur.',
  },
  {
    soru: 'Airbnb takvimimi KonTak ile bağlayabilir miyim?',
    cevap: "Evet. Airbnb ilanınızın iCal (takvim) bağlantısını KonTak'a eklediğinizde Airbnb'den gelen rezervasyonlar takviminizde görünür. Böylece aynı tarihleri iki kez satma (overbooking) riskini azaltırsınız.",
  },
  {
    soru: 'Misafire rezervasyon mesajı gönderebilir miyim?',
    cevap: 'Evet. Rezervasyonu kaydettiğinizde giriş-çıkış tarihleri ve ödeme bilgilerini içeren hazır bir mesajı tek dokunuşla misafirinize WhatsApp üzerinden gönderebilirsiniz.',
  },
  {
    soru: 'Kapora ve ödemeleri takip edebilir miyim?',
    cevap: 'Evet. Her rezervasyon için kapora, tam ödeme ve bekleyen ödeme durumlarını ayrı ayrı görebilirsiniz. Ücretli paketlerde mali rapor ile dönemlik gelirinizi de takip edebilirsiniz.',
  },
  {
    soru: 'Verilerim güvende mi?',
    cevap: "Rezervasyon ve misafir bilgileriniz Google'ın Firebase altyapısında, hesabınıza özel olarak saklanır; başka bir kullanıcı sizin verilerinizi göremez. Hesabınızı sildiğinizde verileriniz de kalıcı olarak silinir.",
  },
  {
    soru: 'Ücretsiz plandaki hakkım bitince ne olur?',
    cevap: 'Kayıtlı rezervasyonlarınız silinmez. Yeni rezervasyon eklemeye devam etmek için panelinizdeki Premium bölümünden size uygun paketi seçip WhatsApp üzerinden bizimle iletişime geçmeniz yeterli. Kullanılmayan rezervasyon hakları yeni paketle birikir.',
  },
]

const SCHEMA = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'FAQPage',
      mainEntity: SSS.map(s => ({
        '@type': 'Question',
        name: s.soru,
        acceptedAnswer: { '@type': 'Answer', text: s.cevap },
      })),
    },
    {
      '@type': 'SoftwareApplication',
      name: 'KonTak',
      url: SITE,
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Web, Android',
      description: 'Pansiyon, apart, bungalov ve butik oteller için ücretsiz rezervasyon programı.',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'TRY' },
    },
  ],
}

export default function SssBolumu() {
  return (
    <section id="sss" className="py-24 bg-white">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="text-3xl sm:text-4xl font-black text-gray-900 mb-4">Sıkça Sorulan Sorular</h2>
          <p className="text-gray-500 text-lg">KonTak hakkında merak edilenler</p>
        </div>
        <div className="space-y-3">
          {SSS.map(s => (
            <details key={s.soru} className="group bg-gray-50 rounded-2xl border border-gray-100 open:border-blue-200 open:bg-white open:shadow-sm transition-colors">
              <summary className="flex items-center justify-between gap-4 cursor-pointer list-none px-6 py-5 font-bold text-gray-900 [&::-webkit-details-marker]:hidden">
                <h3 className="text-base sm:text-lg">{s.soru}</h3>
                <svg className="w-5 h-5 text-blue-700 flex-shrink-0 transition-transform group-open:rotate-45" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
              </summary>
              <p className="px-6 pb-5 -mt-1 text-gray-600 leading-relaxed">{s.cevap}</p>
            </details>
          ))}
        </div>
        <p className="text-center text-sm text-gray-500 mt-8">
          Başka bir sorunuz mu var? <a href="/iletisim" className="font-semibold text-blue-700 hover:underline">Bize yazın</a>
        </p>
      </div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(SCHEMA).replace(/</g, '\\u003c') }} />
    </section>
  )
}
