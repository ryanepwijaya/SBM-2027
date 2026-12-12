// Cari Pasal PMK Perjalanan Dinas: teks PMK 113/PMK.05/2012 sebagaimana diubah PMK 119 Tahun 2023.
// Teks dari data/pmk-perjadin.json (scripts/build_pasal.py). Tidak ada tafsiran: hasil pencarian adalah bunyi pasal
// apa adanya, dengan tautan ke halaman PDF aslinya.
import { esc, norm, tip } from './store.js';
import { ic } from './icons.js';

let D = null, IDX = null, loading = null;
export function loadPasal() {
  if (D) return Promise.resolve(D);
  if (!loading) {
    loading = fetch('data/pmk-perjadin.json').then((r) => r.json()).then((d) => { D = d; IDX = buildIdx(d); return d; }).catch((e) => { loading = null; throw e; });
  }
  return loading;
}
export const pasalReady = () => !!D;

const ALIAS = { dpr: 'daftar pengeluaran riil', spd: 'surat perjalanan dinas', up: 'uang persediaan', ls: 'pembayaran langsung', kkp: 'kartu kredit pemerintah' };
const SUGGEST = ['uang harian', 'penginapan 30%', 'Tempat Sah', 'biaya riil', 'daftar pengeluaran riil', 'uang muka', 'dalam kota', 'perjalanan dinas pindah', 'biaya layanan', 'pembatalan'];

// Satuan pencarian: satu ayat (blok tingkat 0 beserta rinciannya); pasal tanpa ayat = satu satuan
function buildIdx(d) {
  const out = [];
  d.pasal.forEach((p, pi) => {
    const units = [];
    p.b.forEach((b, i) => { if (b[0] === 0 || !units.length) units.push({ from: i, to: i }); else units[units.length - 1].to = i; });
    for (const u of units) {
      const txt = p.b.slice(u.from, u.to + 1).map((b) => `${b[1]} ${b[2]}`).join(' ');
      out.push({ pi, from: u.from, to: u.to, n: norm(txt), lbl: p.b[u.from][1] });
    }
  });
  return out;
}
const labelOf = (p) => (p.no === 'II' ? 'Pasal II PMK 119/2023' : `Pasal ${p.no}`);
const ayatOf = (lbl) => (/^\(\d+[a-z]?\)$/.test(lbl) ? ` ayat ${lbl}` : '');

function tokens(q) {
  let s = norm(q);
  for (const [k, v] of Object.entries(ALIAS)) s = s.replace(new RegExp(`(^| )${k}( |$)`, 'g'), `$1${v}$2`);
  return s.split(' ').filter((t) => t.length > 1 || /\d/.test(t));
}

// Hasil: [{ p, pi, units: [{from,to,score}], score }]
export function searchPasal(q, max = 50) {
  if (!D) return [];
  const m = norm(q).match(/^pasal (\d+[a-z]?|ii)$/);
  if (m) { const pi = D.pasal.findIndex((p) => p.no.toLowerCase() === m[1]); return pi < 0 ? [] : [{ p: D.pasal[pi], pi, units: [], score: 99, whole: true }]; }
  const tk = tokens(q);
  if (!tk.length) return [];
  const phrase = tk.join(' ');
  const by = new Map();
  for (const u of IDX) {
    if (!tk.every((t) => u.n.includes(t))) continue;
    let sc = tk.reduce((s, t) => s + u.n.split(t).length - 1, 0) + (tk.length > 1 && u.n.includes(phrase) ? 6 : 0);
    const g = by.get(u.pi) || { p: D.pasal[u.pi], pi: u.pi, units: [], score: 0 };
    g.units.push({ ...u, score: sc }); g.score = Math.max(g.score, sc) + 0.2;
    by.set(u.pi, g);
  }
  return [...by.values()].sort((a, b) => b.score - a.score || a.pi - b.pi).slice(0, max);
}

const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function mark(text, tk) {
  let h = esc(text);
  if (!tk.length) return h;
  const re = new RegExp(`(${tk.map(reEsc).sort((a, b) => b.length - a.length).join('|')})`, 'gi');
  return h.replace(/(<[^>]+>)|([^<]+)/g, (all, tag, txt) => (tag ? tag : txt.replace(re, '<mark>$1</mark>')));
}
const blockHtml = (b, tk) => `<div class="ps-b l${b[0]}">${b[1] ? `<span class="ps-l">${esc(b[1])}</span>` : ''}<span class="ps-t">${mark(b[2], tk)}</span></div>`;

const pdfHref = (src, page) => `${D.src[src].doc}#page=${page}`;
function pasalHead(p) {
  const chg = p.ubah ? (p.asli ? `<span class="chip ps-chg">Diubah PMK 119/2023 ${tip(esc(p.ubah) + '. Yang ditampilkan adalah bunyi setelah perubahan.')}</span>` : `<span class="chip ps-chg">Ditambahkan PMK 119/2023 ${tip(esc(p.ubah))}</span>`) : '';
  const pdf = `<a class="btn sm ps-pdf" href="${pdfHref(p.src, p.page)}" target="_blank" rel="noopener" title="Buka PDF ${esc(D.src[p.src].s)} di halaman ini">${ic('file-text')} ${esc(D.src[p.src].s)} hal. ${p.page}</a>`;
  const old = p.asli ? `<a class="ps-old" href="${pdfHref(p.asli.src, p.asli.page)}" target="_blank" rel="noopener">bunyi awal: ${esc(D.src[p.asli.src].s)} hal. ${p.asli.page}</a>` : '';
  return `<div class="ps-h"><div class="ps-ht"><b>${labelOf(p)}</b><small>${esc(p.bab)}</small></div><div class="ps-hx">${chg}${pdf}${old}</div></div>`;
}

function cardHtml(g, tk) {
  const p = g.p;
  const all = g.whole || !g.units.length;
  const shown = new Set();
  if (!all) for (const u of g.units) for (let i = u.from; i <= u.to; i++) shown.add(i);
  const body = p.b.map((b, i) => (all || shown.has(i) ? blockHtml(b, tk) : '')).join('');
  const hidden = all ? 0 : p.b.length - shown.size;
  return `<article class="card ps-card" data-pi="${g.pi}">${pasalHead(p)}<div class="ps-body">${body}</div>${hidden ? `<button type="button" class="btn sm ps-more" data-more="${g.pi}">${ic('chevrons-up-down')} Tampilkan seluruh ${labelOf(p)}</button>` : ''}</article>`;
}

function browseHtml() {
  const groups = [];
  for (const [pi, p] of D.pasal.entries()) {
    let g = groups[groups.length - 1];
    if (!g || g.bab !== p.bab) { g = { bab: p.bab, items: [] }; groups.push(g); }
    g.items.push({ pi, p });
  }
  return `<div class="ps-browse"><div class="card card-pad ps-idx">${groups.map((g) => `<section class="ps-bab"><h2>${esc(g.bab)}</h2><div class="ps-chips">${g.items.map(({ p }) => `<a href="#/pasal?q=${encodeURIComponent('pasal ' + p.no.toLowerCase())}" class="ps-chip${p.ubah ? ' chg' : ''}">${p.no === 'II' ? 'Pasal II' : p.no}</a>`).join('')}</div></section>`).join('')}</div>
    <section class="card card-pad ps-bab"><h2>Lampiran PMK 113/2012</h2><div class="ps-lamp">${D.lamp.map((l) => `<a href="${pdfHref('p113', l.page)}" target="_blank" rel="noopener"><b>Lampiran ${l.no}</b><span>${esc(l.t)}</span>${ic('external-link')}</a>`).join('')}</div></section></div>`;
}

export function viewPasal(ui, params) {
  const q0 = String(params.q || '').slice(0, 120);
  const html = `<div class="page-head"><h1 class="title">Cari Pasal Perjalanan Dinas</h1><p class="subtitle">Cari ketentuan di PMK 113/PMK.05/2012 tentang Perjalanan Dinas Dalam Negeri sebagaimana diubah PMK 119 Tahun 2023. Pasal yang diubah ditampilkan dengan bunyi setelah perubahan. Teks disalin dari salinan PDF; yang berlaku tetap dokumen resminya, buka lewat tombol halaman PDF di tiap pasal.</p></div>
  <div class="search-box ps-search">${ic('search')}<input id="psQ" type="search" value="${esc(q0)}" placeholder="Kata kunci, mis. penginapan 30%, Tempat Sah, pasal 8" autocomplete="off" enterkeyhint="search" aria-label="Cari pasal"><button id="psClear" aria-label="Hapus">${ic('x')}</button></div>
  <div class="hint-list ps-sug">${SUGGEST.map((s) => `<button type="button" data-sug="${esc(s)}">${esc(s)}</button>`).join('')}</div>
  <div id="psOut" aria-live="polite"><div class="empty small">Memuat teks pasal…</div></div>`;
  const after = () => {
    const box = ui.$('#psQ'), out = ui.$('#psOut');
    const draw = (q) => {
      if (!D) return;
      if (!q.trim()) { out.innerHTML = browseHtml(); return; }
      const res = searchPasal(q);
      const tk = res[0]?.whole ? [] : tokens(q);
      out.innerHTML = res.length
        ? `${res[0].whole ? '' : `<p class="muted small ps-count">${res.length} pasal memuat “${esc(q.trim())}”${res.length > 1 ? ', diurutkan menurut kecocokan' : ''}.</p>`}${res.map((g) => cardHtml(g, tk)).join('')}`
        : `<div class="empty">Tidak ada pasal yang memuat <b>${esc(q)}</b>.<br><span class="small">Coba kata lain, atau ketik nomor pasal, mis. <i>pasal 8</i>.</span></div>`;
    };
    let tmr;
    box.addEventListener('input', () => { clearTimeout(tmr); tmr = setTimeout(() => { history.replaceState(null, '', '#/pasal' + (box.value.trim() ? '?q=' + encodeURIComponent(box.value) : '')); draw(box.value); }, 120); });
    ui.$('#psClear').onclick = () => { box.value = ''; history.replaceState(null, '', '#/pasal'); draw(''); box.focus(); };
    ui.$$('[data-sug]').forEach((b) => b.onclick = () => { box.value = b.dataset.sug; box.dispatchEvent(new Event('input')); });
    out.addEventListener('click', (e) => {
      const m = e.target.closest('[data-more]');
      if (!m) return;
      const pi = Number(m.dataset.more);
      m.closest('.ps-card').outerHTML = cardHtml({ p: D.pasal[pi], pi, units: [], whole: true }, tokens(box.value));
    });
    loadPasal().then(() => draw(box.value)).catch(() => { out.innerHTML = '<div class="empty">Teks pasal gagal dimuat. Periksa koneksi lalu muat ulang.</div>'; });
    if (!q0) setTimeout(() => box.focus(), 50);
  };
  return { html, after };
}

// Untuk pencarian umum (palet dan halaman Cari): beberapa ayat teratas
export function pasalHits(q, n = 3) {
  if (!D || norm(q).length < 3) return [];
  const tk = tokens(q);
  const out = [];
  for (const g of searchPasal(q, n)) {
    const u = g.units.slice().sort((a, b) => b.score - a.score)[0];
    const b = u ? g.p.b[u.from] : g.p.b[0];
    const txt = u ? g.p.b.slice(u.from, u.to + 1).map((x) => x[2]).join(' ') : b[2];
    out.push({ href: `#/pasal?q=${encodeURIComponent(q)}`, t: `${labelOf(g.p)}${u ? ayatOf(u.lbl) : ''}`, d: snippet(txt, tk), src: g.p.ubah ? 'PMK 119/2023' : 'PMK 113/2012' });
  }
  return out;
}
function snippet(text, tk, len = 150) {
  const low = text.toLowerCase();
  let at = tk.length ? Math.max(0, low.indexOf(tk[0])) : 0;
  const start = Math.max(0, at - 50);
  const s = (start ? '…' : '') + text.slice(start, start + len) + (start + len < text.length ? '…' : '');
  return mark(s, tk);
}
