import { useState } from 'react'
import type { AdminKullanici } from '../lib/admin'
import { kalanHakMetni, paketAktif, paketEkle } from '../lib/admin'
import { PLAN_ADI, type PaketId, type PaketSuresi } from '../lib/plan'

const PAKETLER: PaketId[] = ['starter', 'basic', 'pro', 'full']
const PAKET_HAK_METNI: Record<PaketId, [string, string]> = {
  starter: ['100 hak', '1.200 hak'], basic: ['200 hak', '2.400 hak'], pro: ['450 hak', '5.400 hak'], full: ['Sınırsız', 'Sınırsız'],
}

export default function PaketEkleDialog({ u, onKapat, onEklendi }: { u: AdminKullanici; onKapat: () => void; onEklendi: () => void }) {
  const [paket, setPaket] = useState<PaketId>('basic')
  const [sure, setSure] = useState<PaketSuresi>('aylik')
  const [kaydediliyor, setKaydediliyor] = useState(false)
  const [hata, setHata] = useState('')

  async function ekle() {
    setKaydediliyor(true)
    setHata('')
    try {
      await paketEkle(u, paket, sure)
      onEklendi()
    } catch {
      setHata('Paket eklenemedi. İnternet bağlantınızı kontrol edip tekrar deneyin.')
      setKaydediliyor(false)
    }
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/50" onClick={onKapat} />
      <div className="relative w-full max-w-sm bg-white dark:bg-gray-800 rounded-2xl p-5 shadow-xl">
        <h3 className="font-bold text-gray-900 dark:text-gray-100">Paket Ekle</h3>
        <p className="text-xs text-gray-500 dark:text-gray-400 mb-4 truncate">{u.bizName || u.email} · Kalan hak: {kalanHakMetni(u)}</p>

        <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 mb-2">Süre</p>
        <div className="grid grid-cols-2 gap-2 mb-4">
          {(['aylik', 'yillik'] as PaketSuresi[]).map(s => (
            <button key={s} onClick={() => setSure(s)}
              className={`py-2 rounded-xl text-sm font-semibold border ${sure === s
                ? 'border-blue-600 bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300' : 'border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-300'}`}>
              {s === 'aylik' ? 'Aylık (1 ay)' : 'Yıllık (1 yıl)'}
            </button>
          ))}
        </div>

        <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 mb-2">Paket</p>
        <div className="space-y-2 mb-4">
          {PAKETLER.map(p => (
            <button key={p} onClick={() => setPaket(p)}
              className={`w-full flex justify-between px-4 py-2.5 rounded-xl text-sm border ${paket === p
                ? 'border-blue-600 bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 font-semibold' : 'border-gray-200 dark:border-gray-600 text-gray-700 dark:text-gray-300'}`}>
              <span>{PLAN_ADI[p]}</span>
              <span>{PAKET_HAK_METNI[p][sure === 'yillik' ? 1 : 0]}</span>
            </button>
          ))}
        </div>

        <p className="text-xs text-gray-400 dark:text-gray-500 mb-4">
          {paketAktif(u) ? 'Paketi aktif: kalan hakkı korunur, yeni hak üstüne eklenir.' : 'Aktif paketi yok: eski paket hakları yanar, ücretsiz haktan kalanlar korunur.'} Süre bugünden başlar.
        </p>
        {hata && <p className="text-sm text-red-500 dark:text-red-400 mb-3">{hata}</p>}
        <div className="flex gap-2">
          <button onClick={onKapat} className="flex-1 py-2.5 rounded-xl text-sm font-semibold bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200">İptal</button>
          <button onClick={ekle} disabled={kaydediliyor}
            className="flex-1 gradient-bg text-white font-semibold py-2.5 rounded-xl hover:opacity-90 text-sm disabled:opacity-50">
            {kaydediliyor ? 'Ekleniyor...' : 'Ekle'}
          </button>
        </div>
      </div>
    </div>
  )
}
