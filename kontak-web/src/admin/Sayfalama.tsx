import type React from 'react'
import { SAYFA_BOYUTU } from './sayfalamaHook'

// Çok sayfa varsa hepsini değil ilk, son ve bulunulan sayfanın çevresini gösterir: 1 … 4 5 6 … 12
function numaralar(sayfa: number, sayfaSayisi: number): (number | '…')[] {
  if (sayfaSayisi <= 7) return Array.from({ length: sayfaSayisi }, (_, i) => i + 1)
  const sonuc: (number | '…')[] = [1]
  const bas = Math.max(2, Math.min(sayfa - 1, sayfaSayisi - 4))
  const son = Math.min(sayfaSayisi - 1, Math.max(sayfa + 1, 5))
  if (bas > 2) sonuc.push('…')
  for (let i = bas; i <= son; i++) sonuc.push(i)
  if (son < sayfaSayisi - 1) sonuc.push('…')
  sonuc.push(sayfaSayisi)
  return sonuc
}

interface Props { sayfa: number; sayfaSayisi: number; toplam: number; bas: number; git: (s: number) => void }

export default function Sayfalama({ sayfa, sayfaSayisi, toplam, bas, git }: Props) {
  // Sayfa değişince listenin başına kaydırılır (kapsayıcıda data-sayfali olmalı)
  function sec(e: React.MouseEvent<HTMLElement>, s: number) {
    git(s)
    e.currentTarget.closest('[data-sayfali]')?.scrollIntoView({ block: 'start' })
  }
  if (sayfaSayisi <= 1) return null
  const dugme = 'min-w-9 h-9 px-2 rounded-lg text-sm font-semibold flex items-center justify-center'
  const pasif = `${dugme} bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-40 disabled:hover:bg-white dark:disabled:hover:bg-gray-800`
  return (
    <div className="flex flex-col items-center gap-2 pt-2">
      <div className="flex flex-wrap items-center justify-center gap-1">
        <button onClick={e => sec(e, sayfa - 1)} disabled={sayfa === 1} className={pasif} aria-label="Önceki sayfa">‹</button>
        {numaralar(sayfa, sayfaSayisi).map((n, i) => n === '…'
          ? <span key={`b${i}`} className="px-1 text-gray-400 dark:text-gray-500">…</span>
          : <button key={n} onClick={e => sec(e, n)} aria-current={n === sayfa ? 'page' : undefined}
              className={n === sayfa ? `${dugme} bg-blue-600 text-white` : pasif}>{n}</button>)}
        <button onClick={e => sec(e, sayfa + 1)} disabled={sayfa === sayfaSayisi} className={pasif} aria-label="Sonraki sayfa">›</button>
      </div>
      <p className="text-xs text-gray-500 dark:text-gray-400">{toplam} kayıttan {bas + 1}–{Math.min(bas + SAYFA_BOYUTU, toplam)} arası</p>
    </div>
  )
}
