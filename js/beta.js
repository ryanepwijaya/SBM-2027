// Penanda fitur beta: label di judul, tombol Sampaikan Masukan, dan pemberitahuan setiap kali halaman dibuka.
// Alat yang beta ditandai `beta: true` di TOOLS (app.js); addBeta dipanggil router untuk alat itu.
import { esc } from './store.js';
import { ic } from './icons.js';

export const betaFb = (name) => '#/lainnya/masukan?jenis=koreksi&hal=' + encodeURIComponent(name);
export const betaTag = (name) => `<a class="beta-tag" href="${betaFb(name)}" title="Fitur beta: sampaikan masukan bila ada kesalahan">Beta</a>`;

export function addBeta(name) {
  const head = document.querySelector('#main .page-head'), h1 = head?.querySelector('h1.title');
  if (!h1) return;
  const tag = document.createRange().createContextualFragment(betaTag(name)), i = h1.querySelector('.nw > .tip');
  if (i) i.before(tag, ' '); else h1.firstChild.after(' ', tag);
  head.insertAdjacentHTML('beforeend', `<a class="btn sm page-fb" href="${betaFb(name)}">${ic('megaphone')}<span><span class="pf-lg">Sampaikan </span>Masukan</span></a>`);
  betaNotice(name);
}

function betaNotice(name) {
  if (document.querySelector('.bdlg')) return;
  const prev = document.activeElement;
  const w = document.createElement('div');
  w.className = 'bdlg';
  w.innerHTML = `<div class="bdlg-back"></div><div class="bdlg-box" role="dialog" aria-modal="true" aria-labelledby="bdlgT" aria-describedby="bdlgD">
    <div class="bdlg-h"><span class="beta-tag">Beta</span><h2 id="bdlgT">Fitur Beta</h2></div>
    <div id="bdlgD"><p>Fitur ${esc(name)} masih dalam tahap uji coba dan belum diuji terhadap proses bisnis yang sebenarnya. Hasil perhitungan merupakan alat bantu dan perlu dicocokkan dengan PMK serta SBM yang berlaku.</p>
    <p>Apabila menemukan kesalahan, mohon sampaikan melalui menu <b>Masukan &amp; Dukungan</b>.</p></div>
    <a class="bdlg-vol" href="#/pengumuman/penguji">${ic('users')}<span><b>Sehari-hari mengerjakan ini?</b><small>Yuk, jadi penguji Cek SBM</small></span>${ic('chevron-right')}</a>
    <button type="button" class="btn primary" data-bdlg-ok>Saya Mengerti</button></div>`;
  document.body.appendChild(w);
  const ok = w.querySelector('[data-bdlg-ok]');
  const close = () => {
    document.removeEventListener('keydown', key, true);
    window.removeEventListener('hashchange', close);
    w.classList.remove('show');
    setTimeout(() => w.remove(), 180);
    if (prev && document.contains(prev)) prev.focus?.();
  };
  const key = (e) => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); }
    else if (e.key === 'Tab') { e.preventDefault(); (document.activeElement === ok ? w.querySelector('.bdlg-vol') : ok).focus(); }
  };
  ok.onclick = close;
  document.addEventListener('keydown', key, true);
  window.addEventListener('hashchange', close);
  requestAnimationFrame(() => { w.classList.add('show'); ok.focus(); });
  // Sebagian alat memfokuskan kotak isian sesaat setelah tampil; kembalikan fokus ke pemberitahuan
  setTimeout(() => { if (w.isConnected && !w.contains(document.activeElement)) ok.focus(); }, 250);
}
