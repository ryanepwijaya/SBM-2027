// Beranda: video yang sedang ditayangkan, papan pengumuman, dan angka pemakaian minggu lalu.
import { S, Y, esc } from './store.js';
import { ic } from './icons.js';
import { W } from './rute.js';
import { PENGUMUMAN } from './pengumuman.js';

// Video yang tayang. null = bagian video tidak ditampilkan.
// { file: 'video/x.mp4', poster: 'video/x.jpg', durasi: '1:36', t: 'Judul', d: 'Penjelasan', aksi: { t: 'Coba fiturnya', h: '#/hitung' } }
export const VIDEO = {
  file: 'video/cari-pintar.mp4', poster: 'video/cari-pintar.jpg', durasi: '1:02',
  t: 'Ketik aja, kayak nanya ke teman', d: 'Pencarian Cek SBM sekarang paham bahasa sehari-hari, termasuk singkatan dan salah ketik.',
  aksi: { t: 'Coba cari', h: '#/cari' },
};

const HARI = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];
const BLN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const nf = (n) => Number(n).toLocaleString('id-ID');
function rentang(a, b) {
  const [y1, m1, d1] = a.split('-').map(Number), [y2, m2, d2] = b.split('-').map(Number);
  return `${d1}${m1 !== m2 || y1 !== y2 ? ' ' + BLN[m1 - 1] : ''}${y1 !== y2 ? ' ' + y1 : ''}–${d2} ${BLN[m2 - 1]} ${y2}`;
}

let P = null; // data/pengguna.json
const num = (n) => `<b data-naik="${n}">${nf(n)}</b>`;
function angkaHtml() {
  const isi = `<div class="hm-isi"><span><b>${esc(Y.rows)}</b> baris data</span><span><b>${Object.keys(S.butir).length}</b> butir</span><span><b>${S.provList.length}</b> provinsi</span><span><b>${W.data ? W.data.places.length : 514}</b> kab/kota</span></div>`;
  if (!P) return '';
  const rata = Math.round(P.hari.reduce((a, b) => a + b, 0) / P.hari.length);
  const top = Math.max(...P.hari), hi = HARI[P.hari.indexOf(top)];
  const pc10 = Math.round(P.pc / 10), viaPc = pc10 >= 5, n10 = viaPc ? pc10 : 10 - pc10;
  // Kartu terakhir bergantian tiap minggu
  const ganjil = Math.floor(Date.parse(P.dari) / 6048e5) % 2 === 0;
  const seri = ganjil
    ? `${num(P.pekan)}<p>kali dibuka hari Sabtu dan Minggu. Selamat berakhir pekan juga, ya.</p>`
    : `${num(P.malam)}<p>kali dibuka antara jam 10 malam dan 5 pagi. Jangan lupa istirahat, ya.</p>`;
  return `<section class="hm-ang" aria-labelledby="hmAngT">
    <h2 id="hmAngT">${ic('users')}Siapa aja yang bareng kita?<small>Minggu lalu, ${rentang(P.dari, P.sampai)}</small></h2>
    <div class="hm-tl">
      <div class="hm-t g">${ic('users')}${num(P.dibuka)}<p>kali dibuka dalam seminggu</p></div>
      <div class="hm-t">${num(rata)}<p>pengguna per hari, rata-rata</p></div>
      <div class="hm-t"><b>${hi}</b><p>hari paling ramai, ${nf(top)} pengguna</p></div>
      <div class="hm-t"><b>${String(P.jam).padStart(2, '0')}.00</b><p>jam paling sibuk, WIB</p></div>
      ${P.pc == null ? '' : `<div class="hm-t w"><div class="hm-pp" aria-hidden="true">${Array.from({ length: 10 }, (_, i) => `<i${i < n10 ? ' class="y"' : ''}></i>`).join('')}</div><div><b>${n10} dari 10</b><p>membuka lewat ${viaPc ? 'komputer' : 'HP'}, sisanya lewat ${viaPc ? 'HP' : 'komputer'}</p></div></div>`}
      <div class="hm-t">${seri}</div>
    </div>${isi}
  </section>`;
}

function videoHtml() {
  const v = VIDEO;
  return `<section class="card hm-v" aria-label="Video"><div class="hm-post"><button type="button" id="hmPlay" aria-label="Putar video: ${esc(v.t)}"><img src="${esc(v.poster)}" alt=""><i></i><s>${esc(v.durasi)}</s></button></div>
    <div class="hm-vb"><div><h2>${esc(v.t)}</h2><p>${esc(v.d)}</p></div>${v.aksi ? `<a class="btn primary" href="${v.aksi.h}">${esc(v.aksi.t)} ${ic('arrow-right')}</a>` : ''}</div></section>`;
}
function papanHtml() {
  const [a, ...rest] = PENGUMUMAN;
  return `<section class="card hm-pgm" aria-labelledby="hmPgmT"><h2 id="hmPgmT">${ic('bell')}Papan pengumuman${rest.length ? '<a href="#/pengumuman">Lihat semua</a>' : ''}</h2>
    <a class="hm-pg" href="${a.h}"><small>${esc(a.tgl)}</small><h3>${esc(a.t)}</h3><p>${esc(a.d)}</p><span class="btn primary">Lihat detail ${ic('arrow-right')}</span></a>
    ${rest.slice(0, 4).map((x) => `<a class="hm-pl" href="${x.h}"><span>${esc(x.t)}</span><small>${esc(x.tgl)}</small></a>`).join('')}</section>`;
}

export function viewBeranda() {
  const html = `<div class="hm-hd"><h1>Cek SBM</h1><span>Standar Biaya Masukan TA ${Y.y}</span></div>
  <div class="hm${VIDEO ? '' : ' nov'}">${VIDEO ? videoHtml() : ''}<nav class="hm-favs" data-favs aria-label="Alat favorit"></nav>${papanHtml()}<div id="hmAng">${angkaHtml()}</div></div>`;
  const after = () => {
    const btn = document.getElementById('hmPlay');
    // Video baru dimuat saat diputar
    if (btn) btn.onclick = () => {
      const el = document.createElement('video');
      Object.assign(el, { src: VIDEO.file, poster: VIDEO.poster, controls: true, autoplay: true, playsInline: true });
      btn.replaceWith(el); el.focus();
    };
    const host = document.getElementById('hmAng');
    if (P) naik(host);
    else fetch('data/pengguna.json', { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : null)).then((d) => {
      if (!d || !Array.isArray(d.hari) || d.hari.length !== 7 || !d.dibuka) return;
      P = d;
      if (host.isConnected) { host.innerHTML = angkaHtml(); naik(host); }
    }).catch(() => {});
  };
  return { html, after };
}

// Angka berhitung naik sekali per sesi, saat bagiannya terlihat
let sudah = false;
function naik(host) {
  if (sudah || !window.IntersectionObserver || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const io = new IntersectionObserver((es) => {
    if (!es.some((e) => e.isIntersecting)) return;
    io.disconnect(); sudah = true;
    const els = [...host.querySelectorAll('[data-naik]')], t0 = performance.now(), T = 900;
    const step = (t) => {
      const p = Math.min(1, (t - t0) / T), k = 1 - (1 - p) ** 3;
      els.forEach((b) => { b.textContent = nf(Math.round(Number(b.dataset.naik) * k)); });
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, { threshold: 0.35 });
  const el = host.querySelector('.hm-ang');
  if (el) io.observe(el);
}
