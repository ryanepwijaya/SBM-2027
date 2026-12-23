// Membuat halaman teks statis untuk mesin pencari (SEO) dari data yang sama dengan aplikasi.
// Aplikasi memakai alamat #/..., yang dianggap Google sebagai satu halaman; halaman di sini punya alamat asli:
//   /sbm-2027/                 daftar semua satuan biaya TA 2027
//   /sbm-2027/<slug>/          satu satuan biaya (tabel lengkap + ketentuan) TA 2027
//   /sbm-2026/... sama untuk TA 2026
//   /sbm/                      daftar semua tahun; dibuat dari YEARS, jadi tahun baru ikut muncul sendiri
// plus sitemap.xml dan robots.txt. Jalankan ulang setiap kali data/sbm*.json atau js/catalog.js berubah:
//   node scripts/build_seo.mjs
import fs from 'fs';
import path from 'path';
import { ENTRIES, SIFAT } from '../js/catalog.js';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const SITE = 'https://cek-sbm.vercel.app';
const TODAY = new Date().toISOString().slice(0, 10);
const YEARS = {
  2027: { file: 'data/sbm.json', src: 'KMK 296/2026', norm: 'PMK 54/2026', sources: 'PMK 54/2026 dan KMK 296/2026', docs: [['PMK 54/2026', 'docs/pmk-54-2026.pdf'], ['KMK 296/2026', 'docs/kmk-296-2026.pdf']] },
  2026: { file: 'data/sbm-2026.json', src: 'PMK 32/2025', norm: 'PMK 32/2025', sources: 'PMK 32/2025', docs: [['PMK 32/2025', 'docs/pmk-32-2025.pdf']] },
};
const TAHUN = Object.keys(YEARS).map(Number).sort((a, b) => b - a);
const KEL_ORDER = ['C', 'A', 'B', 'D', 'P', 'E'];

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const slug = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/&/g, ' dan ').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const appUrl = (y, butir, t) => `${SITE}/${y === 2027 ? '' : `?tahun=${y}`}#/b/${butir}${t ? `?t=${t}` : ''}`;
const lampName = (b) => (b.lamp === 1 ? 'Lampiran I' : 'Lampiran II');
const write = (rel, html) => { const f = path.join(ROOT, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, html); };

// Slug unik per entri, dipakai untuk kedua tahun
const SLUG = {};
const used = new Set();
for (const e of ENTRIES) { let s = slug(e.name); if (used.has(s)) s = `${s}-${e.key}`; used.add(s); SLUG[e.key] = s; }

const DATA = Object.fromEntries(Object.entries(YEARS).map(([y, c]) => [y, JSON.parse(fs.readFileSync(path.join(ROOT, c.file), 'utf8'))]));

function page({ y, title, desc, canon, crumbs, body, alt }) {
  const ld = [
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.t, item: c.h })) },
  ];
  return `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${canon}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="Cek SBM">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${canon}">
<meta property="og:image" content="${SITE}/icons/og-image.png">
<meta property="og:locale" content="id_ID">
<meta name="theme-color" content="#222D63">
<link rel="icon" type="image/png" href="/icons/favicon-64.png">
<link rel="stylesheet" href="/css/seo.css">
<script type="application/ld+json">${JSON.stringify(ld.length === 1 ? ld[0] : ld)}</script>
<script defer src="/_vercel/insights/script.js"></script>
</head>
<body>
<header class="top"><div class="wrap">
  <a class="brand" href="/"><img src="/icons/icon-192.png" alt="" width="32" height="32"><span>Cek <b>SBM</b></span></a>
  <nav>${TAHUN.slice(0, 2).map((t) => `<a href="/sbm-${t}/"${y === t ? ' aria-current="page"' : ''}>SBM ${t}</a>`).join('')}<a class="go" href="/">Buka aplikasi</a></nav>
</div></header>
<main class="wrap">
<nav class="crumb" aria-label="Lokasi">${crumbs.map((c, i) => (i < crumbs.length - 1 ? `<a href="${c.h.replace(SITE, '')}">${esc(c.t)}</a><span>›</span>` : `<span aria-current="page">${esc(c.t)}</span>`)).join('')}</nav>
${body}
${alt ? `<p class="alt">Lihat juga versi <a href="${alt.h}">${esc(alt.t)}</a>.</p>` : ''}
</main>
<footer class="foot"><div class="wrap">
  <p>Cek SBM adalah alat bantu baca, bukan dokumen resmi dan bukan aplikasi resmi instansi mana pun. Angka diambil dari ${y ? YEARS[y].sources : 'PMK dan KMK tiap tahun anggaran'}; selalu cek ulang ke peraturan aslinya.</p>
  <p><a href="/">Buka aplikasi Cek SBM</a> · <a href="/sbm/">SBM semua tahun</a> · <a href="/#/lainnya/masukan">Beri masukan</a></p>
  <p>© ${new Date().getFullYear()} Dibuat oleh <a href="https://www.threads.com/@ryanepwijaya" rel="noopener">@ryanepwijaya</a></p>
</div></footer>
</body>
</html>
`;
}

function tableHtml(t) {
  const cols = t.cols || [];
  const rows = t.rows.map((r) => {
    if (r.g) return `<tr class="g"><th colspan="${cols.length}" scope="colgroup">${r.c && /\d/.test(r.c) ? `<span class="c">${esc(r.c)}</span> ` : ''}${esc(r.g)}</th></tr>`;
    return `<tr>${r.v.map((v, i) => (i === 1 ? `<th scope="row">${esc(v)}</th>` : `<td${r.n && r.n[i] != null ? ' class="n"' : ''}>${esc(v)}</td>`)).join('')}</tr>`;
  }).join('\n');
  return `<div class="tw"><table>
<thead><tr>${cols.map((c) => `<th scope="col">${esc(c)}</th>`).join('')}</tr></thead>
<tbody>
${rows}
</tbody></table></div>`;
}

function penHtml(pen) {
  let out = '', inList = false;
  for (const p of pen) {
    if (p.t === 'li') { if (!inList) { out += '<ul>'; inList = true; } out += `<li${p.lvl ? ` class="l${p.lvl}"` : ''}>${p.m ? `<span class="c">${esc(p.m)}</span> ` : ''}${esc(p.x)}</li>`; continue; }
    if (inList) { out += '</ul>'; inList = false; }
    if (p.t === 'h') out += `<h3>${p.m ? `<span class="c">${esc(p.m)}</span> ` : ''}${esc(p.x)}</h3>`;
    else out += `<p>${p.m ? `<span class="c">${esc(p.m)}</span> ` : ''}${esc(p.x)}</p>`;
  }
  if (inList) out += '</ul>';
  return out;
}

const urls = [{ loc: `${SITE}/`, pri: '1.0' }];
let count = 0;
for (const [ys, d] of Object.entries(DATA)) {
  const y = Number(ys), C = YEARS[y], other = y === 2027 ? 2026 : 2027;
  const butir = Object.fromEntries(d.butir.map((b) => [b.id, b]));
  const hub = `${SITE}/sbm-${y}/`;
  const items = ENTRIES.map((e) => ({ e, b: butir[e.butir] })).filter((x) => x.b && x.b.tables[x.e.table]);

  // Halaman per satuan biaya
  for (const { e, b } of items) {
    const t = b.tables[e.table];
    const url = `${SITE}/sbm-${y}/${SLUG[e.key]}/`;
    const ref = `${C.src} ${lampName(b)} angka ${b.no}`;
    const syn = (e.syn || []).filter((s) => s.length > 2).slice(0, 6);
    const nRows = t.rows.filter((r) => r.v).length;
    const title = `${e.name} · SBM ${y} | Cek SBM`;
    const desc = `Besaran ${e.name} dalam Standar Biaya Masukan (SBM) Tahun Anggaran ${y}, sesuai ${ref}. ${e.desc ? e.desc + '. ' : ''}Tabel lengkap ${nRows} baris.`;
    const body = `<article>
<p class="kick">Standar Biaya Masukan · TA ${y}</p>
<h1>${esc(e.name)} <span>SBM ${y}</span></h1>
<p class="lead">Besaran ${esc(e.name.toLowerCase())} dalam Standar Biaya Masukan Tahun Anggaran ${y}${e.desc ? `: ${esc(e.desc.charAt(0).toLowerCase() + e.desc.slice(1))}` : ''}.</p>
<dl class="meta">
  <div><dt>Rujukan</dt><dd>${esc(ref)}${y === 2027 ? ` (rincian ${esc(C.norm)})` : ''}</dd></div>
  <div><dt>Butir</dt><dd>${esc(b.title)}</dd></div>
  <div><dt>Sifat</dt><dd>${esc(SIFAT[b.sifat]?.label || b.sifat)}</dd></div>
</dl>
<p class="cta"><a class="btn" href="${appUrl(y, e.butir, e.table)}">Buka di aplikasi Cek SBM</a><a class="btn ghost" href="/${C.docs[C.docs.length - 1][1]}#page=${b.pages?.[0] || 1}">PDF ${esc(C.docs[C.docs.length - 1][0])}</a></p>
${b.def ? `<h2>Pengertian</h2><p>${esc(b.def)}</p>` : ''}
<h2>Tabel besaran TA ${y}</h2>
${t.cur && t.cur !== 'IDR' ? `<p class="note">Mata uang: ${esc(t.cur)}.</p>` : ''}
${tableHtml(t)}
${b.pen?.length ? `<h2>Ketentuan</h2><div class="pen">${penHtml(b.pen)}</div>` : ''}
${syn.length ? `<p class="syn">Dicari juga sebagai: ${syn.map((s) => esc(s)).join(', ')}.</p>` : ''}
</article>`;
    write(`sbm-${y}/${SLUG[e.key]}/index.html`, page({
      y, title, desc, canon: url, body,
      crumbs: [{ t: 'Cek SBM', h: `${SITE}/` }, { t: `SBM ${y}`, h: hub }, { t: e.name, h: url }],
      alt: { h: `/sbm-${other}/${SLUG[e.key]}/`, t: `SBM ${other}` },
    }));
    urls.push({ loc: url, pri: y === 2027 ? '0.8' : '0.6' });
    count++;
  }

  // Halaman daftar per tahun
  const byKel = {};
  for (const x of items) (byKel[x.b.kel] ||= []).push(x);
  const m = d.meta;
  const body = `<article>
<p class="kick">Standar Biaya Masukan</p>
<h1>SBM ${y} <span>Tahun Anggaran ${y}</span></h1>
<p class="lead">Daftar lengkap satuan biaya dalam Standar Biaya Masukan Tahun Anggaran ${y}, sesuai ${esc(C.sources)}: uang harian, penginapan (hotel), tiket pesawat, taksi, paket rapat, honorarium, konsumsi, dan lainnya. Pilih satuan biaya untuk melihat tabel lengkapnya.</p>
<dl class="meta">
  <div><dt>Dasar hukum</dt><dd>${esc(m.pmk.nomor)} tentang ${esc(m.pmk.tentang)}${m.kmk ? `; ${esc(m.kmk.nomor)} tentang ${esc(m.kmk.tentang)}` : ''}</dd></div>
  <div><dt>Ditetapkan</dt><dd>${esc(m.kmk ? m.kmk.ditetapkan : m.pmk.ditetapkan)}</dd></div>
  <div><dt>Berlaku</dt><dd>${esc(m.kmk ? m.kmk.berlaku : m.pmk.berlaku)}</dd></div>
</dl>
<p class="cta"><a class="btn" href="${SITE}/${y === 2027 ? '' : `?tahun=${y}`}">Buka SBM ${y} di aplikasi</a>${C.docs.map(([n, f]) => `<a class="btn ghost" href="/${f}">PDF ${esc(n)}</a>`).join('')}</p>
${KEL_ORDER.filter((k) => byKel[k]).map((k) => `<h2>${esc(d.kelompok[k])}</h2>
<ul class="list">${byKel[k].map(({ e }) => `<li><a href="/sbm-${y}/${SLUG[e.key]}/">${esc(e.name)}</a>${e.desc ? `<small>${esc(e.desc)}</small>` : ''}</li>`).join('')}</ul>`).join('\n')}
</article>`;
  write(`sbm-${y}/index.html`, page({
    y, title: `SBM ${y}: Standar Biaya Masukan TA ${y} Lengkap | Cek SBM`,
    desc: `Standar Biaya Masukan (SBM) ${y} sesuai ${C.sources}: uang harian, penginapan hotel, tiket pesawat, taksi, paket rapat, honorarium, dan semua satuan biaya lain dalam satu daftar.`,
    canon: hub, body,
    crumbs: [{ t: 'Cek SBM', h: `${SITE}/` }, { t: `SBM ${y}`, h: hub }],
    alt: { h: `/sbm-${other}/`, t: `SBM ${other}` },
  }));
  urls.push({ loc: hub, pri: '0.9' });
}

// Halaman daftar semua tahun
{
  const hub = `${SITE}/sbm/`;
  write('sbm/index.html', page({
    y: null, title: 'SBM Semua Tahun Anggaran: Versi Teks | Cek SBM',
    desc: `Daftar Standar Biaya Masukan (SBM) per tahun anggaran dalam bentuk teks: ${TAHUN.map((t) => `SBM ${t}`).join(', ')}. Lengkap dengan dasar hukum dan PDF.`,
    canon: hub, crumbs: [{ t: 'Cek SBM', h: `${SITE}/` }, { t: 'Semua tahun', h: hub }],
    body: `<article>
<p class="kick">Standar Biaya Masukan</p>
<h1>SBM semua tahun</h1>
<p class="lead">Pilih tahun anggarannya. Isinya sama dengan aplikasi, dalam bentuk halaman teks biasa.</p>
<ul class="list">${TAHUN.map((t) => `<li><a href="/sbm-${t}/">SBM ${t}</a><small>Tahun Anggaran ${t}, sesuai ${esc(YEARS[t].sources)}</small></li>`).join('')}</ul>
</article>`,
  }));
  urls.push({ loc: hub, pri: '0.7' });
}

write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${u.loc}</loc><lastmod>${TODAY}</lastmod><priority>${u.pri}</priority></url>`).join('\n')}
</urlset>
`);
write('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
console.log(`halaman satuan biaya: ${count}, daftar: ${TAHUN.length + 1}, sitemap: ${urls.length} URL`);
