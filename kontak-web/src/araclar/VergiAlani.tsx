import type { Dispatch, SetStateAction } from 'react'
import { Alan, Uyari } from './ortak'
import { tl } from './bicim'
import { oranlarGecerli, type VergiAyari, type VergiDokumu, type VergiModu } from './vergi'

const MODLAR: { mod: VergiModu; ad: string }[] = [
  { mod: 'yok', ad: 'Hesaba katma' },
  { mod: 'dahil', ad: 'Tutarlar vergiler dahil' },
  { mod: 'haric', ad: 'Tutarlar vergiler hariç' },
]

// KDV / konaklama vergisi seçimi; tüm araçlarda ortak
export function VergiSecimi({ ayar, degistir, modlar = MODLAR.map(m => m.mod) }: {
  ayar: VergiAyari
  degistir: Dispatch<SetStateAction<VergiAyari>>
  modlar?: VergiModu[]
}) {
  const guncelle = (p: Partial<VergiAyari>) => degistir(a => ({ ...a, ...p }))
  return (
    <div className="space-y-3">
      <div>
        <span className="block text-sm font-semibold text-gray-700 mb-1.5">KDV ve konaklama vergisi</span>
        <div className="flex flex-wrap gap-2">
          {MODLAR.filter(m => modlar.includes(m.mod)).map(m => (
            <button key={m.mod} type="button" onClick={() => guncelle({ mod: m.mod })}
              className={`px-4 py-2 rounded-xl text-sm font-semibold border transition-colors ${ayar.mod === m.mod
                ? 'bg-blue-700 text-white border-blue-700'
                : 'bg-white text-gray-700 border-gray-200 hover:border-blue-300'}`}>
              {m.ad}
            </button>
          ))}
        </div>
      </div>
      {ayar.mod !== 'yok' && (
        <div className="bg-white border border-gray-100 rounded-2xl p-4 space-y-3">
          <div className="grid gap-3 grid-cols-2">
            <Alan etiket="KDV oranı" deger={ayar.kdv} degistir={v => guncelle({ kdv: v })} sonEk="%" />
            <Alan etiket="Konaklama vergisi" deger={ayar.kv} degistir={v => guncelle({ kv: v })} sonEk="%" />
          </div>
          <label className="flex items-start gap-2 text-sm text-gray-700">
            <input type="checkbox" checked={ayar.kvMatrahta} onChange={e => guncelle({ kvMatrahta: e.target.checked })}
              className="mt-0.5 w-4 h-4 accent-blue-700" />
            <span>Konaklama vergisi KDV matrahına dahil <span className="text-gray-400">(KDV, oda bedeli + konaklama vergisi üzerinden hesaplanır)</span></span>
          </label>
          <p className="text-xs text-gray-400">Varsayılan oranlar bilgilendirme amaçlıdır; güncel oranları muhasebecinizden veya GİB'den teyit edin.</p>
          {!oranlarGecerli(ayar) && <Uyari>Oranlar 0 ile 100 arasında olmalı.</Uyari>}
        </div>
      )}
    </div>
  )
}

export function VergiTablosu({ dokum, baslik }: { dokum: VergiDokumu; baslik?: string }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
      <table className="w-full text-sm sm:text-base">
        {baslik && <caption className="text-left font-bold text-gray-900 px-4 pt-3 pb-1">{baslik}</caption>}
        <tbody>
          <tr className="border-t border-gray-100 first:border-t-0"><td className="px-4 py-2.5">Konaklama bedeli (vergiler hariç)</td><td className="px-4 py-2.5 text-right">{tl(dokum.net)}</td></tr>
          <tr className="border-t border-gray-100"><td className="px-4 py-2.5">Konaklama vergisi</td><td className="px-4 py-2.5 text-right">{tl(dokum.kv)}</td></tr>
          <tr className="border-t border-gray-100"><td className="px-4 py-2.5">KDV</td><td className="px-4 py-2.5 text-right">{tl(dokum.kdv)}</td></tr>
          <tr className="border-t border-gray-200 bg-gray-50 font-bold"><td className="px-4 py-2.5">Misafirin ödeyeceği toplam</td><td className="px-4 py-2.5 text-right">{tl(dokum.toplam)}</td></tr>
        </tbody>
      </table>
    </div>
  )
}
