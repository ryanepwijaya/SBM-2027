// Bilah bawah PC: tombol sidebar, 5 tempat alat favorit, kotak cari, tautan pembuat, tema, dan kalkulator (js/calc.js).
// Isi favorit memakai daftar 'saved' yang sama dengan halaman Favorit; tempat kosong tampil sebagai "+", tanpa saran.
import { ic } from './icons.js';

const SLOTS = 5;
let D = null; // { $, esc, tools, savedTools, isSaved, toggleSaved, onClose }
let changed = false;

export function bilahHtml({ search, author }) {
  return `<div class="taskbar">
    <div class="tb-l">
      <button class="tb-b tb-first" id="railBtn" type="button" aria-label="Ciutkan sidebar" data-tt="Ciutkan sidebar">${ic('panel-left-close')}</button>
      <span class="tb-sep"></span>
      <nav class="tb-favs" id="tbFavs" aria-label="Alat favorit"></nav>
    </div>
    <div class="tb-m" role="search">${search}</div>
    <div class="tb-r">
      <span class="tb-by">© ${author}</span>
      <span class="tb-sep"></span>
      <button class="tb-b" id="barTheme" type="button" data-theme-ico data-tt="" aria-label="Ganti tema"></button>
    </div>
  </div>
  <section class="tb-pick" id="tbPick" role="dialog" aria-labelledby="tbPickT" hidden></section>`;
}

// Lima favorit terbaru; yang baru masuk di sebelah kanan supaya ikon lama tidak bergeser
const shown = () => D.savedTools().slice(0, SLOTS).reverse();
// Alat yang sedang dibuka: alamat paling panjang yang cocok (Luar Negeri sebelum Biaya Per Wilayah)
function current(list) {
  const p = location.hash.split('?')[0];
  return list.filter((t) => p === t.h || p.startsWith(t.h + '/')).sort((a, b) => b.h.length - a.h.length)[0];
}
export function drawFavs() {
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

/* ---------- daftar pilihan ---------- */
const pick = () => D.$('#tbPick');
const pickOpen = () => { const p = pick(); return !!p && !p.hidden; };
function count() {
  const n = D.savedTools().length;
  return n > SLOTS ? `${n} dipilih, ${SLOTS} terbaru tampil` : `${n} dari ${SLOTS}`;
}
function openPick() {
  const p = pick();
  changed = false;
  p.innerHTML = `<header><b id="tbPickT">Tambahkan favorit</b><small id="tbPickN" aria-live="polite">${count()}</small></header>
    <div class="tb-list">${D.tools.map((g) => `${g.t ? `<h4>${D.esc(g.t)}</h4>` : ''}${g.items.map((t) => { const on = D.isSaved('alat:' + t.k); return `<button type="button" class="${on ? 'on' : ''}" aria-pressed="${on}" data-favk="${t.k}">${ic(t.i)}<span>${D.esc(t.t)}</span>${ic('star')}</button>`; }).join('')}`).join('')}</div>`;
  p.style.left = D.$('#tbFavs').getBoundingClientRect().left + 'px';
  p.hidden = false;
  drawFavs();
  p.querySelector('[data-favk]').focus({ preventScroll: true });
}
export function closePick(focusBack) {
  if (!D || !pickOpen()) return;
  pick().hidden = true;
  drawFavs();
  if (focusBack) D.$('#tbFavs [data-favadd]')?.focus();
  if (changed) { changed = false; D.onClose(); }
}
export function initBilah(deps) {
  D = deps;
  drawFavs();
  document.addEventListener('click', (e) => {
    const add = e.target.closest('[data-favadd]');
    if (add) { if (pickOpen()) closePick(true); else openPick(); return; }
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
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && pickOpen()) { e.preventDefault(); closePick(true); } });
  // Tab keluar dari daftar = tutup
  pick().addEventListener('focusout', (e) => { if (e.relatedTarget && !pick().contains(e.relatedTarget) && !e.relatedTarget.closest('[data-favadd]')) closePick(false); });
  window.addEventListener('hashchange', () => { changed = false; closePick(false); });
  window.addEventListener('resize', () => closePick(false));
}
