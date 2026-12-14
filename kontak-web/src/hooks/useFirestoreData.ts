import { useEffect, useMemo, useState } from 'react'
import { collection, onSnapshot, query, orderBy, doc } from 'firebase/firestore'
import { db } from '../lib/firebase'
import type { Oda, Rezervasyon, Kayit } from '../types'
import { planDurumuHesapla } from '../lib/plan'
import type { KullaniciPlanVerisi } from '../lib/plan'

export interface PlanData {
  plan: string            // geçerli plan: deneme/paket süresi bittiyse 'free'
  isOnTrial: boolean      // deneme şu an aktif mi
  trialDaysLeft: number
  trialUsed: boolean
  planEndMs: number
  kalanHak: number        // kalan rezervasyon hakkı, Infinity = sınırsız
  kullanilan: number      // şimdiye kadar kullanılan rezervasyon hakkı
  sureDoldu: boolean
  eskiSistem: boolean
}

const BOS_PLAN_VERISI: KullaniciPlanVerisi = {
  plan: 'free', isOnTrial: false, trialStartMs: 0, planEndMs: 0, rezervasyonHakki: null, kullanilanRezervasyon: 0,
}

export function useFirestoreData(uid: string) {
  const [odalar, setOdalar] = useState<Oda[]>([])
  const [rezervasyonlar, setRezervasyonlar] = useState<Rezervasyon[]>([])
  const [kayitlar, setKayitlar] = useState<Kayit[]>([])
  const [planVerisi, setPlanVerisi] = useState<KullaniciPlanVerisi>(BOS_PLAN_VERISI)
  const [trialUsed, setTrialUsed] = useState(false)
  const [bizName, setBizName] = useState('')
  const [bizAddress, setBizAddress] = useState('')
  const [konaklamaKurallari, setKonaklamaKurallari] = useState<string[]>([])
  const [odaTurleri, setOdaTurleri] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [acilisZamani] = useState(() => Date.now())

  useEffect(() => {
    if (!uid) return

    const odaQ = query(collection(db, 'users', uid, 'odalar'), orderBy('order', 'asc'))
    const rezQ = query(collection(db, 'users', uid, 'rezervasyonlar'), orderBy('girisTarihiMs', 'asc'))
    const kayitQ = collection(db, 'users', uid, 'kayitlar')

    const unsubOda = onSnapshot(odaQ, snap => {
      setOdalar(snap.docs.map(d => ({ id: d.id, ...d.data() } as Oda)))
      setLoading(false)
    }, () => setLoading(false))

    const unsubRez = onSnapshot(rezQ, snap => {
      setRezervasyonlar(snap.docs.map(d => ({ id: d.id, ...d.data() } as Rezervasyon)))
    })

    const unsubKayit = onSnapshot(kayitQ, snap => {
      setKayitlar(snap.docs.map(d => ({ id: d.id, ...d.data() } as Kayit)))
    })

    const unsubUser = onSnapshot(doc(db, 'users', uid), snap => {
      const d = snap.data()
      if (!d) return
      setPlanVerisi({
        plan: (d.plan as string) || 'free',
        isOnTrial: (d.isOnTrial as boolean) || false,
        trialStartMs: (d.trialStartMs as number) || 0,
        planEndMs: (d.planEndMs as number) || 0,
        rezervasyonHakki: typeof d.rezervasyonHakki === 'number' ? d.rezervasyonHakki : null,
        kullanilanRezervasyon: (d.kullanilanRezervasyon as number) || 0,
      })
      setTrialUsed((d.trialUsed as boolean) || false)
      setBizName((d.bizName as string) || '')
      setBizAddress((d.bizAddress as string) || '')
      setKonaklamaKurallari((d.konaklamaKurallari as string[]) || [])
      setOdaTurleri((d.odaTurleri as string[]) || [])
    })

    return () => { unsubOda(); unsubRez(); unsubKayit(); unsubUser() }
  }, [uid])

  const planData = useMemo<PlanData>(() => {
    const durum = planDurumuHesapla(planVerisi, rezervasyonlar.length, acilisZamani)
    return {
      plan: durum.efektifPlan,
      isOnTrial: durum.denemeAktif,
      trialDaysLeft: durum.denemeKalanGun,
      trialUsed,
      planEndMs: planVerisi.planEndMs,
      kalanHak: durum.kalanHak,
      kullanilan: durum.kullanilan,
      sureDoldu: durum.sureDoldu,
      eskiSistem: durum.eskiSistem,
    }
  }, [planVerisi, rezervasyonlar.length, trialUsed, acilisZamani])

  return { odalar, rezervasyonlar, kayitlar, planData, bizName, bizAddress, konaklamaKurallari, odaTurleri, loading }
}
