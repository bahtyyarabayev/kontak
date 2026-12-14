export interface Oda {
  id: string
  isim: string
  tur: string
  kisiSayisi: number
  yatakSayisi: number
  userId: string
  order?: number
  airbnbUrl?: string
  // false = süresiz kapalı (pasif). Kapalı dönem başlangıç ve bitiş günü dahil; 0/yok = dönem yok.
  aktif?: boolean
  kapaliBaslangicMs?: number
  kapaliBitisMs?: number
  kapaliNeden?: string
  // Airbnb takviminden senkronlanan dolu dönemler (yerel gece yarısı; çıkış günü hariç)
  airbnbDolular?: AirbnbDolu[]
  airbnbSonSenkronMs?: number
}

export interface AirbnbDolu {
  uid: string
  baslangicMs: number
  bitisMs: number
}

export interface Rezervasyon {
  id: string
  odaId: string
  girisTarihiMs: number
  cikisTarihiMs: number
  yetiskinSayisi: number
  cocukSayisi: number
  durum: string
  musteriAdi: string
  musteriSoyadi: string
  telefonNo: string
  email: string
  tcKimlikNo: string
  toplamUcret: number
  kaporaTutari: number
  gunlukUcret: number
  aracPlakasi?: string
  notlar?: string
  userId: string
  onKayitSuresiMs?: number
}

export interface Kayit {
  id: string
  rezervasyonId: string
  musteriAdSoyad: string
  odaIsim: string
  girisTarihiMs: number
  cikisTarihiMs: number
  telefonNo: string
  email: string
  olusturmaZamaniMs: number
  userId: string
  beraberindekiler: { ad: string; tc: string }[]
  signatureBase64: string
}

export type MenuSection =
  | 'takvim'
  | 'odalar'
  | 'rezervasyonlar'
  | 'kayitlar'
  | 'musteriler'
  | 'mali_rapor'
  | 'airbnb'
  | 'premium'
  | 'ayarlar'
