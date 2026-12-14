import { useState } from 'react'
import { sayiOku } from './bicim'

// Varsayılan oranlar araçta değiştirilebilir; güncelliği sayfa metninde ayrıca belirtilir
export const VARSAYILAN_KDV = '10'
export const VARSAYILAN_KV = '2'

// 'yok': vergi hesaba katılmaz; 'dahil': girilen tutarlar vergiler dahil; 'haric': vergiler hariç
export type VergiModu = 'yok' | 'dahil' | 'haric'

export interface VergiAyari {
  mod: VergiModu
  kdv: string
  kv: string
  kvMatrahta: boolean // konaklama vergisi KDV matrahına dahil mi
}

export interface VergiDokumu {
  net: number // vergiler hariç konaklama bedeli
  kv: number
  kdv: number
  toplam: number // misafirin ödediği
}

export function useVergiAyari(mod: VergiModu = 'yok') {
  return useState<VergiAyari>({ mod, kdv: VARSAYILAN_KDV, kv: VARSAYILAN_KV, kvMatrahta: true })
}

export function oranlarGecerli(a: VergiAyari) {
  const kdv = sayiOku(a.kdv), kv = sayiOku(a.kv)
  return [kdv, kv].every(n => Number.isFinite(n) && n >= 0 && n <= 100)
}

// Tutarı, ayardaki moda göre net + konaklama vergisi + KDV olarak ayırır. Mod 'yok' veya oranlar
// geçersizse null döner.
export function vergiAyristir(tutar: number, a: VergiAyari): VergiDokumu | null {
  if (a.mod === 'yok' || !oranlarGecerli(a) || !Number.isFinite(tutar)) return null
  const kdvO = sayiOku(a.kdv) / 100, kvO = sayiOku(a.kv) / 100
  // net üzerinden: kv = net·kvO, kdv = (net + kv?)·kdvO  →  toplam = net · carpan
  const carpan = 1 + kvO + kdvO * (1 + (a.kvMatrahta ? kvO : 0))
  const net = a.mod === 'haric' ? tutar : tutar / carpan
  const kv = net * kvO
  const kdv = (net + (a.kvMatrahta ? kv : 0)) * kdvO
  return { net, kv, kdv, toplam: net + kv + kdv }
}
