// Bilah bawah PC: tombol sidebar, Favorit dan 5 tempat alat favorit, kotak cari, Beri Masukan, Pengumuman, tema, dan kalkulator (js/calc.js).
// Di HP (tanpa bilah) favorit tampil sebagai deretan tombol di Beranda lewat [data-favs].
// Isi favorit memakai daftar 'saved' yang sama dengan halaman Favorit; tempat kosong tampil sebagai "+", tanpa saran.
import { ic } from './icons.js';

const SLOTS = 5;
let D = null; // { $, esc, tools, savedTools, isSaved, toggleSaved, onClose }
let changed = false;

// Menu kecil tombol Masukan & Dukungan. Tanpa alamat = salin tautan aplikasi
const MENU = [
  ['flag', 'Laporkan angka keliru', 'Beda dengan lampiran PMK atau KMK', '#/lainnya/masukan?jenis=koreksi'],
  ['sparkles', 'Sampaikan ide', 'Fitur baru atau perbaikan tampilan', '#/lainnya/masukan?jenis=fitur'],
  ['share-2', 'Bagikan ke rekan', 'Klik untuk menyalin tautannya', ''],
  ['hand-heart', 'Dukung Cek SBM', 'Untuk hosting dan langganan Claude', '#/lainnya/masukan?tab=dukung'],
];
export function bilahHtml({ search, dots }) {
  return `<div class="taskbar">
    <div class="tb-l">
      <button class="tb-b tb-first" id="railBtn" type="button" aria-label="Ciutkan sidebar" data-tt="Ciutkan sidebar">${ic('panel-left-close')}</button>
      <span class="tb-sep"></span>
      <a class="tb-b tb-star" href="#/tersimpan" data-side="tersimpan" aria-label="Favorit" data-tt="Semua favorit">${ic('star')}</a>
      <nav class="tb-favs" id="tbFavs" aria-label="Alat favorit"></nav>
    </div>
    <div class="tb-m" role="search">${search}</div>
    <div class="tb-r">
      <button class="tb-b tb-msk" id="tbMsk" type="button" data-side="masukan" aria-expanded="false" aria-controls="tbMenu" aria-label="Masukan dan dukungan" data-tt="Masukan &amp; Dukungan">${ic('megaphone')}<span>Masukan &amp; Dukungan</span>${dots.masukan}</button>
      <a class="tb-b" href="#/pengumuman" data-side="pengumuman" aria-label="Pengumuman" data-tt="Pengumuman">${ic('bell')}${dots.pengumuman}</a>
      <button class="tb-b" id="barTheme" type="button" data-theme-ico data-tt="" aria-label="Ganti tema"></button>
    </div>
  </div>
  <section class="tb-pick" id="tbPick" role="dialog" aria-labelledby="tbPickT" hidden></section>
  <nav class="tb-menu" id="tbMenu" aria-label="Masukan dan dukungan" hidden>${MENU.map(([i, t, d, h]) => (h ? `<a href="${h}">` : '<button type="button" data-sebar>') + `${ic(i)}<span><b>${t}</b><small>${d}</small></span>` + (h ? '</a>' : '</button>')).join('')}</nav>`;
}

// Lima favorit terbaru; yang baru masuk di sebelah kanan supaya ikon lama tidak bergeser
const shown = () => D.savedTools().slice(0, SLOTS).reverse();
// Alat yang sedang dibuka: alamat paling panjang yang cocok (Luar Negeri sebelum Biaya Per Wilayah)
function current(list) {
  const p = location.hash.split('?')[0];
  return list.filter((t) => p === t.h || p.startsWith(t.h + '/')).sort((a, b) => b.h.length - a.h.length)[0];
}
// Deretan favorit di Beranda (HP)
function drawChips() {
  document.querySelectorAll('[data-favs]').forEach((n) => {
    const l = D.favAll();
    n.innerHTML = `<a class="fc st" href="#/tersimpan" aria-label="Semua favorit">${ic('star')}</a>${l.slice(0, 8).map((t) => `<a class="fc" href="${t.h}">${ic(t.i)}<span>${D.esc(t.t)}</span></a>`).join('')}<button class="fc add" type="button" data-favadd aria-haspopup="dialog">${ic('plus')}<span>${l.length ? 'Tambah' : 'Tambahkan favorit'}</span></button>`;
  });
}
export function drawFavs() {
  if (D) drawChips();
  const box = D && D.$('#tbFavs');
  if (!box) return;
  const list = shown(), cur = current(D.tools.flatMap((g) => g.items));
  const open = pickOpen();
  const fav = list.map((t) => `<a class="tb-b${cur && cur.k === t.k ? ' on' : ''}" href="${t.h}" aria-label="${D.esc(t.t)}"${cur && cur.k === t.k ? ' aria-current="page"' : ''} data-tt="${D.esc(t.t)}">${ic(t.i)}</a>`);
  // Hanya "+" pertama yang masuk urutan Tab, agar tidak berulang lima kali
  const add = Array.from({ length: SLOTS - list.length }, (_, i) => `<button class="tb-b tb-add" type="button" data-favadd aria-haspopup="dialog" aria-expanded="${open}" aria-label="Tambahkan favorit" data-tt="Tambahkan favorit"${i ? ' tabindex="-1"' : ''}>${ic('plus')}</button>`);
  if (!add.length) add.push(`<button class="tb-b tb-more" type="button" data-favadd aria-haspopup="dialog" aria-expanded="${open}" aria-label="Ubah favorit" data-tt="Ubah favorit">${ic('chevron-up')}</button>`);
  box.innerHTML = fav.concat(add).join('');
}

/* ---------- menu Masukan & Dukungan ---------- */
function setMenu(open, focusBack) {
  const m = D.$('#tbMenu'), b = D.$('#tbMsk');
  if (!m || m.hidden === !open) return;
  m.hidden = !open;
  b.setAttribute('aria-expanded', String(open));
  if (open) {
    const r = b.getBoundingClientRect();
    m.style.left = Math.max(12, Math.min(r.left + r.width / 2 - m.offsetWidth / 2, innerWidth - m.offsetWidth - 16)) + 'px';
    m.firstElementChild.focus({ preventScroll: true });
  } else if (focusBack) b.focus();
}

/* ---------- daftar pilihan ---------- */
const pick = () => D.$('#tbPick');
const pickOpen = () => { const p = pick(); return !!p && !p.hidden; };
function count() {
  const n = D.savedTools().length;
  if (!matchMedia('(min-width: 1024px)').matches) return `${n} dipilih`;
  return n > SLOTS ? `${n} dipilih, ${SLOTS} terbaru tampil` : `${n} dari ${SLOTS}`;
}
function openPick() {
  const p = pick();
  changed = false;
  p.innerHTML = `<header><b id="tbPickT">Tambahkan favorit</b><small id="tbPickN" aria-live="polite">${count()}</small><button type="button" class="tb-x" data-pickx aria-label="Tutup">${ic('x')}</button></header>
    <div class="tb-list">${D.tools.map((g) => `${g.t ? `<h4>${D.esc(g.t)}</h4>` : ''}${g.items.map((t) => { const on = D.isSaved('alat:' + t.k); return `<button type="button" class="${on ? 'on' : ''}" aria-pressed="${on}" data-favk="${t.k}">${ic(t.i)}<span>${D.esc(t.t)}</span>${ic('star')}</button>`; }).join('')}`).join('')}</div>`;
  p.style.left = matchMedia('(min-width: 1024px)').matches ? D.$('#tbFavs').getBoundingClientRect().left + 'px' : '';
  p.hidden = false;
  drawFavs();
  p.querySelector('[data-favk]').focus({ preventScroll: true });
}
export function closePick(focusBack) {
  if (!D || !pickOpen()) return;
  pick().hidden = true;
  drawFavs();
  if (focusBack) [...document.querySelectorAll('[data-favadd]')].find((b) => b.offsetParent)?.focus();
  if (changed) { changed = false; D.onClose(); }
}
export function initBilah(deps) {
  D = deps;
  drawFavs();
  document.addEventListener('click', (e) => {
    const add = e.target.closest('[data-favadd]');
    if (add) { if (pickOpen()) closePick(true); else openPick(); return; }
    if (e.target.closest('[data-pickx]')) { closePick(true); return; }
    const b = e.target.closest('[data-favk]');
    if (b) {
      const on = D.toggleSaved('alat:' + b.dataset.favk);
      changed = true;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', String(on));
      D.$('#tbPickN').textContent = count();
      return;
    }
    if (!e.target.closest('.tb-pick, .calc-root')) closePick(false);
  });
  document.addEventListener('click', (e) => {
    if (e.target.closest('#tbMsk')) { setMenu(D.$('#tbMenu').hidden); return; }
    if (e.target.closest('[data-sebar]')) { D.salin(); setMenu(false, true); return; }
    if (e.target.closest('#tbMenu a') || !e.target.closest('#tbMenu')) setMenu(false);
  });
  D.$('#tbMenu').addEventListener('keydown', (e) => {
    const l = [...e.currentTarget.children], n = l.indexOf(document.activeElement), k = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (k) { e.preventDefault(); l[(n + k + l.length) % l.length].focus(); }
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); setMenu(false, true); }
  });
  D.$('#tbMenu').addEventListener('focusout', (e) => { if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget) && e.relatedTarget.id !== 'tbMsk') setMenu(false); });
  window.addEventListener('resize', () => setMenu(false));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && pickOpen()) { e.preventDefault(); closePick(true); } });
  // Tab keluar dari daftar = tutup
  pick().addEventListener('focusout', (e) => { if (e.relatedTarget && !pick().contains(e.relatedTarget) && !e.relatedTarget.closest('[data-favadd]')) closePick(false); });
  window.addEventListener('hashchange', () => { changed = false; closePick(false); });
  window.addEventListener('resize', () => closePick(false));
}
