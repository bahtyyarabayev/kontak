import { useState } from 'react'
import type { PlanData } from '../hooks/useFirestoreData'
import { usePricing } from '../hooks/usePricing'
import { paketHakki, PLAN_ADI, UCRETSIZ_HAK, YILLIK_CARPAN } from '../lib/plan'

function hakMetni(n: number) {
  return n === Infinity ? 'Sınırsız rezervasyon' : `${n.toLocaleString('tr-TR')} rezervasyon hakkı`
}

const PLAN_META = [
  { id: 'starter' as const, name: 'Başlangıç', emoji: '🌱', odaLimit: '10 odaya kadar', hasTrial: true,  color: 'text-green-700 dark:text-green-300',  bg: 'bg-green-50 dark:bg-green-950',  border: 'border-green-500',  btnBg: 'bg-green-600' },
  { id: 'basic'   as const, name: 'Temel',     emoji: '⭐', odaLimit: '20 odaya kadar', hasTrial: false, color: 'text-blue-700 dark:text-blue-300',   bg: 'bg-blue-50 dark:bg-blue-950',   border: 'border-blue-500',   btnBg: 'bg-blue-600'  },
  { id: 'pro'     as const, name: 'Pro',       emoji: '🚀', odaLimit: '30 odaya kadar', hasTrial: false, color: 'text-purple-700 dark:text-purple-300', bg: 'bg-purple-50 dark:bg-purple-950', border: 'border-purple-500', btnBg: 'bg-purple-600'},
  { id: 'full'    as const, name: 'Full',      emoji: '💎', odaLimit: 'Sınırsız oda',   hasTrial: false, color: 'text-orange-700 dark:text-orange-300', bg: 'bg-orange-50 dark:bg-orange-950', border: 'border-orange-500', btnBg: 'bg-orange-600'},
]

const FEATURES = [
  { name: 'Oda sayısı',          free: '3',  starter: '10',  basic: '20',  pro: '30',  full: 'Sınırsız' },
  { name: 'Rezervasyon hakkı (aylık paket)', free: `${UCRETSIZ_HAK} toplam`, starter: '100', basic: '200', pro: '450', full: 'Sınırsız' },
  { name: 'Mali rapor',          free: '✗',  starter: '✓',   basic: '✓',   pro: '✓',   full: '✓'        },
  { name: 'PDF/Excel çıktısı',   free: '✗',  starter: '✓',   basic: '✓',   pro: '✓',   full: '✓'        },
  { name: 'Müşteri geçmişi',     free: '✗',  starter: '✓',   basic: '✓',   pro: '✓',   full: '✓'        },
  { name: 'WhatsApp entegrasyon',free: '✗',  starter: '✗',   basic: '✓',   pro: '✓',   full: '✓'        },
  { name: 'Öncelikli destek',    free: '✗',  starter: '✗',   basic: '✗',   pro: '✗',   full: '✓'        },
]

const WP = '05551652798'

interface Props { planData: PlanData }

export default function PremiumSection({ planData }: Props) {
  const [yearlySelected, setYearlySelected] = useState(true)
  const [showTable, setShowTable] = useState(false)
  const { pricing } = usePricing()
  // Rozet de fiyatlar gibi Ayarlar → Fiyat Yönetimi'nden (Firestore config/pricing) gelir
  const PLANS = PLAN_META.map(p => ({
    ...p,
    monthly: pricing[p.id].monthly,
    yearly: pricing[p.id].yearly,
    badge: pricing[p.id].badge?.trim() || null,
  }))
  const [odemeDialogPlan, setOdemeDialogPlan] = useState<typeof PLANS[0] | null>(null)

  const { plan, isOnTrial, trialDaysLeft, trialUsed, planEndMs, kalanHak, sureDoldu, eskiSistem } = planData
  const isPro = plan !== 'free'

  const planLabel = `${PLAN_ADI[plan] ?? plan} ${isOnTrial ? '(Deneme)' : 'Plan'}`

  const endDateStr = planEndMs > 0
    ? new Date(planEndMs).toLocaleDateString('tr-TR')
    : null

  function openWp(planAdi: string, fiyat: string) {
    const msg = encodeURIComponent(`Merhaba, ${planAdi} planını satın almak istiyorum (${fiyat}). Ödeme bilgilerini iletir misiniz?`)
    window.open(`https://wa.me/90${WP.replace(/^0/, '')}?text=${msg}`, '_blank')
  }

  return (
    <div className="pb-8 max-w-xl mx-auto">
      {/* Hero banner */}
      <div className="bg-gradient-to-b from-blue-900 to-blue-700 p-6 text-center">
        <div className="text-5xl mb-2">👑</div>
        <h2 className="text-2xl font-extrabold text-white">KonTak Premium</h2>
        <p className="text-blue-200 text-sm mt-1">Daha fazla oda, daha fazla rezervasyon,<br />daha fazla kazanç.</p>
        <div className="mt-3 inline-block bg-white/20 rounded-full px-4 py-1.5">
          <span className="text-white text-xs font-semibold">Aktif planınız: {planLabel}</span>
        </div>
        {isOnTrial && (
          <div className="mt-2 inline-block bg-orange-500 rounded-xl px-4 py-1.5">
            <span className="text-white text-sm font-bold">⏳ Deneme süreniz: {trialDaysLeft} gün kaldı</span>
          </div>
        )}
        <div className="mt-3 grid grid-cols-2 gap-2 text-left">
          <div className="bg-white/10 rounded-xl px-3 py-2">
            <p className="text-blue-200 text-[11px]">Kalan rezervasyon hakkı</p>
            <p className="text-white font-extrabold text-lg">{kalanHak === Infinity ? 'Sınırsız' : kalanHak.toLocaleString('tr-TR')}</p>
          </div>
          <div className="bg-white/10 rounded-xl px-3 py-2">
            <p className="text-blue-200 text-[11px]">{sureDoldu ? 'Paket süresi' : 'Paket bitişi'}</p>
            <p className={`font-extrabold text-lg ${sureDoldu ? 'text-red-300' : 'text-white'}`}>
              {sureDoldu ? 'Doldu' : (!eskiSistem && planEndMs > 0 && plan !== 'free') ? new Date(planEndMs).toLocaleDateString('tr-TR') : '—'}
            </p>
          </div>
        </div>
      </div>

      {/* Ödeme tipi toggle */}
      <div className="flex justify-center p-4">
        <div className="flex bg-gray-100 dark:bg-gray-700 rounded-xl p-1 gap-1">
          {[{ v: true, label: 'Yıllık  💰 İndirim' }, { v: false, label: 'Aylık' }].map(({ v, label }) => (
            <button key={String(v)} onClick={() => setYearlySelected(v)}
              className={`px-5 py-2 rounded-lg text-sm font-semibold transition-all ${
                yearlySelected === v ? 'bg-blue-600 text-white shadow' : 'text-gray-600 dark:text-gray-300'
              }`}>{label}</button>
          ))}
        </div>
      </div>

      {/* Plan kartları */}
      <div className="px-4 space-y-3">
        {PLANS.map(p => {
          const isCurrent = plan === p.id
          const isTrialActive = isOnTrial && isCurrent
          const displayPrice = yearlySelected ? `₺${p.yearly}/yıl` : `₺${p.monthly}/ay`
          const subPrice     = yearlySelected ? `~₺${p.monthly}/ay · yıllık` : `₺${p.yearly}/yıl`

          return (
            <div key={p.id} className={`relative rounded-2xl border-2 p-5 transition-all ${
              isCurrent ? `${p.border} ${p.bg}` : 'border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800'
            }`}>
              {/* Rozet */}
              {p.badge && !isTrialActive && !isCurrent && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-yellow-400 text-blue-900 text-xs font-extrabold px-3 py-1 rounded-full">
                  {p.badge}
                </div>
              )}
              {isTrialActive && (
                <div className="absolute top-3 right-3 bg-orange-500 text-white text-xs font-extrabold px-2 py-0.5 rounded">DENEME</div>
              )}
              {isCurrent && !isTrialActive && (
                <div className={`absolute top-3 right-3 ${p.btnBg} text-white text-xs font-extrabold px-2 py-0.5 rounded`}>AKTİF</div>
              )}

              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-2xl">{p.emoji}</span>
                    <span className={`font-extrabold text-base tracking-wide uppercase ${p.color}`}>{p.name}</span>
                  </div>
                  <div className={`mt-1 text-xs font-semibold ${p.color} bg-white/60 rounded px-2 py-0.5 inline-block`}>{p.odaLimit}</div>
                  <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">{hakMetni(paketHakki(p.id, yearlySelected ? 'yillik' : 'aylik'))}</div>
                </div>
                <div className="text-right">
                  <p className="text-xl font-extrabold text-gray-900 dark:text-gray-100">{displayPrice}</p>
                  <p className="text-xs text-gray-400 dark:text-gray-500">{subPrice}</p>
                </div>
              </div>

              {/* Deneme geri sayım */}
              {isTrialActive && trialDaysLeft > 0 && (
                <div className={`mt-3 flex items-center justify-between rounded-xl ${p.bg} px-3 py-2`}>
                  <span className={`text-xs font-semibold ${p.color}`}>⏳ Deneme süresi</span>
                  <span className={`text-sm font-extrabold ${trialDaysLeft <= 2 ? 'text-red-600 dark:text-red-400' : p.color}`}>{trialDaysLeft} gün kaldı</span>
                </div>
              )}

              {/* 7 gün ücretsiz notu */}
              {p.hasTrial && !isCurrent && !trialUsed && (
                <div className="mt-2 flex items-center gap-1.5">
                  <span className={`text-xs font-semibold ${p.color}`}>✓ 7 gün ücretsiz dene</span>
                </div>
              )}

              <div className="mt-4">
                {isTrialActive ? (
                  <button onClick={() => setOdemeDialogPlan(p)}
                    className={`w-full ${p.btnBg} text-white font-bold py-3 rounded-xl hover:opacity-90 text-sm`}>
                    Şimdi Satın Al · ₺{p.yearly}/yıl
                  </button>
                ) : isCurrent && !isTrialActive ? (
                  <button disabled
                    className={`w-full ${p.bg} ${p.color} font-bold py-3 rounded-xl text-sm opacity-80`}>
                    ✓ Aktif Plan
                  </button>
                ) : p.hasTrial && !trialUsed ? (
                  <button onClick={() => alert('Deneme özelliği mobil uygulama üzerinden başlatılabilir.')}
                    className={`w-full ${p.btnBg} text-white font-bold py-3 rounded-xl hover:opacity-90 text-sm`}>
                    7 Gün Ücretsiz Başla
                  </button>
                ) : (
                  <button onClick={() => setOdemeDialogPlan(p)}
                    className={`w-full ${p.btnBg} text-white font-bold py-3 rounded-xl hover:opacity-90 text-sm`}>
                    Bu Planı Seç →
                  </button>
                )}
              </div>
            </div>
          )
        })}

        {/* İptal butonu */}
        {isPro && (
          <button
            onClick={() => {
              if (endDateStr)
                alert(`İptal isteği için lütfen mobil uygulamayı kullanın.\nPlanınız ${endDateStr} tarihine kadar aktif kalır.`)
              else
                alert('İptal işlemi için lütfen mobil uygulamayı kullanın.')
            }}
            className="w-full text-gray-500 dark:text-gray-400 text-sm py-2 hover:text-gray-700 dark:hover:text-gray-200">
            {endDateStr ? `Ücretsiz plana geri dön (biter: ${endDateStr})` : 'Ücretsiz plana geri dön'}
          </button>
        )}
      </div>

      {/* Özellik tablosu */}
      <div className="mx-4 mt-4 bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 overflow-hidden">
        <button onClick={() => setShowTable(v => !v)}
          className="w-full flex items-center justify-between p-4 font-bold text-gray-800 dark:text-gray-100 text-sm">
          <span>Plan Karşılaştırması</span>
          <span className="text-blue-600 dark:text-blue-400 text-xs">{showTable ? 'Gizle ▲' : 'Göster ▼'}</span>
        </button>
        {showTable && (
          <div className="overflow-x-auto border-t border-gray-100 dark:border-gray-700">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-blue-50 dark:bg-blue-950">
                  <th className="text-left p-2 font-bold text-blue-800 dark:text-blue-300">Özellik</th>
                  {['Ücretsiz','Başlangıç','Temel','Pro','Full'].map(h => (
                    <th key={h} className="text-center p-2 font-bold text-blue-800 dark:text-blue-300">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {FEATURES.map((f, i) => (
                  <tr key={f.name} className={i % 2 === 0 ? 'bg-gray-50 dark:bg-gray-900' : 'bg-white dark:bg-gray-800'}>
                    <td className="p-2 text-gray-700 dark:text-gray-300">{f.name}</td>
                    {[f.free, f.starter, f.basic, f.pro, f.full].map((v, j) => (
                      <td key={j} className={`text-center p-2 font-semibold ${
                        v === '✓' ? 'text-green-600 dark:text-green-400' : v === '✗' ? 'text-gray-300' : 'text-gray-800 dark:text-gray-100'
                      }`}>{v}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Alt notlar */}
      <div className="text-center mt-5 px-4 space-y-1">
        <p className="text-xs text-gray-400 dark:text-gray-500">Aylık paket 30 gün, yıllık paket 1 yıl geçerlidir · Yıllık pakette {YILLIK_CARPAN} katı hak verilir</p>
        <p className="text-xs text-gray-400 dark:text-gray-500">Süre dolmadan yeni paket alırsanız kalan hakkınız korunur, yenisi üstüne eklenir</p>
        <p className="text-xs text-gray-400 dark:text-gray-500">Destek: destek.kontak@gmail.com</p>
      </div>

      {/* Ödeme Dialogu */}
      {odemeDialogPlan && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={() => setOdemeDialogPlan(null)}>
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 w-full max-w-sm shadow-2xl" onClick={e => e.stopPropagation()}>
            <h3 className="font-extrabold text-lg mb-1 text-gray-900 dark:text-gray-100">Ödeme Bilgileri</h3>
            <p className="text-blue-600 dark:text-blue-400 font-semibold text-sm mb-4">
              {odemeDialogPlan.name} — {yearlySelected ? `₺${odemeDialogPlan.yearly}/yıl` : `₺${odemeDialogPlan.monthly}/ay`}
            </p>
            <hr className="mb-4 border-gray-200 dark:border-gray-700" />
            <div className="bg-blue-50 dark:bg-blue-950 rounded-xl p-3 mb-4 text-xs text-blue-800 dark:text-blue-300">
              Ödeme bilgilerini almak için WhatsApp üzerinden bizimle iletişime geçin.
            </div>
            <button
              onClick={() => openWp(odemeDialogPlan.name, yearlySelected ? `₺${odemeDialogPlan.yearly}/yıl` : `₺${odemeDialogPlan.monthly}/ay`)}
              className="w-full bg-green-500 text-white font-bold py-3 rounded-xl hover:bg-green-600 mb-2 text-sm">
              WhatsApp ile İletişime Geç
            </button>
            <button onClick={() => setOdemeDialogPlan(null)} className="w-full text-gray-500 dark:text-gray-400 text-sm py-2">Kapat</button>
          </div>
        </div>
      )}
    </div>
  )
}
