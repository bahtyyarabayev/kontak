import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { CEREZ_TERCIH_OLAYI, izinOku, izinYaz, sayfaGoruntulendi } from '../lib/izleme'

// Reklam çerezleri onayı (Google Ads + AdSense) + herkese açık sayfalarda sayfa görüntüleme bildirimi.
// Bant /admin dışında her sayfada çıkar; tercih bir kez verilince tüm sitede geçerlidir.
export default function CerezBandi() {
  const { pathname } = useLocation()
  const [acik, setAcik] = useState(() => izinOku() === null)

  useEffect(() => {
    sayfaGoruntulendi(pathname)
  }, [pathname])

  useEffect(() => {
    const ac = () => setAcik(true)
    window.addEventListener(CEREZ_TERCIH_OLAYI, ac)
    return () => window.removeEventListener(CEREZ_TERCIH_OLAYI, ac)
  }, [])

  if (!acik || pathname.startsWith('/admin')) return null

  function sec(izin: 'kabul' | 'red') {
    izinYaz(izin)
    setAcik(false)
    if (izin === 'kabul') sayfaGoruntulendi(pathname)
  }

  return (
    <div className="fixed inset-x-0 bottom-0 z-50 p-4">
      <div className="max-w-3xl mx-auto bg-white rounded-2xl border border-gray-200 shadow-xl p-5 sm:flex sm:items-center sm:gap-6">
        <div className="text-sm text-gray-600 leading-relaxed">
          <p className="font-semibold text-gray-900 mb-1">Çerez Bildirimi</p>
          <p>
            Web sitemizde, hizmetin sunulması için zorunlu çerezlerin yanı sıra, açık rızanız
            bulunması halinde reklam ve pazarlama amaçlı çerezler kullanılmaktadır. Reddetmeniz
            halinde size kişiselleştirilmemiş reklamlar gösterilir. Ayrıntılı bilgi
            için{' '}
            <Link to="/gizlilik" className="text-blue-700 hover:underline">Gizlilik Politikası ve KVKK Aydınlatma Metni</Link>'ni
            inceleyebilirsiniz.
          </p>
        </div>
        <div className="flex gap-3 mt-4 sm:mt-0 shrink-0">
          <button
            onClick={() => sec('red')}
            className="flex-1 sm:flex-none px-5 py-2.5 rounded-xl border border-gray-300 text-sm font-semibold text-gray-700 hover:bg-gray-50"
          >
            Reddet
          </button>
          <button
            onClick={() => sec('kabul')}
            className="flex-1 sm:flex-none px-5 py-2.5 rounded-xl gradient-bg text-sm font-semibold text-white hover:opacity-90"
          >
            Kabul Et
          </button>
        </div>
      </div>
    </div>
  )
}
