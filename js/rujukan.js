// Tombol "Cek di PMK asli" di baris lokasi (PC) untuk Alat Bantu: daftar rujukan PDF dari apa yang sedang tampil.
// Sumbernya chip rujukan di halaman (Lamp. ... angka ..., Pasal ... PMK ...) dan atribut data-ruj pada baris yang tidak punya chip.
// Tidak ada rujukan yang ditulis di sini selain daftar dokumen dasar per alat (DASAR), yang dipakai bila halaman belum punya rujukan.
import { S, Y, YEARS, PMKPD, esc, lampShort } from './store.js';
import { HAL } from './hal.js';
import { ic } from './icons.js';

// data-ruj="#/b/<butir>?t=<tabel>&r=<kode baris>": bentuknya sama dengan tautan chip rujukan
export const rujAttr = (bid, ti = 0, code = '') => ` data-ruj="#/b/${bid}?t=${ti}${code ? '&amp;r=' + encodeURIComponent(code) : ''}"`;

// Dokumen dasar per alat. Alat tanpa entri dan tanpa rujukan di layar (Invoice, Pajak, Honorarium) tidak menampilkan tombol.
const DN = ['p113', 'p119'], LN = ['l164', 'l227', 'l181'];
const DASAR = {
  rute: ['sbm'], hitung: ['sbm', ...DN], uji: ['sbm', ...DN], massal: ['sbm', ...DN], tujuan: ['sbm', ...DN], pindah: ['sbm', ...DN],
  luarnegeri: ['sbm', ...LN], daerah: ['sbm'], unduh: ['sbm'],
};

const halOf = (b, ti, code) => {
  const seq = HAL[Y.y]?.[b.id]?.[ti];
  const i = seq && code ? b.tables[ti].rows.findIndex((r) => r.c === code) : -1;
  if (i < 0) return b.pages[0];
  let p = seq[0][1];
  for (const [k, pg] of seq) if (k <= i) p = pg;
  return p;
};

// Baris di langkah lain (display: none) tidak dihitung; isi keterangan (i) dan rincian yang terlipat tetap dihitung.
function tampil(el, main) {
  for (let e = el; e && e !== main; e = e.parentElement) if (!e.matches('.tip-body') && getComputedStyle(e).display === 'none') return false;
  return true;
}

function kumpul(main, nama, semua) {
  const out = new Map();
  const adaIsi = !!main.querySelector('tr.on[data-ruj]'); // tabel isian volume: begitu ada yang diisi, cukup baris yang diisi
  for (const el of main.querySelectorAll('a.chip.ref, a.pv-ref, a[href^="#/b/"][href*="r="], [data-ruj]')) {
    if (adaIsi && el.matches('tr[data-ruj]:not(.on)')) continue;
    const h = el.dataset.ruj || el.getAttribute('href') || '';
    let x = null;
    const m = h.match(/^#\/b\/([\w-]+)(?:\?(.*))?$/);
    if (m && S.butir[m[1]]) {
      const b = S.butir[m[1]], q = new URLSearchParams(m[2] || ''), ti = Number(q.get('t')) || 0, p = halOf(b, ti, q.get('r'));
      x = { key: `${nama(b.id, ti)}|${b.id}`, dok: Y.src, t: nama(b.id, ti), s: lampShort(b), p, umum: !q.get('r') && b.pages.length > 1, href: `${Y.doc}#page=${p}` };
    } else if (el.matches('.pmk')) {
      const d = Object.values(PMKPD).find((v) => h.startsWith(v.doc));
      if (d) x = { key: h + el.textContent, dok: d.s, t: el.textContent.replace(/\u00AD/g, '').replace(d.s, '').trim(), s: '', p: Number(h.split('page=')[1]) || 1, href: h };
    }
    if (!x) continue;
    // Tabel yang sama di beberapa halaman = satu baris dengan beberapa pilihan halaman
    const ada = out.get(x.key);
    if (ada && ((x.umum && !ada.umum) || (x.umum === ada.umum && ada.hal.includes(x.p)))) continue;
    if (!(semua || tampil(el, main))) continue;
    // Rujukan ke tabelnya saja (halaman pertama) kalah oleh rujukan ke baris tertentu
    if (ada && !(ada.umum && !x.umum)) { ada.hal.push(x.p); ada.hal.sort((a, c) => a - c); } else out.set(x.key, { ...x, hal: [x.p] });
  }
  return [...out.values()].map((x) => ({ ...x, p: x.hal[0], href: x.href.replace(/#page=\d+$/, `#page=${x.hal[0]}`) }));
}

const dokumen = (k) => (k === 'sbm'
  ? { dok: Y.src, t: 'Dokumen lengkap', s: '', p: 0, href: Y.doc }
  : { dok: PMKPD[k].s, t: 'Dokumen lengkap', s: '', p: 0, href: PMKPD[k].doc });

function daftar(main, key, nama) {
  if (key === 'perubahan') return Object.values(YEARS).sort((a, b) => a.y - b.y).map((y) => ({ dok: y.src, t: `Dokumen lengkap TA ${y.y}`, s: '', p: 0, href: y.doc }));
  if (key === 'pasal') return (main.querySelector('[data-psset="ln"][aria-selected="true"]') ? LN : DN).map(dokumen);
  const l = kumpul(main, nama, false);
  if (l.length) return l;
  const all = kumpul(main, nama, true);
  return all.length ? all : (DASAR[key] || []).map(dokumen);
}

const PC = window.matchMedia('(min-width: 1024px)'); // di HP rujukan tetap lewat chip di halaman
let obs = null, tmr = 0, sig = '', ulang = null;
const box = () => document.querySelector('#topAct');
const panel = () => document.querySelector('#rjPanel');
const tutup = (fokus) => { const p = panel(); if (!p || p.hidden) return; p.hidden = true; const b = document.querySelector('#rjBtn'); b?.setAttribute('aria-expanded', 'false'); if (fokus) b?.focus(); };

function gambar(l) {
  const el = box();
  const s = l.map((x) => x.href + x.t + (x.hal || '')).join('|');
  if (!el || s === sig) return;
  sig = s;
  if (!l.length) { el.innerHTML = ''; return; }
  const jenis = [...new Set(l.map((x) => x.dok.slice(0, 3)))].sort().reverse().join('/');
  const badge = '<span class="pdf-badge">PDF</span>';
  if (l.length === 1 && !(l[0].hal?.length > 1)) {
    const x = l[0];
    el.innerHTML = `<a class="btn sm pdf-btn" href="${x.href}" target="_blank" rel="noopener" title="Buka PDF ${esc(x.dok)}: ${esc(x.t)} (tab baru)">${badge}<span>Cek di ${jenis} asli${x.p ? ` <b>hal. ${x.p}</b>` : ''}</span>${ic('external-link', 'pdf-ext')}</a>`;
    return;
  }
  const buka = !!panel() && !panel().hidden;
  const grup = [...new Set(l.map((x) => x.dok))];
  const baris = (x) => {
    const isi = `<span><b>${esc(x.t)}</b>${x.s ? `<small>${esc(x.s)}</small>` : ''}</span>`;
    if (!(x.hal?.length > 1)) return `<a class="rj-r" href="${x.href}" target="_blank" rel="noopener">${isi}${x.p ? `<em>hal. ${x.p}</em>` : ''}${ic('external-link')}</a>`;
    return `<div class="rj-r">${isi}<span class="rj-h">hal.${x.hal.map((p) => `<a href="${x.href.replace(/\d+$/, p)}" target="_blank" rel="noopener" aria-label="${esc(x.t)} halaman ${p}">${p}</a>`).join('')}</span></div>`;
  };
  el.innerHTML = `<button type="button" class="btn sm pdf-btn" id="rjBtn" aria-haspopup="true" aria-expanded="${buka}" aria-controls="rjPanel">${badge}<span>Cek di ${jenis} asli <b>${l.length} rujukan</b></span>${ic('chevron-down', 'pdf-ext')}</button>
  <div class="rj" id="rjPanel" role="group" aria-label="Rujukan di halaman ini"${buka ? '' : ' hidden'}>
    <header><b>Rujukan di halaman ini</b><small>Mengikuti isian</small></header>
    <div class="rj-l">${grup.map((g) => `<h4>${esc(g)}</h4>${l.filter((x) => x.dok === g).map(baris).join('')}`).join('')}</div>
  </div>`;
}

// Dipanggil setiap pindah halaman. key = bagian pertama alamat; aktif hanya untuk Alat Bantu.
export function rujukanHalaman(main, key, aktif, nama) {
  obs?.disconnect(); obs = null; clearTimeout(tmr); sig = ''; ulang = null;
  if (!aktif) return;
  const run = () => { if (PC.matches) gambar(daftar(main, key, nama)); };
  ulang = run;
  run();
  obs = new MutationObserver(() => { clearTimeout(tmr); tmr = setTimeout(run, 140); });
  obs.observe(main, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'hidden', 'style', 'data-wz', 'aria-selected', 'data-ruj'] });
}

export function initRujukan() {
  PC.addEventListener('change', () => ulang?.());
  document.addEventListener('click', (e) => {
    if (e.target.closest('#rjBtn')) {
      const p = panel();
      if (!p.hidden) { tutup(); return; }
      p.hidden = false;
      document.querySelector('#rjBtn').setAttribute('aria-expanded', 'true');
      return;
    }
    if (!e.target.closest('#rjPanel') || e.target.closest('#rjPanel a')) tutup();
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && panel() && !panel().hidden) { e.preventDefault(); tutup(true); } });
  document.addEventListener('focusin', (e) => { if (!e.target.closest('.top-act')) tutup(); });
}
