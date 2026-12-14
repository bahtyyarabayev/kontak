import type { ReactNode } from 'react'

export function Alan({ etiket, deger, degistir, sonEk, ipucu, ondalik = true }: {
  etiket: string
  deger: string
  degistir: (v: string) => void
  sonEk?: string
  ipucu?: string
  ondalik?: boolean
}) {
  return (
    <label className="block">
      <span className="block text-sm font-semibold text-gray-700 mb-1.5">{etiket}</span>
      <div className="relative">
        <input
          type="text"
          inputMode={ondalik ? 'decimal' : 'numeric'}
          value={deger}
          onChange={e => degistir(e.target.value)}
          className={`w-full border border-gray-200 rounded-xl px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all ${sonEk ? 'pr-14' : ''}`}
        />
        {sonEk && <span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm text-gray-400 pointer-events-none">{sonEk}</span>}
      </div>
      {ipucu && <span className="block text-xs text-gray-400 mt-1">{ipucu}</span>}
    </label>
  )
}

export function SonucKarti({ baslik, deger, aciklama, vurgu = false }: {
  baslik: string
  deger: string
  aciklama?: string
  vurgu?: boolean
}) {
  return (
    <div className={`rounded-2xl p-5 ${vurgu ? 'gradient-bg text-white' : 'bg-white border border-gray-100'}`}>
      <p className={`text-xs font-semibold uppercase tracking-wide mb-1 ${vurgu ? 'text-blue-100' : 'text-gray-500'}`}>{baslik}</p>
      <p className={`text-2xl sm:text-3xl font-black ${vurgu ? 'text-white' : 'text-gray-900'}`}>{deger}</p>
      {aciklama && <p className={`text-xs mt-1 ${vurgu ? 'text-blue-100' : 'text-gray-400'}`}>{aciklama}</p>}
    </div>
  )
}

export function Uyari({ children }: { children: ReactNode }) {
  return <p className="bg-amber-50 border border-amber-200 text-amber-800 text-sm rounded-xl px-4 py-3">{children}</p>
}

export function HesapKutusu({ children }: { children: ReactNode }) {
  return <div className="bg-gray-50 border border-gray-100 rounded-3xl p-5 sm:p-8 space-y-6">{children}</div>
}
