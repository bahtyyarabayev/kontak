const VARSAYILAN_BASLIK = 'Pansiyon ve Otel Rezervasyon Programı – Ücretsiz | KonTak'

// Rehber sayfalarında sekme başlığı ve arama motoru açıklaması; sayfadan çıkınca varsayılana döner
export function sayfaBilgisiAyarla(baslik: string, aciklama: string) {
  document.title = baslik
  const meta = document.querySelector<HTMLMetaElement>('meta[name="description"]') ?? document.createElement('meta')
  if (!meta.isConnected) {
    meta.name = 'description'
    document.head.appendChild(meta)
  }
  const oncekiAciklama = meta.content
  meta.content = aciklama
  return () => {
    document.title = VARSAYILAN_BASLIK
    meta.content = oncekiAciklama
  }
}
