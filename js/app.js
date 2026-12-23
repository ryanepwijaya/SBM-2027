import { ENTRIES, GROUPS, SHORTCUTS, SIFAT, KEL_ORDER, DOC_NOTES, TOL, applyYear } from './catalog.js';
import { S, Y, YEARS, switchYear, initYear, loadData, entry, entriesOf, esc, norm, ref, lampShort, fmt, valueCols, unitCol, shortCol, UNIT, rowsOfProv, rapatTiers, pdfLink, store, tip, fold, money, effPct, setEffPct, clearEff, effAll, pctTxt, setEffKey, PMKPD, REF_PD, pdRef, resetBtn, resetGuard } from './store.js';
import { search, buildIndex, SEARCH_HINTS } from './search.js';
import { paham, kartuHtml } from './paham.js';
import { ic, kotakTab } from './icons.js';
import { loadWilayah, suggest, resolve, routeHtml, placeLabel, routeHints, W } from './rute.js';
import { KP, compute, formHtml, resultHtml, buildPdf, resetKP, autoMalam, summaryTxt, wizHead, wizBar, wizUpdate, wizGo, wizCols, ketTambahan, lipatKet } from './hitung.js';
import { viewMassal } from './massal.js';
import { viewInvoice, viewPajak, viewHonor } from './pbj.js';
import { viewPerubahan, viewUnduh } from './perubahan.js';
import { viewLembur, viewPemeliharaan, viewPaket } from './alat2.js';
import { viewTujuan } from './tujuan.js';
import { viewLuarNegeri } from './luarnegeri.js';
import { viewLnContoh } from './lncontoh.js';
import { RILIS, APP_VER, APP_DATE, KIND, tgl, tglRentang } from './versi.js';
import { wireTgl, clearTgl } from './tanggal.js';
import { shareKeyOf, shareLink, openShared, shareTitle } from './bagi.js';
import { viewPasal, loadPasal, pasalHits, pasalReady } from './pasal.js';
import { viewUji } from './uji.js';
import { viewPindah } from './pindah.js';
import { addBeta } from './beta.js';
import { viewPengumuman, pgmSeen, PENGUMUMAN } from './pengumuman.js';
import { viewBeranda } from './beranda.js';
import { rujukanHalaman, initRujukan, rujAttr } from './rujukan.js';
import { BABS, REF_LINKS, babByKey, babByKel, babOfButir } from './bab.js';
import { initGlide } from './glide.js';
import { initHyph } from './hyph.js';
import { initCalc } from './calc.js';
import { bilahHtml, initBilah, drawFavs, closePick } from './bilah.js';
import { provArt } from './prov-art.js';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const NAV = [
  { k: 'beranda', h: '#/', t: 'Beranda', i: 'house' },
  { k: 'jelajah', h: '#/jelajah', t: 'Jelajah', i: 'compass' },
  { k: 'cari', h: '#/cari', t: 'Cari', i: 'search' },
  { k: 'alat', h: '#/alat', t: 'Alat Bantu', i: 'calculator' },
  { k: 'lainnya', h: '#/lainnya', t: 'Lainnya', i: 'menu' },
];
// Favorit, Beri Masukan, dan Pengumuman ada di bilah bawah (js/bilah.js)
const SIDE_MAIN = [
  { k: 'beranda', h: '#/', t: 'Beranda', i: 'house' },
];
const SIDE_APP = [
  { k: 'pengaturan', h: '#/lainnya', t: 'Pengaturan', i: 'settings' },
  { k: 'aplikasi', h: '#/lainnya/aplikasi', t: 'Tentang aplikasi', i: 'info' },
];
// Alat Bantu: alat hitung cepat untuk menguji pengadaan/pembayaran
const TOOLS = [
  {
    k: 'rute', h: '#/rute', t: 'Perjalanan Dinas', i: 'route', d: 'Satuan biaya perjalanan dinas dari kota asal ke kota tujuan, dan perkiraan biayanya',
    sub: [
      { k: 'rute', h: '#/rute', t: 'SBM Perjalanan', i: 'signpost', s: 'Semua tarif dari kota X ke kota Y', d: 'Dari kota X ke kota Y, semua satuan biaya perjalanan dinas langsung muncul' },
      { k: 'hitung', h: '#/hitung', t: 'Hitung Perjalanan', i: 'calculator', s: 'Perkiraan biaya, bisa unduh PDF', d: 'Perkiraan biaya dari tujuan, lama, dan pelaksana surat tugas; bisa diunduh sebagai PDF' },
      { k: 'uji', h: '#/uji', t: 'Uji Perjalanan', i: 'clipboard-check', s: 'Bandingkan tagihan dengan SBM', d: 'Kertas kerja: sandingkan angka riil tagihan perjalanan dinas dengan SBM; selisih dan status langsung tampil; unduh draf kuitansi dan rincian (Word)' },
      { k: 'massal', h: '#/massal', t: 'Perjadin (banyak asal)', i: 'users', s: 'Peserta dari banyak kota asal', d: 'Satu kegiatan di satu kota, peserta dari banyak kota asal; unduh PDF dan Excel' },
      { k: 'tujuan', h: '#/tujuan', t: 'Perjadin (banyak tujuan)', i: 'map-pin', s: 'Satu rute sampai 3 kota tujuan', d: 'Satu surat tugas, rute berantai sampai 3 kota tujuan; unduh PDF' },
      { k: 'luarnegeri', h: '#/luarnegeri', t: 'Perjadin Luar Negeri', i: 'plane-takeoff', s: '1 sampai 3 negara, golongan A–D', beta: true, d: 'Perjalanan dinas jabatan ke 1 sampai 3 negara: golongan A–D, kelas pesawat, uang harian kegiatan dan waktu perjalanan; unduh PDF' },
      { k: 'pindah', h: '#/pindah', t: 'Dinas Pindah', i: 'package', s: 'Pegawai, keluarga, dan barang', beta: true, d: 'Perkiraan biaya perjalanan dinas pindah dalam dan luar negeri: tiket, uang harian, angkutan barang' },
      { k: 'pasal', h: '#/pasal', t: 'Cari Pasal Perjalanan Dinas', i: 'scroll-text', s: 'Bunyi pasal PMK apa adanya', d: 'Cari ketentuan PMK perjalanan dinas dalam negeri (113/2012 jo. 119/2023) dan luar negeri (164/2015 jo. 227/2016 dan 181/2019): bunyi pasal apa adanya, dengan tautan ke halaman PDF' },
    ],
  },
  {
    k: 'provinsi', h: '#/daerah', t: 'Biaya Per Wilayah', i: 'map', d: 'Semua satuan biaya per provinsi (bisa dibandingkan sampai 3 provinsi) dan per negara untuk luar negeri',
    sub: [{ k: 'ln', h: '#/daerah/ln', t: 'Luar Negeri', i: 'globe', s: 'Uang harian dan tiket pesawat', d: 'Uang harian per negara dan tiket per kota' }], flat: true, w: -1,
  },
  {
    k: 'pbj', h: '#/alat/invoice', t: 'Belanja Kegiatan', i: 'shopping-cart', d: 'Invoice dan pajaknya, honorarium, paket kegiatan rapat, lembur, serta pemeliharaan dan operasional',
    sub: [
      { k: 'invoice', h: '#/alat/invoice', t: 'Hitung Invoice Barang/Jasa', i: 'receipt', s: 'Volume × harga, tanpa mouse', d: 'Daftar barang/jasa: volume × harga satuan × frekuensi, bisa diisi tanpa mouse' },
      { k: 'pajak', h: '#/alat/pajak', t: 'Kalkulator Pajak', i: 'percent', s: 'PPN dan PPh dari satu nilai', d: 'PPN, PPh 22, PPh 23, dan PPh 4(2) dari satu nilai; bisa diambil dari Hitung Invoice' },
      { k: 'honor', h: '#/alat/honor', t: 'Hitung Honorarium', i: 'hand-coins', s: 'PPh 21 dihitung per status', d: 'Honor narasumber, panitia, dan kegiatan: PPh 21 per status, rekap per golongan' },
      { k: 'kegiatan', h: '#/alat/kegiatan', t: 'Paket Kegiatan', i: 'presentation', s: 'Konsumsi, paket rapat, dan honor', beta: true, d: 'Biaya rapat/pertemuan: konsumsi rapat atau paket halfday, fullday, fullboard, ditambah honor, transpor, dan sewa gedung' },
      { k: 'lembur', h: '#/alat/lembur', t: 'Hitung Lembur', i: 'clock', s: 'Uang lembur dan uang makan', beta: true, d: 'Uang lembur dan uang makan lembur per golongan, ASN dan Non-ASN' },
      { k: 'pemeliharaan', h: '#/alat/pemeliharaan', t: 'Hitung Pemeliharaan dan Operasional', i: 'wrench', s: 'Gedung, kendaraan, dan sarana', beta: true, d: 'Pagu pemeliharaan gedung, kendaraan dinas, dan sarana kantor per tahun' },
    ],
  },
  {
    k: 'data', h: '#/perubahan', t: 'Data SBM', i: 'database', d: 'Perubahan satuan biaya antartahun anggaran dan unduhan tabel biaya ke Excel', w: 4,
    sub: [
      { k: 'perubahan', h: '#/perubahan', t: 'Perubahan SBM', i: 'git-compare', s: 'Naik, turun, baru, atau dihapus', d: 'Bandingkan dengan tahun anggaran sebelumnya: naik, turun, baru, atau dihapus, lengkap dengan selisihnya' },
      { k: 'unduh', h: '#/unduh', t: 'Unduh Tabel Biaya', i: 'file-spreadsheet', s: 'Semua tabel ke Excel', d: 'Tabel satuan biaya sebagai Excel, siap dipakai untuk RAB atau lampiran' },
    ],
  },
];
// Nama halaman referensi (Catatan Umum KMK/PMK mengikuti tahun anggaran)
const refName = (r) => (r.kind ? `${r.n} ${Y.srcKind}` : r.n);
const REF_CRUMB = { t: 'Referensi', h: '#/jelajah', i: 'library' };
// Urutan Alat Bantu: Biaya Per Wilayah paling atas, Unduh Tabel Biaya paling bawah (w = bobot urutan)
TOOLS.forEach((t, i) => { t._i = i; });
TOOLS.sort((a, b) => (a.w ?? 0) - (b.w ?? 0) || a._i - b._i);
// Alat bantu yang bisa difavoritkan, satu daftar 'saved' dengan satuan biaya (kunci 'alat:<k>')
const TOOL_FAV = new Map();
TOOLS.forEach((t) => {
  if (t.flat) TOOL_FAV.set(t.k, { k: t.k, h: t.h, t: t.t, i: t.i, d: t.d });
  (t.sub || []).forEach((x) => { if (!x.soon && !TOOL_FAV.has(x.k)) TOOL_FAV.set(x.k, x); });
});
const toolFav = (key) => (typeof key === 'string' && key.startsWith('alat:') ? TOOL_FAV.get(key.slice(5)) : null);
// Di bilah bawah, Hitung Perjalanan memakai ikon rute supaya tidak tertukar dengan tombol kalkulator
const barTool = (t) => (t.k === 'hitung' ? { ...t, i: 'route' } : t);
// Alat yang bisa ditunjuk pencarian pintar (js/paham.js)
const alatCari = () => new Map([...TOOL_FAV].map(([k, t]) => [k, t]));
const laporCari = (q) => ({ href: '#/lainnya/masukan?' + new URLSearchParams({ jenis: 'lain', hal: `Pencarian: ${q.trim().slice(0, 120)}` }), t: 'Kurang pas? Laporkan pencarian ini', d: 'Membuka Masukan & Dukungan. Tidak ada yang terkirim sebelum kamu mengirimnya.', i: 'megaphone' });
const betaTools = () => TOOLS.flatMap((t) => t.sub || []).filter((x) => x.beta);
const toolAt = (path) => [...TOOL_FAV.values()].find((t) => t.h === path);
// Tinggi bilah di bawah layar (hanya PC)
const taskH = () => $('.taskbar')?.offsetHeight || 0;
const isDesk = () => window.matchMedia('(min-width: 1024px)').matches;
const isMac = /Mac|iPhone|iPad/.test(navigator.platform || '');

/* ---------------- Tema ---------------- */
const mq = window.matchMedia('(prefers-color-scheme: dark)');
function applyTheme() {
  const pref = store.get('theme', 'light');
  const dark = pref === 'dark' || (pref === 'system' && mq.matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  const meta = $('meta[name="theme-color"]');
  if (meta) meta.content = dark ? '#0F173E' : '#222D63';
  $$('[data-theme-ico]').forEach((el) => { el.innerHTML = ic(dark ? 'sun' : 'moon'); const t = dark ? 'Mode terang' : 'Mode gelap'; if (el.dataset.tt !== undefined) el.dataset.tt = t; else el.title = t; });
}
mq.addEventListener?.('change', applyTheme);
function toggleTheme() {
  const dark = document.documentElement.dataset.theme === 'dark';
  store.set('theme', dark ? 'light' : 'dark');
  applyTheme();
}

/* ---------------- Util UI ---------------- */
// Titik emas penanda menu Masukan sampai halamannya pernah dibuka sekali
const newDot = (attr) => `<i class="new-dot" ${attr} aria-label="Baru"></i>`;
const fbDot = () => (store.get('seenfb', 0) ? '' : newDot('data-fbdot'));
const pgmDot = () => (pgmSeen() ? '' : newDot('data-pgmdot'));
// Titik di menu Lainnya (HP): masih ada Masukan atau Pengumuman yang belum dibuka
const moreDot = () => (store.get('seenfb', 0) && pgmSeen() ? '' : newDot('data-moredot'));
function syncDots() {
  const fb = !!store.get('seenfb', 0), pg = pgmSeen();
  if (fb) $$('[data-fbdot]').forEach((d) => d.remove());
  if (pg) $$('[data-pgmdot]').forEach((d) => d.remove());
  if (fb && pg) $$('[data-moredot]').forEach((d) => d.remove());
}
function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => el.classList.remove('show'), 1800);
}
async function copy(text, msg = 'Disalin') {
  try { await navigator.clipboard.writeText(text); toast(msg); }
  catch { const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); toast(msg); } catch { toast('Gagal menyalin'); } ta.remove(); }
}
const sifatChip = (b) => `<span class="chip ${SIFAT[b.sifat].cls}" title="${esc(SIFAT[b.sifat].text)}">${SIFAT[b.sifat].label}</span>`;
const sifatChipTip = (b) => `<span class="tip"><button type="button" class="tip-btn chip ${SIFAT[b.sifat].cls}">${SIFAT[b.sifat].label} ${ic('info')}</button><span class="tip-body" role="tooltip"><b>${SIFAT[b.sifat].label}.</b> ${esc(SIFAT[b.sifat].text)}</span></span>`;
const refChip = (b) => `<span class="chip ref">${lampShort(b)}</span>`;
const pdfBtn = (b) => `<a class="btn sm pdf-btn" href="${pdfLink(b)}" target="_blank" rel="noopener" title="Buka PDF asli ${Y.src} langsung di halaman tabel ini (tab baru)"><span class="pdf-badge">PDF</span><span><i>Cek di </i>${Y.srcKind} <i>asli </i><b>${pageRange(b)}</b></span>${ic('external-link', 'pdf-ext')}</a>`;
// Daftar tabel yang sedang memakai persentase dibayar < 100%
function effNotice() {
  const all = effAll();
  const items = Object.entries(all).map(([k, v]) => {
    const [bid, t] = k.split(':'); const ti = Number(t);
    if (!S.butir[bid]) return null;
    const e = ENTRIES.find((x) => x.butir === bid && x.table === ti) || ENTRIES.find((x) => x.butir === bid);
    return `<a class="chip" href="#/b/${bid}?t=${ti}">${esc(e ? (e.tab || e.name) : S.butir[bid].title)} ${pctTxt(v)}</a>`;
  }).filter(Boolean);
  if (!items.length) return '';
  return `<div class="eff-note eff-sum" role="status">${ic('triangle-alert')}<div><b>Simulasi efisiensi aktif.</b> Angka berikut ditampilkan sebagian; besaran resmi tampil dicoret. <span class="chips">${items.join('')}</span></div><button type="button" class="btn sm danger" data-eff-clear>Kembali ke 100% semua</button></div>`;
}
// Kotak "Dibayar %" per komponen di alat Perjalanan Dinas: simpan saat selesai diketik (Enter atau keluar kotak)
document.addEventListener('change', (e) => {
  const i = e.target.closest('[data-effk]');
  if (!i) return;
  const raw = i.value.trim().replace(',', '.').replace('%', '');
  const v = raw === '' ? 100 : Number(raw);
  if (!(v > 0 && v <= 100)) { toast('Isi persentase 1 sampai 100'); route(); return; }
  for (const k of i.dataset.effk.split(',')) setEffKey(k, v);
  toast(v === 100 ? 'Kembali ke 100%' : `Dibayar ${pctTxt(v)}`);
  route();
});
document.addEventListener('keydown', (e) => { const i = e.target.closest('[data-effk]'); if (i && e.key === 'Enter') { e.preventDefault(); i.blur(); } });
document.addEventListener('focusin', (e) => { const i = e.target.closest('[data-effk]'); if (i) i.select(); });
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-eff-clear]');
  if (!b) return;
  clearEff(); toast('Semua kembali ke 100%'); route();
});

// Pilihan tahun anggaran (memuat ulang aplikasi dengan data tahun terpilih)
function yearSwitch(where) {
  const ys = Object.keys(YEARS).map(Number).sort((a, b) => b - a);
  const opts = ys.map((y) => `<button type="button" class="yr-opt${y === Y.y ? ' on' : ''}" role="option" aria-selected="${y === Y.y}" data-year="${y}"><span class="yr-opt-t"><b>${y}</b><small>${YEARS[y].sources}</small></span>${y === Y.y ? ic('check', 'yr-ok') : ''}</button>`).join('');
  return `<div class="yr yr-${where}"><button type="button" class="yr-btn" aria-haspopup="listbox" aria-expanded="false" title="Ganti tahun anggaran">${ic('calendar', 'yr-cal')}<span class="yr-lbl">Tahun Anggaran:</span><b class="yr-cur">${Y.y}</b>${ic('chevron-down', 'yr-chev')}</button><div class="yr-menu" role="listbox" aria-label="Tahun anggaran" hidden>${opts}</div></div>`;
}
function closeYearMenus(except) {
  document.querySelectorAll('.yr.open').forEach((w) => {
    if (w === except) return;
    w.classList.remove('open');
    w.querySelector('.yr-btn').setAttribute('aria-expanded', 'false');
    w.querySelector('.yr-menu').hidden = true;
  });
}
function openYearMenu(w) {
  const btn = w.querySelector('.yr-btn');
  const m = w.querySelector('.yr-menu');
  closeYearMenus(w);
  // posisi fixed agar tidak terpotong sidebar/topbar; ukur tombol sebelum menu ditampilkan
  const r = btn.getBoundingClientRect();
  w.classList.add('open'); btn.setAttribute('aria-expanded', 'true');
  const width = Math.max(r.width, 230);
  let left = r.left;
  if (left + width > innerWidth - 8) left = Math.max(8, innerWidth - 8 - width);
  m.style.cssText = `position:fixed;top:${Math.round(r.bottom + 6)}px;left:${Math.round(left)}px;width:${Math.round(width)}px`;
  m.hidden = false;
  (m.querySelector('.yr-opt.on') || m.querySelector('.yr-opt')).focus();
}
function bindYearSwitch(root) {
  root.addEventListener('click', (e) => {
    const btn = e.target.closest('.yr-btn');
    if (btn) { e.preventDefault(); const w = btn.closest('.yr'); if (w.classList.contains('open')) closeYearMenus(); else openYearMenu(w); return; }
    const opt = e.target.closest('.yr-opt');
    if (opt) {
      e.preventDefault();
      const y = Number(opt.dataset.year);
      closeYearMenus();
      if (y !== Y.y) { document.querySelectorAll('.yr-cur').forEach((x) => { x.textContent = y; }); switchYear(y); }
      return;
    }
    if (!e.target.closest('.yr-menu')) closeYearMenus();
  });
  root.addEventListener('keydown', (e) => {
    const w = document.querySelector('.yr.open');
    if (!w) return;
    if (e.key === 'Escape') { closeYearMenus(); w.querySelector('.yr-btn').focus(); return; }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      const os = [...w.querySelectorAll('.yr-opt')];
      const i = os.indexOf(document.activeElement);
      os[(i + (e.key === 'ArrowDown' ? 1 : -1) + os.length) % os.length].focus();
      e.preventDefault();
    }
  });
  window.addEventListener('resize', () => closeYearMenus());
  window.addEventListener('hashchange', () => closeYearMenus());
}
const firstVal = (t) => { const r = t.rows.find((x) => x.n); const i = valueCols(t)[0]; return r ? r.n[i] : null; };
const pageRange = (b) => (b.pages.length > 1 ? `hal. ${b.pages[0]}–${b.pages[b.pages.length - 1]}` : `hal. ${b.pages[0]}`);
// Nama singkat butir seperti di sidebar (untuk daftar rujukan)
const namaButir = (id, ti = 0) => { const l = babOfButir(id)?.items.filter((x) => x.butir === id) || []; const it = l.find((x) => x.table === ti) || l[0]; return it ? (it.full || it.n) : S.butir[id].title; };
const groupOf = (gid) => GROUPS.find((g) => g.id === gid);

let favPaint = null;
function saved() { return store.get('saved', []); }
function isSaved(k) { return saved().includes(k); }
function toggleSaved(k) {
  const s = saved();
  const i = s.indexOf(k);
  if (i >= 0) s.splice(i, 1); else s.unshift(k);
  store.set('saved', s);
  drawFavs();
  favPaint?.(); // tombol favorit di kepala alat yang sedang dibuka
  return i < 0;
}
// Favorit yang masih ada di data (alat bantu atau satuan biaya), urut terbaru dulu
function favItems() {
  return saved().map((k) => { const t = toolFav(k); if (t) return { tool: t }; const e = entry(k); return e ? { e } : null; }).filter(Boolean);
}
function pushRecent(k) {
  const r = store.get('recent', []).filter((x) => x !== k);
  r.unshift(k);
  store.set('recent', r.slice(0, 6));
}

/* ---------------- Shell ---------------- */
function shell() {
  const bottom = NAV.map((n) => n.k === 'cari'
    ? `<a href="${n.h}" data-nav="${n.k}" class="search-fab"><span class="fab">${ic('search')}</span><span class="lbl">${n.t}</span></a>`
    : `<a href="${n.h}" data-nav="${n.k}">${ic(n.i)}<span>${n.t}</span>${n.k === 'lainnya' ? moreDot() : ''}</a>`).join('');
  const brand = `<a class="brand" href="#/"><span class="brand-mark"><span>SBM</span></span><span class="brand-text"><b>Standar Biaya Masukan</b><small>${Y.sources}</small></span></a>`;
  $('#app').innerHTML = `
  <aside class="sidebar" aria-label="Navigasi">
    ${brand}
    <div class="side-year">${yearSwitch('side')}</div>
    <div class="side-scroll" id="sideScroll">${sideHtml()}</div>
  </aside>
  <div class="content">
    <header class="topbar">
      ${brand}
      ${yearSwitch('top')}
      <nav class="crumbs" id="crumbs" aria-label="Lokasi"></nav>
      <span class="spacer"></span>
      <span class="top-act" id="topAct"></span>
      <button class="icon-btn" id="themeBtn" data-theme-ico aria-label="Ganti tema"></button>
    </header>
    <main class="main" id="main" tabindex="-1"></main>
  </div>
  ${bilahHtml({ search: `<button class="task-search" id="topSearch" type="button" aria-label="Cari">${ic('search')}<span>Ketik bebas, mis. hotel jogja gol 3</span><kbd>${isMac ? '⌘' : 'Ctrl'} K</kbd></button>`, dots: { masukan: fbDot(), pengumuman: pgmDot() } })}
  <nav class="bottomnav">${bottom}</nav>
  <div class="pal" id="pal" hidden>
    <div class="pal-back" data-pal-close></div>
    <div class="pal-box" role="dialog" aria-modal="true" aria-label="Cari di SBM ${Y.y}">
      <div class="pal-in">${ic('search')}<input id="palq" type="search" placeholder="Ketik bebas, mis. dinas ke surabaya 3 hari" maxlength="200" autocomplete="off" spellcheck="false" aria-controls="palList"><kbd data-pal-close>Esc</kbd></div>
      <div class="pal-list" id="palList" role="listbox"></div>
      <div class="pal-foot"><span><kbd>↑</kbd><kbd>↓</kbd> pilih</span><span><kbd>↵</kbd> buka</span><span><kbd>Esc</kbd> tutup</span><a id="palAll" href="#/cari">Lihat semua hasil ${ic('arrow-right')}</a></div>
    </div>
  </div>
  <div class="rail-tip" id="railTip" role="tooltip"></div>
  <div class="toast" id="toast" role="status"></div>`;
  $('#themeBtn').onclick = toggleTheme;
  $('#barTheme').onclick = toggleTheme;
  bindYearSwitch(document);
  $('#topSearch').onclick = () => openPalette('');
  document.addEventListener('keydown', (e) => {
    const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName) || !!document.activeElement?.closest?.('.calc-root');
    const isK = e.key && e.key.toLowerCase() === 'k' && (e.ctrlKey || e.metaKey);
    if ((e.key === '/' && !typing) || isK) {
      e.preventDefault();
      if (isDesk()) { if (palOpen()) closePalette(); else openPalette(''); }
      else if ($('#q')) $('#q').focus();
      else location.hash = '#/cari';
    }
  });
  initSidebar();
  initPalette();
  initRujukan();
  initBilah({
    salin: () => copy(SITE_URL, 'Tautan disalin. Tinggal tempel ke rekanmu.'),
    $, esc, isSaved, toggleSaved,
    tools: TOOLS.map((t) => ({ t: t.flat ? '' : t.t, items: (t.flat ? [TOOL_FAV.get(t.k)] : []).concat((t.sub || []).filter((x) => !x.soon)).map(barTool) })),
    favAll: () => favItems().map((f) => (f.tool ? barTool(f.tool) : { h: `#/b/${f.e.butir}?t=${f.e.table}`, t: f.e.name, i: f.e.icon })),
    savedTools: () => saved().map(toolFav).filter(Boolean).map(barTool),
    // Beranda dan halaman Favorit menampilkan daftar yang sama: segarkan setelah pilihan ditutup
    onClose: () => { if (/^(#\/?|#\/tersimpan)?$/.test(location.hash.split('?')[0])) route(); },
  });
  applyTheme();
}

/* ---------------- Sidebar (PC) ---------------- */
function sideHtml() {
  const main = SIDE_MAIN.map((n) => `<a class="side-link" href="${n.h}" data-side="${n.k}" data-tip="${n.t}">${ic(n.i)}<span>${n.t}</span></a>`).join('');
  const acc = (key, name, icon, badge, body, cls = '') => `
    <div class="acc${cls}" data-acc="${key}">
      <button class="acc-h" type="button" aria-expanded="false" aria-controls="acc-${key}" data-tip="${esc(name)}">
        <span class="acc-ico">${ic(icon)}</span><span class="acc-t">${esc(name)}</span>${badge}${ic('chevron-down', 'acc-chev')}
      </button>
      <div class="acc-p" id="acc-${key}"><div class="acc-in">${body}</div></div>
    </div>`;
  const stagger = (arr) => arr.map((h, i) => h.replace('<a ', `<a style="--i:${Math.min(i, 14)}" `).replace('<div ', `<div style="--i:${Math.min(i, 14)}" `)).join('');
  const babs = BABS.map((b) => {
    const parts = [`<div class="fly-h">${ic(b.icon)}${esc(b.name)}</div>`];
    parts.push(`<a class="acc-it acc-all" href="#/bab/${b.key}" data-item="bab:${b.key}">${ic('layout-grid')}<span>Ringkasan bab</span></a>`);
    if (!b.active) parts.push(`<div class="acc-soon">${ic('clock')}<span>Segera hadir. Daftar butirnya sudah bisa dilihat.</span></div>`);
    for (const g of b.groups) {
      if (g.t) parts.push(`<div class="acc-g">${esc(g.t)}</div>`);
      for (const it of g.items) parts.push(`<a class="acc-it${it.active ? '' : ' off'}" href="${it.href}" data-item="${it.k}" title="${esc(it.full || it.n)}">${ic(it.icon)}<span>${esc(it.n)}</span>${it.active ? '' : ic('lock-keyhole', 'lk')}</a>`);
    }
    const badge = b.active ? `<span class="acc-n">${b.count}</span>` : '<span class="acc-n soon">Segera</span>';
    return acc(b.key, b.name, b.icon, badge, stagger(parts), b.active ? '' : ' soon');
  }).join('');
  // Judul kelompok sekaligus tombol ke halaman yang memuat semuanya
  const lbl = (t, h, k) => `<a class="side-label side-all" href="${h}" data-side="${k}" data-tip="${t}">${ic('layout-grid')}<span>${t}</span></a>`;
  const toolLinks = TOOLS.map((t) => {
    if (t.sub && !t.flat) {
      const body = stagger([`<div class="fly-h">${ic(t.i)}${esc(t.t)}</div>`, ...t.sub.filter((x) => !x.hideSide).map((x) => `<a class="acc-it${x.soon ? ' soon-it' : ''}" href="${x.h}" data-item="tool:${x.k}" title="${esc(x.t)}${x.soon ? ' (segera hadir)' : ''}">${ic(x.i)}<span>${esc(x.t)}</span>${x.soon ? ic('clock', 'lk') : ''}${x.beta ? '<em class="side-beta">Beta</em>' : ''}</a>`)]);
      return acc(t.k, t.t, t.i, '', body);
    }
    return `<a class="side-link" href="${t.h}" data-side="${t.k}" data-tip="${esc(t.t)}">${ic(t.i)}<span>${esc(t.t)}</span>${t.soon ? '<em class="side-soon">Segera</em>' : ''}</a>`;
  }).join('');
  return `
    <nav class="side-main">${main}</nav>
    ${lbl('Alat bantu', '#/alat', 'alat')}
    <div class="side-babs side-tools" aria-label="Alat bantu">${toolLinks}</div>
    ${lbl('Bab satuan biaya', '#/jelajah', 'jelajah')}
    <div class="side-babs">${babs}</div>
    <div class="side-label">Referensi</div>
    <nav class="side-main side-ref">${REF_LINKS.map((r) => `<a class="side-link" href="${r.h}" data-item="ref:${r.h}" data-tip="${esc(refName(r))}">${ic(r.icon)}<span>${esc(refName(r))}</span></a>`).join('')}</nav>
    <div class="side-label">Aplikasi</div>
    <nav class="side-main side-app">${SIDE_APP.map((n) => `<a class="side-link" href="${n.h}" data-side="${n.k}" data-tip="${n.t}">${ic(n.i)}<span>${n.t}</span></a>`).join('')}</nav>`;
}

let openAcc = null;
let keepFly = null;
function setAcc(key, { scroll = false } = {}) {
  openAcc = key;
  const rail = document.documentElement.dataset.rail === '1';
  $$('.acc').forEach((a) => {
    const on = !rail && a.dataset.acc === key;
    a.classList.toggle('open', on);
    a.querySelector('.acc-h').setAttribute('aria-expanded', String(on));
  });
  if (scroll && key && !rail) setTimeout(() => sideReveal(key), 380);
}
function sideReveal(key) {
  const sc = $('#sideScroll');
  const acc = $(`.acc[data-acc="${key}"]`);
  if (!sc || !acc) return;
  const s = sc.getBoundingClientRect();
  const on = acc.querySelector('.acc-it.on');
  const h = acc.querySelector('.acc-h').getBoundingClientRect();
  const a = acc.getBoundingClientRect();
  let dy = 0;
  if (on) {
    const r = on.getBoundingClientRect();
    if (r.bottom > s.bottom - 12) dy = r.bottom - s.bottom + 48;
    else if (r.top < s.top + 12) dy = r.top - s.top - 48;
  } else if (a.bottom > s.bottom - 8) dy = Math.min(a.bottom - s.bottom + 8, h.top - s.top - 8);
  else if (h.top < s.top) dy = h.top - s.top - 8;
  if (dy) sc.scrollBy({ top: dy, behavior: 'smooth' });
}
function closeFly() { $$('.acc.fly').forEach((a) => a.classList.remove('fly')); }
function openFly(acc) {
  const was = acc.classList.contains('fly');
  closeFly();
  hideRailTip();
  if (was) return;
  const h = acc.querySelector('.acc-h').getBoundingClientRect();
  const p = acc.querySelector('.acc-p');
  acc.classList.add('fly');
  const winH = window.innerHeight - taskH();
  const maxH = winH - 24;
  const ph = Math.min(p.scrollHeight, maxH);
  p.style.top = Math.max(12, Math.min(h.top - 6, winH - ph - 12)) + 'px';
}
function setRail(on) {
  document.documentElement.dataset.rail = on ? '1' : '0';
  store.set('rail', on);
  const b = $('#railBtn');
  if (b) { b.innerHTML = ic(on ? 'panel-left-open' : 'panel-left-close'); const t = on ? 'Lebarkan sidebar' : 'Ciutkan sidebar'; b.setAttribute('aria-label', t); b.dataset.tt = t; }
  closeFly();
  setAcc(openAcc);
}
const railTip = () => $('#railTip');
function hideRailTip() { railTip()?.classList.remove('show'); }
function initSidebar() {
  setRail(!!store.get('rail', false));
  $('#railBtn').onclick = () => setRail(document.documentElement.dataset.rail !== '1');
  $('#sideScroll').addEventListener('click', (e) => {
    const h = e.target.closest('.acc-h');
    if (!h) return;
    const acc = h.closest('.acc');
    const key = acc.dataset.acc;
    const tool = TOOLS.find((t) => t.k === key && t.sub && !t.flat);
    const target = babByKey(key) ? '#/bab/' + key : tool ? tool.h : null; // Referensi tidak punya halaman ringkasan
    const onTarget = target && location.hash.split('?')[0] === target;
    if (document.documentElement.dataset.rail === '1') {
      const wasFly = acc.classList.contains('fly');
      if (!wasFly || !target || onTarget) openFly(acc); // buka/tutup flyout
      if (target && !onTarget) { keepFly = key; location.hash = target; }
      return;
    }
    // Klik bab: buka sub-menu sekaligus ke Ringkasan bab. Klik lagi saat sudah di ringkasan: tutup.
    if (acc.classList.contains('open') && (!target || onTarget)) { setAcc(null); return; }
    setAcc(key, { scroll: true });
    if (target && !onTarget) location.hash = target;
  });
  document.addEventListener('click', (e) => { if (!e.target.closest('.acc.fly')) closeFly(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeFly(); });
  window.addEventListener('resize', closeFly);
  $('#sideScroll').addEventListener('scroll', closeFly, { passive: true });
  // tooltip mode ciut
  const sb = $('.sidebar');
  sb.addEventListener('mouseover', (e) => {
    const el = e.target.closest('[data-tip]');
    if (!el || document.documentElement.dataset.rail !== '1' || el.closest('.acc.fly')) return;
    if (el.closest('.acc')?.classList.contains('fly')) return;
    const r = el.getBoundingClientRect();
    const t = railTip();
    t.textContent = el.dataset.tip;
    t.style.top = r.top + r.height / 2 + 'px';
    t.style.left = r.right + 10 + 'px';
    t.classList.add('show');
  });
  sb.addEventListener('mouseout', (e) => { if (!e.relatedTarget || !sb.contains(e.relatedTarget) || !e.relatedTarget.closest('[data-tip]')) hideRailTip(); });
}
function sideActive(sideKey, itemKey, babKey) {
  $$('[data-side]').forEach((a) => a.classList.toggle('on', a.dataset.side === sideKey));
  $$('[data-item]').forEach((a) => a.classList.toggle('on', a.dataset.item === itemKey));
  $$('.acc').forEach((a) => a.classList.toggle('has-on', !!itemKey && !!a.querySelector(`[data-item="${CSS.escape(itemKey)}"]`)));
  if (babKey && babKey !== openAcc) setAcc(babKey, { scroll: true });
  else if (babKey) setTimeout(() => sideReveal(babKey), 30);
  if (keepFly && keepFly === babKey) keepFly = null; // flyout tetap terbuka setelah klik bab di mode ciut
  else closeFly();
}

/* ---------------- Breadcrumb ---------------- */
// act: tombol di ujung kanan baris lokasi (PC), mis. rujukan PDF di halaman butir
function setCrumbs(list, act = '') {
  const el = $('#crumbs');
  if (!el) return;
  $('#topAct').innerHTML = act;
  el.innerHTML = list.map((c, i) => {
    const last = i === list.length - 1;
    const inner = `${c.i ? ic(c.i) : ''}<span>${esc(c.t)}</span>`;
    return (i ? ic('chevron-right', 'cs') : '') + (c.h && !last ? `<a href="${c.h}">${inner}</a>` : `<b${last ? ' aria-current="page"' : ''}>${inner}</b>`);
  }).join('');
}

function setNav(k) {
  $$('[data-nav]').forEach((a) => a.classList.toggle('on', a.dataset.nav === k));
}

/* ---------------- Jendela cari (PC) ---------------- */
let palIdx = 0;
let palItems = [];
const palOpen = () => !$('#pal').hidden;
function openPalette(q) {
  closePick();
  const pal = $('#pal');
  const inp = $('#palq');
  if (pal.hidden) {
    pal.hidden = false;
    requestAnimationFrame(() => pal.classList.add('show'));
  }
  inp.value = q || '';
  renderPalette(inp.value);
  inp.focus();
  inp.setSelectionRange(inp.value.length, inp.value.length);
}
function closePalette() {
  const pal = $('#pal');
  if (pal.hidden) return;
  pal.classList.remove('show');
  setTimeout(() => { pal.hidden = true; }, 160);
}
function babIconOf(butirId) {
  const b = babOfButir(butirId);
  const it = b?.items.find((x) => x.butir === butirId);
  return it?.icon || b?.icon || 'file-text';
}
function renderPalette(q) {
  const list = $('#palList');
  const all = $('#palAll');
  all.href = '#/cari' + (q.trim() ? '?q=' + encodeURIComponent(q) : '');
  const secs = [];
  const item = (x) => ({ href: x.href, t: x.t, html: !!x.html, d: x.d, dHtml: !!(x.html || x.snip), i: x.i, k: x.k, v: x.v });
  if (!q.trim()) {
    const recent = store.get('recent', []).map(entry).filter(Boolean).slice(0, 4);
    if (recent.length) secs.push({ t: 'Terakhir dilihat', items: recent.map((e) => item({ href: `#/b/${e.butir}?t=${e.table}`, t: e.name, d: e.desc, i: e.icon })) });
    secs.push({ t: 'Buka bab', items: BABS.map((b) => item({ href: `#/bab/${b.key}`, t: b.name, d: b.desc, i: b.icon, k: b.active ? `${b.count} jenis` : 'Segera' })) });
    secs.push({ t: 'Alat', items: [
      item({ href: '#/rute', t: 'SBM Perjalanan', d: 'Dari kota X ke kota Y: semua satuan biaya yang relevan', i: 'signpost' }),
      item({ href: '#/daerah', t: 'Biaya Per Wilayah', d: 'Per provinsi (bisa dibandingkan sampai 3) dan per negara', i: 'map' }),
      item({ href: '#/hitung', t: 'Hitung Perjalanan', d: 'Perkiraan biaya dari tujuan, lama, dan pelaksana', i: 'calculator' }),
      item({ href: '#/alat/lembur', t: 'Hitung Lembur', d: 'Uang lembur dan uang makan lembur per golongan', i: 'clock' }),
      item({ href: '#/alat/kegiatan', t: 'Paket Kegiatan', d: 'Konsumsi rapat, paket halfday/fullday/fullboard, honor', i: 'presentation' }),
      item({ href: '#/alat/pajak', t: 'Kalkulator Pajak', d: 'PPN, PPh 22, PPh 23, PPh 4 ayat (2), PNBP', i: 'percent' }),
    ] });
    const hist = store.get('qhist', []).slice(0, 5);
    if (hist.length) secs.push({ t: 'Pencarian terakhir', items: hist.map((h) => item({ href: '#q:' + h, t: h, i: 'history' })) });
  } else {
    if (!pasalReady()) loadPasal().then(() => { if ($('#palq')?.value === q) renderPalette(q); }).catch(() => {});
    const h = paham(q, alatCari());
    const pas = h && h.jenis !== 'saran';
    if (pas) {
      const op = (x) => item({ href: x.h.startsWith('#/cari?q=') ? '#q:' + decodeURIComponent(x.h.slice(9)) : x.h, t: x.t, d: x.d, i: x.i, k: x.k });
      h.kartu.forEach((k) => secs.push({ kartu: k, items: k.acts.map((a) => ({ href: a.h })) }));
      if (h.pilihan.length) secs.push({ t: h.tanya, tanya: true, cat: h.cat, items: h.pilihan.map(op) });
      if (h.terkait.length) secs.push({ t: 'Terkait', items: h.terkait.slice(0, 3).map(op) });
      secs.push({ t: '', items: [item(laporCari(q))] });
    }
    const r = pas ? { best: [], menus: [], rows: [], pens: [], soon: [] } : search(q);
    const nq = pas ? '' : norm(q);
    const tools = TOOLS.flatMap((t) => (t.sub ? t.sub : [t])).filter((t, i, a) => a.findIndex((x) => x.h === t.h) === i && nq.length >= 3 && norm(`${t.t} ${t.d}`).includes(nq));
    if (nq.length >= 3 && norm('pmk 113 119 2012 2023 164 227 181 2015 2016 2019 perjalanan dinas dalam negeri luar negeri tempat sah lampiran iv vi lumpsum biaya riil pindah').includes(nq)) tools.unshift({ h: '#/lainnya/perjadin', t: 'Dasar Hukum & PDF · Perjalanan Dinas', d: 'PMK perjalanan dinas dalam negeri dan luar negeri (PDF dan pasal yang dipakai)', i: 'scale' });
    if (nq.length >= 3 && norm('masukan saran kritik laporkan lapor koreksi angka salah keliru bug fitur baru usul dukungan dukung donasi').includes(nq)) tools.unshift({ h: '#/lainnya/masukan', t: 'Masukan & Dukungan', d: 'Koreksi angka, perbaikan fitur, atau usulan fitur baru', i: 'megaphone' });
    if (nq.length >= 3 && norm('pengumuman kabar terbaru pembaruan daftar penguji relawan volunteer uji coba beta tester').includes(nq)) tools.unshift({ h: '#/pengumuman', t: 'Pengumuman', d: 'Kabar terbaru Cek SBM dan ajakan menjadi penguji', i: 'bell' });
    if (tools.length) secs.push({ t: 'Alat bantu', items: tools.slice(0, 4).map((t) => item({ href: t.h, t: t.t, d: t.d, i: t.i, k: 'Alat' })) });
    if (r.best.length) secs.push({ t: 'Langsung ke', items: r.best.slice(0, 6).map((x) => item({ ...x, i: x.kind === 'Rute' ? 'route' : x.kind === 'Daerah' ? 'map' : x.kind === 'Bab' ? 'plane' : 'corner-down-left', k: x.kind })) });
    if (r.menus.length) secs.push({ t: 'Jenis satuan biaya', items: r.menus.slice(0, 6).map((x) => item({ ...x, i: babIconOf(x.ref.id), k: lampShort(x.ref) })) });
    if (r.rows.length) secs.push({ t: 'Baris tabel', items: r.rows.slice(0, 6).map((x) => item({ ...x, d: (x.d || '') + (x.v ? ' · ' + x.v : ''), html: true, i: 'list', v: null })) });
    if (r.pens.length) secs.push({ t: 'Dalam teks aturan', items: r.pens.slice(0, 4).map((x) => item({ ...x, snip: true, i: 'file-text', k: x.src.split(' ')[0] })) });
    const ph = !pas && pasalReady() ? pasalHits(q, 3) : [];
    if (ph.length) secs.push({ t: 'Pasal PMK Perjalanan Dinas', items: ph.map((x) => item({ ...x, snip: true, i: 'scroll-text', k: 'PMK' })) });
    if (r.soon.length) secs.push({ t: 'Belum tersedia', items: r.soon.slice(0, 4).map((b) => item({ href: `#/b/${b.id}`, t: b.title, d: `${babByKel(b.kel)?.name || ''} · ${lampShort(b)}`, i: 'lock-keyhole', k: 'Segera' })) });
    if (!pas) {
      const sr = h ? h.saran.filter((x) => !r.menus.some((m) => m.href === x.h)) : [];
      if (sr.length && !r.best.length && !r.menus.length) secs.push({ t: 'Mungkin yang ini', items: sr.map((x) => item({ href: x.h, t: x.t, d: x.d, i: x.i, k: x.k })) });
      if (norm(q).length > 2) secs.push({ t: secs.length ? '' : `Belum ketemu yang pas untuk “${q.trim()}”`, items: [item(laporCari(q))] });
    }
    if (r.corrected && (r.best.length || r.menus.length || r.rows.length || r.pens.length)) secs.unshift({ t: `Menampilkan hasil untuk “${r.corrected}”`, items: [] });
  }
  palItems = secs.flatMap((s) => s.items);
  palIdx = 0;
  let n = 0;
  list.innerHTML = palItems.length || secs.length ? secs.map((s) => {
    if (s.kartu) { const w = kartuHtml(s.kartu, n, s === secs[0]); n += s.items.length; return w; }
    return `${s.t ? `<div class="pal-sec${s.tanya ? ' ask' : ''}">${esc(s.t)}</div>` : ''}${s.cat ? `<p class="pal-cat">${esc(s.cat)}</p>` : ''}${s.items.map((x) => {
    const i = n++;
    return `<a class="pal-it${i === 0 ? ' on' : ''}" href="${esc(x.href)}" data-pi="${i}" role="option"><span class="pal-ico">${ic(x.i || 'arrow-right')}</span><span class="pal-tx"><span class="pal-t">${x.html ? x.t : esc(x.t)}</span>${x.d ? `<span class="pal-d">${x.dHtml ? x.d : esc(x.d)}</span>` : ''}</span>${x.k ? `<span class="pal-k">${esc(x.k)}</span>` : ''}${ic('corner-down-left', 'pal-enter')}</a>`;
  }).join('')}`;
  }).join('') : '';
  markPal();
  if (q.trim() && !palItems.length) list.innerHTML = `<div class="pal-empty">${ic('search')}<b>Tidak ada hasil untuk “${esc(q)}”</b><span>Coba nama provinsi, kota, atau jenis biaya.</span></div>`;
}
function markPal() { $$('#palList [data-pi]').forEach((a) => a.classList.toggle(a.classList.contains('btn') ? 'cur' : 'on', Number(a.dataset.pi) === palIdx)); }
function palMove(d) {
  if (!palItems.length) return;
  palIdx = (palIdx + d + palItems.length) % palItems.length;
  markPal();
  $(`#palList [data-pi="${palIdx}"]`)?.scrollIntoView({ block: 'nearest' });
}
function palGo(href) {
  if (href.startsWith('#q:')) { openPalette(href.slice(3)); return; }
  saveQuery($('#palq').value);
  if (!href.startsWith('#')) { window.open(href, '_blank', 'noopener'); return; }
  closePalette();
  location.hash = href;
}
function initPalette() {
  const inp = $('#palq');
  let tmr;
  inp.addEventListener('input', () => { clearTimeout(tmr); tmr = setTimeout(() => renderPalette(inp.value), 70); });
  inp.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); palMove(1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); palMove(-1); }
    else if (e.key === 'Enter') { e.preventDefault(); const it = palItems[palIdx]; if (it) palGo(it.href); else if (inp.value.trim()) palGo('#/cari?q=' + encodeURIComponent(inp.value)); }
    else if (e.key === 'Escape') { e.preventDefault(); closePalette(); }
  });
  $('#pal').addEventListener('click', (e) => {
    if (e.target.closest('[data-pal-close]')) { closePalette(); return; }
    const a = e.target.closest('#palList [data-pi]');
    if (a) { e.preventDefault(); palGo(a.getAttribute('href')); return; }
    if (e.target.closest('#palAll')) { e.preventDefault(); palGo($('#palAll').getAttribute('href')); }
  });
  $('#palList').addEventListener('mousemove', (e) => {
    const a = e.target.closest('[data-pi]');
    if (a && Number(a.dataset.pi) !== palIdx) { palIdx = Number(a.dataset.pi); markPal(); }
  });
  window.addEventListener('hashchange', closePalette);
}

/* ---------------- Router ---------------- */
function parseHash() {
  const h = location.hash.replace(/^#/, '') || '/';
  const [path, qs] = h.split('?');
  const params = Object.fromEntries(new URLSearchParams((qs || '').split('#')[0]));
  const anchor = h.includes('#') ? h.split('#')[1] : null;
  return { parts: path.split('/').filter(Boolean), params, anchor };
}

let lastPath = null;
const ALAT_CRUMB = { t: 'Alat Bantu', h: '#/alat' };
const RUTE_CRUMB = { t: 'Perjalanan Dinas', h: '#/rute', i: 'route' };
function route() {
  // Tautan berbagi: isian dipasang dulu, lalu alatnya dibuka
  if (window.__bagi) {
    const raw = window.__bagi; window.__bagi = null;
    openShared(raw).then((h) => {
      if (!h) { toast('Tautan berbagi tidak bisa dibuka'); route(); return; }
      toast('Isian dari tautan dimuat. Periksa ulang sebelum dipakai.');
      if (location.hash.split('?')[0] !== h) location.hash = h; else route();
    });
    return;
  }
  const { parts, params, anchor } = parseHash();
  const main = $('#main');
  const key = parts[0] || 'beranda';
  const pathKey = parts.join('/');
  // pencarian: perbarui hasil tanpa merender ulang kotak
  if (key === 'cari' && lastPath === 'cari' && $('#q')) {
    updateResults(params.q || '');
    return;
  }
  if (key === 'segera') { const bb = babByKel(parts[1]); location.replace('#/bab/' + (bb ? bb.key : 'perjadin')); return; }
  let html = '';
  let after = null;
  const home = { t: 'Beranda', h: '#/', i: 'house' };
  let cr = [home];
  let side = [null, null, null];
  let topAct = '';
  try {
    switch (key) {
      case 'beranda': setNav('beranda'); side = ['beranda']; ({ html, after } = viewBeranda(params, AUTHOR)); break;
      case 'jelajah': setNav('jelajah'); side = ['jelajah']; cr.push({ t: 'Jelajah' }); html = viewJelajah(); break;
      case 'bab': {
        setNav('jelajah');
        const bb = babByKey(parts[1]) || BABS[0];
        cr.push({ t: bb.name, i: bb.icon });
        side = [null, 'bab:' + bb.key, bb.key];
        ({ html, after } = viewBab(bb));
        break;
      }
      case 'b': {
        setNav('jelajah');
        const bb = babOfButir(parts[1]);
        if (bb) {
          const ti = Number(params.t || 0);
          const it = bb.items.find((x) => x.butir === parts[1] && x.table === ti) || bb.items.find((x) => x.butir === parts[1]);
          cr.push({ t: bb.name, h: '#/bab/' + bb.key, i: bb.icon }, { t: it ? (it.full || it.n) : parts[1] });
          side = [null, it?.k, bb.key];
        }
        ({ html, after } = viewButir(parts[1], params, anchor));
        if (S.butir[parts[1]]) topAct = pdfBtn(S.butir[parts[1]]);
        break;
      }
      case 'cari': setNav('cari'); cr.push({ t: 'Cari' }); html = viewCari(params.q || ''); after = () => afterCari(params.q || ''); break;
      case 'alat':
        setNav('alat');
        cr.push({ t: 'Alat Bantu', h: '#/alat', i: 'calculator' });
        if (['invoice', 'pajak', 'honor', 'kegiatan', 'lembur', 'pemeliharaan'].includes(parts[1])) {
          const pbj = TOOLS.find((x) => x.k === 'pbj');
          const t = pbj.sub.find((x) => x.k === parts[1]);
          side = [null, 'tool:' + t.k, 'pbj'];
          cr.push({ t: pbj.t, h: pbj.h, i: 'shopping-cart' }, { t: t.t });
          const ui = { $, $$, toast, copy, route };
          if (t.k === 'invoice') ({ html, after } = viewInvoice(ui));
          else if (t.k === 'pajak') ({ html, after } = viewPajak(ui, params));
          else if (t.k === 'honor') ({ html, after } = viewHonor(ui));
          else if (t.k === 'kegiatan') ({ html, after } = viewPaket(ui));
          else if (t.k === 'lembur') ({ html, after } = viewLembur(ui));
          else ({ html, after } = viewPemeliharaan(ui));
        }
        else { side = ['alat']; cr[cr.length - 1] = { t: 'Alat Bantu', i: 'calculator' }; html = viewAlat(); }
        break;
      case 'perubahan': setNav('alat'); side = [null, 'tool:perubahan', 'data']; cr.push(ALAT_CRUMB, { t: 'Data SBM', h: '#/perubahan', i: 'database' }, { t: 'Perubahan SBM' }); ({ html, after } = viewPerubahan({ $, $$, toast })); break;
      case 'unduh': setNav('alat'); side = [null, 'tool:unduh', 'data']; cr.push(ALAT_CRUMB, { t: 'Data SBM', h: '#/perubahan', i: 'database' }, { t: 'Unduh Tabel Biaya' }); ({ html, after } = viewUnduh({ $, $$, toast })); break;
      case 'daerah':
        setNav('alat');
        side = ['provinsi'];
        cr.push(ALAT_CRUMB);
        if (parts[1] === 'p') { cr.push({ t: 'Biaya Per Wilayah', h: '#/daerah', i: 'map' }, { t: S.prov[parts[2]]?.nama || 'Provinsi' }); ({ html, after } = viewProv(parts[2], params)); }
        else if (parts[1] === 'ln') { cr.push({ t: 'Biaya Per Wilayah', h: '#/daerah', i: 'map' }, { t: 'Luar Negeri' }); ({ html, after } = viewDaerah('ln', params)); }
        else { cr.push({ t: 'Biaya Per Wilayah', i: 'map' }); ({ html, after } = viewDaerah('dn', params)); }
        break;
      case 'rute': setNav('alat'); side = [null, 'tool:rute', 'rute']; cr.push(ALAT_CRUMB, RUTE_CRUMB, { t: 'SBM Perjalanan' }); ({ html, after } = viewRute(params)); break;
      case 'massal': setNav('alat'); side = [null, 'tool:massal', 'rute']; cr.push(ALAT_CRUMB, RUTE_CRUMB, { t: 'Perjadin (banyak asal)' }); ({ html, after } = viewMassal({ $, $$, toast, effNotice, placeField, attachAC })); break;
      case 'luarnegeri': setNav('alat'); side = [null, 'tool:luarnegeri', 'rute']; if (parts[1] === 'contoh') { cr.push(ALAT_CRUMB, RUTE_CRUMB, { t: 'Perjadin Luar Negeri', h: '#/luarnegeri', i: 'plane-takeoff' }, { t: 'Contoh Kasus' }); ({ html, after } = viewLnContoh({ toast })); break; } cr.push(ALAT_CRUMB, RUTE_CRUMB, { t: 'Perjadin Luar Negeri' }); ({ html, after } = viewLuarNegeri({ $, $$, toast, effNotice, attachAC })); break;
      case 'tujuan': case 'pindah': case 'uji': { setNav('alat'); const rt = TOOLS.find((x) => x.k === 'rute'); const t = rt.sub.find((x) => x.k === key); side = [null, 'tool:' + key, 'rute']; cr.push(ALAT_CRUMB, RUTE_CRUMB, { t: t.t }); ({ html, after } = (key === 'tujuan' ? viewTujuan : key === 'uji' ? viewUji : viewPindah)({ $, $$, toast, effNotice, placeField, attachAC })); break; }
      case 'pasal': setNav('alat'); side = [null, 'tool:pasal', 'rute']; cr.push(ALAT_CRUMB, RUTE_CRUMB, { t: 'Cari Pasal Perjalanan Dinas' }); ({ html, after } = viewPasal({ $, $$ }, params)); break;
      case 'hitung': if (params.ke) isiHitung(params); setNav('alat'); side = [null, 'tool:hitung', 'rute']; cr.push(ALAT_CRUMB, RUTE_CRUMB, { t: 'Hitung Perjalanan' }); ({ html, after } = viewHitung()); break;
      case 'bandingkan': {
        // Bandingkan Wilayah dilebur ke Biaya Per Wilayah
        const ps = (params.p || '').split(',').filter((x) => S.prov[x]);
        location.replace(ps.length ? `#/daerah/p/${ps[0]}${ps.length > 1 ? '?vs=' + ps.slice(1, 3).join(',') : ''}` : '#/daerah');
        return;
      }
      case 'pengumuman': setNav('lainnya'); side = ['pengumuman']; { const pg = PENGUMUMAN.find((x) => x.id === parts[1]); cr.push(pg ? { t: 'Pengumuman', h: '#/pengumuman', i: 'bell' } : { t: 'Pengumuman', i: 'bell' }, ...(pg ? [{ t: pg.t }] : [])); } ({ html, after } = viewPengumuman({ id: parts[1], $, $$, toast, copy, menus: betaTools(), author: AUTHOR, authorLink, site: SITE_URL.replace('https://', ''), ver: APP_VER, onSeen: syncDots })); break;
      case 'tersimpan': setNav('tersimpan'); side = ['tersimpan']; cr.push({ t: 'Favorit', i: 'star' }); html = viewSaved(); break;
      case 'lainnya': {
        // Halaman lama PMK Perjalanan Dinas sudah digabung ke Dasar Hukum & PDF (seksi Perjalanan Dinas)
        const toPd = parts[1] === 'perjadin';
        if (toPd) { parts[1] = 'tentang'; history.replaceState(null, '', '#/lainnya/tentang'); }
        const ref = REF_LINKS.find((r) => r.h === '#/lainnya/' + parts[1]);
        if (ref) { setNav('jelajah'); cr.push(REF_CRUMB, { t: refName(ref) }); side = [null, 'ref:' + ref.h, null]; }
        else if (parts[1] === 'aplikasi') { setNav('lainnya'); cr.push({ t: 'Lainnya', h: '#/lainnya', i: 'menu' }, { t: 'Tentang aplikasi' }); side = ['aplikasi']; }
        else if (parts[1] === 'versi') { setNav('lainnya'); cr.push({ t: 'Lainnya', h: '#/lainnya', i: 'menu' }, { t: 'Tentang aplikasi', h: '#/lainnya/aplikasi' }, { t: 'Riwayat Versi' }); side = ['aplikasi']; ({ html, after } = viewVersi()); break; }
        else if (parts[1] === 'masukan') { setNav('lainnya'); cr.push({ t: 'Lainnya', h: '#/lainnya', i: 'menu' }, { t: 'Masukan & Dukungan' }); side = ['masukan']; ({ html, after } = viewFeedback(params)); break; }
        else { setNav('lainnya'); cr.push({ t: 'Lainnya' }); side = ['pengaturan']; }
        ({ html, after } = viewMore(ref || parts[1] === 'aplikasi' ? parts[1] : ''));
        if (toPd) { const a0 = after; after = () => { a0 && a0(); requestAnimationFrame(() => document.getElementById('pd')?.scrollIntoView({ block: 'start' })); }; }
        break;
      }
      default: html = `<div class="empty">Halaman tidak ditemukan. <a href="#/">Kembali ke Beranda</a></div>`;
    }
  } catch (err) {
    console.error(err);
    html = `<div class="empty">Terjadi kesalahan saat menampilkan halaman. <a href="#/">Kembali ke Beranda</a></div>`;
  }
  // Keterangan (i) menempel pada kata terakhir judul supaya tidak jatuh sendirian ke baris baru
  html = html.replace(/([^\s<>]*)<\/h1>\s*<p class="subtitle">([\s\S]*?)<\/p>/g, (m, w, t) => `<span class="nw">${w} ${tip(t)}</span></h1>`);
  main.innerHTML = html + footer();
  if (pathKey !== lastPath) {
    window.scrollTo(0, 0); main.classList.remove('enter'); void main.offsetWidth; main.classList.add('enter');
    // Lepas kelas animasi setelah selesai agar tidak ada lapisan (stacking context) yang menimpa keterangan (i)
    clearTimeout(main._enterT); main._enterT = setTimeout(() => main.classList.remove('enter'), 1100);
  }
  lastPath = key === 'cari' ? 'cari' : pathKey;
  setCrumbs(cr, topAct);
  sideActive(side[0], side[1], side[2]);
  const sk = shareKeyOf(parts);
  if (sk) addShareBtn(sk);
  const path = '#/' + parts.join('/');
  favPaint = null;
  addFavBtn(path);
  drawFavs();
  const bt = toolAt(path);
  if (bt?.beta) addBeta(bt.t);
  if (after) after();
  rujukanHalaman(main, key, !!bt || key === 'daerah' || key === 'luarnegeri', namaButir);
}

// Tombol Bagikan di kepala alat: isian ikut di dalam tautan (bagian #, tidak dikirim ke server)
function addShareBtn(k) {
  const rst = $('#main .page-head .page-reset');
  if (!rst) return;
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'btn sm page-share'; b.title = 'Bagikan tautan berisi isian ini. Siapa pun yang membuka tautannya akan melihat angka yang sama.';
  b.innerHTML = `${ic('share-2')}<span>Bagikan</span>`;
  b.onclick = async () => {
    let link;
    try { link = await shareLink(k); } catch (e) { console.error(e); toast('Tautan gagal dibuat'); return; }
    if (link.length > 8000) { toast('Isian terlalu banyak untuk dibagikan lewat tautan'); return; }
    if (navigator.share && matchMedia('(pointer: coarse)').matches) {
      try { await navigator.share({ title: `${shareTitle(k)} · Cek SBM`, url: link }); return; } catch (e) { if (e && e.name === 'AbortError') return; }
    }
    copy(link, 'Tautan disalin. Isian ikut di dalam tautan, jadi penerima melihat angka yang sama.');
  };
  rst.before(b);
}

// Tombol favorit di kepala halaman alat bantu
function addFavBtn(path) {
  const t = toolAt(path);
  const head = $('#main .page-head');
  if (!t || !head) return;
  const fk = 'alat:' + t.k;
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'btn sm page-fav';
  const paint = (on) => {
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', String(on));
    b.title = on ? 'Hapus dari favorit' : 'Jadikan favorit: alat ini tampil di bilah bawah (komputer), Beranda (HP), dan halaman Favorit';
    b.innerHTML = `${ic('star')}<span>${on ? 'Favorit' : 'Jadikan favorit'}</span>`;
  };
  favPaint = () => paint(isSaved(fk));
  favPaint();
  b.onclick = () => { const on = toggleSaved(fk); toast(on ? 'Ditambahkan ke favorit' : 'Dihapus dari favorit'); };
  const at = $('.page-share', head) || $('.page-reset', head);
  if (at) at.before(b); else head.append(b);
}

// #/hitung?dari=..&ke=..&hari=..&tk=..&org=.. (dari pencarian): isi Hitung Perjalanan lalu bersihkan alamatnya
function isiHitung(p) {
  history.replaceState(null, '', '#/hitung');
  const A = resolve(p.dari || 'jakarta'), B = resolve(p.ke);
  if (!A || !B || A.id === B.id) return;
  const hari = Math.min(365, Math.max(1, Math.round(Number(p.hari)) || 1)), org = Math.min(999, Math.max(1, Math.round(Number(p.org)) || 1));
  Object.assign(KP, { lingkup: 'dn', dari: A.id, ke: B.id, jenis: 'lk', hari, malam: p.malam ? Math.min(hari, Math.max(1, Math.round(Number(p.malam)) || 1)) : autoMalam(hari), malamManual: !!p.malam, tgl: ['', ''], sah: false, sahId: '', wz: 1 });
  if (Object.hasOwn(KP.org, p.tk) || p.org) for (const k of Object.keys(KP.org)) KP.org[k] = k === (Object.hasOwn(KP.org, p.tk) ? p.tk : 'e4') ? org : 0;
}

const AUTHOR = { handle: '@ryanepwijaya', url: 'https://www.threads.com/@ryanepwijaya' };
const authorLink = (cls = '') => `<a class="${cls}" href="${AUTHOR.url}" target="_blank" rel="noopener" title="Buka Threads ${AUTHOR.handle}">${AUTHOR.handle}</a>`;
// Kaki halaman: tidak menyebut tahun anggaran satu per satu; daftar tahunnya ada di /sbm/ (scripts/build_seo.mjs)
function footer() {
  const th = new Date().getFullYear();
  return `<footer class="foot">
    <div class="foot-k">
      <div><b>Alat bantu baca, bukan dokumen resmi</b><p>Selalu cek ulang ke ketentuan aslinya, dan konsultasikan kebijakan internal satker dengan pejabat perbendaharaan di satker Anda.</p></div>
      <nav aria-label="Bantuan"><b>Bantuan</b><a href="#/lainnya/aplikasi">Tentang aplikasi</a><a href="#/lainnya/masukan?jenis=koreksi">Laporkan angka keliru</a></nav>
      <nav aria-label="Referensi"><b>Referensi</b><a href="#/lainnya/tentang">Dasar hukum dan PDF</a><a href="/sbm/">Versi teks semua tahun</a></nav>
    </div>
    <div class="foot-b"><span>Sumber: ${Y.sources}</span><span>© 2026${th > 2026 ? `–${th}` : ''} Dibuat oleh ${authorLink()} · Versi ${APP_VER}</span></div>
  </footer>`;
}
// Penafian lengkap (halaman Tentang)
function disclaimerCard() {
  return `<section class="card card-pad disc-card" id="penafian"><h2 class="disc-h">${ic('triangle-alert')} Penafian</h2>
    <ol class="disc-list">
      <li>Aplikasi ini adalah alat bantu baca yang disusun secara mandiri, <b>bukan dokumen atau publikasi resmi</b> Kementerian Keuangan.</li>
      <li>Angka dan teks diambil dari ${esc(Y.src)}${Y.y === 2027 ? ' dan PMK 54/2026' : ''} dan sudah diperiksa ulang, tetapi kesalahan tetap mungkin terjadi. <b>Selalu cek ulang ke ketentuan aslinya</b> sebelum dipakai untuk penyusunan anggaran, pengujian tagihan, atau pertanggungjawaban. Tombol PDF di setiap halaman membuka halaman dokumen yang dirujuk.</li>
      <li>Hasil alat bantu (perkiraan biaya, kertas kerja uji, simulasi persentase dibayar, dan dokumen draf yang diunduh) adalah <b>perkiraan</b>, bukan dasar pembayaran.</li>
      <li>Satker dapat menetapkan kebijakan internal, misalnya efisiensi atau pembatasan tertentu. <b>Konsultasikan dengan pejabat perbendaharaan di satker Anda</b> (PPK, PPSPM, atau bendahara) untuk kebijakan yang berlaku di satker.</li>
    </ol>
    <p class="disc-by">© 2026 Dibuat oleh ${authorLink()}.</p>
  </section>`;
}

/* ---------------- Beranda ---------------- */
function babCard(b, i) {
  const pops = b.popular.map((k) => b.items.find((x) => x.k === k || x.butir === k)).filter(Boolean);
  return `<a class="bab-card${b.active ? '' : ' soon'}" href="#/bab/${b.key}" style="--i:${i}">
    <div class="bc-top"><span class="bc-ico">${ic(b.icon)}</span>${b.active ? '' : '<span class="chip soon">Segera</span>'}</div>
    <b class="bc-name">${esc(b.name)}</b>
    <p class="bc-desc">${esc(b.desc)}</p>
    <div class="bc-pop">${pops.map((x) => `<span>${ic(x.icon)}${esc(x.n)}</span>`).join('')}</div>
    <div class="bc-foot"><span>${b.count} ${b.active ? 'jenis satuan biaya' : 'butir'}</span></div>
  </a>`;
}
// Bab yang paling sering dibuka: kartu lebih besar dengan tautan langsung ke tabel yang paling dicari
function babFeature(b, i) {
  const links = SHORTCUTS.map((k) => b.items.find((x) => x.k === k)).filter(Boolean);
  return `<div class="bab-card feat" style="--i:${i}">
    <a class="feat-head" href="#/bab/${b.key}">
      <span class="bc-ico">${ic(b.icon)}</span>
      <span class="feat-tx"><b class="bc-name">${esc(b.name)}</b><span class="bc-desc">${esc(b.desc)}</span></span>
    </a>
    <div class="feat-links">${links.map((x) => `<a href="${x.href}">${ic(x.icon)}<span class="fl-tx"><b>${esc(x.n)}</b>${x.desc ? `<small>${esc(x.desc)}</small>` : ''}</span></a>`).join('')}</div>
    <a class="bc-foot feat-all" href="#/bab/${b.key}">Semua ${b.count} jenis satuan biaya perjalanan dinas</a>
  </div>`;
}
function entryRow(e) {
  const b = S.butir[e.butir];
  return `<a class="li" href="#/b/${e.butir}?t=${e.table}" title="${esc(e.desc)}"><span class="li-ico">${ic(e.icon)}</span><div class="grow"><div class="t">${esc(e.name)}</div></div><span class="chip ${SIFAT[b.sifat].cls} hide-sm">${SIFAT[b.sifat].label}</span><span class="li-ref hide-sm">${lampShort(b)}</span>${ic('chev', 'chev')}</a>`;
}

/* ---------------- Jelajah (HP) ---------------- */
// Gaya kotaknya sama dengan Alat Bantu dan Biaya Per Wilayah
function viewJelajah() {
  const ubin = (h, i, t, d, cip = '') => `<a class="prov" href="${h}">${ic(i, 'al-art')}<b>${esc(t)}${cip}</b><small>${esc(d)}</small></a>`;
  const blok = (i, t, n, isi, cls = '') => `<section class="prov-grp card${cls}"><h2 class="prov-gh">${ic(i)} ${t} <span>${n}</span></h2><div class="prov-grid">${isi}</div></section>`;
  const babs = BABS.map((b) => ubin('#/bab/' + b.key, b.icon, b.name, b.desc, ` <em class="jl-n">${b.active ? `${b.count} jenis` : 'Segera'}</em>`)).join('');
  const refs = REF_LINKS.map((r) => ubin(r.h, r.icon, refName(r), r.d)).join('');
  return `
  <div class="page-head"><h1 class="title">Jelajah</h1><p class="subtitle">Satuan biaya dikelompokkan per bab, mengikuti kelompok dalam ${Y.src}.</p></div>
  <div class="prov-groups al-g">${blok('book-open', 'Bab satuan biaya', `${BABS.length} bab`, babs, ' tri')}${blok('library', 'Referensi', `${REF_LINKS.length} bacaan`, refs)}</div>`;
}

/* ---------------- Halaman bab ---------------- */
function viewBab(bab) {
  const butirs = [...new Set(bab.items.map((x) => x.butir))].map((id) => S.butir[id]);
  const nBT = butirs.filter((b) => b.sifat === 'BT').length;
  const card = (it, i) => {
    const b = S.butir[it.butir];
    return `<a class="ent${it.active ? '' : ' off'}" href="${it.href}" style="--i:${i}">
      <span class="ent-ico">${ic(it.icon)}</span>
      <span class="ent-tx"><b>${esc(it.full || it.n)}</b><small>${esc(it.desc || b.title)}</small>
      <span class="ent-meta"><span class="chip ${SIFAT[b.sifat].cls}">${SIFAT[b.sifat].label}</span><span class="li-ref">${lampShort(b)}</span></span></span>
    </a>`;
  };
  let n = 0;
  const groups = bab.groups.map((g) => `${g.t ? `<h2 class="group-title">${ic(g.icon || bab.icon)} ${esc(g.t)} <span class="count">${g.items.length} jenis</span></h2>` : ''}<div class="ent-grid">${g.items.map((it) => card(it, n++)).join('')}</div>`).join('');
  const tools = bab.key === 'perjadin' ? `<div class="bab-tools">
      <a href="#/rute">${ic('signpost')}<span><b>SBM perjalanan</b><small>Kota X ke kota Y</small></span></a>
      <a href="#/daerah">${ic('map')}<span><b>Biaya per wilayah</b><small>Per provinsi dan per negara</small></span></a>
      <a href="#/hitung">${ic('calculator')}<span><b>Hitung perjalanan</b><small>Perkiraan biaya + PDF</small></span></a>
      <a href="#/daerah/ln">${ic('globe')}<span><b>Luar negeri</b><small>Per negara & kota</small></span></a>
    </div>` : '';
  const html = `
  <div class="page-head bab-head">
    <div class="crumb"><a href="#/jelajah">Jelajah</a><span class="sep">›</span>${esc(bab.name)}</div>
    <div class="bab-title"><span class="bab-ico">${ic(bab.icon)}</span><div><h1 class="title">${esc(bab.name)}</h1><p class="bab-desc">${esc(bab.desc)}</p></div></div>
    <div class="chips">${bab.active ? `<span class="chip">${bab.count} jenis satuan biaya</span>` : ''}<span class="chip">${butirs.length} butir ${Y.srcKind}</span>${nBT ? `<span class="chip bt">${nBT} batas tertinggi</span>` : ''}${butirs.length - nBT ? `<span class="chip dl">${butirs.length - nBT} dapat dilampaui</span>` : ''}</div>
  </div>
  ${bab.active ? '' : `<div class="callout soon-call">${ic('clock')}<div><b>Segera hadir.</b> Bab ini belum dibuka pada tahap 1 (perjalanan dinas). Datanya sudah diekstrak dari ${Y.src} dan akan diaktifkan pada tahap berikutnya. Daftar butirnya bisa dilihat di bawah.</div></div>`}
  ${tools}
  ${groups}`;
  return { html };
}

/* ---------------- Tabel ---------------- */
function cellVal(t, r, i) {
  if (r.n && r.n[i] != null) return money(t, r.n[i], r.cu || t.cur);
  return esc(r.v[i]);
}

// Cocokkan kata kunci ke nama kabupaten/kota (data wilayah), kembalikan tempat beserta provinsinya
function cityToProv(toks) {
  if (!W.list || !toks.length || toks.join('').length < 3) return [];
  // "kab"/"kabupaten"/"kota" dipakai sebagai penyaring jenis, bukan bagian nama
  const kind = toks.some((t) => t === 'kab' || t === 'kabupaten') ? 'kab' : toks.includes('kota') ? 'kota' : null;
  const name = toks.filter((t) => !['kab', 'kabupaten', 'kota'].includes(t));
  if (!name.length || name.join('').length < 3) return [];
  const q = name.join(' ');
  const hitP = (words) => name.every((tk) => words.some((w) => w.startsWith(tk)));
  const out = [];
  for (const it of W.list) {
    if (it.t === 'Provinsi' || it.id === 'jakarta' || !it.kind) continue;
    if (kind && it.kind !== kind) continue;
    const pv = S.prov[it.p];
    if (hitP(norm([pv.nama, ...(pv.alias || [])].join(' ')).split(' '))) continue; // nama provinsi sudah cocok sendiri
    const nm = norm(it.n.replace(/^(Kab\.|Kota|Kabupaten)\s+/i, ''));
    const als = (it.al || []).map(norm);
    if (hitP(nm.split(' ')) || als.some((a) => hitP(a.split(' ')))) out.push({ n: it.n, p: it.p, exact: nm === q || als.includes(q) });
  }
  // Bila ada yang persis sama (nama atau sebutan, mis. "solo"), tampilkan itu saja.
  // Bila kata kunci persis nama provinsi (mis. "bali"), kota yang hanya mirip awalannya diabaikan.
  const provExact = S.provList.some((pv) => [pv.nama, ...(pv.alias || [])].some((x) => norm(x) === q));
  return out.some((x) => x.exact) || provExact ? out.filter((x) => x.exact) : out;
}
// Kelompok tanpa nomor di lampiran diberi kode bantu (mis. 29.g0); kode itu tidak ditampilkan
const kodeGrup = (c) => (/\.g\d+$/.test(c) ? '' : `<span class="gc">${esc(c)}</span>`);
function renderTable(t, opt = {}) {
  const vc = new Set(valueCols(t));
  const uc = unitCol(t);
  const hideCols = new Set();
  if (uc && uc.unit) hideCols.add(uc.i);
  // HP: tabel dengan 4 kolom nilai atau lebih jadi daftar; ketuk satu baris untuk melihat semua angkanya
  const rinci = opt.kk && HP.matches && vc.size > 3;
  if (!rinci && vc.has(opt.only)) for (const i of vc) if (i !== opt.only) hideCols.add(i);
  const cols = t.cols.map((c, i) => ({ c, i })).filter((x) => !hideCols.has(x.i));
  let rows = opt.rows || t.rows;
  const f = norm(opt.filter || '');
  let cityHits = [];
  if (f) {
    const toks = f.split(' ');
    // Tabel per provinsi: kata kunci kabupaten/kota ikut menampilkan baris provinsinya
    const provRows = opt.cityToProv && rows.some((r) => r.v && r.p);
    if (provRows) cityHits = cityToProv(toks);
    const hitProv = new Set(cityHits.map((x) => x.p));
    // singkatan provinsi (jatim, sumut, ntt, …)
    if (provRows) for (const pv of S.provList) if (toks.every((tk) => norm((pv.alias || []).join(' ')).split(' ').some((w) => w.startsWith(tk)))) hitProv.add(pv.id);
    const keep = [];
    let pendingGroup = null;
    for (const r of rows) {
      if (r.g) { pendingGroup = r; continue; }
      const hay = norm(r.v.join(' ') + ' ' + (pendingGroup ? pendingGroup.g : ''));
      if ((r.p && hitProv.has(r.p)) || toks.every((tk) => hay.split(' ').some((w) => w.startsWith(tk)))) {
        if (pendingGroup && !keep.includes(pendingGroup)) keep.push(pendingGroup);
        keep.push(r);
      }
    }
    rows = keep;
  }
  const hasGroups = rows.some((r) => r.g);
  const sortable = !hasGroups && opt.sortable !== false;
  if (opt.sort && sortable) {
    const { i, dir } = opt.sort;
    rows = [...rows].sort((a, b) => {
      const x = a.n?.[i] ?? a.v[i]; const y = b.n?.[i] ?? b.v[i];
      return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'id')) * dir;
    });
  }
  const hasCode = /^no$/i.test(t.cols[0]);
  const head = cols.map((x, k) => {
    const cls = [vc.has(x.i) ? 'n' : '', sortable && x.i > 0 ? 'sortable' : '', opt.sort && opt.sort.i === x.i ? (opt.sort.dir > 0 ? 'sorted-asc' : 'sorted-desc') : '', k === 1 ? 'sticky-col' : ''].join(' ');
    return `<th class="${cls}${x.i === 0 && hasCode ? ' code' : ''}" data-col="${x.i}">${esc(x.i === 0 && hasCode ? 'No' : shortCol(x.c))}</th>`;
  }).join('');
  const nCols = cols.length;
  const gDepth = rows.filter((r) => r.g).map((r) => r.c.split('.').length);
  const gMin = gDepth.length ? Math.min(...gDepth) : 0;
  const unitIdx = new Set(t.cols.map((c, i) => (/satuan/i.test(c) ? i : -1)).filter((i) => i >= 0));
  const UN = Object.fromEntries((S.data.singkatan || []).map((x) => [x[0], x[1]]));
  const body = rows.length ? rows.map((r) => {
    if (r.g) return `<tr class="grp g${Math.min(3, r.c.split('.').length - gMin)}"><td colspan="${nCols}"><span class="grp-in">${kodeGrup(r.c)}${esc(r.g)}</span></td></tr>`;
    const hl = opt.hl && r.c === opt.hl ? ' class="hl" id="hlrow"' : '';
    return `<tr${hl} data-code="${esc(r.c)}">${cols.map((x, k) => {
      if (x.i === 0 && hasCode) return `<td class="code">${esc(r.v[0] || '–')}</td>`;
      if (vc.has(x.i)) return `<td class="n">${cellVal(t, r, x.i)}</td>`;
      if (unitIdx.has(x.i)) return `<td class="unit">${UN[r.v[x.i]] ? `<abbr title="${esc(UN[r.v[x.i]])}">${esc(r.v[x.i])}</abbr>` : esc(r.v[x.i])}</td>`;
      return `<td class="${k === 1 ? 'lbl sticky-col' : 'lbl'}">${esc(r.v[x.i])}</td>`;
    }).join('')}</tr>`;
  }).join('') : `<tr><td colspan="${nCols}" class="empty">Tidak ada baris yang cocok.</td></tr>`;
  const meta = [];
  if (uc && uc.unit) meta.push(`Satuan: <b>${esc(uc.unit)}</b>${UN[uc.unit] ? ' (' + UN[uc.unit] + ')' : ''}`);
  if (t.cur === 'USD') meta.push('Nilai dalam <b>US$</b>');
  else if (rows.some((r) => r.cu === 'USD')) meta.push('Sebagian nilai dalam <b>US$</b>');
  const dataRows = rows.filter((r) => r.v).length;
  meta.push(`${dataRows} baris`);
  const hint = cityHits.length ? `<div class="city-hint">${ic('map-pin')}<div>${cityHits.slice(0, 4).map((x) => `<b>${esc(x.n)}</b> ada di <b>${esc(S.prov[x.p].nama)}</b>`).join('; ')}${cityHits.length > 4 ? `; dan ${cityHits.length - 4} lainnya` : ''}. Baris provinsinya ditampilkan.</div></div>` : '';
  const metaH = `${hint}<div class="tbl-meta">${meta.join('<span>·</span>')}</div>`;
  if (rinci) return metaH + daftarRinci(t, rows, { cols, vc, hasCode, sortable, gMin, dataRows, opt });
  return `${metaH}
  <div class="tbl-wrap"><table class="t${hasCode ? '' : ' nocode'}"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>`;
}

// Daftar rincian untuk HP: nama dan satu angka utama (bisa diganti di kepala daftar), angka lain muncul saat barisnya diketuk
function daftarRinci(t, rows, { cols, vc, hasCode, sortable, gMin, dataRows, opt }) {
  const lab = cols.filter((x) => !vc.has(x.i) && !(x.i === 0 && hasCode)), nilai = cols.filter((x) => vc.has(x.i));
  const utama = vc.has(opt.only) ? opt.only : nilai[0].i;
  const arah = opt.sort && opt.sort.i === utama ? (opt.sort.dir > 0 ? ' sorted-asc' : ' sorted-desc') : '';
  const isi = rows.map((r) => {
    if (r.g) return `<div class="rc-g g${Math.min(3, r.c.split('.').length - gMin)}">${kodeGrup(r.c)}${esc(r.g)}</div>`;
    const hl = opt.hl && r.c === opt.hl;
    return `<details class="rc${hl ? ' hl' : ''}"${hl ? ' id="hlrow"' : ''}${hl || dataRows === 1 ? ' open' : ''}><summary><span class="rc-n">${esc(r.v[lab[0].i])}${lab.slice(1).map((x) => `<small>${esc(r.v[x.i])}</small>`).join('')}</span><span class="rc-v">${cellVal(t, r, utama)}</span>${ic('chevron-down')}</summary>
      <dl>${nilai.map((x) => `<div><dt>${esc(shortCol(x.c))}</dt><dd data-k="${x.i}">${cellVal(t, r, x.i)}</dd></div>`).join('')}</dl></details>`;
  }).join('') || '<div class="empty">Tidak ada baris yang cocok.</div>';
  return `<div class="tbl-wrap rc-wrap"><div class="rc-h"><span>${esc(shortCol(lab[0].c))}</span><label><select data-rcol="${esc(opt.kk)}" aria-label="Angka yang ditampilkan di daftar">${nilai.map((x) => `<option value="${x.i}"${x.i === utama ? ' selected' : ''}>${esc(shortCol(x.c))}</option>`).join('')}</select>${ic('chevron-down')}</label>${sortable ? `<button type="button" class="icon-btn sm sortable${arah}" data-col="${utama}" aria-label="Urutkan menurut angka ini" title="Urutkan">${ic('arrow-up-down')}</button>` : ''}</div>${isi}</div>`;
}
document.addEventListener('change', (e) => {
  const s = e.target.closest?.('[data-rcol]'); if (!s) return;
  const i = Number(s.value), w = s.closest('.rc-wrap');
  kolomPilih.set(s.dataset.rcol, i);
  w.querySelectorAll('.rc').forEach((d) => { d.querySelector('.rc-v').innerHTML = d.querySelector(`dd[data-k="${i}"]`).innerHTML; });
  const u = w.querySelector('.sortable'); if (u) { u.dataset.col = i; u.classList.remove('sorted-asc', 'sorted-desc'); }
});

const keKet = () => $('#ket').scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
// Tabel yang muat selebar layar ikut gulir halaman (satu gulir saja); kotak cari dan judul kolom menempel di atas.
// Tabel yang lebih lebar dari layar tetap di dalam kotak supaya bisa digeser ke samping.
let fitObs = null;
function fitTable(host) {
  fitObs?.disconnect();
  const run = () => {
    const w = host.querySelector('.tbl-wrap'); if (!w) return;
    w.classList.remove('penuh');
    const muat = w.scrollWidth <= w.clientWidth + 1;
    const sec = host.closest('.tbl-sec');
    sec?.classList.toggle('nempel', muat);
    if (sec) sec.style.setProperty('--alat', `${sec.querySelector('.tbl-tools')?.offsetHeight || 0}px`);
    w.classList.toggle('penuh', muat);
  };
  run();
  let lebar = host.clientWidth;
  fitObs = new ResizeObserver(() => { if (host.clientWidth !== lebar) { lebar = host.clientWidth; run(); } });
  fitObs.observe(host);
}
const HP = window.matchMedia('(max-width: 640px)');
const kolomPilih = new Map(); // tabel -> kolom nilai yang dipilih di HP; berlaku selama halaman terbuka

function scrollHint(host) {
  const w = host.querySelector('.tbl-wrap');
  if (w && w.scrollWidth > w.clientWidth + 4) {
    const m = host.querySelector('.tbl-meta');
    if (m && !m.querySelector('.swipe')) m.insertAdjacentHTML('beforeend', '<span class="swipe">· geser tabel ke samping ›</span>');
  }
}

/* ---------------- Halaman butir ---------------- */
function renderReg(blocks, hlTokens = []) {
  const mk = (s) => {
    let h = esc(s);
    for (const t of hlTokens) if (t.length >= 3) h = h.replace(new RegExp('(' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'ig'), '<mark>$1</mark>');
    return h;
  };
  return blocks.map((bl) => {
    const lv = Math.min(bl.lvl || 0, 4);
    if (bl.t === 'h') return `<p class="blk h"><span class="m">${esc(bl.m)}</span>${mk(bl.x)}</p>`;
    if (bl.t === 'li') return `<p class="blk l${lv + 1}"><span class="m">${esc(bl.m)}</span>${mk(bl.x)}</p>`;
    return `<p class="blk${lv ? ' l' + lv : ''}">${mk(bl.x)}</p>`;
  }).join('');
}

function viewButir(id, params, anchor) {
  const b = S.butir[id];
  if (!b) return { html: `<div class="empty">Butir tidak ditemukan.</div>` };
  if (!b.active) {
    const bb = babOfButir(id);
    const it = bb?.items.find((x) => x.butir === id);
    return { html: `<div class="page-head"><div class="crumb"><a href="#/bab/${bb.key}">${esc(bb.name)}</a></div>
      <div class="bab-title"><span class="bab-ico">${ic(it?.icon || bb.icon)}</span><div><h1 class="title">${esc(it?.n || b.title)}</h1><p class="bab-desc">${esc(b.title)}</p></div></div>
      <div class="chips">${sifatChipTip(b)}${refChip(b)}<span class="chip soon">Segera hadir</span></div></div>
      <div class="callout soon-call">${ic('clock')}<div><b>Segera hadir.</b> Butir ini belum dibuka pada tahap 1 (perjalanan dinas). Tabel dan penjelasannya akan tampil saat bab ${esc(bb.name)} diaktifkan.</div></div>
      <div class="actions" style="margin-top:14px"><a class="btn" href="#/bab/${bb.key}">${ic(bb.icon)} Lihat bab ${esc(bb.name)}</a>${pdfBtn(b)}</div>` };
  }
  const ents = entriesOf(id);
  let ti = Math.max(0, Math.min(Number(params.t || 0), b.tables.length - 1));
  let tier = params.tier != null ? Number(params.tier) : null;
  const e = ents.find((x) => x.table === ti) || ents[0];
  pushRecent(e.key);
  const bab = babOfButir(id);
  const bgrp = bab ? bab.groups.find((gg) => gg.items.some((x) => x.butir === id && !x.also)) : null;
  const hlTokens = params.hl ? norm(params.hl).split(' ') : [];

  // Tab
  let tabs = '';
  let tableHtml = '';
  let tools = '';
  const state = { filter: params.q || '', sort: null, prov: params.p || '' };
  if (id === 'L1-29') {
    const tiers = rapatTiers();
    if (tier == null) {
      tier = 2;
      if (params.r) { const k = tiers.findIndex((x) => x.rows.some((r) => r.c === params.r)); if (k >= 0) tier = k; }
      if (ti === 1) tier = 3;
    }
    const labels = ['Menteri/Wamen', 'Eselon I–II/JF Utama', 'Eselon III/JF Madya ke bawah', 'Uang Harian Fullboard'];
    tabs = kotakTab(labels.map((l, k) => ({ t: l, i: ['landmark', 'award', 'users', 'wallet'][k], on: k === tier, attr: `data-tier="${k}"` })), 'Bagian tabel');
  } else if (ents.length > 1) {
    tabs = kotakTab(ents.map((x) => ({ t: esc(x.tab || x.name), i: TAB_IC[x.key] || x.icon, on: x.table === ti, attr: `data-t="${x.table}"` })), 'Bagian tabel');
  }

  const big = b.tables[ti].rows.length > 12;
  const provTable = b.tables[ti].rows.some((r) => r.p) && !['L2-2', 'L2-3', 'L2-6'].includes(id);
  const effCtl = `<div class="eff-ctl"><label for="effIn">Dibayar</label><span class="eff-box"><input id="effIn" type="text" inputmode="decimal" autocomplete="off" maxlength="6" value="100" aria-describedby="effHelp"><span>%</span></span>${tip('Untuk simulasi efisiensi, misalnya kebijakan pemotongan perjalanan dinas. Isi persentase yang dibayar (1–100); semua angka di tabel ini dihitung ulang dan besaran SBM aslinya tetap tampil dicoret di bawahnya. Berlaku per tabel dan per tahun anggaran selama halaman terbuka, dan ikut dipakai di halaman Rute, Daerah, dan Bandingkan; kembali 100% saat halaman dimuat ulang. Besaran resmi SBM tidak berubah.')}</div>`;
  if (id === 'L2-2') {
    tools = `<div class="tbl-tools"><select class="sel" id="provSel"><option value="">Semua provinsi (31)</option>${[...new Set(b.tables[0].rows.filter((r) => r.p).map((r) => r.p))].map((p) => `<option value="${p}"${p === state.prov ? ' selected' : ''}>${esc(S.prov[p].nama)}</option>`).join('')}</select><label class="field">${ic('search')}<input id="tblq" type="search" placeholder="Cari kabupaten/kota…" value="${esc(state.filter)}"></label>${effCtl}</div>`;
  } else if (id === 'L2-6') {
    tools = `<div class="tbl-tools"><label class="field">${ic('search')}<input id="tblq" type="search" placeholder="Cari kota, mis. surabaya atau jakarta makassar…" value="${esc(state.filter)}"></label>${effCtl}</div>`;
  } else if (big && !(id === 'L1-29')) {
    tools = `<div class="tbl-tools"><label class="field">${ic('search')}<input id="tblq" type="search" placeholder="${provTable ? 'Cari provinsi atau kabupaten/kota, mis. surakarta…' : 'Saring baris tabel…'}" value="${esc(state.filter)}"></label>${effCtl}</div>`;
  } else if (id === 'L1-29') {
    tools = `<div class="tbl-tools" id="rapatTools"><label class="field">${ic('search')}<input id="tblq" type="search" placeholder="Cari provinsi atau kabupaten/kota…" value="${esc(state.filter)}"></label>${effCtl}</div>`;
  } else if (valueCols(b.tables[ti]).length) {
    tools = `<div class="tbl-tools">${effCtl}</div>`;
  }

  const draw = () => {
    let t = b.tables[ti];
    let rows = null;
    let filter = state.filter;
    if (id === 'L1-29') {
      if (tier === 3) { t = b.tables[1]; rows = t.rows; }
      else { t = b.tables[0]; rows = rapatTiers()[tier].rows; }
    }
    if (id === 'L2-2' && state.prov) {
      rows = []; let take = false;
      for (const r of t.rows) { if (r.g) take = r.p === state.prov; if (take) rows.push(r); }
    }
    if (id === 'L2-6' && filter) {
      // pencocokan dua arah antar kota
      const toks = norm(filter).split(' ');
      rows = t.rows.filter((r) => r.v && toks.every((tk) => norm(r.v[1] + ' ' + r.v[2]).split(' ').some((w) => w.startsWith(tk))));
      filter = '';
    }
    const host = $('#tblHost');
    state.t = t;
    const inp = $('#effIn');
    if (inp && document.activeElement !== inp) inp.value = String(effPct(t)).replace('.', ',');
    const p = effPct(t);
    const ctl = $('.eff-ctl');
    if (ctl) ctl.classList.toggle('on', p < 100);
    const effNote = p < 100 ? `<div class="eff-note" role="status">${ic('alert')}<div><b>Ditampilkan ${pctTxt(p)} dari besaran SBM.</b> Angka dicoret di bawahnya adalah besaran resmi ${Y.src}. Dibulatkan ke rupiah terdekat.</div><button type="button" class="btn sm danger" id="effReset">Kembali ke 100%</button></div>` : '';
    // HP: tabel dengan banyak kolom nilai bisa dipilih satu kolom saja
    const vcs = valueCols(t), kk = `${Y.y}:${id}:${b.tables.indexOf(t)}`;
    const only = HP.matches && vcs.length > 1 ? kolomPilih.get(kk) : undefined;
    if (state.sort && only !== undefined && vcs.includes(state.sort.i) && state.sort.i !== only) state.sort = null;
    const pilih = HP.matches && vcs.length > 1 && vcs.length < 4 ? `<div class="kol" role="group" aria-label="Kolom yang ditampilkan"><button type="button" data-kol="" class="${only === undefined ? 'on' : ''}" aria-pressed="${only === undefined}">Semua</button>${vcs.map((i) => `<button type="button" data-kol="${i}" class="${only === i ? 'on' : ''}" aria-pressed="${only === i}">${esc(shortCol(t.cols[i]))}</button>`).join('')}</div>` : '';
    const geser = $('.kol', host)?.scrollLeft || 0;
    host.innerHTML = effNote + pilih + renderTable(t, { rows, filter, sort: state.sort, hl: params.r, only, kk, cityToProv: !['L2-2', 'L2-3', 'L2-6'].includes(id) });
    const kol = $('.kol', host);
    if (kol) {
      kol.scrollLeft = geser;
      kol.onclick = (ev) => { const bt = ev.target.closest('[data-kol]'); if (!bt) return; if (bt.dataset.kol === '') kolomPilih.delete(kk); else kolomPilih.set(kk, Number(bt.dataset.kol)); draw(); $(`[data-kol="${bt.dataset.kol}"]`, host)?.focus({ preventScroll: true }); };
    }
    fitTable(host);
    const rs = $('#effReset');
    if (rs) rs.onclick = () => { setEffPct(t, 100); draw(); toast('Kembali ke 100%'); };
    scrollHint(host);
    if (HP.matches && big) { $('.tbl-meta', host)?.insertAdjacentHTML('beforeend', '<button type="button" class="ket-l">Penjelasan ↓</button>'); const kl = $('.ket-l', host); if (kl) kl.onclick = keKet; }
    $$('.sortable', host).forEach((th) => th.onclick = () => {
      const i = Number(th.dataset.col);
      state.sort = state.sort && state.sort.i === i ? { i, dir: -state.sort.dir } : { i, dir: 1 };
      draw();
    });
  };

  const tierNote = '';
  if (id === 'L1-29') tabs = `<div class="fb-tip">${tabs}${tip('Tarif fullboard dihitung untuk 1 kamar berdua. Untuk eselon II/JF utama ke atas (1 kamar sendiri), indeks paling tinggi 1,5 kali tarif fullboard.')}</div>`;
  const pts = [...new Set(ents.flatMap((x) => x.points || []))];
  const notes = [...new Set(ents.map((x) => x.appNote).filter(Boolean))];
  const points = pts.length ? fold('Poin penting', `<ul class="points">${pts.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>${notes.map((n) => `<div class="callout warn" style="margin-top:12px">${ic('alert')}<div>${esc(n)}</div></div>`).join('')}<div class="points-note">Diringkas dari Penjelasan ${Y.src}.</div>`, { meta: pts.length + ' poin' }) : '';
  const openText = !!(params.hl || anchor);
  const pen = fold(`Penjelasan · ${Y.src}`, `<div class="reg">${renderReg(b.pen, hlTokens)}</div><div class="src">${ref(b)} (Penjelasan atas Lampiran ${b.lamp === 1 ? 'I' : 'II'})</div>`, { id: 'pen', open: openText && anchor !== 'def' });
  const def = !b.def ? '' : fold(`Definisi · ${Y.norm}`, `<div class="def">${renderReg([{ t: 'p', x: b.def }], hlTokens)}</div><div class="src">Lampiran ${b.lamp === 1 ? 'I' : 'II'} ${Y.norm} angka ${b.no}: ${esc(b.title)}</div>`, { id: 'def', open: openText && anchor === 'def' });
  const others = bgrp ? bgrp.items.filter((x) => x.butir !== id && x.active) : [];
  const relTitle = bgrp && bgrp.t ? `Lainnya di ${esc(bab.name)} · ${esc(bgrp.t)}` : `Lainnya di ${esc(bab ? bab.name : '')}`;
  const related = others.length ? fold(relTitle, `<div class="list">${others.map((x) => `<a class="li" href="${x.href}"><span class="li-ico">${ic(x.icon)}</span><div class="grow"><div class="t">${esc(x.full || x.n)}</div></div>${ic('chev', 'chev')}</a>`).join('')}</div>`, { meta: others.length }) : '';
  const tolOn = id in TOL && (TOL[id] === null || TOL[id].includes(ti));
  const tolFold = tolOn ? fold('Toleransi kabupaten tertentu', `<p class="fold-p">Untuk kabupaten berikut, pengusulan satuan biaya ini dapat melebihi besaran provinsinya sampai persentase yang tercantum (Catatan Umum Lampiran ${b.lamp === 1 ? `I butir ${Y.tolL1}` : 'II butir 3'}).</p><table class="plain"><thead><tr><th>Provinsi</th><th>Kabupaten</th><th style="text-align:right">Toleransi</th></tr></thead><tbody>${S.data.toleransi.map((t) => `<tr><td>${esc(t[0])}</td><td>${esc(t[1])}</td><td style="text-align:right" class="tnum"><b>${t[2]}%</b></td></tr>`).join('')}</tbody></table>`, { meta: S.data.toleransi.length + ' kabupaten' }) : '';

  const title = id === 'L1-25' ? e.name : e.name;
  const html = `
  <div class="page-head">
    <div class="crumb">${bab ? `<a href="#/bab/${bab.key}">${esc(bab.name)}</a>` : ''}${bgrp && bgrp.t ? `<span class="sep">›</span>${esc(bgrp.t)}` : ''}</div>
    <h1 class="title">${esc(title)}</h1>
    <p class="subtitle">${esc(b.title)}</p>
    <div class="chips">${sifatChipTip(b)}${refChip(b)}</div>
    <div class="actions bt-act">
      ${pdfBtn(b)}
      <button class="btn sm${isSaved(e.key) ? ' on' : ''}" id="saveBtn">${ic('star')} <span>${isSaved(e.key) ? 'Favorit' : 'Jadikan favorit'}</span></button>
      <button class="btn sm" id="refBtn" title="Salin rujukan">${ic('copy')} <span>Salin rujukan</span></button>
      <a class="btn sm" id="fbBtn" href="#/lainnya/masukan" title="Laporkan angka">${ic('flag')} <span>Laporkan angka</span></a>
      ${navigator.share ? `<button class="btn sm" id="shareBtn" title="Bagikan">${ic('share')} <span>Bagikan</span></button>` : ''}
      ${big ? `<button class="btn sm" id="ketBtn" title="Langsung ke poin penting dan penjelasan">${ic('book-open')} <span>Penjelasan</span></button>` : ''}
    </div>
  </div>
  <div class="butir-layout">
    <div class="butir-main">
      ${tabs}${tierNote}
      <div class="tbl-sec">${tools}<div id="tblHost"></div></div>
      <div class="grid" id="ket" style="margin-top:16px">${points}${tolFold}</div>
      <div class="grid hide-wide" style="margin-top:10px">${pen}${def}</div>
      <div class="grid" style="margin-top:10px">${related}</div>
    </div>
    <aside class="butir-aside grid">${''}</aside>
  </div>`;

  const after = () => {
    // Di layar lebar, pindahkan poin penting & penjelasan ke kolom kanan
    const wide = false;
    if (wide) {
      const aside = $('.butir-aside');
      const main = $('.butir-main');
      const pts = main.querySelector('.grid');
      const reg = main.querySelector('.hide-wide');
      aside.append(...pts.children, ...reg.children);
      pts.remove(); reg.remove();
    }
    draw();
    $$('[data-t]').forEach((bt) => bt.onclick = () => { location.hash = `#/b/${id}?t=${bt.dataset.t}`; });
    $$('[data-tier]').forEach((bt) => bt.onclick = () => { tier = Number(bt.dataset.tier); $$('[data-tier]').forEach((x) => { x.classList.toggle('on', x === bt); x.setAttribute('aria-selected', x === bt); }); state.sort = null; draw(); });
    const q = $('#tblq');
    if (q) q.oninput = () => { state.filter = q.value; draw(); };
    const ps = $('#provSel');
    if (ps) ps.onchange = () => { state.prov = ps.value; draw(); };
    const ei = $('#effIn');
    if (ei) {
      const apply = () => {
        const raw = ei.value.trim().replace(',', '.').replace('%', '');
        if (raw === '') return;
        const v = Number(raw);
        if (!(v > 0 && v <= 100)) { ei.setAttribute('aria-invalid', 'true'); return; }
        ei.removeAttribute('aria-invalid');
        setEffPct(state.t, v);
        draw();
      };
      let tm;
      ei.oninput = () => { clearTimeout(tm); tm = setTimeout(apply, 350); };
      ei.onchange = apply;
      ei.onkeydown = (ev) => { if (ev.key === 'Enter') { clearTimeout(tm); apply(); ei.blur(); } };
      ei.onblur = () => { if (ei.value.trim() === '' || ei.getAttribute('aria-invalid')) { ei.removeAttribute('aria-invalid'); ei.value = String(effPct(state.t)).replace('.', ','); } };
      ei.onfocus = () => ei.select();
    }
    $('#saveBtn').onclick = () => {
      const on = toggleSaved(e.key);
      $('#saveBtn').classList.toggle('on', on);
      $('#saveBtn span').textContent = on ? 'Favorit' : 'Jadikan favorit';
      toast(on ? 'Ditambahkan ke favorit' : 'Dihapus dari favorit');
    };
    { // Laporkan angka: buka halaman Masukan dengan rujukan butir & tabel yang sedang dibuka sudah terisi
      const rc = (params.r && b.tables[ti]?.rows.find((x) => x.c === params.r)?.v?.[0]) || params.r || b.no;
      $('#fbBtn').href = '#/lainnya/masukan?' + new URLSearchParams({ jenis: 'koreksi', hal: e.name, ruj: ref(b, { code: rc }) }).toString();
    }
    $('#refBtn').onclick = () => copy(`${ref(b, { code: (params.r && b.tables[ti]?.rows.find((x) => x.c === params.r)?.v?.[0]) || params.r || b.no })} (${e.name})`, 'Rujukan disalin');
    const kb = $('#ketBtn');
    if (kb) kb.onclick = keKet;
    const sh = $('#shareBtn');
    if (sh) sh.onclick = () => navigator.share({ title: `${e.name} · SBM ${Y.y}`, url: location.href }).catch(() => {});
    const hl = $('#hlrow');
    if (hl) setTimeout(() => hl.scrollIntoView({ block: 'center', behavior: 'smooth' }), 60);
    else if (anchor) { const el = document.getElementById(anchor); if (el) setTimeout(() => el.scrollIntoView({ block: 'start', behavior: 'smooth' }), 60); }
  };
  return { html, after };
}

/* ---------------- Cari ---------------- */
function viewCari(q) {
  return `
  <div class="page-head"><h1 class="title">Cari</h1><p class="subtitle">Ketik dengan bahasa sehari-hari: jenis biaya, kota, golongan, lama dinas, atau pertanyaan aturan.<br>Contoh: ${SEARCH_HINTS.map((h) => `<i>${esc(h)}</i>`).join(', ')}.</p></div>
  <div class="search-box">${ic('search')}<input id="q" type="search" value="${esc(q)}" placeholder="Ketik bebas, mis. hotel jogja gol 3" maxlength="200" autocomplete="off" enterkeyhint="search" aria-label="Cari"><button id="qClear" aria-label="Hapus">${ic('x')}</button></div>
  <div id="results"></div>`;
}
function afterCari(q) {
  const box = $('#q');
  box.focus();
  box.setSelectionRange(box.value.length, box.value.length);
  let tmr;
  box.addEventListener('input', () => {
    clearTimeout(tmr);
    tmr = setTimeout(() => {
      history.replaceState(null, '', '#/cari?q=' + encodeURIComponent(box.value));
      updateResults(box.value);
    }, 90);
  });
  box.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter') { const first = $('#results .jw-f a[href^="#"], #results a.li'); if (first) { saveQuery(box.value); location.hash = first.getAttribute('href'); } }
  });
  $('#qClear').onclick = () => { box.value = ''; history.replaceState(null, '', '#/cari'); updateResults(''); box.focus(); };
  $('#results').addEventListener('click', (ev) => { if (ev.target.closest('a')) saveQuery(box.value); });
  updateResults(q);
}
function saveQuery(q) {
  q = (q || '').trim();
  if (q.length < 2) return;
  const h = store.get('qhist', []).filter((x) => x !== q);
  h.unshift(q);
  store.set('qhist', h.slice(0, 8));
}
function updateResults(q) {
  const host = $('#results');
  if (!host) return;
  const box = $('#q');
  if (box && box.value !== q) box.value = q;
  if (!q.trim()) {
    const hist = store.get('qhist', []);
    host.innerHTML = `
      ${hist.length ? `<div class="res-group"><div class="res-title">Pencarian terakhir</div><div class="hint-list">${hist.map((h) => `<a href="#/cari?q=${encodeURIComponent(h)}">${esc(h)}</a>`).join('')}</div></div>` : ''}
      ${hist.length ? '' : '<div class="empty small">Ketik untuk mulai mencari.</div>'}`;
    return;
  }
  const h = paham(q, alatCari()), pas = h && h.jenis !== 'saran', r = search(pas ? h.c.teks : q);
  const li = (x, kind) => `<a class="li" href="${x.href}"><div class="grow"><div class="t">${x.html ? x.t : esc(x.t)}</div>${x.d ? `<div class="${x.snip ? 'res-snip' : 'd'}">${x.html || x.snip ? x.d : esc(x.d)}</div>` : ''}${x.v ? `<div class="d"><b class="tnum">${x.v}</b></div>` : ''}${kind ? `<div class="chips" style="margin-top:6px">${kind}</div>` : ''}</div>${ic('chev', 'chev')}</a>`;
  const op = (x) => `<a class="li" href="${esc(x.h)}"><span class="li-ico">${ic(x.i)}</span><div class="grow"><div class="t">${esc(x.t)}</div><div class="d">${esc(x.d)}</div></div>${ic('chev', 'chev')}</a>`;
  let html = '';
  if (pas) {
    html += h.kartu.map((k, i) => kartuHtml(k, 0, !i)).join('');
    if (h.pilihan.length) html += `<div class="res-group"><div class="pal-sec ask">${esc(h.tanya)}</div>${h.cat ? `<p class="pal-cat">${esc(h.cat)}</p>` : ''}<div class="card list">${h.pilihan.map(op).join('')}</div></div>`;
    if (h.terkait.length) html += `<div class="res-group"><div class="res-title">Terkait</div><div class="card list">${h.terkait.slice(0, 3).map(op).join('')}</div></div>`;
  }
  const anySbm = r.best.length || r.menus.length || r.rows.length || r.pens.length;
  const atas = html; html = '';
  if (r.corrected && anySbm && !pas) html += `<p class="muted small" style="margin:12px 2px 0">Menampilkan hasil untuk <b>${esc(r.corrected)}</b>.</p>`;
  if (r.best.length) html += `<div class="res-group"><div class="res-title">Langsung ke</div><div class="card list res-best">${r.best.slice(0, 8).map((x) => li(x, x.kind ? `<span class="chip">${esc(x.kind)}</span>` : '')).join('')}</div></div>`;
  if (r.menus.length) html += `<div class="res-group"><div class="res-title">Jenis satuan biaya</div><div class="card list">${r.menus.map((x) => li(x, sifatChip(x.ref) + refChip(x.ref))).join('')}</div></div>`;
  if (r.rows.length) html += `<div class="res-group"><div class="res-title">Baris tabel <span class="count muted">(${r.rows.length >= 40 ? '40+' : r.rows.length})</span></div><div class="card list">${r.rows.slice(0, 25).map((x) => li(x)).join('')}</div></div>`;
  if (r.pens.length) html += `<div class="res-group"><div class="res-title">Dalam teks aturan</div><div class="card list">${r.pens.map((x) => li({ ...x, snip: true }, `<span class="chip">${esc(x.src)}</span>`)).join('')}</div></div>`;
  if (!pasalReady()) loadPasal().then(() => { if (($('#q')?.value ?? '') === q) updateResults(q); }).catch(() => {});
  const ph = pasalReady() ? pasalHits(q, 5) : [];
  if (ph.length) html += `<div class="res-group"><div class="res-title">Pasal PMK Perjalanan Dinas</div><div class="card list">${ph.map((x) => li({ ...x, snip: true }, `<span class="chip">${esc(x.src)}</span>`)).join('')}</div><a class="small res-more" href="${ph[0].href}">Lihat semua pasal yang memuat “${esc(q)}” ›</a></div>`;
  if (r.soon.length) html += `<div class="res-group"><div class="res-title">Belum tersedia di versi ini</div><div class="card list">${r.soon.map((b) => `<a class="li soon" href="#/b/${b.id}"><div class="grow"><div class="t">${esc(b.title)}</div><div class="d">${esc(babByKel(b.kel)?.name || '')} · ${lampShort(b)}</div></div><span class="chip soon">Segera</span></a>`).join('')}</div></div>`;
  if (!pas && !r.best.length && !r.menus.length && !r.rows.length && !r.pens.length && !r.soon.length && !ph.length) {
    html += h && h.saran.length ? `<div class="res-group"><div class="pal-sec ask">Belum ketemu yang pas. Mungkin yang ini?</div><div class="card list">${h.saran.map(op).join('')}</div></div>`
      : `<div class="empty">Belum ketemu yang pas untuk <b>${esc(q)}</b>.<br><span class="small">Coba sebut jenis biaya dan kotanya, mis. hotel semarang.</span></div>`;
  }
  if (pas) html = atas + (html ? `<details class="fold res-lain"><summary><span>Hasil pencarian lainnya</span></summary><div class="fold-body">${html}</div></details>` : '');
  if (norm(q).length > 2) { const l = laporCari(q); html += `<a class="res-lapor" href="${esc(l.href)}">${ic(l.i)}<span>${esc(l.t)}</span></a>`; }
  host.innerHTML = html;
}

/* ---------------- Daerah ---------------- */
// Ikon pembeda tiap bagian pada butir yang punya beberapa tabel
const TAB_IC = {
  'kendaraan-pejabat': 'briefcase-business', 'kendaraan-operasional': 'car', 'kendaraan-bus': 'bus-front', 'kendaraan-roda2': 'motorbike', 'kendaraan-listrik': 'plug-zap',
  'sewa-insidentil': 'clock', 'sewa-pejabat': 'briefcase-business', 'sewa-operasional': 'building-2',
  'bama-lapas': 'lock', 'bama-tni': 'shield', 'bama-rs': 'heart-pulse', 'bama-laut': 'lighthouse', 'bama-navigasi': 'compass', 'bama-kedinasan': 'graduation-cap', 'bama-rescue': 'life-buoy',
  'perwakilan-atk': 'paperclip', 'perwakilan-pemeliharaan': 'wrench',
  'pemeliharaan-kendaraan-pejabat': 'briefcase-business', 'pemeliharaan-kendaraan-ops': 'car', 'pemeliharaan-kendaraan-khusus': 'truck', 'pemeliharaan-pjr': 'siren', 'pemeliharaan-kendaraan-sewa': 'key-round',
};
function daerahSeg(mode) {
  return kotakTab([
    { t: 'Dalam negeri', d: 'Semua satuan biaya per provinsi', i: 'map', on: mode === 'dn', href: '#/daerah' },
    { t: 'Luar negeri', d: 'Uang harian per negara dan tiket per kota', i: 'plane-takeoff', on: mode === 'ln', href: '#/daerah/ln' },
  ], 'Wilayah');
}

/* ---------------- Rute ---------------- */
function placeField(id, label, value, placeholder) {
  return `<div class="pf"><label for="${id}">${label}</label><div class="pf-box">${ic('pin')}<input id="${id}" type="text" autocomplete="off" spellcheck="false" placeholder="${esc(placeholder)}" value="${esc(value)}"><button class="pf-clear" data-clear="${id}" aria-label="Hapus">${ic('x')}</button></div><div class="ac" id="${id}-ac" role="listbox"></div></div>`;
}
function routeForm(dari, ke, compact = false) {
  return `<div class="route-form${compact ? ' compact' : ''}">
    ${placeField('rDari', 'Dari', placeLabel(dari), 'Kota/kabupaten/provinsi asal')}
    <button class="icon-btn swap" id="rSwap" aria-label="Tukar asal dan tujuan" title="Tukar">${ic('compare')}</button>
    ${placeField('rKe', 'Ke', ke ? placeLabel(ke) : '', 'Ketik kota tujuan, mis. Surabaya, Bojonegoro, Jawa Timur…')}
  </div>`;
}
function attachAC(inputId, onPick, sugg = suggest) {
  const inp = $('#' + inputId);
  const box = $('#' + inputId + '-ac');
  let items = [], idx = -1;
  const render = () => {
    if (!items.length) { box.innerHTML = inp.value.trim() ? '<div class="ac-empty">Tidak ditemukan</div>' : ''; box.classList.toggle('open', !!inp.value.trim()); return; }
    box.innerHTML = items.map((it, i) => `<button type="button" class="ac-it${i === idx ? ' on' : ''}" data-i="${i}"><span class="ac-t">${esc(it.n)}${it.air ? ' <span class="ac-air" title="Ada di tabel tiket pesawat ${Y.srcKind}">' + ic('plane') + '</span>' : ''}</span><span class="ac-s">${esc(it.sub)}</span><span class="ac-b">${esc(it.t)}</span></button>`).join('');
    box.classList.add('open');
  };
  inp.addEventListener('input', () => { items = sugg(inp.value); idx = items.length ? 0 : -1; render(); });
  inp.addEventListener('focus', () => { inp.select(); if (inp.value.trim()) { items = sugg(inp.value); idx = 0; render(); } });
  inp.addEventListener('keydown', (e) => {
    if (!box.classList.contains('open')) return;
    if (e.key === 'ArrowDown') { idx = Math.min(items.length - 1, idx + 1); render(); e.preventDefault(); }
    else if (e.key === 'ArrowUp') { idx = Math.max(0, idx - 1); render(); e.preventDefault(); }
    else if (e.key === 'Enter' && items[idx]) { e.preventDefault(); pick(items[idx]); }
    else if (e.key === 'Escape') { box.classList.remove('open'); }
  });
  inp.addEventListener('blur', () => setTimeout(() => box.classList.remove('open'), 160));
  box.addEventListener('mousedown', (e) => e.preventDefault());
  box.addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (b) pick(items[Number(b.dataset.i)]); });
  const pick = (it) => { inp.value = it.n; box.classList.remove('open'); inp.blur(); onPick(it); };
}
function viewRute(params) {
  const dari = params.dari || 'jakarta';
  const ke = params.ke || '';
  const O = resolve(dari), D = ke ? resolve(ke) : null;
  const go = (d, k) => { location.hash = `#/rute?dari=${encodeURIComponent(d)}${k ? '&ke=' + encodeURIComponent(k) : ''}`; };
  const hints = routeHints();
  const html = `
  <div class="page-head"><h1 class="title">SBM Perjalanan</h1><p class="subtitle">Pilih kota asal dan tujuan. Semua satuan biaya yang relevan muncul berurutan: taksi, tiket, transport darat, uang harian, penginapan. Rekomendasi mencakup 514 kabupaten/kota dan 38 provinsi. Contoh tujuan: ${hints.map((h) => esc(h.n)).join(', ')}.</p></div>
  <div class="card card-pad">${routeForm(dari, ke)}
  </div>
  <div id="routeHost" style="margin-top:16px">${O && D ? effNotice() + routeHtml(O, D) : `<div class="empty small">Pilih tujuan untuk melihat satuan biayanya.</div>`}</div>`;
  const after = () => {
    attachAC('rDari', (it) => go(it.id, ke));
    attachAC('rKe', (it) => go(dari, it.id));
    $('#rSwap').onclick = () => { if (ke) go(ke, dari); };
    $$('[data-clear]').forEach((b) => b.onclick = () => { const i = $('#' + b.dataset.clear); i.value = ''; i.focus(); i.dispatchEvent(new Event('input')); });
    if (!ke) setTimeout(() => $('#rKe').focus(), 50);
  };
  return { html, after };
}

// Kelompok pulau besar untuk daftar provinsi (urutan provinsi di dalamnya mengikuti tabel SBM)
const PULAU = [
  { n: 'Sumatra', ids: ['aceh', 'sumut', 'riau', 'kepri', 'jambi', 'sumbar', 'sumsel', 'lampung', 'bengkulu', 'babel'] },
  { n: 'Jawa', ids: ['banten', 'jabar', 'dki', 'jateng', 'diy', 'jatim'] },
  { n: 'Bali dan Nusa Tenggara', ids: ['bali', 'ntb', 'ntt'] },
  { n: 'Kalimantan', ids: ['kalbar', 'kalteng', 'kalsel', 'kaltim', 'kaltara'] },
  { n: 'Sulawesi', ids: ['sulut', 'gorontalo', 'sulbar', 'sulsel', 'sulteng', 'sultra'] },
  { n: 'Maluku dan Papua', ids: ['maluku', 'malut', 'papua', 'pabar', 'pbd', 'pateng', 'pasel', 'papeg'] },
];
function viewDaerah(mode, params) {
  const seg = daerahSeg(mode);
  if (mode === 'dn') {
    const html = `
    <div class="page-head"><h1 class="title">Biaya Per Wilayah</h1><p class="subtitle">Pilih provinsi untuk melihat semua satuan biaya SBM yang ditetapkan per provinsi, dikelompokkan per jenis biaya. Di halaman provinsi, Anda bisa menambahkan sampai 2 provinsi pembanding. Untuk luar negeri, pilih kotak Luar negeri.</p></div>
    ${seg}
    <div class="tbl-tools"><label class="field">${ic('search')}<input id="pq" type="search" placeholder="Cari provinsi atau kabupaten/kota, mis. jatim, surakarta…"></label></div>
    <div id="provHint"></div>
    <div class="prov-groups" id="provGrid">${PULAU.map((g) => {
      const list = S.provList.filter((p) => g.ids.includes(p.id));
      return list.length ? `<section class="prov-grp card"><h2 class="prov-gh">${ic('map')} ${esc(g.n)} <span>${list.length} provinsi</span></h2><div class="prov-grid">${list.map((p) => `<a class="prov" href="#/daerah/p/${p.id}" data-s="${esc(norm([p.nama, ...p.alias, ...p.kota].join(' ')))}">${provArt(p.id)}<b>${esc(p.nama)}</b><small>${esc(p.kota[0])}</small></a>`).join('')}</div></section>` : '';
    }).join('')}</div>`;
    const after = () => {
      const pq = $('#pq');
      pq.oninput = () => {
        const toks = norm(pq.value).split(' ').filter(Boolean);
        const hits = cityToProv(toks);
        const viaCity = new Set(hits.map((x) => x.p));
        $$('#provGrid .prov').forEach((a) => { const id = a.getAttribute('href').split('/').pop(); a.style.display = !toks.length || viaCity.has(id) || toks.every((t) => a.dataset.s.split(' ').some((w) => w.startsWith(t))) ? '' : 'none'; });
        $$('#provGrid .prov-grp').forEach((g) => { g.style.display = [...g.querySelectorAll('.prov')].some((a) => a.style.display !== 'none') ? '' : 'none'; });
        $('#provHint').innerHTML = hits.length ? `<div class="city-hint">${ic('map-pin')}<div>${hits.slice(0, 4).map((x) => `<b>${esc(x.n)}</b> ada di <b>${esc(S.prov[x.p].nama)}</b>`).join('; ')}${hits.length > 4 ? `; dan ${hits.length - 4} lainnya` : ''}.</div></div>` : '';
      };
    };
    return { html, after };
  }
  const tab = params.tab === 'tiket' ? 'tiket' : 'uh';
  const b = S.butir[tab === 'uh' ? 'L1-26' : 'L2-7'];
  const html = `
  <div class="page-head"><h1 class="title">Luar Negeri</h1><p class="subtitle">Uang harian per negara dan tiket pesawat per kota tujuan, dalam US$.</p></div>
  ${seg}
  ${kotakTab([
    { t: 'Uang harian per negara', i: 'wallet', on: tab === 'uh', attr: 'data-ln="uh"' },
    { t: 'Tiket PP dari Jakarta', i: 'plane', on: tab === 'tiket', attr: 'data-ln="tiket"' },
  ], 'Jenis biaya')}
  <div class="tbl-tools"><label class="field">${ic('search')}<input id="lnq" type="search" placeholder="${tab === 'uh' ? 'Cari negara, mis. jepang, belanda…' : 'Cari kota, mis. tokyo, amsterdam…'}"></label><a class="btn" href="#/b/${b.id}">${ic('book')} Buka butir & penjelasan</a></div>
  <div class="chips" style="margin:-2px 0 10px">${sifatChip(b)}${refChip(b)}</div>
  <div id="lnHost"${rujAttr(b.id)}></div>`;
  const after = () => {
    const draw = (f) => { $('#lnHost').innerHTML = renderTable(b.tables[0], { filter: f, sortable: false, kk: `${Y.y}:${b.id}:0`, only: kolomPilih.get(`${Y.y}:${b.id}:0`) }); scrollHint($('#lnHost')); fitTable($('#lnHost')); };
    draw('');
    $('#lnq').oninput = (ev) => draw(ev.target.value);
    $$('[data-ln]').forEach((bt) => bt.onclick = () => { location.hash = `#/daerah/ln?tab=${bt.dataset.ln}`; });
  };
  return { html, after };
}

// Baris satuan biaya per provinsi, dikelompokkan per bab. Satu provinsi atau dibandingkan sampai 3.
const SPECIAL_PROV = new Set(['L2-2', 'L2-3', 'L2-6']);
function provSections(P) {
  const B = S.butir;
  const groupOf = (t) => { const out = []; let g = ''; for (const r of t.rows) { if (r.g) g = r.g; else if (r.v && r.p) out.push({ g, r }); } return out; };
  return BABS.map((bb) => {
    const blocks = [];
    const seen = new Set();
    let nasional = 0;
    for (const it of bb.items) {
      for (const e of entriesOf(it.butir)) {
        const key = e.butir + ':' + e.table;
        if (seen.has(key)) continue;
        seen.add(key);
        const b = B[e.butir];
        const t = b.tables[e.table];
        if (SPECIAL_PROV.has(e.butir)) continue;
        const pr = groupOf(t);
        if (!pr.length) { nasional++; continue; }
        const groups = [...new Set(pr.map((x) => x.g))];
        const multi = groups.length > 1 && pr.filter((x) => x.r.p === pr[0].r.p).length > 1;
        const vc = valueCols(t);
        const ui = t.cols.findIndex((c) => /^satuan$/i.test(c));
        const rows = [];
        for (const g of multi ? groups : ['']) {
          const cells = P.map((pid) => pr.find((x) => x.r.p === pid && (!multi || x.g === g))?.r || null);
          for (const i of vc) rows.push({ label: [multi ? g : '', vc.length > 1 ? shortCol(t.cols[i]) : (multi ? '' : shortCol(t.cols[i]))].filter(Boolean).join(' · '), vals: cells.map((r) => (r && r.n[i] != null ? money(t, r.n[i], r.cu || t.cur) : null)) });
        }
        const r0 = pr.find((x) => x.r.p === P[0])?.r;
        blocks.push({ e, b, t, rows, unit: ui >= 0 ? (r0 || pr[0].r).v[ui] : '', href: `#/b/${b.id}?t=${e.table}${r0 ? '&r=' + encodeURIComponent(r0.c) : ''}` });
      }
    }
    // Perjalanan dinas: tabel yang berisi banyak baris per provinsi diringkas, ditambah yang berlaku nasional
    if (bb.key === 'perjadin') {
      const range = (t, rows, col) => { const ns = rows.map((r) => r.n[col]).filter((n) => n != null); if (!ns.length) return null; const lo = Math.min(...ns), hi = Math.max(...ns); return lo === hi ? money(t, lo) : `${money(t, lo)} – ${money(t, hi)}`; };
      const tD = B['L2-2'].tables[0];
      const dRows = (pid) => tD.rows.filter((r) => r.v && r.p === pid);
      blocks.push({ e: { name: 'Transport darat dari ibu kota provinsi', icon: 'bus-front' }, b: B['L2-2'], t: tD, unit: 'Sekali jalan', href: '#/b/L2-2', rows: [{ label: 'Rentang besaran (jumlah rute)', vals: P.map((pid) => { const rs = dRows(pid); return rs.length ? `${range(tD, rs, 4)}<small class="pv-n">${rs.length} rute</small>` : null; }) }], list: P.length === 1 ? dRows(P[0]) : null, listKind: 'darat' });
      const tK = B['L2-6'].tables[0];
      const kRows = (pid) => tK.rows.filter((r) => r.v && (r.pa === pid || r.pt === pid));
      blocks.push({ e: { name: 'Tiket pesawat (PP)', icon: 'plane' }, b: B['L2-6'], t: tK, unit: 'Orang/PP', href: '#/b/L2-6', rows: [
        { label: 'Ekonomi, rentang (jumlah rute)', vals: P.map((pid) => { const rs = kRows(pid); return rs.length ? `${range(tK, rs, 4)}<small class="pv-n">${rs.length} rute</small>` : null; }) },
        { label: 'Bisnis, rentang', vals: P.map((pid) => { const rs = kRows(pid); return rs.length ? range(tK, rs, 3) : null; }) },
      ], list: P.length === 1 ? kRows(P[0]) : null, listKind: 'tiket' });
      if (P.includes('dki')) {
        const tB = B['L2-3'].tables[0];
        const bRows = tB.rows.filter((r) => r.v);
        blocks.push({ e: { name: 'Transport Jakarta ke Bodetabek', icon: 'car' }, b: B['L2-3'], t: tB, unit: 'Sekali jalan', href: '#/b/L2-3', rows: [{ label: 'Rentang besaran', vals: P.map((pid) => (pid === 'dki' ? range(tB, bRows, 4) : null)) }], list: P.length === 1 ? bRows : null, listKind: 'bode' });
      }
      const tR2 = B['L1-25'].tables[1];
      const t4 = B['L2-4'].tables[0];
      const tF = B['L1-29'].tables[1];
      const same = (v) => P.map(() => v);
      blocks.push({ e: { name: 'Berlaku nasional', icon: 'flag' }, b: null, nas: true, rows: [
        { label: 'Transpor kegiatan dalam kota (PP)', href: '#/b/L2-4', vals: same(money(t4, firstVal(t4))) },
        { label: 'Uang harian rapat fullboard', href: '#/b/L1-29?t=1', vals: same(money(tF, tF.rows.find((r) => r.v).n[3])) },
        ...tR2.rows.filter((r) => r.v).map((r) => ({ label: `Representasi ${r.v[1]} (luar kota / dalam kota)`, href: '#/b/L1-25?t=1', vals: same(`${money(tR2, r.n[3])} / ${money(tR2, r.n[4])}`) })),
      ] });
      nasional = 0;
    }
    return { bb, blocks, nasional };
  }).filter((x) => x.blocks.length);
}

function provListHtml(blk) {
  if (!blk.list || !blk.list.length) return '';
  const t = blk.t;
  const link = (code) => `#/b/${blk.b.id}?t=0&r=${encodeURIComponent(code)}`;
  let head, body;
  if (blk.listKind === 'darat') { head = '<th>Dari</th><th>Kabupaten/Kota tujuan</th><th class="n">Sekali jalan</th>'; body = blk.list.map((r) => `<tr><td>${esc(r.v[1])}</td><td><a href="${link(r.c)}">${esc(r.v[2])}</a></td><td class="n">${money(t, r.n[4])}</td></tr>`).join(''); }
  else if (blk.listKind === 'tiket') { head = '<th>Rute</th><th class="n">Bisnis</th><th class="n">Ekonomi</th>'; body = blk.list.map((r) => `<tr><td><a href="${link(r.c)}">${esc(r.v[1])} ⇄ ${esc(r.v[2])}</a></td><td class="n">${money(t, r.n[3])}</td><td class="n">${money(t, r.n[4])}</td></tr>`).join(''); }
  else { head = '<th>Tujuan</th><th class="n">Sekali jalan</th>'; body = blk.list.map((r) => `<tr><td>${esc(r.v[2])}</td><td class="n">${money(t, r.n[4])}</td></tr>`).join(''); }
  return `<details class="pv-list"><summary>Lihat ${blk.list.length} ${blk.listKind === 'tiket' ? 'rute tiket' : 'rute'}</summary><div class="scroll-list"><table class="mini"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div></details>`;
}

function viewProv(pid, params = {}) {
  const p = S.prov[pid];
  if (!p) return { html: `<div class="empty">Provinsi tidak ditemukan. <a href="#/daerah">Pilih provinsi</a></div>` };
  const vs = (params.vs || '').split(',').filter((x) => S.prov[x] && x !== pid).slice(0, 2);
  const P = [pid, ...vs];
  const cmp = P.length > 1;
  const secs = provSections(P);
  const opt = (sel, except) => S.provList.filter((x) => !except.includes(x.id) || x.id === sel).map((x) => `<option value="${x.id}"${x.id === sel ? ' selected' : ''}>${esc(x.nama)}</option>`).join('');
  const picker = `<div class="pv-pick card card-pad">
    <label class="pv-f"><span>Provinsi</span><select class="sel" data-pv="0">${opt(pid, P)}</select></label>
    ${[0, 1].map((k) => `<label class="pv-f"><span>Pembanding ${k + 1}</span><select class="sel" data-pv="${k + 1}"><option value="">Tidak ada</option>${opt(vs[k] || '', P)}</select></label>`).join('')}
    <button type="button" class="btn" id="pvAll">${ic('chevron-down')} <span>Buka semua</span></button>
  </div>`;
  const th = `<th>Satuan biaya</th>${P.map((x) => `<th class="n">${cmp ? `<a href="#/daerah/p/${x}">${esc(S.prov[x].nama)}</a>` : 'Besaran'}</th>`).join('')}`;
  const cell = (v) => `<td class="n">${v == null ? '<span class="na">Tidak tercantum</span>' : v}</td>`;
  const body = secs.map(({ bb, blocks, nasional }) => {
    const n = blocks.reduce((a, x) => a + (x.nas ? x.rows.length : 1), 0);
    const tbody = blocks.map((blk) => {
      const head = blk.nas
        ? `<tr class="grp"><td colspan="${P.length + 1}">${ic(blk.e.icon)} ${esc(blk.e.name)} <small>sama di semua provinsi</small></td></tr>`
        : `<tr class="grp"><td colspan="${P.length + 1}"><span class="pv-gt">${ic(blk.e.icon)} ${esc(blk.e.name)}</span>${blk.unit ? `<small>${esc(blk.unit)}</small>` : ''}<a class="pv-ref" href="${blk.href}">${lampShort(blk.b)} ›</a></td></tr>`;
      const rows = blk.rows.map((r) => `<tr><td class="lbl">${r.href ? `<a href="${r.href}">${esc(r.label)}</a>` : esc(r.label || 'Besaran')}</td>${r.vals.map(cell).join('')}</tr>`).join('');
      const list = provListHtml(blk);
      return head + rows + (list ? `<tr class="pv-lrow"><td colspan="${P.length + 1}">${list}</td></tr>` : '');
    }).join('');
    const nasNote = nasional ? `<p class="pv-nas">${nasional} jenis lain di bab ini berlaku nasional (sama di semua provinsi). <a href="#/bab/${bb.key}">Buka bab ${esc(bb.name)} ›</a></p>` : '';
    return `<details class="pv-grp" data-bab="${bb.key}"><summary><span class="pv-ico">${ic(bb.icon)}</span><span class="pv-st"><b>${esc(bb.name)}</b><small>${esc(bb.desc)}</small></span><span class="chip">${n} jenis</span>${ic('chevron-down', 'pv-chev')}</summary>
      <div class="pv-body"><div class="tbl-wrap pv-tbl"><table class="t pv-t${cmp ? ' cmp' : ''}"><thead><tr>${th}</tr></thead><tbody>${tbody}</tbody></table></div>${nasNote}</div></details>`;
  }).join('');
  const html = `
  <div class="page-head">
    <h1 class="title">${cmp ? 'Bandingkan ' + P.map((x) => esc(S.prov[x].nama)).join(', ') : esc(p.nama)}</h1>
    <p class="subtitle">${cmp ? 'Satuan biaya yang ditetapkan per provinsi, berdampingan.' : `Ibu kota: ${esc(p.kota[0])}.`} Dikelompokkan per jenis biaya sesuai ${Y.src}; buka kelompok untuk melihat rinciannya, dan ketuk tautan Lamp. untuk tabel lengkap serta penjelasannya.</p>
  </div>
  ${picker}
  ${effNotice()}
  <div class="pv-grps">${body}</div>`;
  const after = () => {
    const go = () => {
      const v = $$('[data-pv]').map((s) => s.value);
      const main = v[0];
      const others = [...new Set(v.slice(1).filter((x) => x && x !== main))];
      location.hash = `#/daerah/p/${main}${others.length ? '?vs=' + others.join(',') : ''}`;
    };
    $$('[data-pv]').forEach((s) => s.onchange = go);
    const all = $('#pvAll');
    const sync = () => { const open = $$('.pv-grp').every((d) => d.open); all.querySelector('span').textContent = open ? 'Tutup semua' : 'Buka semua'; all.classList.toggle('on', open); };
    all.onclick = () => { const open = !$$('.pv-grp').every((d) => d.open); $$('.pv-grp').forEach((d) => { d.open = open; }); sync(); };
    $$('.pv-grp').forEach((d) => d.addEventListener('toggle', sync));
  };
  return { html, after };
}

/* ---------------- Favorit ---------------- */
/* ---------------- Hitung Perjalanan ---------------- */
function viewHitung() {
  if (KP.lingkup !== 'dn' && KP.lingkup !== 'dk') KP.lingkup = 'dn';
  const html = `<div class="page-head"><h1 class="title">Hitung Perjalanan</h1><p class="subtitle">Isi tujuan surat tugas, lama perjalanan, dan pelaksananya: luar kota atau dalam kota. Perjalanan dinas luar negeri ada di menu Perjadin Luar Negeri. Perkiraan biaya muncul dari satuan biaya SBM TA ${Y.y}, lengkap dengan rujukan tabelnya. Persentase dibayar yang diatur di tiap tabel ikut dipakai.</p>${resetBtn('kpReset')}</div>
  <div class="kp wz" id="kpRoot" data-wz="${KP.wz}">${wizHead(KP.wz, 'Tujuan, lama, pelaksana', 'Rincian dan PDF')}${formHtml({ routeForm, placeField, placeLabel })}${wizBar()}<div id="kpHost"></div></div>`;
  const after = () => {
    const root = $('#kpRoot');
    wizCols($('.kp-form', root));
    const missingOf = (res) => {
      const m = [], L = KP.lingkup;
      if (!KP.ke) m.push(L === 'dk' ? 'kabupaten/kota' : 'kota tujuan');
      if (!Object.values(KP.org).some((v) => v > 0)) m.push('jumlah pelaksana');
      if (L === 'dn' && KP.sah && !KP.sahId) m.push('kota Tempat Sah');
      if (res.dalamKota) m.push('kota tujuan di luar kabupaten/kota asal');
      return m;
    };
    const draw = () => {
      const res = compute();
      $('.kp-form').classList.toggle('no-tiket', !(res.ready && res.hasTiket));
      const miss = missingOf(res);
      wizUpdate(root, miss);
      lipatKet('dn:tambahan', ketTambahan());
      if (res.dalamKota) { const m = $('.wz-miss', root); m.insertAdjacentHTML('beforeend', ' <button type="button" class="btn sm" data-to-dk>Hitung sebagai dalam kota</button>'); }
      $('.wz-s1', root).textContent = miss.length ? 'Belum lengkap' : summaryTxt(res);
      if (miss.length && KP.wz === 2) { KP.wz = 1; wizGo(root, 1); }
      $('#kpHost').innerHTML = resultHtml(res, effNotice);
      $$('[data-to-dk]').forEach((b) => b.onclick = () => { KP.lingkup = 'dk'; route(); });
      const pdf = $('#kpPdf');
      if (!pdf) return;
      const make = async (btn) => {
        btn.disabled = true; const old = btn.innerHTML; btn.innerHTML = `${ic('clock')} Menyiapkan PDF…`;
        try { return await buildPdf(res); } catch (err) { console.error(err); toast('PDF gagal dibuat'); return null; } finally { btn.disabled = false; btn.innerHTML = old; }
      };
      pdf.onclick = async () => {
        const out = await make(pdf);
        if (!out) return;
        const a = document.createElement('a'); a.href = URL.createObjectURL(out.blob); a.download = out.name;
        document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
        toast('PDF diunduh');
      };
    };
    root.addEventListener('click', (e) => {
      const w = e.target.closest('button[data-wz]');
      if (!w || w.disabled) return;
      KP.wz = Number(w.dataset.wz); wizGo(root, KP.wz);
    });
    $$('[data-kelasa]').forEach((sel) => sel.onchange = () => { KP.kelasA[sel.dataset.kelasa] = sel.value; draw(); });
    $$('[data-lingkup]').forEach((b) => b.onclick = () => { if (KP.lingkup === b.dataset.lingkup) return; KP.lingkup = b.dataset.lingkup; route(); });
    if ($('#rDari')) attachAC('rDari', (it) => { KP.dari = it.id; draw(); });
    if ($('#rKe')) attachAC('rKe', (it) => { KP.ke = it.id; draw(); });
    if ($('#rSwap')) $('#rSwap').onclick = () => { if (!KP.ke) return; [KP.dari, KP.ke] = [KP.ke, KP.dari]; $('#rDari').value = placeLabel(KP.dari); $('#rKe').value = placeLabel(KP.ke); draw(); };
    $$('[data-delapan]').forEach((b) => b.onclick = () => {
      KP.delapan = b.dataset.delapan === '1';
      $$('[data-delapan]').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', String(x === b)); });
      draw();
    });
    $$('[data-clear]').forEach((b) => b.onclick = () => { const i = $('#' + b.dataset.clear); i.value = ''; i.focus(); i.dispatchEvent(new Event('input')); });
    $$('[data-jenis]').forEach((b) => b.onclick = () => {
      KP.jenis = b.dataset.jenis;
      $$('[data-jenis]').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', String(x === b)); });
      draw();
    });
    const setStp = (id, v, keepText = false) => {
      const el = $(`[data-stp="${id}"]`);
      const min = Number(el.dataset.min), max = Number(el.dataset.max);
      v = Math.max(min, Math.min(max, Number.isFinite(v) ? v : min));
      const inp = el.querySelector('input');
      if (!keepText) inp.value = v;
      el.querySelector('[data-d="-1"]').disabled = v <= min;
      el.querySelector('[data-d="1"]').disabled = v >= max;
      return v;
    };
    let fromTgl = false;
    const applyStp = (id, v, keepText) => {
      if (!fromTgl && (id === 'hari' || id === 'malam') && KP.tgl[0]) { KP.tgl = ['', '']; clearTgl(root, 'kpTgl'); }
      if (id === 'hari') {
        KP.hari = setStp('hari', v, keepText);
        const m = $('[data-stp="malam"]');
        const mv = KP.malamManual ? Math.min(KP.malam, KP.hari) : Math.min(KP.hari, autoMalam(KP.hari));
        if (m) { m.dataset.max = KP.hari; KP.malam = setStp('malam', mv); } else KP.malam = mv;
      } else if (id === 'malam') { KP.malamManual = true; KP.malam = setStp('malam', v, keepText); }
      else if (id.startsWith('org:')) { const k = id.slice(4); KP.org[k] = setStp(id, v, keepText); }
      draw();
    };
    wireTgl(root, 'kpTgl', (tgl, hm) => {
      KP.tgl = tgl;
      if (!hm) { draw(); return; }
      fromTgl = true;
      applyStp('hari', hm.h);
      if ($('[data-stp="malam"]')) applyStp('malam', hm.m); else KP.malam = hm.m;
      fromTgl = false;
      draw();
    });
    $('.kp-form').addEventListener('input', (e) => {
      const inp = e.target.closest('.stp-in');
      if (!inp) return;
      inp.value = inp.value.replace(/\D/g, '');
      if (inp.value === '') return;
      applyStp(inp.closest('.stp').dataset.stp, Number(inp.value), true);
    });
    $('.kp-form').addEventListener('focusout', (e) => {
      const inp = e.target.closest('.stp-in');
      if (!inp) return;
      const id = inp.closest('.stp').dataset.stp;
      const cur = id === 'hari' ? KP.hari : id === 'malam' ? KP.malam : KP.org[id.slice(4)];
      applyStp(id, inp.value === '' ? cur : Number(inp.value));
    });
    $('.kp-form').addEventListener('focusin', (e) => { const inp = e.target.closest('.stp-in'); if (inp) inp.select(); });
    $('.kp-form').addEventListener('keydown', (e) => { const inp = e.target.closest('.stp-in'); if (inp && e.key === 'Enter') inp.blur(); });
    const kpGuard = resetGuard(toast);
    $('#kpReset').onclick = () => kpGuard(() => { resetKP(); KP.wz = 1; route(); window.scrollTo({ top: 0, behavior: 'smooth' }); toast('Isian dikembalikan ke awal'); });
    $('.kp-form').addEventListener('click', (e) => {
      const b = e.target.closest('.stp button');
      if (!b) return;
      const id = b.closest('.stp').dataset.stp;
      const d = Number(b.dataset.d);
      const cur = id === 'hari' ? KP.hari : id === 'malam' ? KP.malam : KP.org[id.slice(4)];
      applyStp(id, cur + d);
    });
    // Ketentuan tambahan (luar kota): penginapan 30%, Tempat Sah, biaya layanan
    $$('[data-inap],[data-sahArah],[data-saharah]').forEach((b) => b.onclick = () => {
      const k = b.dataset.inap != null ? 'inap' : 'sahArah';
      KP[k] = b.dataset.inap ?? b.dataset.saharah ?? b.dataset.sahArah;
      $$(k === 'inap' ? '[data-inap]' : '[data-saharah]').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', String(x === b)); });
      draw();
    });
    const sahCb = $('#kpSah');
    if (sahCb) sahCb.onchange = () => { KP.sah = sahCb.checked; route(); if (KP.sah && !KP.sahId) setTimeout(() => $('#rSah')?.focus(), 60); };
    if ($('#rSah')) attachAC('rSah', (it) => { KP.sahId = it.id; draw(); });
    const lay = $('#kpLay');
    if (lay) lay.addEventListener('input', () => { const d = lay.value.replace(/\D/g, ''); KP.layanan = d; lay.value = d ? Number(d).toLocaleString('id-ID') : ''; draw(); });
    draw();
    const firstEmpty = !KP.ke && $('#rKe');
    if (firstEmpty) setTimeout(() => firstEmpty.focus(), 50);
  };
  return { html, after };
}

// Gaya kotaknya sama dengan Biaya Per Wilayah (.prov-grp, .prov), dengan ikon alat sebagai gambar garis. s = keterangan pendek.
function viewAlat() {
  const ubin = (x) => `<a class="prov" href="${x.h}" title="${esc(x.d)}">${ic(x.i, 'al-art')}<b>${esc(x.t)}${x.beta ? ' <em class="beta-tag sm">Beta</em>' : ''}</b><small>${esc(x.s)}</small>${isSaved('alat:' + x.k) ? `<span class="al-fav" title="Favorit">${ic('star')}</span>` : ''}</a>`;
  const blok = (t) => {
    const isi = t.flat ? [{ ...t, t: 'Dalam Negeri', s: `${S.provList.length} provinsi, bisa dibandingkan` }, ...t.sub] : t.sub;
    return `<section class="prov-grp card${isi.length < 3 ? ' sdk' : ''}"><h2 class="prov-gh">${ic(t.i)} ${esc(t.t)} <span>${isi.length} alat</span></h2><div class="prov-grid">${isi.map(ubin).join('')}</div></section>`;
  };
  return `<div class="page-head"><h1 class="title">Alat Bantu</h1><p class="subtitle">Alat untuk membaca dan menghitung dengan satuan biaya SBM. Angka diambil dari SBM TA ${Y.y} yang sedang dipilih.</p></div>
  <div class="prov-groups al-g">${['rute', 'pbj', 'provinsi', 'data'].map((k) => blok(TOOLS.find((t) => t.k === k))).join('')}</div>`;
}
function viewSaved() {
  const all = favItems();
  const tools = all.filter((f) => f.tool).map((f) => f.tool);
  const sv = all.filter((f) => f.e).map((f) => f.e);
  const toolRow = (t) => `<a class="li" href="${t.h}"><span class="li-ico">${ic(t.i)}</span><div class="grow"><div class="t">${esc(t.t)}</div><div class="d">${esc(t.d)}</div></div>${ic('chev', 'chev')}</a>`;
  return `<div class="page-head"><h1 class="title">Favorit</h1><p class="subtitle">Alat bantu dan jenis satuan biaya yang Anda jadikan favorit, terbaru di atas. Di komputer, lima alat favorit terbaru tampil di bilah bawah; di HP, favorit tampil di Beranda. Tersimpan di perangkat ini.</p></div>
  ${all.length ? `${tools.length ? `<h2 class="group-title">${ic('calculator')} Alat bantu</h2><div class="card list">${tools.map(toolRow).join('')}</div>` : ''}${sv.length ? `<h2 class="group-title">${ic('list')} Satuan biaya</h2><div class="card list">${sv.map(entryRow).join('')}</div>` : ''}`
    : `<div class="empty">Belum ada favorit. Buka alat bantu atau jenis satuan biaya, lalu ketuk ${ic('star')} <b>Jadikan favorit</b>.</div>`}`;
}

/* ---------------- Lainnya ---------------- */
let deferredPrompt = null;
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferredPrompt = e; });

// Paragraf toleransi dari data ("6. untuk satuan biaya … sebagai berikut:")
function tolPara(x) {
  const m = x.match(/^(\d+\.)\s*(.*)$/s);
  const body = (m ? m[2] : x).replace(/sebagai berikut:\s*$/, 'sebagai berikut (lihat tabel di bawah).');
  return `<p class="blk l1"><span class="m">${m ? m[1] : ''}</span>${esc(body)}</p>`;
}
/* ---------------- Masukan ---------------- */
const FB_TYPES = [
  { k: 'koreksi', t: 'Koreksi angka atau perbaikan fitur', d: 'Angka berbeda dengan lampiran PMK/KMK, hitungan tidak sesuai pasal, atau tombol dan halaman tidak berjalan.', i: 'flag', ph: 'Jelaskan apa yang keliru. Contoh: uang harian luar kota Provinsi X di aplikasi Rp…, sedangkan di lampiran KMK tertulis Rp….' },
  { k: 'fitur', t: 'Permintaan fitur baru', d: 'Alat bantu atau tampilan yang memudahkan pekerjaan, selama bersandar pada ketentuan yang berlaku nasional.', i: 'sparkles', ph: 'Ceritakan fitur yang kamu butuhkan, untuk pekerjaan apa, dan ketentuan PMK/KMK yang menjadi dasarnya (kalau ada).' },
  { k: 'lain', t: 'Hal lain', d: 'Tampilan, bahasa, kemudahan pakai, atau apa pun yang ingin kamu sampaikan.', i: 'megaphone', ph: 'Tulis masukanmu di sini.' },
];
const SITE_URL = 'https://cek-sbm.vercel.app';
// Dukungan sukarela lewat Saweria (pembayaran, termasuk QRIS, diurus Saweria). Set false untuk menyembunyikan.
const SUPPORT = { on: true, url: 'https://saweria.co/ryanepwijaya' };
function viewFeedback(params) {
  const jenis0 = FB_TYPES.some((x) => x.k === params.jenis) ? params.jenis : 'koreksi';
  const tab0 = params.tab === 'dukung' ? 'dukung' : 'masukan';
  const ta0 = params.ta || String(Y.y);
  const fld = (id, label, ph, val = '', area = false) => `<label class="fb-f${area ? ' fb-wide' : ''}" data-f="${id}"><span>${label}</span>${area
    ? `<textarea class="fb-in" id="fb_${id}" rows="5" placeholder="${esc(ph)}">${esc(val)}</textarea>`
    : `<input class="fb-in" id="fb_${id}" type="text" placeholder="${esc(ph)}" value="${esc(val)}" autocomplete="off">`}</label>`;
  const html = `<div class="page-head"><div class="crumb"><a href="#/lainnya">Lainnya</a></div><h1 class="title">Masukan &amp; Dukungan</h1>
    <p class="subtitle">Cek SBM disusun dari PMK dan KMK yang berlaku dan dikembangkan sendiri di waktu luang. Masukanmu membantu menjaga ketepatannya untuk semua pengguna, dan dukunganmu membantu aplikasi ini terus berjalan.</p></div>
  ${kotakTab([
    { t: 'Kasih masukan', d: 'Ada angka keliru, fitur yang kurang pas, atau ide baru', i: 'megaphone', on: tab0 === 'masukan', href: '#/lainnya/masukan', attr: 'data-fbtab="masukan"' },
    { t: 'Dukung Cek SBM', d: 'Bagikan ke rekan, atau bantu biaya hosting dan langganan Claude', i: 'hand-heart', on: tab0 === 'dukung', href: '#/lainnya/masukan?tab=dukung', attr: 'data-fbtab="dukung"' },
  ], 'Bagian halaman')}
  <div data-fbp="masukan" role="tabpanel"${tab0 === 'masukan' ? '' : ' hidden'}>
  <h2 class="group-title sec-h">${ic('megaphone')} Masukanmu sangat penting</h2>
  <div class="card card-pad fb-form">
    <p class="fb-lead">Kalau menemukan angka yang tidak sesuai, fitur yang keliru, atau punya ide yang memudahkan banyak orang, sampaikan di sini. Pilih jenisnya dulu.</p>
    <div class="fb-types" role="radiogroup" aria-label="Jenis masukan">${FB_TYPES.map((x, n) => `<button type="button" class="fb-type${x.k === jenis0 ? ' on' : ''}" role="radio" aria-checked="${x.k === jenis0}" data-fbt="${x.k}"><span class="fb-tk">${String.fromCharCode(97 + n)}</span><span class="grow"><b>${esc(x.t)}</b><small>${esc(x.d)}</small></span></button>`).join('')}</div>
    <div class="fb-grid">
      <label class="fb-f"><span>Tahun anggaran</span><select class="sel fb-in" id="fb_ta"><option value="2027"${ta0 === '2027' ? ' selected' : ''}>TA 2027</option><option value="2026"${ta0 === '2026' ? ' selected' : ''}>TA 2026</option><option value="-"${ta0 === '-' ? ' selected' : ''}>Tidak terkait tahun tertentu</option></select></label>
      ${fld('hal', 'Halaman atau menu', 'mis. Uang Harian Perjalanan Dinas Dalam Negeri', params.hal || '')}
      ${fld('app', 'Angka di aplikasi', 'mis. Rp530.000')}
      ${fld('reg', 'Angka menurut peraturan', 'mis. Rp580.000')}
      ${fld('ruj', 'Rujukan peraturan', 'mis. KMK 296/2026 Lampiran I angka 27, halaman 85', params.ruj || '', false).replace('class="fb-f"', 'class="fb-f fb-wide"')}
      ${fld('isi', 'Uraian', '', '', true)}
    </div>
    <div class="fb-prev"><div class="fb-prev-h">${ic('file-text')} Pratinjau pesan</div><pre id="fbPrev"></pre></div>
    <div class="fb-acts">
      <button class="btn primary" id="fbSend" type="button">${ic('external-link')} Salin &amp; buka Threads</button>
      <button class="btn" id="fbCopy" type="button">${ic('copy')} Salin pesan saja</button>
    </div>
    <p class="fb-how">Pesan dikirim lewat DM Threads ${authorLink()}. Tombol di atas menyalin pesan lalu membuka profilnya: ketuk <b>Kirim pesan</b>, lalu tempel.</p>
  </div>
  <div class="callout fb-rules">${ic('info')}<div><b>Supaya masukan bisa ditindaklanjuti</b><ul>
    <li>Cek SBM hanya memuat ketentuan yang berlaku secara nasional, yaitu PMK tentang Standar Biaya Masukan dan peraturan terkaitnya.</li>
    <li>Kebijakan internal kantor tertentu tidak dijadikan aturan di aplikasi, misalnya persentase pembayaran, format surat, atau batas yang ditetapkan pimpinan satker. Kalau berguna bagi banyak kantor, bisa dipertimbangkan sebagai pengaturan opsional yang diisi sendiri, seperti "% SBM dibayar" di Uji Perjalanan.</li>
    <li>Usulan yang butuh tafsir di luar teks peraturan akan dicatat, tetapi tidak dijadikan hitungan sampai ada dasar tertulisnya.</li>
    <li>Jangan kirim data pribadi atau dokumen kantor: nama pegawai, NIP, nomor rekening, atau SPD dan kuitansi asli. Tangkapan layar boleh, asal data pribadinya ditutup.</li>
    <li>Semua masukan dibaca, tetapi tidak semuanya bisa dibalas atau langsung diterapkan.</li>
  </ul></div></div>
  </div>
  <div data-fbp="dukung" role="tabpanel"${tab0 === 'dukung' ? '' : ' hidden'}>
  ${SUPPORT.on ? `<h2 class="group-title sec-h">${ic('hand-heart')} Dukung Cek SBM</h2>
  <div class="card card-pad fb-sup fb-sup-hero">
    <p class="fb-lead">Cek SBM gratis, tanpa iklan, dan tanpa login. Kalau aplikasi ini terasa membantu dan kamu berkenan, boleh ikut mendukung seikhlasnya, untuk hosting dan langganan Claude. Tidak ikut pun tidak apa-apa, semua fitur tetap terbuka untuk siapa pun.</p>
    <a class="btn fb-gold" href="${SUPPORT.url}" target="_blank" rel="noopener">${ic('hand-heart')} Ikut mendukung ${ic('external-link')}</a>
    <p class="fb-how">Tombol ini membuka Saweria. Nominal dan cara bayar (termasuk QRIS) dipilih di sana.</p>
    <p class="fb-note">Dukungan bersifat pribadi kepada pengembang, tidak terkait instansi mana pun, dan tidak memberi akses atau perlakuan khusus apa pun.</p>
  </div>` : ''}
  <h2 class="group-title sec-h">${ic('share-2')} Bantu sebarkan</h2>
  <div class="card card-pad">
    <p class="fb-lead">Cara paling sederhana mendukung Cek SBM: bagikan ke rekan yang mengurus perjalanan dinas, penganggaran, dan pengujian tagihan.</p>
    <div class="fb-acts">
      <button class="btn" id="fbLink" type="button">${ic('copy')} Salin tautan</button>
      <a class="btn" href="https://wa.me/?text=${encodeURIComponent('Cek SBM: cari dan hitung Standar Biaya Masukan TA 2026 & 2027, lengkap dengan PDF PMK/KMK-nya. Gratis, tanpa login. ' + SITE_URL)}" target="_blank" rel="noopener">${ic('external-link')} Bagikan ke WhatsApp</a>
      ${navigator.share ? `<button class="btn" id="fbShare" type="button">${ic('share-2')} Bagikan…</button>` : ''}
    </div>
  </div>
  <h2 class="group-title sec-h">${ic('newspaper')} Ikuti pembaruan</h2>
  <div class="card card-pad">
    <p class="fb-lead">Pembaruan dan cerita pengembangan Cek SBM dibagikan di Threads.</p>
    <div class="fb-acts"><a class="btn" href="${AUTHOR.url}" target="_blank" rel="noopener">${ic('external-link')} Buka Threads ${AUTHOR.handle}</a></div>
  </div>
  <h2 class="group-title sec-h">${ic('shield')} Prinsip Cek SBM</h2>
  <div class="fb-prin">
    <div class="card card-pad"><span class="fb-pi">${ic('scale')}</span><b>Berlandaskan PMK dan KMK</b><small>Angka dan hitungan diambil dari peraturan yang berlaku, tanpa kebijakan buatan sendiri.</small></div>
    <div class="card card-pad"><span class="fb-pi">${ic('landmark')}</span><b>Independen</b><small>Dikembangkan perorangan, bukan aplikasi resmi Kementerian Keuangan atau instansi mana pun.</small></div>
    <div class="card card-pad"><span class="fb-pi">${ic('lock')}</span><b>Tidak menyimpan isian</b><small>Isian alat bantu hilang saat halaman dimuat ulang dan tidak dikirim ke mana pun.</small></div>
    <div class="card card-pad"><span class="fb-pi">${ic('sparkles')}</span><b>Gratis</b><small>Tanpa iklan dan tanpa login.</small></div>
  </div>
  </div>`;
  const after = () => {
    if (!store.get('seenfb', 0)) { store.set('seenfb', 1); syncDots(); }
    let jenis = jenis0;
    const ver = 'versi ' + APP_VER;
    // Pindah tab tanpa memuat ulang halaman, supaya isian formulir tidak hilang
    $$('[data-fbtab]').forEach((a) => a.onclick = (ev) => {
      ev.preventDefault();
      const t = a.dataset.fbtab;
      $$('[data-fbtab]').forEach((x) => { const on = x === a; x.classList.toggle('on', on); x.setAttribute('aria-selected', String(on)); });
      $$('[data-fbp]').forEach((p) => { p.hidden = p.dataset.fbp !== t; });
      history.replaceState(null, '', a.getAttribute('href'));
    });
    const val = (id) => ($('#fb_' + id)?.value || '').trim();
    const msg = () => {
      const T = FB_TYPES.find((x) => x.k === jenis);
      const ta = val('ta');
      const L = ['[Masukan Cek SBM]', `Jenis: ${T.t}`];
      if (ta && ta !== '-') L.push(`Tahun anggaran: TA ${ta}`);
      if (val('hal')) L.push(`Halaman/menu: ${val('hal')}`);
      if (jenis === 'koreksi') {
        if (val('app')) L.push(`Angka di aplikasi: ${val('app')}`);
        if (val('reg')) L.push(`Angka menurut peraturan: ${val('reg')}`);
      }
      if (val('ruj')) L.push(`Rujukan: ${val('ruj')}`);
      L.push('', 'Uraian:', val('isi') || '(belum diisi)', '', `Dikirim dari ${SITE_URL.replace('https://', '')}${ver ? ' · ' + ver : ''}`);
      return L.join('\n');
    };
    const draw = () => {
      const T = FB_TYPES.find((x) => x.k === jenis);
      $$('[data-fbt]').forEach((b) => { const on = b.dataset.fbt === jenis; b.classList.toggle('on', on); b.setAttribute('aria-checked', String(on)); });
      ['app', 'reg'].forEach((f) => { $(`[data-f="${f}"]`).hidden = jenis !== 'koreksi'; });
      $('#fb_isi').placeholder = T.ph;
      $('#fbPrev').textContent = msg();
    };
    $$('[data-fbt]').forEach((b) => b.onclick = () => { jenis = b.dataset.fbt; draw(); });
    $$('.fb-in').forEach((el) => el.addEventListener('input', draw));
    const ready = () => { if (val('isi')) return true; toast('Tulis uraian masukan dulu'); $('#fb_isi').focus(); return false; };
    $('#fbCopy').onclick = () => { if (ready()) copy(msg(), 'Pesan disalin'); };
    $('#fbSend').onclick = () => {
      if (!ready()) return;
      // Salin dulu selagi halaman masih fokus, lalu buka Threads di tab baru
      copy(msg(), 'Pesan disalin. Tempel di DM Threads.');
      window.open(AUTHOR.url, '_blank', 'noopener');
    };
    $('#fbLink').onclick = () => copy(SITE_URL, 'Tautan disalin');
    const sh = $('#fbShare');
    if (sh) sh.onclick = () => navigator.share({ title: 'Cek SBM', text: 'Cari dan hitung Standar Biaya Masukan TA 2026 & 2027.', url: SITE_URL }).catch(() => {});
    draw();
  };
  return { html, after };
}

function viewMore(sub) {
  const M = S.data.meta;
  const back = (h, t) => `<div class="crumb"><a href="${h}">${t}</a></div>`;
  const backRef = back('#/jelajah', 'Jelajah');
  if (sub === 'tentang') {
    // Dasar Hukum & PDF: semua regulasi dalam satu halaman. Seksi 1 SBM tahun berjalan, seksi 2 PMK Perjalanan Dinas (semua TA).
    const sbm = Y.y === 2026
      ? `<div class="card card-pad"><table class="plain"><tbody>
        <tr><th colspan="2">${esc(M.pmk.nomor)}</th></tr>
        <tr><td>Tentang</td><td>${esc(M.pmk.tentang)}</td></tr>
        <tr><td>Ditetapkan</td><td>${esc(M.pmk.ditetapkan)}</td></tr>
        <tr><td>Diundangkan</td><td>${esc(M.pmk.diundangkan)}</td></tr>
        <tr><td>Digunakan</td><td>${esc(M.pmk.berlaku)} (Pasal 1)</td></tr>
        <tr><td>Isi</td><td>Satu dokumen memuat norma, besaran rupiah, dan Penjelasan: Lampiran I (batas tertinggi, 39 butir) dan Lampiran II (dapat dilampaui, 19 butir). ${M.pmk.halaman} halaman. Untuk TA 2026 tidak ada KMK rincian besaran terpisah seperti TA 2027.</td></tr>
      </tbody></table><div class="actions"><a class="btn" href="${Y.doc}" target="_blank" rel="noopener">${ic('download')} PDF PMK 32/2025</a></div></div>
      <div class="card card-pad"><table class="plain"><tbody><tr><th colspan="2">Penomoran butir</th></tr><tr><td colspan="2">Urutan butir PMK 32/2025 berbeda dengan TA 2027 (misalnya penginapan: angka 30 di TA 2026, angka 27 di TA 2027). Nomor yang tampil di aplikasi selalu nomor asli PMK 32/2025.</td></tr></tbody></table></div>
      <div class="callout">${ic('info')}<div>Seluruh angka diambil langsung dari tabel PDF PMK 32/2025 dan sudah diperiksa ulang. Aplikasi ini alat bantu baca; untuk keperluan formal, rujuk dokumen aslinya.</div></div>`
      : `<div class="card card-pad"><table class="plain"><tbody>
        <tr><th colspan="2">${esc(M.pmk.nomor)}</th></tr>
        <tr><td>Tentang</td><td>${esc(M.pmk.tentang)}</td></tr>
        <tr><td>Ditetapkan</td><td>${esc(M.pmk.ditetapkan)}</td></tr>
        <tr><td>Diundangkan</td><td>${esc(M.pmk.diundangkan)}</td></tr>
        <tr><td>Digunakan</td><td>${esc(M.pmk.berlaku)}</td></tr>
        <tr><td>Isi</td><td>Norma dan jenis satuan biaya (58 butir: Lampiran I batas tertinggi 39 butir, Lampiran II dapat dilampaui 19 butir). Tidak memuat besaran nominal. Besaran ditetapkan Menteri Keuangan (Pasal 3 ayat (3)).</td></tr>
      </tbody></table><div class="actions"><a class="btn" href="docs/pmk-54-2026.pdf" target="_blank" rel="noopener">${ic('download')} PDF PMK 54/2026</a></div></div>
      <div class="card card-pad"><table class="plain"><tbody>
        <tr><th colspan="2">${esc(M.kmk.nomor)}</th></tr>
        <tr><td>Tentang</td><td>${esc(M.kmk.tentang)}</td></tr>
        <tr><td>Ditetapkan</td><td>${esc(M.kmk.ditetapkan)}</td></tr>
        <tr><td>Berlaku</td><td>${esc(M.kmk.berlaku)} (Diktum KEEMPAT); digunakan dalam penyusunan RKA-K/L TA 2027 (Diktum KETIGA)</td></tr>
        <tr><td>Isi</td><td>Lampiran I (batas tertinggi) beserta Penjelasan, Lampiran II (dapat dilampaui) beserta Penjelasan. ${M.kmk.halaman} halaman.</td></tr>
      </tbody></table><div class="actions"><a class="btn" href="docs/kmk-296-2026.pdf" target="_blank" rel="noopener">${ic('download')} PDF KMK 296/2026</a></div></div>
      <div class="callout">${ic('info')}<div>Seluruh angka diambil langsung dari tabel PDF KMK 296/2026 dan sudah diperiksa ulang. Aplikasi ini alat bantu baca; untuk keperluan formal, rujuk dokumen aslinya.</div></div>`;
    const used = [
      ['lumpsum', 'Cara bayar komponen perjalanan dinas jabatan: uang harian dan representasi lumpsum; transpor dan penginapan biaya riil. Ditampilkan sebagai label Lumpsum/Biaya riil di hasil hitung.'],
      ['transpor', 'Biaya transpor mencakup keberangkatan dan kepulangan, termasuk ke terminal/stasiun/bandara. Dasar taksi dan transport darat dihitung 2 kali di Hitung Perjalanan.'],
      ['inap30', 'Tidak menginap di hotel: penginapan 30% dari tarif hotel kota tujuan, lumpsum. Pilihan di Hitung Perjalanan dan Perjadin (banyak tujuan).'],
      ['sah', 'Berangkat/pulang dari/ke Tempat Sah: dibayar riil, paling banyak sebesar estimasi dari Tempat Kedudukan. Pilihan di Hitung Perjalanan.'],
      ['layanan', 'Biaya layanan, bagasi, dan sejenisnya: dapat diberikan dengan pernyataan Pelaksana SPD setelah persetujuan PPK. Isian di Hitung Perjalanan (bukan angka SBM).'],
      ['lamp3', 'Komponen perjalanan dinas dalam kota: transpor kegiatan dalam kota dibayar lumpsum. Dipakai di Hitung Perjalanan (dalam kota).'],
      ['lamp4', 'Fasilitas transpor: Tingkat A (Pejabat Negara setingkat menteri, Eselon I) pesawat Bisnis; Tingkat B dan C Ekonomi. Dipakai di semua alat perjalanan dinas dalam negeri.'],
      ['prt', 'Dinas pindah: pegawai golongan IV/eselon III ke atas boleh membawa 1 pembantu rumah tangga dengan tarif golongan I.'],
      ['pindahLs', 'Dinas pindah: semua komponen lumpsum dan batas tertinggi.'],
      ['uhPindah', 'Dinas pindah: uang harian 3 hari setelah tiba, paling lama 2 hari per transit, dan hari tertahan, untuk pegawai dan tiap anggota keluarga yang sah.'],
      ['barang50', 'Dinas pindah: pengepakan dan angkutan barang darat 50% bila jarak kurang dari 100 km di Pulau Jawa/Madura atau kurang dari 50 km di luar Pulau Jawa/Madura.'],
      ['lamp6', 'Dinas pindah: volume barang per golongan dan status keluarga (25 m³ untuk golongan IV berkeluarga dengan anak, dan seterusnya).'],
    ];
    return { html: `<div class="page-head">${backRef}<h1 class="title">Dasar Hukum &amp; PDF</h1><p class="subtitle">Regulasi yang dipakai aplikasi ini beserta salinan PDF-nya: Standar Biaya Masukan tahun anggaran yang dipilih serta PMK Perjalanan Dinas Dalam Negeri dan Luar Negeri.</p></div>
    <h2 class="group-title sec-h" id="sbm">${ic('file-text')} Standar Biaya Masukan · TA ${Y.y}</h2>
    <div class="grid">${sbm}</div>
    <h2 class="group-title sec-h" id="pd">${ic('plane')} Perjalanan Dinas Dalam Negeri · semua tahun anggaran</h2>
    <div class="grid">
      <div class="card card-pad"><table class="plain"><tbody>
        <tr><th colspan="2">${esc(PMKPD.p113.n)}</th></tr>
        <tr><td>Tentang</td><td>Perjalanan Dinas Dalam Negeri bagi Pejabat Negara, Pegawai Negeri, dan Pegawai Tidak Tetap</td></tr>
        <tr><td>Ditetapkan</td><td>3 Juli 2012 (Berita Negara 2012 Nomor 678)</td></tr>
        <tr><td>Isi</td><td>Batang tubuh 43 pasal dan Lampiran I–IX (format SPD, rincian biaya, komponen biaya, fasilitas transpor, rapat, volume barang pindahan, pembatalan, daftar pengeluaran riil). 41 halaman.</td></tr>
      </tbody></table><div class="actions"><a class="btn" href="${PMKPD.p113.doc}" target="_blank" rel="noopener">${ic('download')} PDF PMK 113/2012</a></div></div>
      <div class="card card-pad"><table class="plain"><tbody>
        <tr><th colspan="2">${esc(PMKPD.p119.n)}</th></tr>
        <tr><td>Tentang</td><td>Perubahan atas PMK Nomor 113/PMK.05/2012</td></tr>
        <tr><td>Ditetapkan</td><td>10 November 2023; diundangkan 15 November 2023 (Berita Negara 2023 Nomor 907)</td></tr>
        <tr><td>Isi</td><td>Definisi baru (antara lain Tempat Sah dan Sistem Elektronik Perjalanan Dinas), biaya layanan pada biaya transpor, keberangkatan/kepulangan dari Tempat Sah, UP KKP, dan perjalanan dinas melalui sistem elektronik (Pasal 36A–36E). 12 halaman.</td></tr>
      </tbody></table><div class="actions"><a class="btn" href="${PMKPD.p119.doc}" target="_blank" rel="noopener">${ic('download')} PDF PMK 119/2023</a></div></div>
      ${fold('Ketentuan yang dipakai di Alat Bantu', `<div class="reg"><p class="muted small">Hanya ketentuan yang berupa rumus atas angka SBM. Ketentuan prosedur (surat tugas, SPD, pertanggungjawaban, geotagging) tidak diterapkan; rujuk dokumennya langsung.</p></div><div class="pd-list">${used.map(([k, d]) => `<div class="pd-it">${pdRef(k)}<span>${esc(d)}</span></div>`).join('')}</div>`, { meta: `${used.length} ketentuan` })}
      <div class="callout">${ic('info')}<div>Salinan PDF PMK Perjalanan Dinas diambil dari JDIH Kementerian Keuangan. Ketentuan ini berlaku berdampingan dengan SBM tahun berjalan. Aplikasi ini alat bantu baca; untuk keputusan pembayaran dan pertanggungjawaban, rujuk dokumen aslinya.</div></div>
    </div>
    <h2 class="group-title sec-h" id="pdln">${ic('plane-takeoff')} Perjalanan Dinas Luar Negeri · semua tahun anggaran</h2>
    <div class="grid">
      ${[
        ['l164', 'Tata Cara Pelaksanaan Perjalanan Dinas Luar Negeri', 'Ditetapkan 24 Agustus 2015; diundangkan 25 Agustus 2015 (Berita Negara 2015 Nomor 1272)', 'Batang tubuh 40 pasal dan Lampiran I–IX (surat tugas, SPD, rincian biaya, komponen biaya, golongan dan moda transportasi, asuransi, pembatalan, daftar pengeluaran riil). 42 halaman.'],
        ['l227', 'Perubahan atas PMK Nomor 164/PMK.05/2015', 'Ditetapkan dan diundangkan 30 Desember 2016 (Berita Negara 2016 Nomor 2146)', 'Antara lain SPD bagi Pihak Lain, uang harian 100% bila perlu menginap saat transit atau setibanya (Pasal 13 ayat (5a)), pembayaran dinas pindah 31 hari sebelumnya, uang muka, dan biaya pembatalan. 25 halaman.'],
        ['l181', 'Perubahan Kedua atas PMK Nomor 164/PMK.05/2015', 'Ditetapkan dan diundangkan 5 Desember 2019 (Berita Negara 2019 Nomor 1547)', 'Pembatalan perjalanan dinas, pertanggungjawaban, Lampiran A (komponen biaya per jenis perjalanan) dan Lampiran B (golongan Pelaksana SPD dan klasifikasi moda transportasi). 23 halaman.'],
      ].map(([k, t, d, isi]) => `<div class="card card-pad"><table class="plain"><tbody>
        <tr><th colspan="2">${esc(PMKPD[k].n)}</th></tr>
        <tr><td>Tentang</td><td>${esc(t)}</td></tr>
        <tr><td>Ditetapkan</td><td>${esc(d)}</td></tr>
        <tr><td>Isi</td><td>${esc(isi)}</td></tr>
      </tbody></table><div class="actions"><a class="btn" href="${PMKPD[k].doc}" target="_blank" rel="noopener">${ic('download')} PDF ${esc(PMKPD[k].s)}</a></div></div>`).join('')}
      ${fold('Ketentuan yang dipakai di Perjadin Luar Negeri dan Dinas Pindah', `<div class="pd-list">${[
        ['lnGol', 'Golongan Pelaksana SPD A–D dan batas tertinggi kelas pesawat (First/Eksekutif, Business, Published/Ekonomi).'],
        ['lnKomp', 'Sembilan jenis perjalanan dinas jabatan dan jumlah hari uang harian yang dibayarkan.'],
        ['lnKet', 'Persentase khusus: sakit 30%, suami/istri 80%, pegawai setempat 80% tarif terendah, akomodasi disediakan 30%.'],
        ['lnJam', 'Waktu perjalanan: 1–24 jam = 1 hari, 25–48 jam = 2 hari, 49–72 jam = 3 hari.'],
        ['lnUh40', 'Uang harian waktu perjalanan paling tinggi 40%.'],
        ['lnUh100', 'Uang harian 100% bila perlu menginap saat transit atau setibanya di tujuan.'],
        ['lnRomb', 'Golongan uang harian rombongan dapat dinaikkan supaya menginap di satu tempat.'],
        ['lnPihak', 'Istri/suami disamakan dengan suami/istrinya; penyetaraan PPPK dan Pihak Lain oleh KPA.'],
        ['lnPindah', 'Dinas pindah: tiket pegawai dan keluarga sesuai golongan, pengikut kelas terendah, uang harian 3 hari, semua lumpsum.'],
        ['lnPengikut', 'Dinas pindah: jumlah nurse/pengasuh anak dan pengikut menurut jabatan di perwakilan.'],
      ].map(([k, d]) => `<div class="pd-it">${pdRef(k)}<span>${esc(d)}</span></div>`).join('')}</div>`, { meta: '10 ketentuan' })}
    </div>` };
  }
  if (sub === 'aplikasi') {
    // Tentang aplikasi: penafian, sumber data dan lisensi, versi
    const html = `<div class="page-head">${back('#/lainnya', 'Lainnya')}<h1 class="title">Tentang aplikasi</h1><p class="subtitle">Penafian, sumber data dan lisensi, serta versi aplikasi.</p></div>
    <div class="grid">${disclaimerCard()}
      <h2 class="group-title sec-h">${ic('library')} Sumber data dan lisensi</h2>
      <div class="card card-pad"><table class="plain"><tbody>
        <tr><td>Data wilayah</td><td>idn-area-data oleh Fityan Nugroho, dari data wilayah administrasi Kemendagri. Open Database License (ODbL).</td></tr>
        <tr><td>PDF</td><td>jsPDF dan jspdf-autotable. MIT License.</td></tr>
        <tr><td>Excel</td><td>SheetJS. Apache License 2.0.</td></tr>
        <tr><td>Ikon</td><td>Lucide (lucide.dev), © Lucide Contributors. ISC License.</td></tr>
      </tbody></table></div>
      <h2 class="group-title sec-h">${ic('smartphone')} Versi</h2>
      <div class="card card-pad"><table class="plain"><tbody>
        <tr><td>Versi aplikasi</td><td><b>${APP_VER}</b> · ${tgl(APP_DATE)}</td></tr>
        <tr><td>Riwayat versi</td><td><a href="#/lainnya/versi">Lihat perubahan di setiap pembaruan ›</a></td></tr>
        <tr><td>Data aktif</td><td>TA ${Y.y} · ${esc(Y.sources)}</td></tr>
        <tr><td>Penyimpanan</td><td>Isian alat bantu tidak disimpan: muat ulang atau tutup halaman, semuanya kosong lagi. Yang disimpan di perangkat ini hanya tahun anggaran, tampilan, favorit, terakhir dilihat, dan riwayat pencarian. Isian tidak pernah dikirim ke server.</td></tr>
        <tr><td>Statistik kunjungan</td><td>Jumlah kunjungan dicatat secara anonim lewat Vercel Web Analytics, tanpa cookie, untuk memahami pemakaian aplikasi. Ringkasan minggu sebelumnya (jumlah kunjungan, hari dan jam tersibuk, komputer atau HP) tampil di Beranda. Isian alat bantu tidak ikut tercatat.</td></tr>
        <tr><td>Pembaruan</td><td>Otomatis saat online; tetap bisa dipakai tanpa internet setelah pernah dibuka.</td></tr>
      </tbody></table></div>
    </div>`;
    return { html };
  }
  if (sub === 'catatan') {
    const CU = S.data.catatan_umum;
    const tol = S.data.toleransi;
    return { html: `<div class="page-head">${backRef}<h1 class="title">Catatan Umum ${Y.srcKind}</h1><p class="subtitle">Catatan di akhir Lampiran I dan Lampiran II ${Y.src}.</p></div>
    <div class="grid">
      <div class="card card-pad reg"><h3>Catatan Umum Lampiran I</h3>${renderReg(CU.L1)}${CU.tol_L1 ? tolPara(CU.tol_L1) : `<p class="blk l1"><span class="m">5.</span>untuk satuan biaya pengadaan kendaraan operasional bus, sewa kendaraan, pengadaan kendaraan operasional kantor dan/atau lapangan roda 2 dan roda 4, pengadaan pakaian dinas, dan konsumsi rapat pada beberapa kabupaten diberikan toleransi pengusulan satuan biaya melebihi ketentuan (lihat tabel di bawah).</p>`}</div>
      <div class="card card-pad reg"><h3>Catatan Umum Lampiran II</h3>${renderReg(CU.L2)}${CU.tol_L2 ? tolPara(CU.tol_L2) : `<p class="blk l1"><span class="m">3.</span>Untuk satuan biaya pemeliharaan dan operasional kendaraan dinas, pemeliharaan sarana kantor, penggantian inventaris lama dan/atau pembelian inventaris untuk pegawai baru, pengadaan bahan makanan, sewa mesin fotokopi, dan pemeliharaan gedung/bangunan dalam negeri, pada beberapa kabupaten diberikan toleransi pengusulan satuan biaya melebihi ketentuan (lihat tabel di bawah).</p>`}</div>
      <div class="card card-pad"><div class="reg"><h3>Toleransi kabupaten tertentu</h3></div>
        <div class="callout warn" style="margin-bottom:12px">${ic('alert')}<div>Toleransi ini <b>tidak berlaku untuk satuan biaya perjalanan dinas</b> (uang harian, penginapan, paket rapat, transportasi, tiket). Hanya untuk satuan biaya yang disebut pada butir ${Y.tolL1} (Lampiran I) dan butir 3 (Lampiran II) di atas.</div></div>
        <table class="plain"><thead><tr><th>Provinsi</th><th>Kabupaten</th><th style="text-align:right">Toleransi</th></tr></thead><tbody>${tol.map((t) => `<tr><td>${esc(t[0])}</td><td>${esc(t[1])}</td><td style="text-align:right" class="tnum"><b>${t[2]}%</b></td></tr>`).join('')}</tbody></table>
        <div class="src">Persentase dari satuan biaya provinsi yang bersangkutan.</div></div>
    </div>` };
  }
  if (sub === 'singkatan') {
    return { html: `<div class="page-head">${backRef}<h1 class="title">Singkatan Satuan</h1></div><div class="card card-pad"><table class="plain"><tbody>${S.data.singkatan.map((s) => `<tr><td><b>${esc(s[0])}</b></td><td>${esc(s[1])}</td></tr>`).join('')}</tbody></table><div class="src">Pengertian Istilah, ${Y.src}.</div></div>` };
  }
  if (sub === 'dokumen') {
    return { html: `<div class="page-head">${backRef}<h1 class="title">Catatan atas Dokumen</h1><p class="subtitle">Hal-hal di dokumen ${Y.src} (TA ${Y.y}) yang perlu diketahui saat membaca aplikasi ini.</p></div><div class="card list">${DOC_NOTES.map((d) => `<div class="li"><div class="grow"><div class="t">${esc(d.t)}</div><div class="d">${esc(d.x)}</div></div></div>`).join('')}</div>` };
  }
  const pref = store.get('theme', 'light');
  const isStandalone = window.matchMedia('(display-mode: standalone)').matches;
  const favs = favItems();
  const nT = favs.filter((f) => f.tool).length, nE = favs.length - nT;
  const favTxt = [nT ? `${nT} alat bantu` : '', nE ? `${nE} jenis satuan biaya` : ''].filter(Boolean).join(', ');
  const html = `
  <div class="page-head"><h1 class="title">Lainnya</h1></div>
  <div class="card list">
    <a class="li" href="#/tersimpan"><span class="li-ico">${ic('star')}</span><div class="grow"><div class="t">Favorit</div><div class="d">${favTxt || 'Belum ada favorit'}</div></div>${ic('chev', 'chev')}</a>
    <a class="li" href="#/lainnya/masukan"><span class="li-ico">${ic('megaphone')}</span><div class="grow"><div class="t">Masukan &amp; Dukungan ${fbDot()}</div><div class="d">Ada angka yang keliru, fitur yang perlu diperbaiki, atau ide baru? Sampaikan di sini${SUPPORT.on ? ', atau dukung pengembangannya' : ''}.</div></div>${ic('chev', 'chev')}</a>
    <a class="li" href="#/pengumuman"><span class="li-ico">${ic('bell')}</span><div class="grow"><div class="t">Pengumuman ${pgmDot()}</div><div class="d">${esc(PENGUMUMAN[0].t)}, dan kabar lainnya.</div></div>${ic('chev', 'chev')}</a>
  </div>
  <h2 class="group-title">${ic('settings')} Pengaturan</h2>
  <div class="card set-list">
    <div class="set-row"><div class="set-h"><b>Tahun anggaran</b><small>TA 2027: PMK 54/2026 dan KMK 296/2026. TA 2026: PMK 32/2025. Pilihan disimpan di perangkat ini.</small></div>${yearSwitch('more')}</div>
    <div class="set-row"><div class="set-h"><b>Tampilan</b></div><div class="theme-pick">
      <button data-th="light" class="${pref === 'light' ? 'on' : ''}">${ic('sun')} Terang</button>
      <button data-th="dark" class="${pref === 'dark' ? 'on' : ''}">${ic('moon')} Gelap</button>
      <button data-th="system" class="${pref === 'system' ? 'on' : ''}">${ic('monitor')} Otomatis</button>
    </div></div>
    <div class="set-row">${isStandalone ? '<div class="set-h"><b>Pasang aplikasi</b><small>Aplikasi sudah terpasang di perangkat ini.</small></div>' : `<div class="set-inl"><div class="set-h"><b>Pasang aplikasi</b><small>Buka lebih cepat dan tetap bisa dipakai tanpa internet.</small></div><button class="btn primary" id="installBtn">${ic('smartphone')} Pasang</button></div><div class="muted small" id="installHelp" style="margin-top:10px;display:none">Di Chrome HP: ketuk menu ⋮ lalu pilih <b>Tambahkan ke layar utama</b> / <b>Instal aplikasi</b>. Di PC: klik ikon pasang di kolom alamat.</div>`}</div>
  </div>
  <h2 class="group-title">${ic('info')} Tentang</h2>
  <div class="card list">
    <a class="li" href="#/lainnya/aplikasi"><span class="li-ico">${ic('info')}</span><div class="grow"><div class="t">Tentang aplikasi</div><div class="d">Penafian, sumber data dan lisensi, versi</div></div>${ic('chev', 'chev')}</a>
  </div>`;
  const after = () => {
    $$('[data-th]').forEach((b) => b.onclick = () => { store.set('theme', b.dataset.th); applyTheme(); $$('[data-th]').forEach((x) => x.classList.toggle('on', x === b)); });
    const ib = $('#installBtn');
    if (ib) ib.onclick = async () => {
      if (deferredPrompt) { deferredPrompt.prompt(); await deferredPrompt.userChoice.catch(() => {}); deferredPrompt = null; }
      else $('#installHelp').style.display = 'block';
    };
  };
  return { html, after };
}

/* ---------------- Riwayat Versi ---------------- */
function viewVersi() {
  const cur = RILIS[0];
  const back = (h, t) => `<div class="crumb"><a href="${h}">${t}</a></div>`;
  const card = (r, i) => {
    const when = r.d2 ? tglRentang(r.d, r.d2) : tgl(r.d);
    const head = `<span class="rv-v">${r.v}</span><span class="rv-when">${when}</span><span class="rv-tags">${i === 0 ? '<span class="rv-tag new">Terbaru</span>' : ''}<span class="rv-tag ${r.kind}">${KIND[r.kind]}</span></span>`;
    const body = `<ul class="rv-items">${r.items.map((x) => `<li>${x}</li>`).join('')}</ul>`;
    return `<li class="rv rv-${r.kind}"><span class="rv-dot" aria-hidden="true"></span><details class="rv-card"${i === 0 ? ' open' : ''}><summary>${head}<small class="rv-n">${r.items.length} perubahan</small></summary>${body}</details></li>`;
  };
  const html = `<div class="page-head">${back('#/lainnya/aplikasi', 'Tentang aplikasi')}<h1 class="title">Riwayat Versi</h1><p class="subtitle">Daftar perubahan Cek SBM di setiap pembaruan. Pembaruan masuk otomatis saat aplikasi dibuka dengan internet.</p></div>
  <div class="grid">
    <div class="card card-pad rv-hero">
      <span class="rv-hero-ico">${ic('history')}</span>
      <div class="grow"><small>Versi yang sedang dipakai</small><b class="rv-hero-v">${cur.v}</b><span class="rv-hero-d">${tgl(cur.d)} · Data TA ${Y.y} (${esc(Y.sources)})</span></div>
    </div>
    <ol class="rv-list">${RILIS.map(card).join('')}</ol>
  </div>`;
  return { html };
}

/* ---------------- Keterangan (i) ---------------- */
function placeTip(t) {
  // Keterangan (i) memakai posisi fixed agar tidak terpotong kartu/hero/lipatan dan tidak tertimpa elemen lain
  const body = t.querySelector('.tip-body');
  const btn = t.querySelector('.tip-btn') || t;
  if (!body) return;
  const pad = 10;
  const vw = document.documentElement.clientWidth;
  // menu bawah HP menutupi bagian bawah layar; anggap batas bawah di atasnya
  const nav = document.querySelector('.bottomnav');
  const navTop = nav && getComputedStyle(nav).display !== 'none' ? nav.getBoundingClientRect().top : window.innerHeight - taskH();
  const vh = Math.min(window.innerHeight, navTop);
  const r = btn.getBoundingClientRect();
  body.style.left = '0px'; body.style.top = '0px';
  const w = body.offsetWidth, h = body.offsetHeight;
  let left = Math.min(Math.max(pad, r.left - 8), vw - w - pad);
  let top = r.bottom + 8;
  if (top + h > vh - pad && r.top - h - 8 > pad) top = r.top - h - 8;
  body.style.left = `${Math.round(left)}px`;
  body.style.top = `${Math.round(top)}px`;
}
function initTips() {
  const closeAll = (except) => $$('.tip.open').forEach((t) => t !== except && t.classList.remove('open'));
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('.tip-btn');
    if (btn) {
      e.preventDefault(); e.stopPropagation();
      const t = btn.closest('.tip');
      const on = !t.classList.contains('open');
      closeAll(t);
      t.classList.toggle('open', on);
      if (on) placeTip(t);
      return;
    }
    if (!e.target.closest('.tip-body')) closeAll();
  }, true);
  if (window.matchMedia('(hover: hover)').matches) {
    document.addEventListener('mouseover', (e) => {
      const t = e.target.closest('.tip');
      if (t && !t.classList.contains('hover')) { t.classList.add('hover'); placeTip(t); }
    });
    document.addEventListener('mouseout', (e) => {
      const t = e.target.closest('.tip');
      if (t && !t.contains(e.relatedTarget)) t.classList.remove('hover');
    });
  }
  window.addEventListener('hashchange', () => closeAll());
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const open = $('.tip.open') || $('.tip.hover');
    if (!open) return;
    closeAll(); $$('.tip.hover').forEach((t) => t.classList.remove('hover'));
    open.querySelector('.tip-btn')?.focus();
  });
  // posisi fixed tidak ikut tergulir: tutup saat halaman/area digulir, atur ulang saat ukuran berubah
  window.addEventListener('scroll', () => { closeAll(); $$('.tip.hover').forEach((t) => t.classList.remove('hover')); }, { capture: true, passive: true });
  window.addEventListener('resize', () => $$('.tip.open, .tip.hover').forEach(placeTip));
}

/* ---------------- Mulai ---------------- */
async function start() {
  applyYear(initYear());
  document.title = 'Cek SBM · Standar Biaya Masukan (SBM) 2027 & 2026';
  shell();
  initTips();
  initGlide();
  initHyph();
  initCalc();
  $('#main').innerHTML = `<div class="empty">Memuat data…</div>`;
  try {
    await loadData();
    await loadWilayah();
  } catch (e) {
    $('#main').innerHTML = `<div class="empty">Gagal memuat data. Periksa koneksi lalu muat ulang.</div>`;
    return;
  }
  buildIndex();
  window.addEventListener('hashchange', route);
  route();
  // Teks pasal PMK perjalanan dinas dimuat belakangan untuk pencarian umum
  setTimeout(() => loadPasal().catch(() => {}), 1200);
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
}
start();
