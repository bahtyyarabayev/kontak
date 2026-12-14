import { useState } from 'react'
import type { IletisimMesaji } from '../lib/admin'
import { mesajOkunduYap, mesajSil } from '../lib/admin'

interface Props {
  mesajlar: IletisimMesaji[]
  setMesajlar: React.Dispatch<React.SetStateAction<IletisimMesaji[]>>
}

const zaman = (ms: number) => (ms > 0 ? new Date(ms).toLocaleString('tr-TR', { dateStyle: 'short', timeStyle: 'short' }) : '—')

export default function IletisimMesajlari({ mesajlar, setMesajlar }: Props) {
  const [sadeceOkunmamis, setSadeceOkunmamis] = useState(false)
  const [acikId, setAcikId] = useState<string | null>(null)
  const liste = sadeceOkunmamis ? mesajlar.filter(m => !m.okundu) : mesajlar

  async function okunduDegistir(m: IletisimMesaji, okundu: boolean) {
    setMesajlar(l => l.map(x => (x.id === m.id ? { ...x, okundu } : x)))
    try {
      await mesajOkunduYap(m.id, okundu)
    } catch {
      setMesajlar(l => l.map(x => (x.id === m.id ? { ...x, okundu: m.okundu } : x)))
      alert('Mesaj güncellenemedi.')
    }
  }

  function ac(m: IletisimMesaji) {
    const kapat = acikId === m.id
    setAcikId(kapat ? null : m.id)
    if (!kapat && !m.okundu) okunduDegistir(m, true)
  }

  async function sil(m: IletisimMesaji) {
    if (!confirm(`${m.adSoyad} adlı kişinin mesajı silinsin mi?`)) return
    try {
      await mesajSil(m.id)
      setMesajlar(l => l.filter(x => x.id !== m.id))
    } catch {
      alert('Mesaj silinemedi.')
    }
  }

  return (
    <div className="p-4 sm:p-6 max-w-3xl mx-auto space-y-4">
      <label className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300 cursor-pointer">
        <input type="checkbox" checked={sadeceOkunmamis} onChange={e => setSadeceOkunmamis(e.target.checked)} />
        Sadece okunmamışlar
      </label>

      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm overflow-hidden">
        {liste.length === 0 ? (
          <p className="p-5 text-sm text-gray-400 dark:text-gray-500">{sadeceOkunmamis ? 'Okunmamış mesaj yok.' : 'Henüz mesaj gelmedi.'}</p>
        ) : (
          <ul className="divide-y divide-gray-100 dark:divide-gray-700">
            {liste.map(m => (
              <li key={m.id}>
                <button onClick={() => ac(m)} className="w-full text-left px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-700/50 flex items-start gap-3">
                  <span className={`mt-1.5 w-2 h-2 rounded-full flex-shrink-0 ${m.okundu ? 'bg-transparent' : 'bg-blue-600'}`} />
                  <div className="min-w-0 flex-1">
                    <div className="flex justify-between gap-2">
                      <p className={`truncate text-gray-800 dark:text-gray-100 ${m.okundu ? '' : 'font-bold'}`}>{m.adSoyad}</p>
                      <span className="text-xs text-gray-400 dark:text-gray-500 flex-shrink-0">{zaman(m.olusturmaZamaniMs)}</span>
                    </div>
                    <p className={`text-sm text-gray-500 dark:text-gray-400 ${acikId === m.id ? 'whitespace-pre-wrap break-words' : 'truncate'}`}>{m.mesaj}</p>
                  </div>
                </button>
                {acikId === m.id && (
                  <div className="px-9 pb-4 space-y-3">
                    <div className="text-sm space-y-1">
                      <p><span className="text-gray-500 dark:text-gray-400">E-posta: </span><a href={`mailto:${m.email}`} className="text-blue-600 dark:text-blue-400">{m.email}</a></p>
                      {m.telefon && <p><span className="text-gray-500 dark:text-gray-400">Telefon: </span><a href={`tel:${m.telefon}`} className="text-blue-600 dark:text-blue-400">{m.telefon}</a></p>}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <a href={`mailto:${m.email}?subject=${encodeURIComponent('KonTak — mesajınız hakkında')}`}
                        className="text-xs font-semibold px-3 py-2 rounded-lg gradient-bg text-white">Yanıtla</a>
                      <button onClick={() => okunduDegistir(m, false)}
                        className="text-xs font-semibold px-3 py-2 rounded-lg bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200">Okunmadı yap</button>
                      <button onClick={() => sil(m)}
                        className="text-xs font-semibold px-3 py-2 rounded-lg border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400">Sil</button>
                    </div>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
