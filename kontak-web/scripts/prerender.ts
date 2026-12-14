// Build sonrası çalışır: ana sayfayı ve rehber sayfalarını statik HTML olarak dist/ altına yazar,
// sabit sayfalara özel <head> üretir, 404.html, sitemap.xml ve robots.txt yazar. Google/AdSense
// tarayıcısı içeriği JS çalıştırmadan görür; tarayıcıda React yüklenince sayfa her zamanki gibi
// uygulama tarafından çizilir. Firebase Hosting, var olan dosyayı yönlendirmelerden önce sunar.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'
import { YAZILAR, tarihYaz, type Blok } from '../src/rehber/yazilar.ts'
import { ARACLAR, ARACLAR_BASLIK, ARACLAR_ACIKLAMA } from '../src/araclar/icerik.ts'
import { HAKKIMIZDA_BASLIK, HAKKIMIZDA_ACIKLAMA, HAKKIMIZDA_GIRIS, HAKKIMIZDA_BLOKLAR, HAKKIMIZDA_TARIH } from '../src/sayfalar/hakkimizda.ts'

const SITE = 'https://kontak-rezervasyon.web.app'
const DIST = new URL('../dist/', import.meta.url)
const sablon = readFileSync(new URL('index.html', DIST), 'utf8')

function kacis(s: string) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

function blokHtml(b: Blok) {
  switch (b.tur) {
    case 'h2': return `<h2>${kacis(b.metin)}</h2>`
    case 'p': return `<p>${kacis(b.metin)}</p>`
    case 'not': return `<p><em>${kacis(b.metin)}</em></p>`
    case 'liste': return `<ul>${b.maddeler.map(m => `<li>${kacis(m)}</li>`).join('')}</ul>`
    case 'tablo': return `<table><thead><tr>${b.basliklar.map(h => `<th>${kacis(h)}</th>`).join('')}</tr></thead><tbody>${
      b.satirlar.map(s => `<tr>${s.map(h => `<td>${kacis(h)}</td>`).join('')}</tr>`).join('')}</tbody></table>`
  }
}

if (!/<!--seo-->[\s\S]*?<!--\/seo-->/.test(sablon)) throw new Error('index.html içinde <!--seo--> ... <!--/seo--> bloğu bulunamadı')

// index.html'deki <!--seo--> bloğu (başlık, açıklama, canonical, og) sayfaya özel değerlerle değiştirilir
function sayfa(yol: string, baslik: string, aciklama: string, govde: string, ogTur = 'website') {
  const url = `${SITE}${yol}`
  const html = sablon
    .replace(/<!--seo-->[\s\S]*?<!--\/seo-->/, `<title>${kacis(baslik)}</title>
    <meta name="description" content="${kacis(aciklama)}" />
    <link rel="canonical" href="${url}" />
    <meta property="og:type" content="${ogTur}" />
    <meta property="og:url" content="${url}" />
    <meta property="og:title" content="${kacis(baslik)}" />
    <meta property="og:description" content="${kacis(aciklama)}" />`)
    .replace('<div id="root"></div>', govde ? `<div id="root"><main style="max-width:48rem;margin:0 auto;padding:6rem 1rem;font-family:Inter,sans-serif;line-height:1.7">${govde}</main></div>` : '<div id="root"></div>')
  const klasor = new URL(`.${yol}/`, DIST)
  mkdirSync(klasor, { recursive: true })
  writeFileSync(new URL('index.html', klasor), html)
}

sayfa('/rehber', 'Rehber – Konaklama İşletmeleri İçin Yazılar | KonTak',
  'Pansiyon, apart ve butik oteller için rezervasyon takibi, fiyatlandırma, KVKK ve misafir iletişimi üzerine pratik rehberler.',
  `<h1>Rehber</h1><ul>${YAZILAR.map(y =>
    `<li><a href="/rehber/${y.slug}">${kacis(y.baslik)}</a><p>${kacis(y.ozet)}</p></li>`).join('')}</ul>`)

for (const y of YAZILAR) {
  sayfa(`/rehber/${y.slug}`, `${y.baslik} | KonTak Rehber`, y.ozet,
    `<p><a href="/rehber">Rehber</a> / ${kacis(y.kategori)}</p>
<h1>${kacis(y.baslik)}</h1>
<p>${tarihYaz(y.tarih)} · ${y.okumaDk} dk okuma · KonTak Ekibi</p>
${y.bloklar.map(blokHtml).join('\n')}`, 'article')
}

// Araç sayfaları: hesaplayıcıyı React çizer; statik HTML'de başlık, giriş ve açıklama metni bulunur
sayfa('/araclar', ARACLAR_BASLIK, ARACLAR_ACIKLAMA,
  `<h1>Ücretsiz Araçlar</h1><p>${kacis(ARACLAR_ACIKLAMA)}</p><ul>${ARACLAR.map(a =>
    `<li><a href="/araclar/${a.slug}">${kacis(a.kisaAd)}</a><p>${kacis(a.ozet)}</p></li>`).join('')}</ul>`)

for (const a of ARACLAR) {
  sayfa(`/araclar/${a.slug}`, `${a.baslik} | KonTak`, a.ozet,
    `<p><a href="/araclar">Ücretsiz Araçlar</a> / ${kacis(a.kisaAd)}</p>
<h1>${kacis(a.baslik)}</h1>
<p>${kacis(a.giris)}</p>
${a.bloklar.map(blokHtml).join('\n')}
<p>Son güncelleme: ${tarihYaz(a.tarih)} · KonTak Ekibi</p>`)
}

sayfa('/hakkimizda', HAKKIMIZDA_BASLIK, HAKKIMIZDA_ACIKLAMA,
  `<h1>Hakkımızda</h1>
<p>${kacis(HAKKIMIZDA_GIRIS)}</p>
${HAKKIMIZDA_BLOKLAR.map(blokHtml).join('\n')}
<p>Son güncelleme: ${tarihYaz(HAKKIMIZDA_TARIH)} · KonTak Ekibi</p>`)

// Sabit sayfalar: sadece <head> sayfaya özel (ana sayfanın canonical'ını almasınlar); gövdeyi React çizer
const SABIT_SAYFALAR: [string, string, string][] = [
  ['/iletisim', 'İletişim | KonTak', 'KonTak rezervasyon programı hakkında soru, öneri ve destek talepleriniz için bize ulaşın: destek.kontak@gmail.com'],
  ['/gizlilik', 'Gizlilik Politikası ve KVKK Aydınlatma Metni | KonTak', 'KonTak rezervasyon programının kişisel verileri nasıl işlediği, sakladığı ve koruduğu hakkında gizlilik politikası ve KVKK aydınlatma metni.'],
  ['/kullanim-sartlari', 'Kullanım Şartları | KonTak', 'KonTak rezervasyon programının kullanım şartları, hizmet kapsamı, ücretlendirme ve sorumluluklar.'],
  ['/hesap-silme', 'Hesap Silme | KonTak', 'KonTak hesabınızı ve verilerinizi nasıl sileceğinizi adım adım öğrenin.'],
]
for (const [yol, baslik, aciklama] of SABIT_SAYFALAR) sayfa(yol, baslik, aciklama, '')

const yollar = ['/', '/araclar', ...ARACLAR.map(a => `/araclar/${a.slug}`), '/rehber', ...YAZILAR.map(y => `/rehber/${y.slug}`), '/hakkimizda', '/iletisim', '/gizlilik', '/kullanim-sartlari']
writeFileSync(new URL('sitemap.xml', DIST), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${yollar.map(y => `  <url><loc>${SITE}${y}</loc></url>`).join('\n')}
</urlset>
`)

writeFileSync(new URL('robots.txt', DIST), `User-agent: *
Disallow: /panel
Disallow: /admin
Allow: /

Sitemap: ${SITE}/sitemap.xml
`)

// 404.html: Firebase, eşleşmeyen adreslerde bunu 404 durum koduyla sunar; React "Sayfa bulunamadı" çizer
writeFileSync(new URL('404.html', DIST), sablon
  .replace(/<!--seo-->[\s\S]*?<!--\/seo-->/, `<title>Sayfa bulunamadı | KonTak</title>
    <meta name="robots" content="noindex" />`))

// uygulama.html: boş kabuk; firebase.json /giris, /kayit, /panel/**, /admin/** adreslerini buna yönlendirir
// (index.html ana sayfa içeriğiyle dolu olduğundan panel açılırken bir an ana sayfa görünmesin)
writeFileSync(new URL('uygulama.html', DIST), sablon
  .replace(/<!--seo-->[\s\S]*?<!--\/seo-->/, `<title>KonTak</title>
    <meta name="robots" content="noindex" />`))

// Ana sayfa: LandingPage Vite'ın SSR modu ile HTML'e çizilir ve dist/index.html'in kökü doldurulur.
// Fiyatlar config/pricing dokümanı yoksa varsayılandır; doküman oluşturulursa uyarı verilir.
const fiyatYaniti = await fetch('https://firestore.googleapis.com/v1/projects/kontak-rezervasyon/databases/(default)/documents/config/pricing').catch(() => null)
if (fiyatYaniti?.ok) {
  console.warn('UYARI: config/pricing dokümanı var; statik ana sayfa varsayılan fiyatları gösterir, sayfa yüklenince güncel fiyat gelir.')
}
const vite = await createServer({
  root: fileURLToPath(new URL('..', import.meta.url)),
  logLevel: 'error',
  appType: 'custom',
  server: { middlewareMode: true, hmr: false, ws: false },
})
try {
  const { anasayfaHtml } = await vite.ssrLoadModule('/src/ssr/anasayfa.tsx')
  const govde: string = anasayfaHtml()
  if (!govde.includes('<h1')) throw new Error('ana sayfa çizimi başarısız: <h1> yok')
  writeFileSync(new URL('index.html', DIST), sablon.replace('<div id="root"></div>', `<div id="root">${govde}</div>`))
} finally {
  await vite.close()
}

console.log(`prerender: ana sayfa, ${ARACLAR.length + 1} araç sayfası, ${YAZILAR.length + 1} rehber sayfası, ${SABIT_SAYFALAR.length} sabit sayfa, 404.html, sitemap.xml, robots.txt yazıldı`)
// Firebase/Firestore bağlantıları süreci açık tutabilir
process.exit(0)
