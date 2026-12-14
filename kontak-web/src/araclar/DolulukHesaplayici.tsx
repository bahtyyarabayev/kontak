import { useState } from 'react'
import { Alan, HesapKutusu, SonucKarti, Uyari } from './ortak'
import { sayiOku, sayi, tl, yuzde } from './bicim'
import { useVergiAyari, vergiAyristir } from './vergi'
import { VergiSecimi, VergiTablosu } from './VergiAlani'

export default function DolulukHesaplayici() {
  const [oda, setOda] = useState('8')
  const [gun, setGun] = useState('31')
  const [satilan, setSatilan] = useState('198')
  const [gelir, setGelir] = useState('594.000')
  const [vergi, setVergi] = useVergiAyari()

  const o = sayiOku(oda), g = sayiOku(gun), s = sayiOku(satilan), gl = sayiOku(gelir)
  const kapasite = o * g
  const gecerli = [o, g, s, gl].every(n => Number.isFinite(n) && n >= 0) && kapasite > 0
  const asim = gecerli && s > kapasite

  // Vergi seçildiyse ADR ve RevPAR sektördeki yaygın uygulama gibi vergiler hariç gelirle hesaplanır
  const dokum = gecerli ? vergiAyristir(gl, vergi) : null
  const netGelir = dokum ? dokum.net : gl
  const ek = dokum ? ' (vergiler hariç)' : ''

  const doluluk = gecerli ? (s / kapasite) * 100 : NaN
  const adr = gecerli && s > 0 ? netGelir / s : NaN
  const revpar = gecerli ? netGelir / kapasite : NaN

  return (
    <HesapKutusu>
      <div className="grid gap-4 sm:grid-cols-2">
        <Alan etiket="Oda sayısı" deger={oda} degistir={setOda} ondalik={false} ipucu="Satışa açık oda sayısı" />
        <Alan etiket="Dönemdeki gün sayısı" deger={gun} degistir={setGun} sonEk="gün" ondalik={false} ipucu="Örn. temmuz için 31, bir hafta için 7" />
        <Alan etiket="Satılan oda-gece" deger={satilan} degistir={setSatilan} sonEk="gece" ondalik={false} ipucu="Tüm rezervasyonların gece sayıları toplamı" />
        <Alan etiket="Konaklama geliri" deger={gelir} degistir={setGelir} sonEk="TL" ipucu="Yalnızca oda geliri, ekstralar hariç" />
      </div>

      <VergiSecimi ayar={vergi} degistir={setVergi} />

      {!gecerli && <Uyari>Lütfen tüm alanlara sıfır veya pozitif bir sayı girin; oda ve gün sayısı sıfırdan büyük olmalı.</Uyari>}
      {asim && <Uyari>Satılan oda-gece ({sayi(s)}), kullanılabilir kapasiteden ({sayi(kapasite)}) fazla. Rakamları kontrol edin.</Uyari>}

      {gecerli && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <SonucKarti baslik="Kullanılabilir oda-gece" deger={sayi(kapasite)} aciklama={`${sayi(o)} oda × ${sayi(g)} gün`} />
          <SonucKarti baslik="Doluluk oranı" deger={yuzde(doluluk)} aciklama="Satılan ÷ kullanılabilir" />
          <SonucKarti baslik="ADR" deger={Number.isFinite(adr) ? tl(adr) : '—'} aciklama={`Ortalama gecelik fiyat${ek}`} />
          <SonucKarti baslik="RevPAR" deger={tl(revpar)} aciklama={`Oda başı gecelik gelir${ek}`} vurgu />
        </div>
      )}

      {dokum && <VergiTablosu dokum={dokum} baslik="Gelirin vergi dökümü" />}
    </HesapKutusu>
  )
}
