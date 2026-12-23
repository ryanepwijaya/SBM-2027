// Cari Pasal PMK Perjalanan Dinas, dua kumpulan teks:
// dn: PMK 113/PMK.05/2012 sebagaimana diubah PMK 119 Tahun 2023 (data/pmk-perjadin.json, scripts/build_pasal.py)
// ln: PMK 164/PMK.05/2015 sebagaimana diubah PMK 227/PMK.05/2016 dan PMK 181/PMK.05/2019
//     (data/pmk-perjadin-ln.json, scripts/build_pasal_ln.py)
// Tidak ada tafsiran: hasil pencarian adalah bunyi pasal apa adanya, dengan tautan ke halaman PDF aslinya.
import { esc, norm, tip } from './store.js';
import { ic, kotakTab } from './icons.js';

const SETS = {
  dn: {
    file: 'data/pmk-perjadin.json', seg: 'Dalam negeri', segD: 'PMK 113/2012, diubah PMK 119/2023', base: 'p113', chg: 'p119', lampT: 'Lampiran PMK 113/2012',
    sub: 'Cari ketentuan di PMK 113/PMK.05/2012 tentang Perjalanan Dinas Dalam Negeri sebagaimana diubah PMK 119 Tahun 2023.',
    ph: 'Kata kunci, mis. penginapan 30%, Tempat Sah, pasal 8',
    sug: ['uang harian', 'penginapan 30%', 'Tempat Sah', 'biaya riil', 'daftar pengeluaran riil', 'uang muka', 'dalam kota', 'perjalanan dinas pindah', 'biaya layanan', 'pembatalan'],
  },
  ln: {
    file: 'data/pmk-perjadin-ln.json', seg: 'Luar negeri', segD: 'PMK 164/2015, diubah PMK 227/2016 dan PMK 181/2019', base: 'l164', chg: 'l227', lampT: 'Lampiran yang berlaku',
    sub: 'Cari ketentuan di PMK 164/PMK.05/2015 tentang Tata Cara Pelaksanaan Perjalanan Dinas Luar Negeri sebagaimana diubah PMK 227/PMK.05/2016 dan PMK 181/PMK.05/2019.',
    ph: 'Kata kunci, mis. uang harian 40%, golongan, pasal 13',
    sug: ['uang harian 40%', 'uang harian 100%', 'waktu perjalanan', 'golongan', 'klasifikasi Moda Transportasi', 'asuransi perjalanan', 'Pihak Lain', 'pengikut', 'pembatalan', 'uang representasi'],
  },
};
export const PASAL_SETS = Object.keys(SETS);
const D = {}, IDX = {}, loading = {};
const okSet = (set) => (SETS[set] ? set : 'dn');
function loadSet(set) {
  if (D[set]) return Promise.resolve(D[set]);
  if (!loading[set]) {
    loading[set] = fetch(SETS[set].file).then((r) => r.json()).then((d) => { D[set] = d; IDX[set] = buildIdx(d); return d; }).catch((e) => { loading[set] = null; throw e; });
  }
  return loading[set];
}
// Tanpa argumen: muat semua kumpulan (untuk pencarian umum)
export const loadPasal = (set) => (set ? loadSet(okSet(set)) : Promise.all(PASAL_SETS.map(loadSet)));
export const pasalReady = (set) => (set ? !!D[okSet(set)] : PASAL_SETS.every((k) => D[k]));

const ALIAS = { dpr: 'daftar pengeluaran riil', spd: 'surat perjalanan dinas', up: 'uang persediaan', ls: 'pembayaran langsung', kkp: 'kartu kredit pemerintah' };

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
const labelOf = (p, set) => (p.no === 'II' ? `Pasal II ${D[set].src[p.src].s}` : `Pasal ${p.no}`);
const ayatOf = (lbl) => (/^\(\d+[a-z]?\)$/.test(lbl) ? ` ayat ${lbl}` : '');

function tokens(q) {
  let s = norm(q);
  for (const [k, v] of Object.entries(ALIAS)) s = s.replace(new RegExp(`(^| )${k}( |$)`, 'g'), `$1${v}$2`);
  return s.split(' ').filter((t) => t.length > 1 || /\d/.test(t));
}

// Hasil: [{ p, pi, units: [{from,to,score}], score }]
export function searchPasal(q, max = 50, set = 'dn') {
  set = okSet(set);
  const DD = D[set];
  if (!DD) return [];
  const m = norm(q).match(/^pasal (\d+[a-z]?|ii)$/);
  if (m) { const pi = DD.pasal.findIndex((p) => p.no.toLowerCase() === m[1]); return pi < 0 ? [] : [{ p: DD.pasal[pi], pi, set, units: [], score: 99, whole: true }]; }
  const tk = tokens(q);
  if (!tk.length) return [];
  const phrase = tk.join(' ');
  const by = new Map();
  for (const u of IDX[set]) {
    if (!tk.every((t) => u.n.includes(t))) continue;
    let sc = tk.reduce((s, t) => s + u.n.split(t).length - 1, 0) + (tk.length > 1 && u.n.includes(phrase) ? 6 : 0);
    const g = by.get(u.pi) || { p: DD.pasal[u.pi], pi: u.pi, set, units: [], score: 0 };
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

const pdfHref = (set, src, page) => `${D[set].src[src].doc}#page=${page}`;
const srcS = (set, k) => D[set].src[k].s;
// Sumber perubahan terakhir pasal (null bila pasal belum pernah diubah)
const chgOf = (p, set) => (p.ubah ? p.by || SETS[set].chg : null);
function pasalHead(p, set) {
  const by = chgOf(p, set);
  let chg = '';
  if (by && p.asli) chg = `<span class="chip ps-chg">Diubah ${esc(srcS(set, by))} ${tip(esc(p.ubah) + '. Yang ditampilkan adalah bunyi setelah perubahan.')}</span>`;
  else if (by) chg = `<span class="chip ps-chg">Ditambahkan ${esc(srcS(set, p.add || by))}${p.add && p.add !== by ? `, diubah ${esc(srcS(set, by))}` : ''} ${tip(esc(p.ubah))}</span>`;
  const pdf = `<a class="btn sm ps-pdf" href="${pdfHref(set, p.src, p.page)}" target="_blank" rel="noopener" title="Buka PDF ${esc(srcS(set, p.src))} di halaman ini">${ic('file-text')} ${esc(srcS(set, p.src))} hal. ${p.page}</a>`;
  const old = p.asli ? `<a class="ps-old" href="${pdfHref(set, p.asli.src, p.asli.page)}" target="_blank" rel="noopener">bunyi awal: ${esc(srcS(set, p.asli.src))} hal. ${p.asli.page}</a>` : '';
  return `<div class="ps-h"><div class="ps-ht"><b>${labelOf(p, set)}</b><small>${esc(p.bab)}</small></div><div class="ps-hx">${chg}${pdf}${old}</div></div>`;
}

function cardHtml(g, tk) {
  const p = g.p, set = g.set;
  const all = g.whole || !g.units.length;
  const shown = new Set();
  if (!all) for (const u of g.units) for (let i = u.from; i <= u.to; i++) shown.add(i);
  const body = p.b.map((b, i) => (all || shown.has(i) ? blockHtml(b, tk) : '')).join('');
  const hidden = all ? 0 : p.b.length - shown.size;
  return `<article class="card ps-card" data-pi="${g.pi}">${pasalHead(p, set)}<div class="ps-body">${body}</div>${hidden ? `<button type="button" class="btn sm ps-more" data-more="${g.pi}">${ic('chevrons-up-down')} Tampilkan seluruh ${labelOf(p, set)}</button>` : ''}</article>`;
}

const qHref = (q, set) => `#/pasal?q=${encodeURIComponent(q)}${set === 'ln' ? '&set=ln' : ''}`;
// "BAB I · Ketentuan Umum": nomor babnya masuk kotak, sisanya jadi judul
const babHtml = (t) => { const m = /^BAB (\S+) · (.+)$/.exec(t); return m ? `<span class="ps-bn">Bab ${esc(m[1])}</span> ${esc(m[2])}` : `${ic('scroll-text')} ${esc(t)}`; };
function browseHtml(set) {
  const DD = D[set], S = SETS[set];
  const groups = [];
  for (const [pi, p] of DD.pasal.entries()) {
    let g = groups[groups.length - 1];
    if (!g || g.bab !== p.bab) { g = { bab: p.bab, items: [] }; groups.push(g); }
    g.items.push({ pi, p });
  }
  return `<div class="ps-browse"><div class="card card-pad ps-idx">${groups.map((g) => `<section class="ps-bab"><h2>${babHtml(g.bab)}</h2><div class="ps-chips">${g.items.map(({ p }) => `<a href="${qHref('pasal ' + p.no.toLowerCase(), set)}" class="ps-chip${p.ubah ? ' chg' : ''}">${p.no === 'II' ? 'Pasal II' : p.no}</a>`).join('')}</div></section>`).join('')}</div>
    <section class="card card-pad ps-bab"><h2>${ic('library')} ${esc(DD.lampT || S.lampT)}</h2><div class="ps-lamp">${DD.lamp.map((l) => `<a href="${pdfHref(set, l.src || S.base, l.page)}" target="_blank" rel="noopener"><b>Lampiran ${l.no}</b><span>${esc(l.t)}</span>${ic('external-link')}</a>`).join('')}</div></section></div>`;
}

export function viewPasal(ui, params) {
  const q0 = String(params.q || '').slice(0, 120);
  let set = okSet(params.set);
  const S0 = SETS[set];
  const html = `<div class="page-head"><h1 class="title">Cari Pasal Perjalanan Dinas</h1><p class="subtitle"><span id="psSub">${esc(S0.sub)}</span> Pasal yang diubah ditampilkan dengan bunyi setelah perubahan. Teks disalin dari salinan PDF; yang berlaku tetap dokumen resminya, buka lewat tombol halaman PDF di tiap pasal.</p></div>
  ${kotakTab(PASAL_SETS.map((k) => ({ t: SETS[k].seg, d: SETS[k].segD, i: k === 'ln' ? 'plane-takeoff' : 'map', on: k === set, href: qHref(q0, k), attr: `data-psset="${k}"` })), 'Kumpulan PMK', 'ps-set')}
  <div class="search-box ps-search">${ic('search')}<input id="psQ" type="search" value="${esc(q0)}" placeholder="${esc(S0.ph)}" autocomplete="off" enterkeyhint="search" aria-label="Cari pasal"><button id="psClear" aria-label="Hapus">${ic('x')}</button></div>
  <div class="hint-list ps-sug" id="psSug"></div>
  <div id="psOut" aria-live="polite"><div class="empty small">Memuat teks pasal…</div></div>`;
  const after = () => {
    const box = ui.$('#psQ'), out = ui.$('#psOut'), sug = ui.$('#psSug');
    const url = () => history.replaceState(null, '', box.value.trim() || set !== 'dn' ? qHref(box.value, set).replace('?q=&', '?') : '#/pasal');
    const drawSug = () => {
      sug.innerHTML = SETS[set].sug.map((x) => `<button type="button" data-sug="${esc(x)}">${esc(x)}</button>`).join('');
      ui.$$('[data-sug]').forEach((b) => b.onclick = () => { box.value = b.dataset.sug; box.dispatchEvent(new Event('input')); });
    };
    const draw = (q) => {
      if (!D[set]) { out.innerHTML = '<div class="empty small">Memuat teks pasal…</div>'; return; }
      if (!q.trim()) { out.innerHTML = browseHtml(set); return; }
      const res = searchPasal(q, 50, set);
      const tk = res[0]?.whole ? [] : tokens(q);
      const other = set === 'dn' ? 'ln' : 'dn';
      const alt = D[other] && !res[0]?.whole ? searchPasal(q, 50, other).length : 0;
      const altTxt = alt ? `<a href="${qHref(q.trim(), other)}" data-psset="${other}">${alt} pasal di PMK perjalanan dinas ${other === 'ln' ? 'luar' : 'dalam'} negeri</a>` : '';
      out.innerHTML = res.length
        ? `${res[0].whole ? '' : `<p class="muted small ps-count">${res.length} pasal memuat “${esc(q.trim())}”${res.length > 1 ? ', diurutkan menurut kecocokan' : ''}.${altTxt ? ` Juga ada ${altTxt}.` : ''}</p>`}${res.map((g) => cardHtml(g, tk)).join('')}`
        : `<div class="empty">Tidak ada pasal yang memuat <b>${esc(q)}</b>.<br><span class="small">${altTxt ? `Ada ${altTxt}. ` : ''}Coba kata lain, atau ketik nomor pasal, mis. <i>pasal 8</i>.</span></div>`;
    };
    const go = (k) => {
      set = okSet(k);
      ui.$$('[data-psset]').forEach((a) => { if (a.closest('.ps-set')) { a.classList.toggle('on', a.dataset.psset === set); a.setAttribute('aria-selected', a.dataset.psset === set); } });
      ui.$('#psSub').textContent = SETS[set].sub;
      box.placeholder = SETS[set].ph;
      drawSug(); url(); draw(box.value);
      loadSet(set).then(() => draw(box.value)).catch(fail);
    };
    const fail = () => { out.innerHTML = '<div class="empty">Teks pasal gagal dimuat. Periksa koneksi lalu muat ulang.</div>'; };
    let tmr;
    box.addEventListener('input', () => { clearTimeout(tmr); tmr = setTimeout(() => { url(); draw(box.value); }, 120); });
    ui.$('#psClear').onclick = () => { box.value = ''; url(); draw(''); box.focus(); };
    ui.$$('.ps-set [data-psset]').forEach((a) => a.onclick = (e) => { e.preventDefault(); go(a.dataset.psset); });
    out.addEventListener('click', (e) => {
      const sw = e.target.closest('[data-psset]');
      if (sw) { e.preventDefault(); go(sw.dataset.psset); return; }
      const m = e.target.closest('[data-more]');
      if (!m) return;
      const pi = Number(m.dataset.more);
      m.closest('.ps-card').outerHTML = cardHtml({ p: D[set].pasal[pi], pi, set, units: [], whole: true }, tokens(box.value));
    });
    drawSug();
    loadSet(set).then(() => draw(box.value)).catch(fail);
    // kumpulan lain dimuat juga, untuk petunjuk "juga ada di PMK ..."
    PASAL_SETS.filter((k) => k !== set).forEach((k) => loadSet(k).then(() => { if (D[set]) draw(box.value); }).catch(() => {}));
    if (!q0) setTimeout(() => box.focus(), 50);
  };
  return { html, after };
}

// Kutipan apa adanya untuk pencarian pintar (js/paham.js): pasal no, blok dari–sampai; plus = blok rincian tertentu saja
export function kutip(set, no, dari, sampai, plus = null) {
  const p = D[set]?.pasal.find((x) => x.no === no);
  if (!p) return null;
  const idx = [];
  for (let i = dari; i <= sampai && i < p.b.length; i++) idx.push(i);
  const b = idx.concat(plus || []).map((i) => p.b[i]).filter(Boolean);
  if (!b.length) return null;
  let ay = '';
  for (let i = dari; i >= 0 && !ay; i--) if (p.b[i][0] === 0 && /^\(\d+[a-z]?\)$/.test(p.b[i][1])) ay = p.b[i][1];
  return { no, t: `${labelOf(p, set)}${ay ? ` ayat ${ay}` : ''} · ${srcS(set, SETS[set].base)}${p.ubah ? ` jo. ${srcS(set, chgOf(p, set))}` : ''}`, x: b.map((y) => `${y[1] ? y[1] + ' ' : ''}${y[2]}`).join('\n'), pdf: pdfHref(set, p.src, p.page) };
}

// Untuk pencarian umum (palet dan halaman Cari): beberapa ayat teratas dari kedua kumpulan
export function pasalHits(q, n = 3) {
  if (norm(q).length < 3) return [];
  const tk = tokens(q);
  const all = [];
  for (const set of PASAL_SETS) {
    if (!D[set]) continue;
    for (const g of searchPasal(q, n, set)) all.push(g);
  }
  all.sort((a, b) => b.score - a.score);
  return all.slice(0, n).map((g) => {
    const set = g.set, by = chgOf(g.p, set);
    const u = g.units.slice().sort((a, b) => b.score - a.score)[0];
    const b = u ? g.p.b[u.from] : g.p.b[0];
    const txt = u ? g.p.b.slice(u.from, u.to + 1).map((x) => x[2]).join(' ') : b[2];
    return { href: qHref(q, set), t: `${labelOf(g.p, set)}${u ? ayatOf(u.lbl) : ''}`, d: snippet(txt, tk), src: by ? srcS(set, by) : srcS(set, SETS[set].base), set };
  });
}
function snippet(text, tk, len = 150) {
  const low = text.toLowerCase();
  let at = tk.length ? Math.max(0, low.indexOf(tk[0])) : 0;
  const start = Math.max(0, at - 50);
  const s = (start ? '…' : '') + text.slice(start, start + len) + (start + len < text.length ? '…' : '');
  return mark(s, tk);
}
