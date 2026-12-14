// Uzun listeleri sayfa sayfa gösterir (düğmeler: Sayfalama.tsx). Kullanım: const sf = useSayfalama(liste, arama)
// → sf.sayfadakiler listelenir, liste kapsayıcısına data-sayfali verilir, altına <Sayfalama {...sf} /> konur.
import { useState } from 'react'

export const SAYFA_BOYUTU = 20

export function useSayfalama<T>(liste: T[], sifirlaAnahtari: unknown = null) {
  const [sayfa, setSayfa] = useState(1)
  const [anahtar, setAnahtar] = useState(sifirlaAnahtari)

  // Arama/filtre değişince ilk sayfaya dönülür
  let gecerliSayfa = sayfa
  if (anahtar !== sifirlaAnahtari) {
    setAnahtar(sifirlaAnahtari)
    setSayfa(1)
    gecerliSayfa = 1
  }
  const sayfaSayisi = Math.max(1, Math.ceil(liste.length / SAYFA_BOYUTU))
  gecerliSayfa = Math.min(gecerliSayfa, sayfaSayisi)
  const bas = (gecerliSayfa - 1) * SAYFA_BOYUTU

  return {
    sayfadakiler: liste.slice(bas, bas + SAYFA_BOYUTU),
    sayfa: gecerliSayfa, sayfaSayisi, toplam: liste.length, bas, git: setSayfa,
  }
}
