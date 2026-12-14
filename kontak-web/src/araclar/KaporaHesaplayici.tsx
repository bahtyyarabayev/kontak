import { useState } from 'react'
import { Alan, HesapKutusu, SonucKarti, Uyari } from './ortak'
import { sayiOku, tl } from './bicim'
import { useVergiAyari, vergiAyristir } from './vergi'
import { VergiSecimi, VergiTablosu } from './VergiAlani'

// Girişe en az `gun` gün kala iptal edilirse kaporanın `iade` yüzdesi geri verilir
interface Kademe { gun: number; iade: number }
interface Politika { ad: string; kademeler: Kademe[]; sonra: number }

const HAZIR: Record<'esnek' | 'orta' | 'kati', Politika> = {
  esnek: { ad: 'Esnek', kademeler: [{ gun: 3, iade: 100 }], sonra: 0 },
  orta: { ad: 'Orta', kademeler: [{ gun: 14, iade: 100 }, { gun: 7, iade: 50 }], sonra: 0 },
  kati: { ad: 'Katı', kademeler: [{ gun: 30, iade: 100 }, { gun: 14, iade: 50 }], sonra: 0 },
}
type Secim = keyof typeof HAZIR | 'ozel'

function iadeOrani(p: Politika, kalanGun: number) {
  const k = p.kademeler.find(k => kalanGun >= k.gun)
  return k ? k.iade : p.sonra
}

function kuralSatirlari(p: Politika) {
  const satirlar: { metin: string; iade: number; altGun: number; ustGun: number | null }[] = []
  p.kademeler.forEach((k, i) => {
    const ust = i === 0 ? null : p.kademeler[i - 1].gun - 1
    satirlar.push({
      metin: ust === null ? `Girişe ${k.gun} gün veya daha fazla kala` : `Girişe ${k.gun}-${ust} gün kala`,
      iade: k.iade, altGun: k.gun, ustGun: ust,
    })
  })
  const son = p.kademeler[p.kademeler.length - 1]
  satirlar.push({ metin: `Girişe ${son.gun} günden az kala`, iade: p.sonra, altGun: 0, ustGun: son.gun - 1 })
  return satirlar
}

export default function KaporaHesaplayici() {
  const [toplam, setToplam] = useState('12.000')
  const [oran, setOran] = useState('30')
  const [secim, setSecim] = useState<Secim>('kati')
  const [kalanGun, setKalanGun] = useState('20')
  const [vergi, setVergi] = useVergiAyari()
  const [ozel, setOzel] = useState({ g1: '21', i1: '100', g2: '7', i2: '50', sonra: '0' })

  const t = sayiOku(toplam), r = sayiOku(oran), kg = sayiOku(kalanGun)
  const oz = {
    g1: sayiOku(ozel.g1), i1: sayiOku(ozel.i1), g2: sayiOku(ozel.g2), i2: sayiOku(ozel.i2), sonra: sayiOku(ozel.sonra),
  }
  const ozelGecerli = Object.values(oz).every(n => Number.isFinite(n) && n >= 0)
    && oz.g1 > oz.g2 && oz.g2 >= 1 && [oz.i1, oz.i2, oz.sonra].every(n => n <= 100)

  const politika: Politika | null = secim === 'ozel'
    ? (ozelGecerli ? { ad: 'Özel', kademeler: [{ gun: oz.g1, iade: oz.i1 }, { gun: oz.g2, iade: oz.i2 }], sonra: oz.sonra } : null)
    : HAZIR[secim]

  const temelGecerli = Number.isFinite(t) && t > 0 && Number.isFinite(r) && r >= 0 && r <= 100
  // Vergiler hariç girildiyse kapora, misafirin ödeyeceği vergili toplam üzerinden alınır
  const dokum = temelGecerli ? vergiAyristir(t, vergi) : null
  const brut = dokum ? dokum.toplam : t
  const kapora = temelGecerli ? (brut * r) / 100 : NaN
  const kalan = temelGecerli ? brut - kapora : NaN

  const gunGecerli = Number.isFinite(kg) && kg >= 0 && Number.isInteger(kg)
  const iadeYuzde = politika && gunGecerli ? iadeOrani(politika, kg) : NaN
  const iade = temelGecerli && Number.isFinite(iadeYuzde) ? (kapora * iadeYuzde) / 100 : NaN

  const ozelGuncelle = (alan: keyof typeof ozel) => (v: string) => setOzel(o => ({ ...o, [alan]: v }))

  return (
    <HesapKutusu>
      <div className="grid gap-4 sm:grid-cols-2">
        <Alan etiket="Rezervasyon toplam tutarı" deger={toplam} degistir={setToplam} sonEk="TL" />
        <Alan etiket="Kapora oranı" deger={oran} degistir={setOran} sonEk="%" ipucu="Yaygın aralık %20-50" />
      </div>

      <VergiSecimi ayar={vergi} degistir={setVergi} />
      {dokum && <VergiTablosu dokum={dokum} />}

      {!temelGecerli && <Uyari>Toplam tutar sıfırdan büyük, kapora oranı 0 ile 100 arasında olmalı.</Uyari>}

      {temelGecerli && (
        <div className="grid gap-4 sm:grid-cols-2">
          <SonucKarti baslik="Alınacak kapora" deger={tl(kapora)} aciklama={`${dokum ? 'Vergili toplamın' : 'Toplamın'} %${r}'i`} vurgu />
          <SonucKarti baslik="Girişte tahsil edilecek" deger={tl(kalan)} aciklama="Toplam − kapora" />
        </div>
      )}

      <div className="border-t border-gray-200 pt-6 space-y-4">
        <p className="font-bold text-gray-900">Misafir iptal ederse ne kadar iade edilir?</p>
        <div>
          <span className="block text-sm font-semibold text-gray-700 mb-1.5">İptal politikası</span>
          <div className="flex flex-wrap gap-2">
            {(['esnek', 'orta', 'kati', 'ozel'] as Secim[]).map(s => (
              <button key={s} type="button" onClick={() => setSecim(s)}
                className={`px-4 py-2 rounded-xl text-sm font-semibold border transition-colors ${secim === s
                  ? 'bg-blue-700 text-white border-blue-700'
                  : 'bg-white text-gray-700 border-gray-200 hover:border-blue-300'}`}>
                {s === 'ozel' ? 'Özel' : HAZIR[s].ad}
              </button>
            ))}
          </div>
        </div>

        {secim === 'ozel' && (
          <div className="bg-white border border-gray-100 rounded-2xl p-4 space-y-3">
            <div className="grid gap-3 grid-cols-2">
              <Alan etiket="1. kademe: en az" deger={ozel.g1} degistir={ozelGuncelle('g1')} sonEk="gün" ondalik={false} />
              <Alan etiket="İade oranı" deger={ozel.i1} degistir={ozelGuncelle('i1')} sonEk="%" />
              <Alan etiket="2. kademe: en az" deger={ozel.g2} degistir={ozelGuncelle('g2')} sonEk="gün" ondalik={false} />
              <Alan etiket="İade oranı" deger={ozel.i2} degistir={ozelGuncelle('i2')} sonEk="%" />
            </div>
            <Alan etiket="Daha geç iptalde iade oranı" deger={ozel.sonra} degistir={ozelGuncelle('sonra')} sonEk="%" />
            {!ozelGecerli && <Uyari>1. kademenin gün sayısı 2. kademeden büyük olmalı, 2. kademe en az 1 gün olmalı; oranlar 0-100 arasında olmalı.</Uyari>}
          </div>
        )}

        {politika && (
          <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
            <table className="w-full text-sm">
              <thead className="bg-gray-50"><tr><th className="text-left px-4 py-2.5">İptal zamanı</th><th className="text-left px-4 py-2.5">Kaporadan iade</th></tr></thead>
              <tbody>
                {kuralSatirlari(politika).map(s => {
                  const aktif = gunGecerli && kg >= s.altGun && (s.ustGun === null || kg <= s.ustGun)
                  return (
                    <tr key={s.metin} className={`border-t border-gray-100 ${aktif ? 'bg-blue-50 font-semibold text-blue-900' : ''}`}>
                      <td className="px-4 py-2.5">{s.metin}</td>
                      <td className="px-4 py-2.5">%{s.iade}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="max-w-xs">
          <Alan etiket="İptal bildirildiğinde girişe kalan gün" deger={kalanGun} degistir={setKalanGun} sonEk="gün" ondalik={false} />
        </div>
        {!gunGecerli && <Uyari>Kalan gün sayısı 0 veya pozitif bir tam sayı olmalı.</Uyari>}

        {temelGecerli && Number.isFinite(iade) && (
          <div className="grid gap-4 sm:grid-cols-2">
            <SonucKarti baslik="Misafire iade" deger={tl(iade)} aciklama={`Kaporanın %${iadeYuzde}'i`} vurgu />
            <SonucKarti baslik="İşletmede kalan" deger={tl(kapora - iade)} aciklama="Kapora − iade" />
          </div>
        )}
      </div>
    </HesapKutusu>
  )
}
