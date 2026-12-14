// "12.500,50" ve "12500.5" gibi Türkçe/İngilizce yazımları sayıya çevirir; boş veya geçersizse NaN
export function sayiOku(metin: string): number {
  const t = metin.trim().replace(/\s/g, '')
  if (!t) return NaN
  // Virgül varsa ondalıktır, noktalar binliktir (Türkçe). Virgül yoksa "12.500" gibi üçlü gruplar
  // binlik sayılır; "12.5" ondalık kabul edilir.
  const normal = t.includes(',')
    ? t.replace(/\./g, '').replace(',', '.')
    : /^-?\d{1,3}(\.\d{3})+$/.test(t) ? t.replace(/\./g, '') : t
  return /^-?\d*\.?\d+$/.test(normal) ? Number(normal) : NaN
}

const tlBicim = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 0 })
const ondalikBicim = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 1, minimumFractionDigits: 1 })

export const tl = (n: number) => `${tlBicim.format(Math.round(n))} TL`
export const yuzde = (n: number) => `%${ondalikBicim.format(n)}`
export const sayi = (n: number) => tlBicim.format(n)

