import { useEffect, useRef, useState } from 'react'
import { ADSENSE_CLIENT, adsenseYukle } from '../lib/reklam'
import { izinOku } from '../lib/izleme'

declare global {
  interface Window { adsbygoogle?: unknown[] & { requestNonPersonalizedAds?: number } }
}

// Çerez onayı verilmediyse (reddedildi veya henüz seçilmedi) kişiselleştirilmemiş reklam istenir:
// Google reklamı kişinin geçmişine/ilgi alanlarına göre değil, sayfa içeriğine göre seçer.
// Reklam gelene kadar "Reklam" etiketi ve boşluk gösterilmez; boş alan sayfayı yarım bırakılmış gösterir.
export default function ReklamAlani({ slot, className = '' }: { slot: string; className?: string }) {
  const insRef = useRef<HTMLModElement>(null)
  const [dolu, setDolu] = useState(false)

  useEffect(() => {
    if (!slot) return
    const ads = (window.adsbygoogle = window.adsbygoogle || [])
    ads.requestNonPersonalizedAds = izinOku() === 'kabul' ? 0 : 1
    adsenseYukle()
    try {
      ads.push({})
    } catch {
      // reklam engelleyici veya alan zaten doldurulmuş — sayfa reklamsız devam eder
    }
  }, [slot])

  // AdSense sonucu <ins data-ad-status="filled|unfilled"> olarak yazar
  useEffect(() => {
    const ins = insRef.current
    if (!ins) return
    const kontrol = () => setDolu(ins.getAttribute('data-ad-status') === 'filled')
    kontrol()
    const gozlemci = new MutationObserver(kontrol)
    gozlemci.observe(ins, { attributes: true, attributeFilter: ['data-ad-status'] })
    return () => gozlemci.disconnect()
  }, [slot])

  if (!slot) return null

  // <ins> gizlenmez (genişliği ölçülemezse reklam hiç gelmez); boşken sadece dolgu kaldırılır
  return (
    <div className={className} style={dolu ? undefined : { paddingTop: 0, paddingBottom: 0 }}>
      {dolu && (
        <p className="text-[10px] uppercase tracking-wider text-gray-400 dark:text-gray-500 text-center mb-1">Reklam</p>
      )}
      <ins
        ref={insRef}
        className="adsbygoogle"
        style={{ display: 'block' }}
        data-ad-client={ADSENSE_CLIENT}
        data-ad-slot={slot}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </div>
  )
}
