/** Gizlilik / kullanım şartları gibi metin sayfalarında başlıklı paragraf. */
export default function Bolum({ baslik, children }: { baslik: string; children: React.ReactNode }) {
  return (
    <div>
      <h2 className="font-bold text-gray-900 mb-2">{baslik}</h2>
      <p>{children}</p>
    </div>
  )
}
