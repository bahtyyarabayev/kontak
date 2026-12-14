import { useState } from 'react'
import { doc, updateDoc } from 'firebase/firestore'
import { db } from '../lib/firebase'
import { airbnbOdaSenkronize, airbnbTumunuSenkronize } from '../lib/airbnb'
import type { Oda } from '../types'

interface Props { odalar: Oda[]; uid: string }

export default function AirbnbSection({ odalar, uid }: Props) {
  // Sadece kullanıcının değiştirdiği linkler tutulur; dokunulmayan odada kayıtlı link gösterilir
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const [syncing, setSyncing] = useState(false)
  const [error, setError] = useState('')
  const [simdi] = useState(() => Date.now())
  const lastSyncMs = Math.max(0, ...odalar.map(o => o.airbnbSonSenkronMs ?? 0))

  async function saveUrl(oda: Oda, url: string) {
    const temiz = url.trim()
    try {
      // Bağlantı kaldırılınca takvimdeki Airbnb dolu günleri de temizlenir
      await updateDoc(doc(db, 'users', uid, 'odalar', oda.id), temiz
        ? { airbnbUrl: temiz }
        : { airbnbUrl: '', airbnbDolular: [], airbnbSonSenkronMs: 0 })
    } catch {
      alert('Airbnb bağlantısı kaydedilemedi. İnternet bağlantınızı kontrol edip tekrar deneyin.')
      return
    }
    if (!temiz) return
    setSyncing(true)
    setError('')
    try {
      await airbnbOdaSenkronize(uid, { ...oda, airbnbUrl: temiz })
    } catch (e) {
      setError(`${oda.isim}: ${e instanceof Error ? e.message : 'bilinmeyen hata'}`)
    } finally {
      setSyncing(false)
    }
  }

  async function syncAll() {
    setSyncing(true)
    setError('')
    try {
      const hatalar = await airbnbTumunuSenkronize(uid, odalar)
      if (hatalar.length) setError(hatalar.join('\n'))
    } finally {
      setSyncing(false)
    }
  }

  const connectedOdalar = odalar.filter(o => (o.airbnbUrl ?? '').trim() !== '')

  return (
    <div className="p-4 sm:p-6 max-w-2xl mx-auto space-y-6">
      {/* Başlık */}
      <div className="flex items-center gap-3">
        <div className="w-11 h-11 rounded-xl flex items-center justify-center text-2xl" style={{ background: '#FF5A5F' }}>
          🏠
        </div>
        <div>
          <p className="font-bold text-gray-900 dark:text-gray-100 text-lg">Airbnb Entegrasyonu</p>
          <p className="text-sm text-gray-500 dark:text-gray-400">Rezervasyonlarınızı otomatik senkronize edin</p>
        </div>
      </div>

      {/* Nasıl çalışır kartı */}
      <div className="rounded-2xl p-4 space-y-2.5" style={{ background: '#FFF3E0' }}>
        <p className="text-sm font-bold" style={{ color: '#E65100' }}>Nasıl çalışır?</p>
        <StepRow step="1" text="Airbnb'ye giriş yapın → Takvim sayfasına gidin" />
        <StepRow step="2" text='Sağ üstteki Ayarlar → "Takvimi dışa aktar" seçeneğini bulun' />
        <StepRow step="3" text="Çıkan .ics URL'ini kopyalayın" />
        <StepRow step="4" text="Aşağıdaki ilgili odanın alanına yapıştırın → Kaydet" />
        <div className="border-t pt-2.5" style={{ borderColor: '#FFCC80' }}>
          <p className="text-xs" style={{ color: '#5D4037' }}>
            ✅ Airbnb rezervasyonları takvimde Airbnb renginde görünür, o günlere çakışan rezervasyon eklenemez<br />
            🔄 Panel açıldığında 3 saatte bir otomatik güncellenir; hemen güncellemek için Senkronize Et'e basın
          </p>
        </div>
      </div>

      {/* Oda bazlı URL girişleri */}
      {odalar.length === 0 ? (
        <div className="text-center py-12 text-gray-400 dark:text-gray-500 bg-gray-50 dark:bg-gray-900 rounded-2xl">
          Önce Odalar menüsünden oda ekleyin.
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-sm font-semibold text-gray-700 dark:text-gray-300">Oda Bağlantıları</p>
          {odalar.map(oda => {
            const savedUrl = oda.airbnbUrl ?? ''
            const draft = drafts[oda.id] ?? savedUrl
            const isConnected = savedUrl.trim() !== ''
            const count = (oda.airbnbDolular ?? []).filter(d => d.bitisMs >= simdi).length
            return (
              <div key={oda.id}
                className={`rounded-2xl border p-4 space-y-2.5 ${isConnected ? 'bg-green-50 dark:bg-green-950 border-green-200 dark:border-green-800' : 'bg-gray-50 dark:bg-gray-900 border-gray-100 dark:border-gray-700'}`}>
                <div className="flex items-center justify-between">
                  <p className="font-bold text-sm text-gray-900 dark:text-gray-100">{oda.isim}</p>
                  {isConnected && (
                    <span className="text-xs font-medium text-green-700 dark:text-green-300 flex items-center gap-1">
                      ✓ Bağlı
                    </span>
                  )}
                </div>
                <input
                  value={draft}
                  onChange={e => setDrafts(d => ({ ...d, [oda.id]: e.target.value }))}
                  placeholder="https://www.airbnb.com/calendar/ical/..."
                  className="w-full bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 border border-gray-200 dark:border-gray-600 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <div className="flex gap-2">
                  <button
                    onClick={() => saveUrl(oda, draft)}
                    disabled={syncing || !draft.trim() || draft === savedUrl}
                    className="flex-1 text-white font-bold py-2 rounded-xl text-sm disabled:opacity-40"
                    style={{ background: '#FF5A5F' }}
                  >
                    Kaydet
                  </button>
                  {isConnected && (
                    <button
                      onClick={() => {
                        if (!confirm(`${oda.isim} odasının Airbnb bağlantısı kaldırılacak ve takvimdeki Airbnb günleri silinecek. Emin misiniz?`)) return
                        setDrafts(d => ({ ...d, [oda.id]: '' })); saveUrl(oda, '')
                      }}
                      className="px-3 rounded-xl border border-gray-200 dark:border-gray-600 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700"
                    >
                      🗑️
                    </button>
                  )}
                </div>
                {isConnected && (
                  <p className="text-xs text-green-700 dark:text-green-300">
                    {count > 0 ? `${count} yaklaşan Airbnb rezervasyonu takvimde gösteriliyor` : 'Yaklaşan Airbnb rezervasyonu yok'}
                  </p>
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* Senkronize Et */}
      {connectedOdalar.length > 0 && (
        <div className="flex items-center justify-between">
          <button
            onClick={syncAll}
            disabled={syncing}
            className="bg-blue-600 text-white font-semibold px-4 py-2.5 rounded-xl text-sm hover:opacity-90 disabled:opacity-50"
          >
            {syncing ? 'Senkronize ediliyor...' : '🔄  Senkronize Et'}
          </button>
          {lastSyncMs > 0 && (
            <span className="text-xs text-gray-400 dark:text-gray-500">
              Son: {new Date(lastSyncMs).toLocaleString('tr-TR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}
            </span>
          )}
        </div>
      )}

      {error && (
        <p className="whitespace-pre-line text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950 border border-red-100 dark:border-red-900 rounded-xl px-3 py-2">{error}</p>
      )}

      {/* Airbnb'yi Aç */}
      <a
        href="https://www.airbnb.com/hosting"
        target="_blank"
        rel="noreferrer"
        className="block text-center border rounded-xl py-2.5 text-sm font-semibold hover:bg-gray-50 dark:hover:bg-gray-700"
        style={{ borderColor: '#FF5A5F', color: '#FF5A5F' }}
      >
        🔗  Airbnb Takvimini Aç
      </a>
    </div>
  )
}

function StepRow({ step, text }: { step: string; text: string }) {
  return (
    <div className="flex items-start gap-2.5">
      <span className="w-5 h-5 rounded-full flex items-center justify-center text-white text-[10px] font-bold flex-shrink-0 mt-0.5"
        style={{ background: '#FF5A5F' }}>
        {step}
      </span>
      <p className="text-xs flex-1" style={{ color: '#5D4037' }}>{text}</p>
    </div>
  )
}
