import type { Blok } from '../rehber/yazilar'

// Rehber yazıları ve araç sayfalarındaki açıklama metinleri bu bileşenle çizilir
export default function BlokGoster({ blok }: { blok: Blok }) {
  switch (blok.tur) {
    case 'h2':
      return <h2 className="text-xl sm:text-2xl font-black text-gray-900 pt-4">{blok.metin}</h2>
    case 'p':
      return <p>{blok.metin}</p>
    case 'liste':
      return (
        <ul className="list-disc pl-6 space-y-2">
          {blok.maddeler.map(m => <li key={m}>{m}</li>)}
        </ul>
      )
    case 'not':
      return <p className="bg-blue-50 border-l-4 border-blue-400 rounded-r-xl px-5 py-4 text-gray-700">{blok.metin}</p>
    case 'tablo':
      return (
        <div className="overflow-x-auto rounded-xl border border-gray-200">
          <table className="w-full text-sm sm:text-base">
            <thead className="bg-gray-50 text-gray-900">
              <tr>{blok.basliklar.map(b => <th key={b} className="text-left font-bold px-4 py-3">{b}</th>)}</tr>
            </thead>
            <tbody>
              {blok.satirlar.map((s, i) => (
                <tr key={i} className="border-t border-gray-100">
                  {s.map((h, j) => <td key={j} className="px-4 py-3 align-top">{h}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )
  }
}
