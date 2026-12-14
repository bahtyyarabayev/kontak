import { useState } from 'react'
import { Alan, HesapKutusu, SonucKarti, Uyari } from './ortak'
import { sayiOku, tl } from './bicim'
import { oranlarGecerli, useVergiAyari, vergiAyristir } from './vergi'
import { VergiSecimi, VergiTablosu } from './VergiAlani'

export default function VergiHesaplayici() {
  const [tutar, setTutar] = useState('3.366')
  const [gece, setGece] = useState('1')
  const [vergi, setVergi] = useVergiAyari('dahil')

  const t = sayiOku(tutar), g = sayiOku(gece)
  const tutarGecerli = Number.isFinite(t) && t > 0
  const geceGecerli = Number.isFinite(g) && g >= 1 && Number.isInteger(g)
  const dokum = tutarGecerli ? vergiAyristir(t, vergi) : null

  return (
    <HesapKutusu>
      <div className="grid gap-4 sm:grid-cols-2">
        <Alan etiket="Tutar" deger={tutar} degistir={setTutar} sonEk="TL"
          ipucu={vergi.mod === 'dahil' ? 'Misafirin ödediği, vergiler dahil tutar' : 'Vergiler hariç konaklama bedeli'} />
        <Alan etiket="Gece sayısı" deger={gece} degistir={setGece} sonEk="gece" ondalik={false} ipucu="Gecelik tutarları görmek için" />
      </div>

      <VergiSecimi ayar={vergi} degistir={setVergi} modlar={['dahil', 'haric']} />

      {!tutarGecerli && <Uyari>Tutar sıfırdan büyük olmalı.</Uyari>}
      {!geceGecerli && <Uyari>Gece sayısı 1 veya daha büyük bir tam sayı olmalı.</Uyari>}

      {dokum && oranlarGecerli(vergi) && (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <SonucKarti baslik="Vergiler hariç" deger={tl(dokum.net)} aciklama={geceGecerli && g > 1 ? `Gecelik ${tl(dokum.net / g)}` : 'İşletmenin net konaklama bedeli'} />
            <SonucKarti baslik="Toplam vergi" deger={tl(dokum.kv + dokum.kdv)} aciklama={`Konaklama vergisi ${tl(dokum.kv)} + KDV ${tl(dokum.kdv)}`} />
            <SonucKarti baslik="Vergiler dahil" deger={tl(dokum.toplam)} aciklama={geceGecerli && g > 1 ? `Gecelik ${tl(dokum.toplam / g)}` : 'Misafirin ödeyeceği'} vurgu />
          </div>
          <VergiTablosu dokum={dokum} />
        </>
      )}
    </HesapKutusu>
  )
}
