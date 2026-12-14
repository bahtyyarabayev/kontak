import { useEffect, useState } from 'react'
import { doc, onSnapshot, setDoc } from 'firebase/firestore'
import { db } from '../lib/firebase'

export interface PlanPricing {
  monthly: number
  yearly: number
  badge: string
}

export type PricingMap = Record<'starter' | 'basic' | 'pro' | 'full', PlanPricing>

// Firestore'da config/pricing dokümanı henüz yoksa (ilk çalıştırma) kullanılan varsayılanlar.
export const DEFAULT_PRICING: PricingMap = {
  starter: { monthly: 229, yearly: 2290, badge: '🎁 7 Gün Ücretsiz' },
  basic:   { monthly: 379, yearly: 3790, badge: '🏷️ POPÜLER' },
  pro:     { monthly: 529, yearly: 5290, badge: '' },
  full:    { monthly: 699, yearly: 6990, badge: '💎 EN İYİ DEĞER' },
}

export function usePricing() {
  const [pricing, setPricing] = useState<PricingMap>(DEFAULT_PRICING)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const unsub = onSnapshot(doc(db, 'config', 'pricing'), snap => {
      const d = snap.data()
      if (d) setPricing({ ...DEFAULT_PRICING, ...(d as Partial<PricingMap>) })
      setLoading(false)
    }, () => setLoading(false))
    return unsub
  }, [])

  return { pricing, loading }
}

export async function savePricing(pricing: PricingMap) {
  await setDoc(doc(db, 'config', 'pricing'), pricing)
}
