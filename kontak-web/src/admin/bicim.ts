export const para = (v: number) => v.toLocaleString('tr-TR', { maximumFractionDigits: 0 }) + ' ₺'
export const tarih = (ms: number) => (ms > 0 ? new Date(ms).toLocaleDateString('tr-TR') : '—')
