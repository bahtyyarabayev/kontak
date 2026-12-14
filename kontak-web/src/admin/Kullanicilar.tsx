import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { AdminKullanici } from '../lib/admin'
import { kalanHakMetni, paketAktif, paketSuresiDoldu } from '../lib/admin'
import { PlanRozeti } from './ortak'

interface Props { kullanicilar: AdminKullanici[] }

type Filtre = 'hepsi' | 'aktif' | 'deneme' | 'ucretsiz' | 'doldu'
const FILTRELER: { key: Filtre; label: string }[] = [
  { key: 'hepsi', label: 'Hepsi' }, { key: 'aktif', label: 'Aktif paket' }, { key: 'deneme', label: 'Denemede' },
  { key: 'ucretsiz', label: 'Ücretsiz' }, { key: 'doldu', label: 'Süresi doldu' },
]

function filtreUygun(u: AdminKullanici, f: Filtre) {
  if (f === 'aktif') return paketAktif(u)
  if (f === 'deneme') return u.isOnTrial
  if (f === 'ucretsiz') return u.plan === 'free'
  if (f === 'doldu') return paketSuresiDoldu(u)
  return true
}

export default function Kullanicilar({ kullanicilar }: Props) {
  const navigate = useNavigate()
  const [arama, setArama] = useState('')
  const [filtre, setFiltre] = useState<Filtre>('hepsi')

  const q = arama.trim().toLocaleLowerCase('tr-TR')
  const liste = kullanicilar
    .filter(u => filtreUygun(u, filtre))
    .filter(u => !q || [u.email, u.isim, u.bizName, u.bizPhone].some(v => v.toLocaleLowerCase('tr-TR').includes(q)))
    .sort((a, b) => b.createdAt - a.createdAt)

  return (
    <div className="p-4 sm:p-6 max-w-5xl mx-auto space-y-4">
      <input value={arama} onChange={e => setArama(e.target.value)}
        placeholder="İşletme, isim, e-posta veya telefon ara..."
        className="w-full bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 border border-gray-200 dark:border-gray-600 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
      <div className="flex flex-wrap gap-2">
        {FILTRELER.map(f => (
          <button key={f.key} onClick={() => setFiltre(f.key)}
            className={`text-xs font-semibold px-3 py-1.5 rounded-full ${filtre === f.key
              ? 'bg-blue-600 text-white' : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-600'}`}>
            {f.label}
          </button>
        ))}
      </div>
      <p className="text-xs text-gray-500 dark:text-gray-400">{liste.length} kullanıcı</p>

      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm overflow-hidden">
        {liste.length === 0 ? (
          <p className="p-5 text-sm text-gray-400 dark:text-gray-500">Kullanıcı bulunamadı.</p>
        ) : (
          <ul className="divide-y divide-gray-100 dark:divide-gray-700">
            {liste.map(u => (
              <li key={u.uid}>
                <button onClick={() => navigate(`/admin/kullanici/${u.uid}`)}
                  className="w-full text-left px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-700/50 flex items-center gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-gray-800 dark:text-gray-100 truncate">{u.bizName || u.isim || '—'}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{u.email}{u.bizPhone ? ` · ${u.bizPhone}` : ''}</p>
                  </div>
                  <div className="hidden sm:block text-right text-xs text-gray-500 dark:text-gray-400 flex-shrink-0">
                    <p>{u.odalar.length} oda · {u.rezervasyonlar.length} rez.</p>
                    <p>Kalan hak: {kalanHakMetni(u)}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1 flex-shrink-0">
                    <PlanRozeti plan={u.plan} deneme={u.isOnTrial} />
                    {paketSuresiDoldu(u) && <span className="text-[10px] font-bold text-red-600 dark:text-red-400">Süresi doldu</span>}
                  </div>
                  <span className="text-gray-300 dark:text-gray-600 flex-shrink-0">›</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
