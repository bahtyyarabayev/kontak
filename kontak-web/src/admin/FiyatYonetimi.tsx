import { useState } from 'react'
import { usePricing, savePricing } from '../hooks/usePricing'
import type { PricingMap } from '../hooks/usePricing'
import { PLAN_ADI } from '../lib/plan'
import { Kart } from './ortak'

const FIYATLI_PAKETLER: (keyof PricingMap)[] = ['starter', 'basic', 'pro', 'full']
const GIRDI = 'w-full bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 border border-gray-200 dark:border-gray-600 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500'

export default function FiyatYonetimi() {
  const { pricing } = usePricing()
  // Düzenleme yokken form Firestore'daki güncel fiyatları gösterir; ilk değişiklikte kopyası alınır
  const [duzenleme, setDuzenleme] = useState<PricingMap | null>(null)
  const form = duzenleme ?? pricing
  const dirty = duzenleme !== null
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState('')

  function updateField(id: keyof PricingMap, field: 'monthly' | 'yearly' | 'badge', value: string) {
    setMsg('')
    setDuzenleme(d => {
      const f = d ?? pricing
      return { ...f, [id]: { ...f[id], [field]: field === 'badge' ? value : Number(value) || 0 } }
    })
  }

  async function save() {
    setSaving(true)
    setMsg('')
    try {
      await savePricing(form)
      setDuzenleme(null)
      setMsg('Fiyatlar güncellendi — anasayfa ve panelde canlı yansıyacak.')
    } catch {
      setMsg('Hata oluştu.')
    } finally { setSaving(false) }
  }

  return (
    <div className="p-4 sm:p-6 max-w-3xl mx-auto">
      <Kart>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">Burada değiştirdiğin fiyatlar anında anasayfa ve panelde yansır, kod değişikliği gerekmez.</p>
        <div className="grid sm:grid-cols-2 gap-4">
          {FIYATLI_PAKETLER.map(id => (
            <div key={id} className="border border-gray-100 dark:border-gray-700 rounded-xl p-3">
              <p className="font-semibold text-gray-800 dark:text-gray-100 text-sm mb-2">{PLAN_ADI[id]}</p>
              <div className="grid grid-cols-2 gap-2 mb-2">
                <div>
                  <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">Aylık (₺)</label>
                  <input type="number" value={form[id].monthly} onChange={e => updateField(id, 'monthly', e.target.value)} className={GIRDI} />
                </div>
                <div>
                  <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">Yıllık (₺)</label>
                  <input type="number" value={form[id].yearly} onChange={e => updateField(id, 'yearly', e.target.value)} className={GIRDI} />
                </div>
              </div>
              <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">Rozet (opsiyonel)</label>
              <input value={form[id].badge} onChange={e => updateField(id, 'badge', e.target.value)} placeholder="Örn: 🏷️ POPÜLER" className={GIRDI} />
            </div>
          ))}
        </div>
        {msg && <p className={`text-sm mt-3 ${msg.includes('Hata') ? 'text-red-500 dark:text-red-400' : 'text-green-600 dark:text-green-400'}`}>{msg}</p>}
        <div className="flex gap-2 mt-4">
          {dirty && (
            <button onClick={() => setDuzenleme(null)} disabled={saving}
              className="px-5 py-3 rounded-xl text-sm font-semibold bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200">Vazgeç</button>
          )}
          <button onClick={save} disabled={saving || !dirty}
            className="flex-1 gradient-bg text-white font-semibold py-3 rounded-xl hover:opacity-90 disabled:opacity-50 text-sm">
            {saving ? 'Kaydediliyor...' : 'Fiyatları Kaydet'}
          </button>
        </div>
      </Kart>
    </div>
  )
}
