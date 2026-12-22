// Akses data & utilitas bersama
import { ENTRIES } from './catalog.js';
import { ic } from './icons.js';

export const S = { data: null, butir: {}, prov: {}, provList: [] };

// Tahun anggaran yang bisa dipilih. Kode butir (L1-25 dst.) memakai penomoran 2027 untuk kedua tahun;
// nomor asli di dokumen tiap tahun tersimpan di butir.lamp/butir.no.
export const YEARS = {
  2027: {
    y: 2027, data: 'data/sbm.json', doc: 'docs/kmk-296-2026.pdf', src: 'KMK 296/2026', srcKind: 'KMK',
    norm: 'PMK 54/2026', normDoc: 'docs/pmk-54-2026.pdf', sources: 'PMK 54/2026 · KMK 296/2026', rows: '3.168', tolL1: 5,
  },
  2026: {
    y: 2026, data: 'data/sbm-2026.json', doc: 'docs/pmk-32-2025.pdf', src: 'PMK 32/2025', srcKind: 'PMK',
    norm: 'PMK 32/2025', normDoc: 'docs/pmk-32-2025.pdf', sources: 'PMK 32/2025', rows: '3.171', tolL1: 6,
  },
};
export const DEFAULT_YEAR = 2027;
export const Y = { ...YEARS[DEFAULT_YEAR] };

// Urutan: ?tahun= di URL, lalu pilihan terakhir, lalu bawaan
export function pickYear() {
  let y = null;
  try { y = Number(new URLSearchParams(location.search).get('tahun')) || null; } catch { /* abaikan */ }
  if (!YEARS[y]) y = store.get('year', DEFAULT_YEAR);
  if (!YEARS[y]) y = DEFAULT_YEAR;
  store.set('year', y);
  return y;
}
export function yearUrl(y, hash = location.hash) {
  return location.pathname + (y === DEFAULT_YEAR ? '' : `?tahun=${y}`) + hash;
}
export function switchYear(y) {
  if (!YEARS[y] || y === Y.y) return;
  store.set('year', y);
  location.href = yearUrl(y);
}

let yearReady = false;
export function initYear() {
  if (yearReady) return Y.y;
  yearReady = true;
  const y = pickYear();
  Object.assign(Y, YEARS[y]);
  // URL selalu memuat tahun non-bawaan, agar tautan yang dibagikan membuka tahun yang sama
  try { if (location.search !== (y === DEFAULT_YEAR ? '' : `?tahun=${y}`)) history.replaceState(null, '', yearUrl(y)); } catch { /* abaikan */ }
  document.documentElement.dataset.year = y;
  return y;
}

export async function loadData() {
  initYear();
  const url = Y.data;
  const res = await fetch(url, { cache: 'no-cache' }).catch(() => fetch(url));
  const d = await res.json();
  S.data = d;
  for (const b of d.butir) { S.butir[b.id] = b; b.tables.forEach((t, i) => TKEY.set(t, `${b.id}:${i}`)); }
  S.provList = d.provinsi;
  for (const p of d.provinsi) S.prov[p.id] = p;
  return d;
}

export const entry = (key) => ENTRIES.find((e) => e.key === key);
export const entriesOf = (butirId) => ENTRIES.filter((e) => e.butir === butirId);

export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function norm(s) {
  return String(s || '')
    .toLowerCase()
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function ref(b, opt = {}) {
  const lamp = b.lamp === 1 ? 'Lampiran I' : 'Lampiran II';
  const code = opt.code || String(b.no);
  return `${Y.src} ${lamp} angka ${code}`;
}
export const lampShort = (b) => (b.lamp === 1 ? 'Lamp. I' : 'Lamp. II') + ' angka ' + b.no;

// Persentase dibayar (simulasi efisiensi), disimpan per tabel dan per tahun anggaran. Bawaan 100%.
const TKEY = new WeakMap();
export const tableKey = (t) => TKEY.get(t);
export const effAll = () => store.get('eff:' + Y.y, {});
export function effPct(t) {
  const v = Number(effAll()[TKEY.get(t)]);
  return v > 0 && v < 100 ? v : 100;
}
export function setEffPct(t, v) {
  const all = effAll();
  const k = TKEY.get(t);
  if (!k) return;
  if (!(v > 0 && v < 100)) delete all[k]; else all[k] = Math.round(v * 100) / 100;
  store.set('eff:' + Y.y, all);
}
// Kotak kecil "Dibayar %" untuk satu komponen; keys = kunci tabel (butir:indeks). Berlaku sama dengan kotak di halaman tabel.
export const effPctKey = (k) => { const v = Number(effAll()[k]); return v > 0 && v < 100 ? v : 100; };
export function setEffKey(k, v) {
  const all = effAll();
  if (!(v > 0 && v < 100)) delete all[k]; else all[k] = Math.round(v * 100) / 100;
  store.set('eff:' + Y.y, all);
}
export function effMini(keys) {
  const ks = [...new Set(keys.filter(Boolean))];
  if (!ks.length) return '';
  const ps = ks.map(effPctKey);
  const p = ps.every((x) => x === ps[0]) ? ps[0] : null;
  return `<label class="eff-mini${p !== 100 ? ' on' : ''}" title="Klik untuk mengubah persentase yang dibayar (simulasi efisiensi). Berlaku untuk tabel ini di seluruh aplikasi."><span class="em-l">Dibayar</span><span class="em-box">${ic('pencil-line', 'em-ic')}<input type="text" inputmode="decimal" autocomplete="off" maxlength="6" data-effk="${ks.join(',')}" value="${p == null ? '' : String(p).replace('.', ',')}"${p == null ? ' placeholder="campur"' : ''} aria-label="Persentase dibayar, bisa diubah"><span class="em-pc">%</span></span></label>`;
}
export function clearEff() { store.set('eff:' + Y.y, {}); }
const adjust = (n, p, cur) => (cur === 'USD' ? Math.round(n * p) / 100 : Math.round((n * p) / 100));
const pctTxt = (p) => String(p).replace('.', ',') + '%';
// Nilai uang untuk sel tabel t: bila persentase < 100, tampilkan hasil potongan dan besaran SBM aslinya
export function money(t, n, cur = t?.cur) {
  if (n == null) return '';
  const p = t ? effPct(t) : 100;
  if (p === 100) return fmt(n, cur);
  return `<span class="eff-v" title="${pctTxt(p)} dari ${fmt(n, cur)}">${fmt(adjust(n, p, cur), cur)}</span><s class="eff-o" aria-label="Besaran SBM ${fmt(n, cur)}">${fmt(n, cur)}</s>`;
}
// Nilai angka setelah persentase dibayar (untuk penjumlahan)
export function effVal(t, n, cur = t?.cur) {
  if (n == null) return null;
  const p = t ? effPct(t) : 100;
  return p === 100 ? n : adjust(n, p, cur);
}
export function moneyTxt(t, n, cur = t?.cur) {
  if (n == null) return '';
  const p = t ? effPct(t) : 100;
  return p === 100 ? fmt(n, cur) : `${fmt(adjust(n, p, cur), cur)} (${pctTxt(p)})`;
}
export { pctTxt };

export function fmt(n, cur) {
  if (n == null) return '';
  const v = Number(n); // selalu angka, agar isian tersimpan yang rusak tidak ikut tercetak sebagai teks
  if (!Number.isFinite(v)) return '';
  if (cur === 'USD') return 'US$' + v.toLocaleString('en-US');
  return 'Rp' + v.toLocaleString('id-ID');
}

// Kolom nilai = kolom yang berisi angka
export function valueCols(t) {
  const set = new Set();
  for (const r of t.rows) if (r.n) r.n.forEach((x, i) => { if (x != null) set.add(i); });
  return [...set].sort((a, b) => a - b);
}

// Satuan seragam satu tabel (untuk disembunyikan dari kolom)
export function unitCol(t) {
  const i = t.cols.findIndex((c) => /^satuan$/i.test(c));
  if (i < 0) return null;
  const units = new Set(t.rows.filter((r) => r.v).map((r) => r.v[i]));
  return units.size === 1 ? { i, unit: [...units][0] } : { i, unit: null };
}

const SHORT = [
  [/^Memiliki Sampai Dengan 40 Pegawai: Satuan$/i, 'Satuan (≤ 40 pegawai)'],
  [/^Memiliki Sampai Dengan 40 Pegawai: Besaran$/i, 'Sampai 40 pegawai'],
  [/^Memiliki lebih dari 40 Pegawai: Satuan$/i, 'Satuan (> 40 pegawai)'],
  [/^Memiliki lebih dari 40 Pegawai: Besaran$/i, 'Lebih dari 40 pegawai'],
  [/^Pejabat Negara\/Wakil Menteri\/Pejabat Eselon I$/i, 'Pejabat Negara/Wamen/Eselon I'],
  [/^Pejabat Negara Lainnya\/Pejabat Eselon II$/i, 'Pejabat Negara Lainnya/Eselon II'],
  [/^Pejabat Eselon III\/Golongan IV$/i, 'Eselon III/Gol. IV'],
  [/^Pejabat Eselon IV\/Golongan III\/II\/I$/i, 'Eselon IV/Gol. III, II, I'],
  [/^Dalam Kota lebih dari 8 \(Delapan\) Jam$/i, 'Dalam Kota >8 Jam'],
];
export function shortCol(c) {
  for (const [re, s] of SHORT) if (re.test(c)) return s;
  return c;
}

export const UNIT = {
  OH: 'Orang/Hari', OB: 'Orang/Bulan', OJ: 'Orang/Jam', OP: 'Orang/Paket', OK: 'Orang/Kegiatan', OT: 'Orang/Tahun',
};

// Baris per provinsi untuk suatu tabel
export function rowsOfProv(butirId, tableIdx, pid) {
  const b = S.butir[butirId];
  const t = b && b.tables[tableIdx];
  if (!t) return [];
  return t.rows.filter((r) => r.v && r.p === pid);
}

// Baris data paket rapat dipisah per tingkat (group 29.1.x)
export function rapatTiers() {
  const t = S.butir['L1-29'].tables[0];
  const tiers = [];
  let cur = null;
  for (const r of t.rows) {
    if (r.g && r.c.split('.').length === 3) { cur = { code: r.c, name: r.g, rows: [] }; tiers.push(cur); }
    else if (r.v && cur) cur.rows.push(r);
  }
  return tiers;
}

export function pdfLink(b, page) {
  const p = page || b.pages[0];
  return `${Y.doc}#page=${p}`;
}

// Penyimpanan lokal (aman bila diblokir)
// Yang disimpan di perangkat hanya pilihan pengguna: tahun anggaran, tampilan, sidebar, favorit, terakhir dilihat,
// dan riwayat pencarian. Semua isian alat bantu (draf, kurs, simulasi persentase dibayar, filter) hanya hidup
// selama halaman terbuka: dimuat ulang atau ditutup = kosong lagi. Pindah halaman di dalam aplikasi tetap aman.
const KEEP = new Set(['year', 'theme', 'rail', 'saved', 'recent', 'qhist', 'seenfb', 'seenpgm']);
const MEM = new Map();
const copy = (v) => (v === undefined ? v : JSON.parse(JSON.stringify(v)));
// Bersihkan sisa isian yang tersimpan oleh versi lama
try {
  for (let i = localStorage.length - 1; i >= 0; i--) {
    const k = localStorage.key(i);
    if (k && k.startsWith('sbm27:') && !KEEP.has(k.slice(6))) localStorage.removeItem(k);
  }
} catch { /* abaikan */ }
export const store = {
  get(k, d) {
    if (!KEEP.has(k)) return MEM.has(k) ? copy(MEM.get(k)) : d;
    try { const v = localStorage.getItem('sbm27:' + k); return v ? JSON.parse(v) : d; } catch { return d; }
  },
  set(k, v) {
    if (!KEEP.has(k)) { MEM.set(k, copy(v)); return; }
    try { localStorage.setItem('sbm27:' + k, JSON.stringify(v)); } catch { /* abaikan */ }
  },
};

// Keterangan kecil: ikon (i), muncul saat hover (PC) atau diketuk (HP)
export function tip(html, label = 'Keterangan') {
  if (!html) return '';
  return `<span class="tip"><button type="button" class="tip-btn" aria-label="${label}">${ic('info')}</button><span class="tip-body" role="tooltip">${html}</span></span>`;
}
// PMK Perjalanan Dinas Dalam Negeri: PMK 113/PMK.05/2012 sebagaimana diubah PMK 119 Tahun 2023 (berlaku untuk semua TA).
// Dipakai hanya sebagai rujukan rumus atas angka SBM yang tertulis di pasal/lampirannya.
export const PMKPD = {
  p113: { s: 'PMK 113/2012', n: 'PMK Nomor 113/PMK.05/2012', doc: 'docs/pmk-113-2012.pdf' },
  p119: { s: 'PMK 119/2023', n: 'PMK Nomor 119 Tahun 2023', doc: 'docs/pmk-119-2023.pdf' },
  l164: { s: 'PMK 164/2015', n: 'PMK Nomor 164/PMK.05/2015', doc: 'docs/pmk-164-2015.pdf' },
  l227: { s: 'PMK 227/2016', n: 'PMK Nomor 227/PMK.05/2016', doc: 'docs/pmk-227-2016.pdf' },
  l181: { s: 'PMK 181/2019', n: 'PMK Nomor 181/PMK.05/2019', doc: 'docs/pmk-181-2019.pdf' },
};
// [dokumen, pasal, halaman PDF]
export const REF_PD = {
  transpor: ['p113', 'Pasal 8 ayat (3) huruf a', 8],
  inap30: ['p113', 'Pasal 8 ayat (5)', 8],
  lumpsum: ['p113', 'Pasal 10 ayat (5)', 10],
  prt: ['p113', 'Pasal 17 ayat (4) dan (5)', 14],
  pindahLs: ['p113', 'Pasal 18 ayat (2)', 14],
  uhPindah: ['p113', 'Pasal 20 ayat (3)', 15],
  barang50: ['p113', 'Pasal 23 ayat (2) dan (3)', 16],
  lamp2: ['p113', 'Lampiran II', 26],
  lamp9: ['p113', 'Lampiran IX', 41],
  lamp3: ['p113', 'Lampiran III', 27],
  lamp4: ['p113', 'Lampiran IV', 33],
  lamp5k: ['p113', 'Lampiran V', 34],
  lamp5: ['p113', 'Lampiran V', 35],
  lamp6: ['p113', 'Lampiran VI', 36],
  sah: ['p119', 'Pasal 8 ayat (3b)', 5],
  layanan: ['p119', 'Pasal 8 ayat (3) huruf c dan ayat (3a)', 5],
  // Perjalanan dinas luar negeri: PMK 164/PMK.05/2015 s.t.d.t.d. PMK 181/PMK.05/2019
  lnTujuan: ['l164', 'Pasal 5 ayat (2)', 6],
  lnJam: ['l164', 'Pasal 8 ayat (4)', 9],
  lnPpk: ['l227', 'Pasal 12 ayat (3)', 3],
  lnTrans: ['l227', 'Pasal 13 ayat (3)', 3],
  lnUh40: ['l227', 'Pasal 13 ayat (5)', 4],
  lnUh100: ['l227', 'Pasal 13 ayat (5a)', 4],
  lnRep: ['l227', 'Pasal 13 ayat (7)', 4],
  lnAsur: ['l227', 'Pasal 13 ayat (8) s.d. (11)', 4],
  lnRiil: ['l164', 'Pasal 14', 13],
  lnPihak: ['l164', 'Pasal 15 ayat (2) dan (3)', 13],
  lnRomb: ['l164', 'Pasal 15 ayat (4) dan (5)', 13],
  lnTambah: ['l164', 'Pasal 17 ayat (4) s.d. (7)', 14],
  lnRawat: ['l164', 'Pasal 18', 15],
  lnKel: ['l164', 'Pasal 21 ayat (4)', 17],
  lnPengikut: ['l164', 'Pasal 21 ayat (5) s.d. (7)', 17],
  lnPindah: ['l164', 'Pasal 22', 18],
  lnBayar: ['l227', 'Pasal 25', 6],
  lnAsurKls: ['l164', 'Lampiran VI', 37],
  lnKomp: ['l181', 'Lampiran A', 12],
  lnKet: ['l181', 'Lampiran A, keterangan', 13],
  lnGol: ['l181', 'Lampiran B', 14],
};
export const pdTxt = (k) => { const [d, l] = REF_PD[k]; return `${l} ${PMKPD[d].s}`; };
export const pdRef = (k) => { const [d, l, p] = REF_PD[k]; return `<a class="chip ref pmk" href="${PMKPD[d].doc}#page=${p}" target="_blank" rel="noopener" title="${esc(`${l} ${PMKPD[d].n}`)} (buka PDF)">${esc(`${l} ${PMKPD[d].s}`)}</a>`; };

// Tombol Reset halaman alat: selalu di kepala halaman (di luar langkah), posisi sama untuk semua alat
export const resetBtn = (id) => `<button type="button" class="btn sm danger page-reset" id="${id}" title="Kosongkan semua isian dan kembali ke awal"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/></svg><span>Reset</span></button>`;
// Reset dua kali tekan (dalam 3 detik) supaya tidak terhapus tanpa sengaja
export function resetGuard(toast, msg = 'Tekan Reset sekali lagi untuk mengosongkan semua isian') {
  let armed = 0;
  return (doIt) => { if (Date.now() - armed > 3000) { armed = Date.now(); toast(msg); return; } armed = 0; doIt(); };
}

// Menu lipat untuk teks penjelasan
export function fold(title, body, opt = {}) {
  return `<details class="fold"${opt.id ? ` id="${opt.id}"` : ''}${opt.open ? ' open' : ''}><summary><span>${title}</span>${opt.meta ? `<small>${opt.meta}</small>` : ''}</summary><div class="fold-body">${body}</div></details>`;
}
