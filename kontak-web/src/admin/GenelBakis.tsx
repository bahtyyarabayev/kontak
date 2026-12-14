import { useState } from 'react'
import type { AdminKullanici } from '../lib/admin'
import { paketAktif, paketSuresiDoldu, toplamGelir, toplamKapora } from '../lib/admin'
import { PLAN_ADI } from '../lib/plan'
import { Kart, PlanRozeti } from './ortak'
import { para, tarih } from './bicim'

interface Props { kullanicilar: AdminKullanici[]; okunmamisMesaj: number }

const PLANLAR = ['free', 'starter', 'basic', 'pro', 'full']
const HAFTA_MS = 7 * 86_400_000

export default function GenelBakis({ kullanicilar, okunmamisMesaj }: Props) {
  const [now] = useState(() => Date.now())
  const toplamOda = kullanicilar.reduce((t, u) => t + u.odalar.length, 0)
  const toplamRez = kullanicilar.reduce((t, u) => t + u.rezervasyonlar.length, 0)
  const gelir = kullanicilar.reduce((t, u) => t + toplamGelir(u), 0)
  const kapora = kullanicilar.reduce((t, u) => t + toplamKapora(u), 0)
  const denemede = kullanicilar.filter(u => u.isOnTrial).length
  const aktifPaket = kullanicilar.filter(u => paketAktif(u, now)).length

  const planSayilari = PLANLAR.map(p => ({ plan: p, sayi: kullanicilar.filter(u => u.plan === p).length }))
  const enCok = Math.max(1, ...planSayilari.map(p => p.sayi))

  // Önümüzdeki 7 gün içinde paketi bitecekler ve süresi dolmuş olanlar — takip edilmesi gerekenler
  const yakindaBitecek = kullanicilar
    .filter(u => paketAktif(u, now) && u.planEndMs - now < HAFTA_MS)
    .sort((a, b) => a.planEndMs - b.planEndMs)
  const suresiDolan = kullanicilar.filter(u => paketSuresiDoldu(u, now))

  const sonKayitlar = [...kullanicilar].filter(u => u.createdAt > 0).sort((a, b) => b.createdAt - a.createdAt).slice(0, 5)

  const kutular = [
    { etiket: 'Kullanıcı', deger: String(kullanicilar.length) },
    { etiket: 'Aktif paket', deger: String(aktifPaket) },
    { etiket: 'Denemede', deger: String(denemede) },
    { etiket: 'Oda', deger: String(toplamOda) },
    { etiket: 'Rezervasyon', deger: String(toplamRez) },
    { etiket: 'Okunmamış mesaj', deger: String(okunmamisMesaj) },
    { etiket: 'Toplam ciro (müşteriler)', deger: para(gelir) },
    { etiket: 'Toplam kapora', deger: para(kapora) },
  ]

  return (
    <div className="p-4 sm:p-6 max-w-5xl mx-auto space-y-5">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {kutular.map(k => (
          <Kart key={k.etiket} className="!p-4">
            <p className="text-xs text-gray-500 dark:text-gray-400">{k.etiket}</p>
            <p className="text-xl font-extrabold text-gray-900 dark:text-gray-100 mt-1 tabular-nums">{k.deger}</p>
          </Kart>
        ))}
      </div>

      <div className="grid md:grid-cols-2 gap-5">
        <Kart>
          <h3 className="font-bold text-gray-800 dark:text-gray-100 mb-4">Plan dağılımı</h3>
          <div className="space-y-3">
            {planSayilari.map(p => (
              <div key={p.plan} className="flex items-center gap-3 text-sm">
                <span className="w-20 text-gray-600 dark:text-gray-300">{PLAN_ADI[p.plan]}</span>
                <div className="flex-1 h-2.5 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
                  <div className="h-full bg-blue-600 dark:bg-blue-400 rounded-full" style={{ width: `${(p.sayi / enCok) * 100}%` }} />
                </div>
                <span className="w-8 text-right font-semibold text-gray-800 dark:text-gray-100 tabular-nums">{p.sayi}</span>
              </div>
            ))}
          </div>
        </Kart>

        <Kart>
          <h3 className="font-bold text-gray-800 dark:text-gray-100 mb-4">Takip edilecekler</h3>
          {yakindaBitecek.length === 0 && suresiDolan.length === 0 ? (
            <p className="text-sm text-gray-400 dark:text-gray-500">Bu hafta biten ya da süresi dolmuş paket yok.</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {yakindaBitecek.map(u => (
                <li key={u.uid} className="flex items-center justify-between gap-2">
                  <span className="truncate text-gray-700 dark:text-gray-300">{u.bizName || u.isim || u.email}</span>
                  <span className="text-orange-600 dark:text-orange-400 font-semibold whitespace-nowrap">Bitiyor: {tarih(u.planEndMs)}</span>
                </li>
              ))}
              {suresiDolan.map(u => (
                <li key={u.uid} className="flex items-center justify-between gap-2">
                  <span className="truncate text-gray-700 dark:text-gray-300">{u.bizName || u.isim || u.email}</span>
                  <span className="text-red-600 dark:text-red-400 font-semibold whitespace-nowrap">Doldu: {tarih(u.planEndMs)}</span>
                </li>
              ))}
            </ul>
          )}
        </Kart>
      </div>

      <Kart>
        <h3 className="font-bold text-gray-800 dark:text-gray-100 mb-4">Son kayıt olanlar</h3>
        {sonKayitlar.length === 0 ? (
          <p className="text-sm text-gray-400 dark:text-gray-500">Kayıt tarihi bilinen kullanıcı yok.</p>
        ) : (
          <ul className="divide-y divide-gray-100 dark:divide-gray-700 text-sm">
            {sonKayitlar.map(u => (
              <li key={u.uid} className="py-2 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-semibold text-gray-800 dark:text-gray-100 truncate">{u.bizName || u.isim || '—'}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{u.email}</p>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <PlanRozeti plan={u.plan} deneme={u.isOnTrial} />
                  <span className="text-xs text-gray-400 dark:text-gray-500">{tarih(u.createdAt)}</span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Kart>
    </div>
  )
}
