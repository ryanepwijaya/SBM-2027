// Beranda: video yang sedang ditayangkan, papan pengumuman, dan angka pemakaian minggu lalu.
import { S, Y, esc } from './store.js';
import { ic } from './icons.js';
import { W } from './rute.js';
import { PENGUMUMAN } from './pengumuman.js';
import { provArt } from './prov-art.js';

// Video yang tayang, terbaru di depan; lebih dari satu = galeri di tempat yang sama. [] = bagian video tidak ditampilkan.
// #/?video=<id> membuka video tertentu.
export const VIDEO = [
  {
    id: 'tampilan-baru', file: 'video/tampilan-baru.mp4', poster: 'video/tampilan-baru.jpg', durasi: '1:02',
    t: 'Cek SBM habis renovasi', d: 'Tur singkat tampilan baru: bilah bawah, favorit, dan Beranda.',
    aksi: { t: 'Lihat yang baru', h: '#/pengumuman/tampilan-baru' },
  },
  {
    id: 'pencarian-pintar', file: 'video/cari-pintar.mp4', poster: 'video/cari-pintar.jpg', durasi: '1:02',
    t: 'Ketik aja, kayak nanya ke teman', d: 'Paham bahasa sehari-hari, singkatan, dan salah ketik.',
    aksi: { t: 'Coba cari', h: '#/cari' },
  },
];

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
    </div>
  </section>`;
}

let vi = 0; // video yang sedang ditampilkan (bertahan selama aplikasi terbuka)
let henti = false; // geser otomatis dijeda lewat tombolnya
const posterHtml = (v) => `<button type="button" class="hm-play" data-vplay aria-label="Putar video: ${esc(v.t)}"><img src="${esc(v.poster)}" alt="" draggable="false"><i></i><s>${esc(v.durasi)}</s></button>`;
const ketHtml = (v, i) => `<div class="hm-vb${i === vi ? ' on' : ''}"><div><h2>${esc(v.t)}</h2><p>${esc(v.d)}</p></div>${v.aksi ? `<a class="btn primary" href="${v.aksi.h}">${esc(v.aksi.t)} ${ic('arrow-right')}</a>` : ''}</div>`;
const jedaTxt = () => (henti ? 'Lanjutkan geser otomatis' : 'Jeda geser otomatis');
function videoHtml() {
  const n = VIDEO.length, v = VIDEO[vi];
  return `<section class="card hm-v" aria-label="Video" id="hmV"${henti ? ' data-henti' : ''}><div class="hm-post"><div id="hmPost">${posterHtml(v)}</div></div>
    ${n > 1 ? `<div class="hm-dots"><button type="button" class="hm-nav" data-vgo="-1" aria-label="Video sebelumnya">${ic('chevron-left')}</button>${VIDEO.map((x, i) => `<button type="button" class="dot" data-vi="${i}" aria-label="Video ${i + 1} dari ${n}: ${esc(x.t)}"${i === vi ? ' aria-current="true"' : ''}></button>`).join('')}<span id="hmNo">${vi + 1} dari ${n}</span><button type="button" class="hm-nav" data-vgo="1" aria-label="Video berikutnya">${ic('chevron-right')}</button><button type="button" class="hm-nav hm-jeda" data-vjeda aria-label="${jedaTxt()}" title="${jedaTxt()}">${ic(henti ? 'play' : 'pause')}</button></div>` : ''}
    <div class="hm-ket" id="hmKet" aria-live="polite">${VIDEO.map(ketHtml).join('')}</div></section>`;
}
function initVideo() {
  const sec = document.getElementById('hmV'), post = document.getElementById('hmPost');
  if (!sec) return;
  const ket = document.getElementById('hmKet');
  const show = (i, arah = 1, otomatis = false) => {
    ket.setAttribute('aria-live', otomatis ? 'off' : 'polite'); // pembaca layar tidak diganggu tiap beberapa detik
    vi = (i + VIDEO.length) % VIDEO.length;
    const v = VIDEO[vi];
    sec.classList.remove('main'); // elemen video lama ikut terhapus, jadi suaranya berhenti
    post.innerHTML = posterHtml(v);
    post.style.setProperty('--arah', arah);
    post.classList.remove('geser'); void post.offsetWidth; post.classList.add('geser');
    [...ket.children].forEach((k, n) => k.classList.toggle('on', n === vi)); // semua keterangan bertumpuk, jadi tinggi kartu tidak berubah
    sec.querySelectorAll('[data-vi]').forEach((b) => (Number(b.dataset.vi) === vi ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')));
    const no = document.getElementById('hmNo'); if (no) no.textContent = `${vi + 1} dari ${VIDEO.length}`;
  };
  // Berkas video baru dimuat saat diputar
  const play = () => {
    const v = VIDEO[vi], el = document.createElement('video');
    Object.assign(el, { src: v.file, poster: v.poster, controls: true, autoplay: true, playsInline: true });
    el.addEventListener('ended', () => { if (VIDEO.length > 1) show(vi + 1); }); // selesai: tampilkan video berikutnya, tidak langsung diputar
    post.replaceChildren(el); sec.classList.add('main'); el.focus();
  };
  // Geser otomatis: penghitungnya animasi isi titik aktif (css .dot::after); selesai = pindah, berputar terus berapa pun jumlahnya.
  // Berhenti saat disorot, dipilih lewat keyboard, videonya diputar, di luar layar, atau dijeda; semuanya diatur di CSS.
  if (VIDEO.length > 1) {
    sec.addEventListener('animationend', (e) => { if (e.animationName === 'hmIsi') show(vi + 1, 1, true); });
    if (window.IntersectionObserver) new IntersectionObserver((es) => sec.classList.toggle('jauh', !es[es.length - 1].isIntersecting), { threshold: 0.4 }).observe(sec);
    VIDEO.forEach((v) => { new Image().src = v.poster; });
  }
  let x0 = null, geser = false;
  sec.addEventListener('click', (e) => {
    const go = e.target.closest('[data-vgo]'), d = e.target.closest('[data-vi]');
    const j = e.target.closest('[data-vjeda]');
    if (j) { henti = !henti; sec.toggleAttribute('data-henti', henti); j.innerHTML = ic(henti ? 'play' : 'pause'); j.title = jedaTxt(); j.setAttribute('aria-label', jedaTxt()); } else if (go) show(vi + Number(go.dataset.vgo), Number(go.dataset.vgo));
    else if (d) { const i = Number(d.dataset.vi); if (i !== vi) show(i, i > vi ? 1 : -1); } else if (e.target.closest('[data-vplay]') && !geser) play();
    geser = false;
  });
  // Geser jari di HP (tidak berlaku saat video diputar, supaya tidak bentrok dengan bilah waktunya)
  if (VIDEO.length > 1) {
    post.addEventListener('touchstart', (e) => { x0 = sec.classList.contains('main') ? null : [e.touches[0].clientX, e.touches[0].clientY]; }, { passive: true });
    post.addEventListener('touchend', (e) => {
      if (!x0) return;
      const dx = e.changedTouches[0].clientX - x0[0], dy = e.changedTouches[0].clientY - x0[1]; x0 = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.4) { geser = true; setTimeout(() => { geser = false; }, 350); show(vi + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1); }
    }, { passive: true });
  }
}
function papanHtml() {
  const [a, ...rest] = PENGUMUMAN;
  return `<section class="card hm-pgm" aria-labelledby="hmPgmT"><h2 id="hmPgmT">${ic('bell')}Papan pengumuman${rest.length ? '<a href="#/pengumuman">Lihat semua</a>' : ''}</h2>
    <a class="hm-pg" href="${a.h}"><small>${esc(a.tgl)}</small><h3>${esc(a.t)}</h3><p>${esc(a.d)}</p><span class="btn primary">Lihat detail ${ic('arrow-right')}</span></a>
    ${rest.slice(0, 2).map((x) => `<a class="hm-pl" href="${x.h}">${ic(x.i)}<span>${esc(x.t)}<small>${esc(x.tgl)}</small></span>${ic('chevron-right')}</a>`).join('')}</section>`;
}

// Blok ke Biaya Per Wilayah, dengan ikon provinsi yang sama dengan halaman tujuannya
function provHtml() {
  return `<a class="hm-prov" href="#/daerah"><div><h2>Dari Aceh sampai Papua</h2><p>${S.provList.length} provinsi dan ${W.data ? W.data.places.length : 514} kabupaten/kota, tinggal pilih.</p></div>
    <div class="hm-sky" aria-hidden="true">${['sumbar', 'dki', 'jateng', 'bali', 'papua'].map(provArt).join('')}</div><span class="btn">Biaya Per Wilayah ${ic('arrow-right')}</span></a>`;
}

// Kartu pembuat, sengaja paling bawah
function pembuatHtml(p) {
  return `<section class="hm-by" aria-label="Pembuat aplikasi"><img class="hm-by-a" src="icons/ryanepwijaya.jpg" alt="Foto ${esc(p.handle)}" width="60" height="60" loading="lazy"><div><small>Cek SBM dibuat oleh</small><b>${esc(p.handle)}</b><p>Punya ide atau nemu yang keliru? Sapa aja di Threads.</p></div>
    <a class="btn" href="${esc(p.url)}" target="_blank" rel="noopener">Buka Threads ${ic('external-link')}</a></section>`;
}

export function viewBeranda(params = {}, pembuat) {
  const k = VIDEO.findIndex((v) => v.id === params.video);
  if (k >= 0) { vi = k; history.replaceState(null, '', '#/'); }
  const html = `<h1 class="sr-only">Cek SBM, Standar Biaya Masukan TA ${Y.y}</h1>
  <div class="hm${VIDEO.length ? '' : ' nov'}">${VIDEO.length ? videoHtml() : ''}<nav class="hm-favs" data-favs aria-label="Alat favorit"></nav>${papanHtml()}<div id="hmAng">${angkaHtml()}</div>${provHtml()}${pembuatHtml(pembuat)}</div>`;
  const after = () => {
    initVideo();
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
