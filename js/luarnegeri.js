// Perjadin Luar Negeri: perkiraan biaya perjalanan dinas jabatan ke luar negeri, 1 sampai 3 negara tujuan.
// Dasar: PMK 164/PMK.05/2015 sebagaimana diubah PMK 227/PMK.05/2016 dan PMK 181/PMK.05/2019, angka dari SBM
// (Lamp. I uang harian luar negeri, Lamp. II tiket luar negeri PP dari Jakarta).
// Yang tertulis pasti di PMK dihitung (golongan dan batas kelas Lampiran B, konversi jam Pasal 8 ayat (4),
// uang harian 100% saat menginap Pasal 13 ayat (5a)). Yang disebut "paling tinggi" atau ditetapkan PPK/KPA dibuka
// untuk diisi pengguna dengan isian awal sebesar batasnya, diberi penanda "Kebijakan PPK/satker" dan rujukan pasal.
import { S, Y, esc, fmt, store, tip, pdRef, pdTxt, resetBtn, resetGuard, fold } from './store.js';
import { resolve, computeRoute, rowBy } from './rute.js';
import { ic } from './icons.js';
import { plain, adder, finish, manualLine, resTable, buildPdf, kursTxt, wizHead, wizBar, wizUpdate, wizGo, editBtn, wizCols, lnCapitals, fmtUsd } from './hitung.js';
import { tiketTable, uhTable, cityRow, negRow, negList, negOfCity, cityOfNeg, lnSuggest } from './ln.js';

let WZ = 1;
// set() dipanggil saat isian dimuat dari tautan berbagi atau contoh kasus: semua pertanyaan dianggap sudah dijawab
export const lnjWz = { get: () => WZ, set: (n) => { WZ = n === 2 ? 2 : 1; QALL = true; } };
export const MAX_NEG = 3;
const KEY = 'luarnegeri';

// Lampiran B PMK 181/2019: golongan Pelaksana SPD dan batas tertinggi kelas pesawat
const KLS = [['eks', 'Eksekutif'], ['bis', 'Bisnis'], ['eko', 'Ekonomi']];
const KORD = { eko: 0, bis: 1, eks: 2 };
const KNM = { eks: 'Eksekutif', bis: 'Bisnis', eko: 'Ekonomi' };
export const GOLN = [
  { k: 'a1', g: 'A', s: 'Gol. A (1.a)', max: 'eks', pes: 'First/Eksekutif', who: 'Ketua dan Wakil Ketua Lembaga Tinggi Negara.' },
  { k: 'a2', g: 'A', s: 'Gol. A (1.b)', max: 'bis', pes: 'Business', who: 'Menteri, Gubernur/Wakil Gubernur, Bupati/Wakil Bupati, Walikota/Wakil Walikota, Duta Besar Luar Biasa dan Berkuasa Penuh/Kepala Perwakilan, dan pejabat negara lainnya yang setara termasuk Pimpinan Lembaga Pemerintah Non Kementerian dan Pimpinan Lembaga lain yang dibentuk berdasarkan peraturan perundang-undangan, Anggota Lembaga Tinggi Negara, Pejabat Eselon I, dan pejabat lainnya yang setara.' },
  { k: 'b', g: 'B', s: 'Gol. B', max: 'bis', pes: 'Business', who: 'Duta Besar, Pegawai Negeri Sipil Golongan IV/c ke atas, Pejabat Eselon II, Perwira Tinggi TNI/Polri, utusan khusus Presiden (special envoy), dan pejabat lainnya yang setara.' },
  { k: 'c', g: 'C', s: 'Gol. C', max: 'eko', pes: 'Published/Ekonomi', who: 'Pegawai Negeri Sipil Golongan III/c sampai dengan Golongan IV/b dan Perwira Menengah TNI/Polri.' },
  { k: 'd', g: 'D', s: 'Gol. D', max: 'eko', pes: 'Published/Ekonomi', who: 'Pegawai Negeri Sipil dan anggota TNI/Polri selain yang dimaksud pada Golongan B dan Golongan C.' },
];
const GL = ['A', 'B', 'C', 'D'];
const gOf = (k) => GOLN.find((x) => x.k === k);

// Lampiran A PMK 181/2019: jenis perjalanan dinas jabatan dan jumlah hari uang harian yang dibayarkan
export const JENIS = [
  { k: 'tusi', n: 'Pelaksanaan tugas dan fungsi yang melekat pada jabatan', hari: 'sesuai hari pelaksanaan kegiatan' },
  { k: 'belajar', n: 'Tugas belajar (S1, S2, S3, post doctoral)', hari: 'lama perjalanan', noKeg: true },
  { k: 'obat', n: 'Pengobatan di luar negeri berdasarkan keputusan Menteri/Pimpinan Lembaga', hari: 'paling lama 14 hari', max: 14 },
  { k: 'jenazah', n: 'Menjemput atau mengantar jenazah yang meninggal di luar negeri karena tugas negara', hari: 'paling lama 5 hari', max: 5, maxOrg: 4, jenazah: true },
  { k: 'magang', n: 'Magang di luar negeri', hari: 'sesuai hari pelaksanaan kegiatan' },
  { k: 'detasering', n: 'Pengumandahan (detasering)', hari: 'paling lama 90 hari', max: 90 },
  { k: 'konferensi', n: 'Konferensi/sidang internasional, seminar, lokakarya, studi banding, dan sejenisnya', hari: 'sesuai hari pelaksanaan kegiatan', akom: true },
  { k: 'pameran', n: 'Pameran dan promosi', hari: 'sesuai hari pelaksanaan kegiatan', akom: true },
  { k: 'training', n: 'Training, pendidikan dan pelatihan, kursus singkat, penelitian, atau sejenisnya', hari: 'sesuai hari pelaksanaan kegiatan', akom: true },
];
const jOf = (k) => JENIS.find((x) => x.k === k) || JENIS[0];

// Biaya riil yang diisi pengguna (bukan angka SBM)
export const RIIL = [
  ['visa', 'Biaya aplikasi visa', 'IDR'], ['tax', 'Airport tax dan retribusi', 'IDR'], ['bandara', 'Transportasi ke/dari bandara', 'IDR'],
  ['asuransi', 'Asuransi perjalanan (kesehatan)', 'IDR'], ['rep', 'Uang representasi (ketua delegasi)', 'IDR'],
  ['jenazah', 'Pemetian dan angkutan jenazah', 'USD'], ['inap', 'Penginapan (biaya riil)', 'USD'], ['lain', 'Lainnya', 'IDR'],
];

export const DEF = () => ({
  jenis: 'tusi',
  dest: [{ kota: '', neg: '', h: 1 }],
  jam: [0, 0], inap: [false, false], pct: 40, antar: [],
  org: { a1: 0, a2: 0, b: 0, c: 0, d: 1 },
  kelas: { a1: 'eks', a2: 'bis', b: 'bis', c: 'eko', d: 'eko' },
  romb: false, naik: { a1: 'A', a2: 'A', b: 'B', c: 'C', d: 'D' },
  uhk: 'biasa', pk: 30,
  pas: false, pasP: 80, pasOrg: { a1: 0, a2: 0, b: 0, c: 0, d: 0 },
  loc: false, locP: 80, locN: 1,
  dn: 'jkt', asal: 'jakarta',
  riil: [],
});

const int = (v, a, b, d = a) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.max(a, Math.min(b, n)) : d; };
const num = (s) => { const v = Number(String(s ?? '').replace(/\./g, '').replace(',', '.')); return Number.isFinite(v) && v > 0 ? v : 0; };
const dec = (n) => String(Math.round(n * 100) / 100).replace('.', ',');
const cleanAmt = (s) => String(s ?? '').replace(/[^\d,]/g, '').slice(0, 14);

// Rapikan isian (dari perangkat atau tautan berbagi): semua nilai dipaksa ke pilihan yang sah
export function fixLN(T) {
  const D = DEF();
  if (!JENIS.some((j) => j.k === T.jenis)) T.jenis = 'tusi';
  const negs = new Set(negList());
  const kotaOk = (c) => !!c && !!cityRow(c);
  T.dest = (Array.isArray(T.dest) && T.dest.length ? T.dest : D.dest).slice(0, MAX_NEG).map((d) => ({
    kota: kotaOk(String(d?.kota || '')) ? String(d.kota) : '',
    neg: negs.has(String(d?.neg || '')) ? String(d.neg) : '',
    h: int(d?.h, 1, 365, 1),
  }));
  const n = T.dest.length;
  T.jam = Array.from({ length: n + 1 }, (_, i) => int(Array.isArray(T.jam) ? T.jam[i] : 0, 0, 72, 0));
  T.inap = Array.from({ length: n + 1 }, (_, i) => !!(Array.isArray(T.inap) && T.inap[i]));
  T.antar = Array.from({ length: Math.max(0, n - 1) }, (_, i) => cleanAmt(Array.isArray(T.antar) ? T.antar[i] : ''));
  T.pct = int(T.pct, 0, 40, 40);
  for (const g of GOLN) {
    T.org[g.k] = int(T.org?.[g.k], 0, 999, 0);
    const kl = T.kelas?.[g.k];
    T.kelas[g.k] = KORD[kl] != null && KORD[kl] <= KORD[g.max] ? kl : g.max;
    const nk = T.naik?.[g.k];
    T.naik[g.k] = GL.includes(nk) && GL.indexOf(nk) <= GL.indexOf(g.g) ? nk : g.g;
    T.pasOrg[g.k] = Math.min(int(T.pasOrg?.[g.k], 0, 999, 0), T.org[g.k]);
  }
  T.romb = !!T.romb; T.pas = !!T.pas; T.loc = !!T.loc;
  if (!['biasa', 'akom', 'ktt'].includes(T.uhk) || (T.uhk === 'akom' && !jOf(T.jenis).akom)) T.uhk = 'biasa';
  T.pk = int(T.pk, 0, 30, 30); T.pasP = int(T.pasP, 0, 80, 80); T.locP = int(T.locP, 0, 80, 80); T.locN = int(T.locN, 0, 99, 1);
  if (!['tidak', 'jkt', 'prov'].includes(T.dn)) T.dn = 'jkt';
  if (!lnCapitals().some((c) => c.id === T.asal)) T.asal = 'jakarta';
  T.riil = (Array.isArray(T.riil) ? T.riil : []).slice(0, 12).map((r) => {
    const k = RIIL.find((x) => x[0] === r?.k) ? r.k : 'lain';
    const def = RIIL.find((x) => x[0] === k);
    return { k, u: k === 'lain' ? String(r?.u ?? 'Lainnya').replace(/[<>"'`\\]/g, '').slice(0, 80) || 'Lainnya' : def[1], cur: r?.cur === 'USD' ? 'USD' : r?.cur === 'IDR' ? 'IDR' : def[2], v: cleanAmt(r?.v) };
  });
  return T;
}
function load() {
  const d = store.get(KEY, null);
  // Kunjungan pertama di sesi ini dengan isian tersimpan: tampilkan sebagai ringkasan yang sudah dijawab
  if (!QINIT) { QINIT = true; if (d && typeof d === 'object') QALL = true; }
  const T = DEF();
  if (d && typeof d === 'object') for (const k of Object.keys(T)) if (d[k] != null) T[k] = d[k];
  for (const k of ['org', 'kelas', 'naik', 'pasOrg']) if (!T[k] || typeof T[k] !== 'object' || Array.isArray(T[k])) T[k] = DEF()[k];
  return fixLN(T);
}

// Pasal 8 ayat (4) PMK 164/2015: 1–24 jam = 1 hari, 25–48 jam = 2 hari, 49–72 jam = 3 hari
export const jamHari = (j) => (j <= 0 ? 0 : j <= 24 ? 1 : j <= 48 ? 2 : 3);
const pctS = (f) => `${dec(f * 100)}%`;
const destName = (d) => d.kota || d.neg || '…';
const ruasName = (T, r) => {
  const n = T.dest.length;
  const A = r === 0 ? 'Jakarta' : destName(T.dest[r - 1]);
  const B = r === n ? 'Jakarta' : destName(T.dest[r]);
  return `${A} → ${B}`;
};
export const routeTxt = (T) => ['Jakarta', ...T.dest.map(destName), 'Jakarta'].join(' → ');
const scale = (l, f) => { if (l.unit != null) { l.unit *= f; l.amount = l.unit * l.qty; } return l; };

// Satu "orang" di hitungan: pelaksana per golongan, pasangan, atau pegawai setempat
function peopleOf(T) {
  const ps = GOLN.filter((g) => T.org[g.k] > 0).map((g) => ({ k: g.k, n: g.s, c: T.org[g.k], gol: g, kl: T.kelas[g.k], tarif: T.romb ? T.naik[g.k] : g.g, f: 1, tiket: true }));
  if (T.pas) for (const g of GOLN) {
    const c = Math.min(T.pasOrg[g.k], T.org[g.k]);
    if (c > 0) ps.push({ k: 'ps_' + g.k, n: `Pasangan ${g.s}`, c, gol: g, kl: T.kelas[g.k], tarif: T.romb ? T.naik[g.k] : g.g, f: T.pasP / 100, tiket: true, pas: true });
  }
  if (T.loc && T.locN > 0) ps.push({ k: 'loc', n: 'Pegawai setempat (local staff)', c: T.locN, gol: null, kl: null, tarif: 'D', f: T.locP / 100, tiket: false, loc: true });
  return ps;
}

// Ruas dalam negeri ke/dari Jakarta (kebijakan satker): taksi di kota asal, tiket/transport PP ke Jakarta
function dnLeg(T, add, lines, people, alt, notes) {
  const ps = people.filter((p) => p.tiket);
  const total = ps.reduce((a, p) => a + p.c, 0);
  if (!total || T.dn === 'tidak') return;
  const g = 'Ruas dalam negeri ke/dari Jakarta (kebijakan satker)';
  const only = ps.map((p) => p.k);
  const O = resolve(T.dn === 'prov' ? T.asal : 'jakarta');
  if (!O) return;
  if (O.dki || T.dn === 'jkt') {
    const tT = S.butir['L2-5'].tables[0];
    const row = tT.rows.find((x) => x.p === 'dki');
    add({ g, cat: 'taksi', bid: 'L2-5', ti: 0, code: row?.c, label: 'Taksi · DKI Jakarta (ke/dari bandara)', n: row ? row.n[3] : null, qty: 2 * total, vol: `2 kali × ${total} orang`, perAll: 2, only, missing: !row, byr: 'R' });
    return;
  }
  const J = resolve('jakarta');
  const r = computeRoute(O, J);
  let hasTiket = false;
  for (const sec of r.sec.filter((s) => ['Keberangkatan', 'Perjalanan'].includes(s.h))) {
    for (const it of sec.items) {
      const row = it.code ? rowBy(it.bid, it.code, it.ti) : null;
      const base = { g, cat: it.bid === 'L2-6' ? 'tiket' : it.bid === 'L2-5' ? 'taksi' : 'darat', bid: it.bid, ti: it.ti, code: it.code, label: plain(it.title), byr: 'R' };
      if (!row) { add({ ...base, n: null, qty: 0, vol: 'Tidak tercantum di tabel; mengacu harga riil/pasar', missing: true }); continue; }
      if (it.bid === 'L2-6') {
        if (hasTiket) { alt.push(plain(it.title)); continue; }
        hasTiket = true;
        for (const p of ps) {
          const bis = p.gol?.g === 'A';
          add({ ...base, label: `${plain(it.title)} · ${bis ? 'Bisnis' : 'Ekonomi'} · PP`, sub: p.n, n: row.n[bis ? 3 : 4], qty: p.c, vol: `PP × ${p.c} orang`, per: p.k, pd: 'lamp4' });
        }
      } else if (it.bid === 'L2-5') add({ ...base, n: row.n[3], qty: 2 * total, vol: `2 kali × ${total} orang`, perAll: 2, only });
      else if (it.bid === 'L2-2' || it.bid === 'L2-3') add({ ...base, n: row.n[4], qty: 2 * total, vol: `2 kali × ${total} orang`, perAll: 2, only });
    }
  }
  if (r.sameKab) notes.push('Kota asal sama dengan Jakarta; ruas dalam negeri tidak dihitung.');
}

export function computeLNJ(T, kurs = 0) {
  const n = T.dest.length;
  if (T.dest.some((d) => !d.neg)) return { ready: false };
  const J = jOf(T.jenis);
  const people = peopleOf(T);
  const lines = [];
  const add = adder(lines);
  const alt = [], notes = [], warn = [];
  dnLeg(T, add, lines, people, alt, notes);

  // Tiket luar negeri (Lamp. II, PP dari Jakarta, dibayar riil). Rute berantai: ruas pertama dan terakhir ½ tarif PP,
  // ruas antarnegara diisi pengguna karena SBM tidak memuat tarifnya.
  const tL = tiketTable();
  const kcol = { eks: tL.cols.findIndex((c) => /eksekutif/i.test(c)), bis: tL.cols.findIndex((c) => /bisnis/i.test(c)), eko: tL.cols.findIndex((c) => /ekonomi/i.test(c)) };
  const tps = people.filter((p) => p.tiket);
  const tot = tps.reduce((a, p) => a + p.c, 0);
  const tiketLeg = (d, f, g) => {
    const cr = d.kota ? cityRow(d.kota) : null;
    for (const p of tps) {
      const nm = KNM[p.kl];
      if (!cr) { add({ g, cat: 'tiketln', bid: 'L2-7', ti: 0, code: null, label: `Tiket ke ${d.neg}`, sub: p.n, n: null, qty: 0, vol: 'Kota tujuan tidak tercantum di tabel tiket; isi di biaya riil', missing: true, byr: 'R' }); continue; }
      add({ g, cat: 'tiketln', bid: 'L2-7', ti: 0, code: cr.c, label: `Tiket pesawat Jakarta – ${d.kota}${f === 1 ? ' PP' : ' · sekali jalan'} · ${nm}`, sub: p.n, n: cr.n[kcol[p.kl]], qty: p.c * f, vol: `${f === 1 ? 'PP' : 'sekali jalan (½ tarif PP)'} × ${p.c} orang`, per: p.k, perQty: f, missing: cr.n[kcol[p.kl]] == null, byr: 'R' });
    }
  };
  if (tot) {
    if (n === 1) tiketLeg(T.dest[0], 1, `Tiket luar negeri · ${ruasName(T, 0).replace(' → Jakarta', '')} PP`);
    else {
      tiketLeg(T.dest[0], 0.5, `Tiket ruas 1: ${ruasName(T, 0)}`);
      for (let i = 1; i < n; i++) {
        const g = `Tiket ruas ${i + 1}: ${ruasName(T, i)}`;
        const v = num(T.antar[i - 1]);
        if (!v) { lines.push({ g, cat: 'tiketln', cur: 'USD', n: null, unit: null, amount: null, qty: 0, label: 'Tiket antarnegara', vol: 'Isi perkiraan tarif per orang di langkah 2', missing: true, t: null, ref: null, byr: 'R' }); continue; }
        manualLine(lines, { g, cat: 'tiketln', cur: 'USD', label: 'Tiket antarnegara (perkiraan pengguna)', n: v, unit: v, qty: tot, amount: v * tot, vol: `${tot} orang`, perAll: 1, only: tps.map((p) => p.k), byr: 'R' });
      }
      tiketLeg(T.dest[n - 1], 0.5, `Tiket ruas ${n + 1}: ${ruasName(T, n)}`);
    }
  }

  // Uang harian (Lamp. I, lumpsum): hari kegiatan per negara, dan waktu perjalanan per ruas
  const tU = uhTable();
  const ucol = (g) => tU.cols.findIndex((c) => c.replace(/\s/g, '') === 'Gol.' + g);
  const fK = T.uhk === 'biasa' ? 1 : T.pk / 100;
  const tagK = T.uhk === 'akom' ? ' (akomodasi disediakan)' : T.uhk === 'ktt' ? ' (kegiatan Kepala Negara)' : '';
  let hK = 0;
  if (!J.noKeg) T.dest.forEach((d) => {
    hK += d.h;
    const nr = negRow(d.neg);
    const g = `Selama di ${d.neg}`;
    for (const p of people) {
      const f = fK * p.f;
      const l = { g, cat: 'uhln', bid: 'L1-26', ti: 0, code: nr?.c, label: `Uang harian · ${d.neg}${tagK}`, sub: `${p.n}${p.gol && p.tarif !== p.gol.g ? ` · tarif Gol. ${p.tarif}` : p.loc ? ` · ${pctS(p.f)} tarif terendah (Gol. D)` : p.pas ? ` · ${pctS(p.f)} uang harian pasangan` : ''}`, n: nr ? nr.n[ucol(p.tarif)] : null, qty: d.h * p.c, vol: `${d.h} hari${f !== 1 ? ` × ${pctS(f)}` : ''} × ${p.c} orang`, per: p.k, perQty: d.h, missing: !nr, byr: 'L' };
      add(l); scale(lines[lines.length - 1], f);
    }
  });
  let hJ = 0;
  for (let r = 0; r <= n; r++) {
    const hj = jamHari(T.jam[r]);
    if (!hj) continue;
    hJ += hj;
    const neg = r < n ? T.dest[r].neg : T.dest[n - 1].neg;
    const nr = negRow(neg);
    const fr = T.inap[r] ? 1 : T.pct / 100;
    const g = 'Uang harian waktu perjalanan';
    for (const p of people) {
      const f = fr * p.f;
      add({ g, cat: 'uhln', bid: 'L1-26', ti: 0, code: nr?.c, label: `Ruas ${ruasName(T, r)} · ${T.jam[r]} jam${T.inap[r] ? ' · menginap' : ''}`, sub: `${p.n} · tarif ${neg}${p.gol && p.tarif !== p.gol.g ? `, Gol. ${p.tarif}` : p.loc ? ', Gol. D' : ''}`, n: nr ? nr.n[ucol(p.tarif)] : null, qty: hj * p.c, vol: `${hj} hari × ${pctS(f)} × ${p.c} orang`, per: p.k, perQty: hj, missing: !nr, byr: 'L', pd: T.inap[r] ? 'lnUh100' : 'lnUh40' });
      scale(lines[lines.length - 1], f);
    }
  }

  // Biaya riil isian pengguna
  for (const r of T.riil) {
    const v = num(r.v);
    if (!v) continue;
    manualLine(lines, { g: 'Biaya riil (isian pengguna)', cat: 'riil', cur: r.cur, label: r.u, n: v, unit: v, amount: v, qty: 1, vol: 'Isian pengguna', byr: 'R' });
  }

  const hari = hK + hJ;
  if (J.max && hari > J.max) warn.push(`Jumlah hari uang harian ${hari} hari, melebihi batas ${J.max} hari untuk jenis ini (${pdTxt('lnKomp')}).`);
  const org = people.reduce((a, p) => a + p.c, 0);
  if (J.maxOrg && org > J.maxOrg) warn.push(`Uang harian dan biaya transportasi jenis ini diberikan paling banyak untuk ${J.maxOrg} orang (${pdTxt('lnKomp')}); isian ${org} orang.`);
  if (J.noKeg && !hJ) warn.push('Tugas belajar: uang harian dibayarkan untuk lama perjalanan. Isi jam perjalanan di langkah 2.');
  return finish({ lingkup: 'lnj', alt, notes, warn, hK, hJ, hasTiket: tot > 0 }, lines, people, kurs);
}

/* ---------- Tampilan ---------- */
export const KB = (t = 'Kebijakan PPK/satker') => `<span class="chip kbj" title="Bukan angka pasti dari PMK. PMK memberi batas atau menyerahkan penetapannya kepada PPK/KPA; isian awal sebesar batas tertingginya.">${ic('sliders-horizontal')}${esc(t)}</span>`;
const stp = (id, val, min, max, label) => `<div class="stp sm" data-stp="${id}" data-min="${min}" data-max="${max}"><button type="button" data-d="-1" aria-label="Kurangi ${esc(label)}"${val <= min ? ' disabled' : ''}>−</button><input class="stp-in" type="text" inputmode="numeric" maxlength="3" value="${val}" aria-label="${esc(label)}"><button type="button" data-d="1" aria-label="Tambah ${esc(label)}"${val >= max ? ' disabled' : ''}>+</button></div>`;
const seg = (name, opts, cur) => `<div class="kp-seg" role="radiogroup">${opts.map(([v, t]) => `<button type="button" role="radio" aria-checked="${v === cur}" class="${v === cur ? 'on' : ''}" data-${name}="${v}">${esc(t)}</button>`).join('')}</div>`;
const fieldAC = (id, label, value, ph) => `<div class="pf"><label for="${id}">${esc(label)}</label><div class="pf-box">${ic('globe')}<input id="${id}" type="text" autocomplete="off" spellcheck="false" placeholder="${esc(ph)}" value="${esc(value)}"><button class="pf-clear" data-clear="${id}" aria-label="Hapus">${ic('x')}</button></div><div class="ac" id="${id}-ac" role="listbox"></div></div>`;

// Isi panduan golongan (dipakai di lipatan "Golongan saya apa?" dan di pertanyaan pelaksana)
export function golGuideBody() {
  const rows = GOLN.map((g) => `<div class="ln-gi"><div class="ln-gh"><b>Golongan ${g.g}${g.k === 'a1' ? ' (1.a)' : g.k === 'a2' ? ' (1.b)' : ''}</b><span>Pesawat paling tinggi: <i>${esc(g.pes)}</i></span></div><p>${esc(g.who)}</p></div>`).join('');
  return `
    <p class="small muted">Bunyi Lampiran B PMK 181/2019 apa adanya:</p>
    <div class="ln-gl">${rows}</div>
    <p class="small">Angkutan darat/air untuk semua golongan: <i>Business</i>. Pesawat diberikan dalam batas tertinggi; angkutan darat dan air dalam batas terendah. ${pdRef('lnGol')}</p>
    <ul class="ln-hint small">
      <li>Pejabat Eselon I dan pejabat negara lainnya yang setara: <b>Golongan A (1.b)</b>.</li>
      <li>Pejabat Eselon II dan PNS golongan IV/c ke atas: <b>Golongan B</b>.</li>
      <li>PNS golongan III/c sampai IV/b: <b>Golongan C</b>. PNS lainnya (III/b ke bawah): <b>Golongan D</b>.</li>
      <li>Pejabat Eselon III dan IV tidak disebut tersendiri di tabel, jadi golongannya mengikuti pangkat PNS-nya (mis. IV/a: C; III/b: D).</li>
      <li>Catatan <i>Business</i> untuk penerbangan lebih dari 8 jam bagi Golongan C dan D ada di Lampiran V PMK 164/2015, tetapi tidak dimuat lagi di Lampiran B PMK 181/2019.</li>
    </ul>
    <p class="small">Golongan dan klasifikasi moda transportasi ditetapkan PPK dalam penerbitan SPD. ${pdRef('lnPpk')} Bagi PPPK dan Pihak Lain, penyetaraan ditetapkan KPA; istri/suami disamakan dengan suami/istrinya. ${pdRef('lnPihak')}</p>`;
}
export function golGuide() {
  return fold(`${ic('circle-help')} Golongan saya apa?`, golGuideBody(), { meta: 'Lampiran B PMK 181/2019' });
}

/* ---------- Isi data: pertanyaan bertahap ---------- */
// Nama singkat jenis perjalanan (nama lengkapnya tetap bunyi Lampiran A dan ditampilkan di kartu)
const JSHORT = { tusi: 'Tugas dan fungsi jabatan', belajar: 'Tugas belajar', obat: 'Pengobatan', jenazah: 'Menjemput atau mengantar jenazah', magang: 'Magang', detasering: 'Detasering (pengumandahan)', konferensi: 'Konferensi, sidang, seminar', pameran: 'Pameran dan promosi', training: 'Training, diklat, kursus singkat' };
const JORD = ['tusi', 'konferensi', 'training', 'pameran', 'magang', 'detasering', 'belajar', 'obat', 'jenazah'];
let QOPEN = 'jenis';           // pertanyaan yang sedang terbuka (null = semua tertutup)
const QDONE = new Set();       // pertanyaan yang sudah dijawab
let QINIT = false, QALL = false;
const KBO = new Set();         // baris kebijakan yang sedang dibuka untuk diubah
export const lnjQ = { all: () => { QALL = true; } };
const MAKSUD = (body) => fold(`${ic('circle-help')} Maksudnya apa?`, body);
const dnName = (T) => (T.dn === 'tidak' ? 'Tidak dihitung' : T.dn === 'jkt' ? 'Berangkat dari Jakarta (taksi ke/dari bandara)' : `Dari ${lnCapitals().find((c) => c.id === T.asal)?.n || 'kota lain'}`);

// Baris kebijakan: nilai yang dipakai + tombol Ubah; editornya baru terbuka bila diminta
function kbLine(id, label, v, max, tipTxt, editor, refs) {
  const open = KBO.has(id);
  return `<div class="ln-kb${open ? ' open' : ''}"><div class="ln-kb-r"><span class="ln-kb-l">${label} ${tip(tipTxt)}</span><span class="ln-kb-v"><b>${v}%</b><small>${v === max ? 'batas tertinggi' : `diubah (batas ${max}%)`}</small></span><button type="button" class="btn sm" data-kbo="${id}" aria-expanded="${open}">${open ? 'Selesai' : 'Ubah'}</button></div>
    ${open ? `<div class="ln-kb-e">${editor}<div class="kp-pd">${KB()} ${refs}</div></div>` : ''}</div>`;
}

function questions(T) {
  const J = jOf(T.jenis);
  const n = T.dest.length;
  const caps = lnCapitals();
  const orgs = GOLN.filter((g) => T.org[g.k] > 0);
  const Q = [];

  // 1. Jenis
  Q.push({
    id: 'jenis', t: 'Perjalanan dinasnya untuk apa?', tip: 'Pilih jenis perjalanan dinas sesuai surat tugas. Jenis menentukan berapa hari uang harian dibayarkan.',
    help: `<p>Jenis perjalanan dinas menentukan <b>berapa hari uang harian dibayarkan</b>. Daftarnya mengikuti Lampiran A PMK 181/2019:</p>
      <ul class="ln-hint small">${JORD.map((k) => { const x = jOf(k); return `<li><b>${esc(JSHORT[k])}</b>: uang harian ${esc(x.hari)}${x.maxOrg ? `, paling banyak ${x.maxOrg} orang` : ''}.</li>`; }).join('')}</ul>
      <p class="small">Untuk konferensi, pameran, dan training yang akomodasinya disediakan pengundang atau penyelenggara, uang harian paling tinggi 30%. Ini ditanyakan nanti di pertanyaan <b>Ada kondisi khusus?</b></p>
      <p class="small">${pdRef('lnKomp')} ${pdRef('lnKet')}</p>`,
    body: `<div class="ln-jcs" role="radiogroup" aria-label="Jenis perjalanan dinas">${JORD.map((k) => { const x = jOf(k); const on = k === T.jenis; return `<button type="button" class="ln-jc${on ? ' on' : ''}" role="radio" aria-checked="${on}" data-jen="${k}"><b>${esc(JSHORT[k])}</b><small>${esc(x.n)}</small><span class="ln-jc-h">${ic('calendar')}Uang harian ${esc(x.hari)}</span></button>`; }).join('')}</div>`,
    sum: `${JSHORT[T.jenis]} · uang harian ${J.hari}${J.maxOrg ? `, paling banyak ${J.maxOrg} orang` : ''}`, ok: true,
  });

  // 2. Tujuan
  const dests = T.dest.map((d, i) => `<div class="tj-d" data-i="${i}">
      <div class="tj-dh"><span class="tj-n">${i + 1}</span><b>${n > 1 ? `Negara tujuan ${i + 1}` : 'Negara tujuan'}</b>${n > 1 ? `<button type="button" class="icon-btn sm tj-del" data-del="${i}" aria-label="Hapus tujuan ${i + 1}">${ic('x')}</button>` : ''}</div>
      <div class="route-form">${fieldAC('lnD' + i, 'Kota atau negara', d.kota || d.neg, 'Ketik kota atau negara, mis. Tokyo, Belanda…')}</div>
      <label class="kp-fld"><span>Negara untuk uang harian</span><select class="sel" data-neg="${i}"><option value="">Pilih negara…</option>${negList().map((x) => `<option${x === d.neg ? ' selected' : ''}>${esc(x)}</option>`).join('')}</select></label>
    </div>`).join('');
  const missNeg = T.dest.map((d, i) => (d.neg ? null : n > 1 ? `negara tujuan ${i + 1}` : 'negara tujuan')).filter(Boolean);
  Q.push({
    id: 'tujuan', t: 'Ke negara mana saja?', tip: `Isi 1 sampai ${MAX_NEG} negara, urut sesuai rute perjalanan.`,
    help: `<ul class="ln-hint small">
      <li><b>Kota</b> dipakai untuk tiket pesawat. SBM memuat tarif tiket pergi-pulang dari Jakarta ke kota-kota tertentu.</li>
      <li><b>Negara</b> dipakai untuk tarif uang harian. Negara terisi otomatis dari kota dan bisa diganti.</li>
      <li>Kota tujuan tidak ada di tabel tiket? Pilih negaranya saja; tiketnya diisi sendiri di pertanyaan <b>biaya lain</b>.</li>
      <li>Negara yang tidak tercantum di SBM mengikuti negara tempat Perwakilan RI yang membawahinya berkedudukan (penjelasan SBM uang harian luar negeri).</li>
      <li>Lebih dari satu negara: urutkan sesuai rute. Aplikasi memperkirakan tiket ruas pertama dan terakhir sebesar ½ tarif pergi-pulang SBM. Tiket antarnegara diisi perkiraannya sendiri karena SBM tidak memuatnya.</li>
    </ul>`,
    body: `<div class="tj-list">${dests}</div>
      ${n < MAX_NEG ? `<button type="button" class="btn sm tj-add" id="lnAdd">${ic('plus')} Tambah negara tujuan <small>(maks. ${MAX_NEG})</small></button>` : `<div class="muted small">Paling banyak ${MAX_NEG} negara tujuan.</div>`}
      <div class="tj-route muted small">${ic('route')}<span id="lnRoute">${esc(routeTxt(T))}</span></div>`,
    sum: routeTxt(T), ok: !missNeg.length, miss: missNeg,
  });

  // 3. Hari kegiatan
  if (!J.noKeg) Q.push({
    id: 'hari', t: 'Berapa hari kegiatannya di tiap negara?', tip: 'Hari pelaksanaan kegiatan saja, tanpa hari di perjalanan.',
    help: `<ul class="ln-hint small">
      <li>Isi jumlah hari kegiatan sesuai jadwal acara di negara itu. Contoh: sidang tanggal 3 sampai 5 Juni = <b>3 hari</b>.</li>
      <li>Hari di pesawat dan transit <b>tidak</b> dihitung di sini; itu ditanyakan di pertanyaan berikutnya.</li>
      <li>Untuk jenis <b>${esc(JSHORT[T.jenis])}</b>, uang harian dibayarkan ${esc(J.hari)}. ${pdRef('lnKomp')}</li>
    </ul>`,
    body: T.dest.map((d, i) => `<div class="kp-row"><span class="kp-lbl">${esc(destName(d))}${d.kota && d.neg ? ` <small class="muted">${esc(d.neg)}</small>` : ''}</span>${stp('h:' + i, d.h, 1, 365, `Hari kegiatan di ${destName(d)}`)}</div>`).join(''),
    sum: T.dest.map((d) => `${destName(d)} ${d.h} hari`).join(' · '), ok: true,
  });

  // 4. Waktu perjalanan
  const ruas = T.jam.map((j, r) => {
    const mid = r > 0 && r < n;
    return `<div class="ln-ruas">
      <div class="ln-rh"><b>Ruas ${r + 1}</b><span>${esc(ruasName(T, r))}</span></div>
      <div class="kp-row"><span class="kp-lbl">Lama perjalanan (jam)</span><span class="ln-jam">${stp('jam:' + r, j, 0, 72, `Jam perjalanan ruas ${r + 1}`)}<small class="muted">= ${jamHari(j)} hari</small></span></div>
      <label class="iv-lock"><input type="checkbox" data-inap="${r}"${T.inap[r] ? ' checked' : ''}><span>Perlu menginap saat transit (tidak ditanggung maskapai) atau setibanya di tujuan: uang harian 100%</span></label>
      ${mid ? `<label class="kp-fld"><span>Perkiraan tiket ruas ini per orang ${tip('SBM hanya memuat tiket pergi-pulang dari Jakarta. Tiket antarnegara dibayar sesuai biaya riil; isi perkiraan tarif per orang.')}</span><span class="kp-kurs"><b>US$</b><input type="text" inputmode="decimal" autocomplete="off" data-antar="${r - 1}" placeholder="mis. 350" value="${esc(T.antar[r - 1] || '')}"></span></label>` : ''}
    </div>`;
  }).join('');
  Q.push({
    id: 'jam', t: 'Berapa lama di perjalanan?', tip: 'Jam perjalanan tiap ruas, termasuk transit. Jam diubah otomatis menjadi hari.',
    help: `<p><b>Apa itu jam perjalanan?</b> Waktu yang diperlukan untuk berangkat dan pulang, yaitu (Pasal 8 ayat (2) dan (3) PMK 164/2015):</p>
      <ul class="ln-hint small">
        <li>waktu di moda transportasi (di pesawat);</li>
        <li>waktu transit, kalau memang perlu transit;</li>
        <li>waktu tempuh dari bandara ke tempat tujuan, dan dari tempat tujuan kembali ke tempat bertolak.</li>
      </ul>
      <p class="small">Diisi <b>per ruas</b>. Ruas 1: Jakarta ke negara pertama. Ruas terakhir: kembali ke Jakarta. Kalau ada beberapa negara, ruas di tengah adalah perjalanan antarnegara.</p>
      <p class="small"><b>Jam menjadi hari</b> (Pasal 8 ayat (4)): 1–24 jam = 1 hari, 25–48 jam = 2 hari, 49–72 jam = 3 hari. Contoh: terbang 14 jam + transit 5 jam + ke hotel 1 jam = 20 jam = <b>1 hari</b>. ${pdRef('lnJam')}</p>
      <p class="small"><b>Uang harian hari perjalanan</b> paling tinggi 40% dari tarif (Pasal 13 ayat (5) PMK 227/2016), atau 100% kalau perlu menginap saat transit yang tidak ditanggung maskapai atau setibanya di tujuan (Pasal 13 ayat (5a)). ${pdRef('lnUh40')} ${pdRef('lnUh100')}</p>`,
    body: ruas + kbLine('pct', 'Uang harian hari perjalanan', T.pct, 40,
      'PMK: paling tinggi 40% dari tarif uang harian. Besaran yang dipakai mengikuti kebijakan PPK/satker. Tarif mengikuti negara tujuan ruas; ruas pulang memakai negara tujuan terakhir.',
      `<div class="kp-row"><span class="kp-lbl">Persen uang harian</span><span class="ln-jam">${stp('pct', T.pct, 0, 40, 'Persen uang harian waktu perjalanan')}<small class="muted">% (paling tinggi 40%)</small></span></div>`,
      `${pdRef('lnUh40')} ${pdRef('lnUh100')}`),
    sum: `${T.jam.map((j, r) => `ruas ${r + 1}: ${j} jam = ${jamHari(j)} hari${T.inap[r] ? ' (menginap)' : ''}`).join(' · ')} · uang harian ${T.pct}%`, ok: true,
  });

  // 5. Pelaksana
  const tot = GOLN.reduce((a, g) => a + T.org[g.k], 0);
  Q.push({
    id: 'org', t: 'Siapa saja yang berangkat?', tip: 'Isi jumlah orang per golongan. Golongan menentukan tarif uang harian dan batas kelas pesawat.',
    help: `<p><b>Golongan saya yang mana?</b> Golongan dipakai untuk tarif uang harian dan batas kelas pesawat. Golongan ditetapkan PPK saat menerbitkan SPD.</p>${golGuideBody()}`,
    body: `<div class="kp-ptab nk" role="table" aria-label="Pelaksana per golongan">
        <div class="kp-ph" role="row"><span role="columnheader">Golongan</span><span role="columnheader" class="r">Jumlah orang</span></div>
        ${GOLN.map((g) => `<div class="kp-p" role="row"><span class="kp-pn" role="cell"><b>${esc(g.s)}</b></span><span role="cell" class="r">${stp('org:' + g.k, T.org[g.k], 0, 999, 'Pelaksana ' + g.s)}</span></div>`).join('')}
      </div>`,
    sum: orgs.length ? orgs.map((g) => `${g.s}: ${T.org[g.k]} orang`).join(' · ') : 'Belum ada', ok: tot > 0 || (T.loc && T.locN > 0), miss: ['jumlah pelaksana'],
  });

  // 6. Kelas pesawat (hanya golongan yang berangkat)
  if (orgs.length) Q.push({
    id: 'kelas', t: 'Naik pesawat kelas apa?', tip: 'Terisi kelas tertinggi yang boleh dipakai tiap golongan. Kelas yang lebih rendah tetap boleh.',
    help: `<ul class="ln-hint small">
      <li>Pilihan yang terisi adalah <b>batas tertinggi</b> kelas pesawat untuk golongan itu menurut Lampiran B PMK 181/2019. Kelas yang lebih rendah tetap boleh.</li>
      <li>Gol. A (1.a): <i>First/Eksekutif</i>. Gol. A (1.b) dan B: <i>Business</i>. Gol. C dan D: <i>Published/Ekonomi</i>.</li>
      <li>Klasifikasi moda transportasi ditetapkan PPK dalam penerbitan SPD. ${pdRef('lnPpk')}</li>
    </ul><p class="small">${pdRef('lnGol')}</p>`,
    body: orgs.map((g) => `<div class="kp-row"><span class="kp-lbl">${esc(g.s)} <small class="muted">${T.org[g.k]} orang</small></span><select class="sel kp-kelas" data-kelas="${g.k}" aria-label="Kelas pesawat ${esc(g.s)}">${KLS.filter(([k]) => KORD[k] <= KORD[g.max]).map(([k, t]) => `<option value="${k}"${T.kelas[g.k] === k ? ' selected' : ''}>${t}${k === g.max ? ' (batas tertinggi)' : ''}</option>`).join('')}</select></div>`).join('')
      + `<div class="kp-pd">${KB()} ${pdRef('lnGol')}</div>`,
    sum: orgs.map((g) => `${g.s}: ${KNM[T.kelas[g.k]]}`).join(' · '), ok: true,
  });

  // 7. Kondisi khusus
  const naikSel = (g) => `<select class="sel kp-kelas" data-naik="${g.k}" aria-label="Tarif uang harian ${esc(g.s)}">${GL.slice(0, GL.indexOf(g.g) + 1).map((x) => `<option value="${x}"${T.naik[g.k] === x ? ' selected' : ''}>Tarif Gol. ${x}</option>`).join('')}</select>`;
  const uhkOpts = [['biasa', 'Penuh'], ...(J.akom ? [['akom', 'Akomodasi disediakan']] : []), ['ktt', 'Kegiatan Kepala Negara']];
  const khusus = [];
  if (T.romb) { const up = orgs.filter((g) => T.naik[g.k] !== g.g).map((g) => `${g.s} pakai tarif Gol. ${T.naik[g.k]}`); khusus.push(`rombongan${up.length ? ` (${up.join(', ')})` : ''}`); }
  if (T.pas) khusus.push(`suami/istri ikut (${T.pasP}%)`);
  if (T.loc) khusus.push(`${T.locN} pegawai setempat (${T.locP}%)`);
  if (T.uhk !== 'biasa') khusus.push(`${T.uhk === 'akom' ? 'akomodasi disediakan' : 'kegiatan Kepala Negara'} (${T.pk}%)`);
  Q.push({
    id: 'khusus', t: 'Ada kondisi khusus?', tip: 'Lewati kalau tidak ada. Centang yang sesuai; rinciannya muncul setelah dicentang.', opt: true,
    help: `<ul class="ln-hint small">
      <li><b>Rombongan</b>: perjalanan beramai-ramai yang tidak terpisahkan. Golongan uang harian dapat disamakan supaya semua bisa menginap di satu tempat; kalau tidak memungkinkan, golongan yang lebih rendah dapat dinaikkan 1 tingkat atau lebih (Pasal 15 ayat (4) dan (5)). ${pdRef('lnRomb')}</li>
      <li><b>Suami/istri ikut</b> (bila diizinkan): uang harian paling tinggi 80% dari uang harian suami/istrinya; golongan dan kelas pesawat disamakan. ${pdRef('lnKet')} ${pdRef('lnPihak')}</li>
      <li><b>Pegawai setempat (local staff)</b>: uang harian paling tinggi 80% dari tarif terendah (Gol. D). Tiketnya tidak dari Jakarta. ${pdRef('lnKet')}</li>
      <li><b>Akomodasi disediakan</b> pengundang/penyelenggara (konferensi, pameran, training): uang harian selama kegiatan paling tinggi 30%. ${pdRef('lnKet')}</li>
      <li><b>Kegiatan yang dihadiri Kepala Negara/Kepala Pemerintahan</b>, bila uang harian tidak mencukupi untuk penginapan: uang harian paling tinggi 30%, penginapan dibayar riil (ketentuan SBM uang harian luar negeri).</li>
    </ul>`,
    body: `<div class="kp-opt">
        <label class="iv-lock"><input type="checkbox" id="lnRomb"${T.romb ? ' checked' : ''}><span>Perjalanan rombongan: golongan uang harian dinaikkan supaya menginap di satu tempat</span></label>
        ${T.romb ? `<div class="ln-sub">${orgs.map((g) => `<div class="kp-row"><span class="kp-lbl">${esc(g.s)}</span>${naikSel(g)}</div>`).join('') || '<div class="muted small">Isi dulu siapa yang berangkat.</div>'}<div class="kp-pd">${KB()} ${pdRef('lnRomb')}</div></div>` : ''}
      </div>
      <div class="kp-opt">
        <label class="iv-lock"><input type="checkbox" id="lnPas"${T.pas ? ' checked' : ''}><span>Suami/istri ikut serta (diizinkan)</span></label>
        ${T.pas ? `<div class="ln-sub">${orgs.map((g) => `<div class="kp-row"><span class="kp-lbl">Pasangan ${esc(g.s)}</span>${stp('pas:' + g.k, Math.min(T.pasOrg[g.k], T.org[g.k]), 0, T.org[g.k], 'Pasangan ' + g.s)}</div>`).join('') || '<div class="muted small">Isi dulu siapa yang berangkat.</div>'}
          ${kbLine('pasP', 'Uang harian pasangan', T.pasP, 80, 'Paling tinggi 80% dari uang harian suami/istrinya.', `<div class="kp-row"><span class="kp-lbl">Persen</span><span class="ln-jam">${stp('pasP', T.pasP, 0, 80, 'Persen uang harian pasangan')}<small class="muted">% (paling tinggi 80%)</small></span></div>`, `${pdRef('lnKet')} ${pdRef('lnPihak')}`)}</div>` : ''}
      </div>
      <div class="kp-opt">
        <label class="iv-lock"><input type="checkbox" id="lnLoc"${T.loc ? ' checked' : ''}><span>Pegawai setempat (local staff) ikut</span></label>
        ${T.loc ? `<div class="ln-sub"><div class="kp-row"><span class="kp-lbl">Jumlah orang</span>${stp('locN', T.locN, 0, 99, 'Jumlah pegawai setempat')}</div>
          ${kbLine('locP', 'Uang harian pegawai setempat', T.locP, 80, 'Paling tinggi 80% dari tarif uang harian terendah (Gol. D).', `<div class="kp-row"><span class="kp-lbl">Persen dari tarif terendah</span><span class="ln-jam">${stp('locP', T.locP, 0, 80, 'Persen uang harian pegawai setempat')}<small class="muted">% (paling tinggi 80%)</small></span></div>`, pdRef('lnKet'))}</div>` : ''}
      </div>
      <div class="kp-opt">
        <div class="kp-row"><span class="kp-lbl">Uang harian selama kegiatan</span>${seg('uhk', uhkOpts, T.uhk)}</div>
        ${T.uhk === 'biasa' ? '' : kbLine('pk', T.uhk === 'akom' ? 'Uang harian kegiatan (akomodasi disediakan)' : 'Uang harian kegiatan Kepala Negara', T.pk, 30,
          T.uhk === 'akom' ? 'Konferensi, pameran, atau training yang akomodasinya disediakan pengundang/penyelenggara: paling tinggi 30% dari tarif uang harian (Lampiran A PMK 181/2019, keterangan angka 4).' : 'Bila uang harian tidak mencukupi untuk penginapan pada kegiatan yang dihadiri sejumlah Kepala Negara/Kepala Pemerintahan: uang harian paling tinggi 30%, penginapan dibayar sesuai biaya riil. Isi penginapan riil di pertanyaan biaya lain.',
          `<div class="kp-row"><span class="kp-lbl">Persen uang harian</span><span class="ln-jam">${stp('pk', T.pk, 0, 30, 'Persen uang harian kegiatan')}<small class="muted">% (paling tinggi 30%)</small></span></div>`,
          T.uhk === 'akom' ? pdRef('lnKet') : '<a class="chip ref" href="#/b/L1-26">Ketentuan uang harian luar negeri (SBM)</a>')}
      </div>`,
    sum: khusus.length ? khusus.join(' · ') : 'Tidak ada', ok: true,
  });

  // 8. Berangkat dari mana (ruas dalam negeri)
  Q.push({
    id: 'asal', t: 'Berangkat dari kota mana?', tip: 'Untuk perkiraan biaya ruas dalam negeri sebelum terbang ke luar negeri.',
    help: `<ul class="ln-hint small">
      <li>Tiket luar negeri di SBM dihitung pergi-pulang dari <b>Jakarta</b>.</li>
      <li>Kalau berangkat dari daerah, perjalanan ke Jakarta (dan kembali) diperkirakan dengan SBM perjalanan dinas dalam negeri: tiket atau transport darat, plus taksi. Kelas pesawatnya mengikuti Lampiran IV PMK 113/2012.</li>
      <li>Kalau berangkat dari Jakarta, yang dihitung taksi ke/dari bandara.</li>
      <li>PMK perjalanan dinas luar negeri mengatur perjalanan dari tempat bertolak di dalam negeri; cara menghitung ruas dalam negeri ini mengikuti kebijakan satker.</li>
    </ul><p class="small">${pdRef('lnTrans')}</p>`,
    body: `<div class="kp-opt">${seg('dn', [['jkt', 'Jakarta'], ['prov', 'Kota lain'], ['tidak', 'Tidak dihitung']], T.dn)}
        ${T.dn === 'prov' ? `<label class="kp-fld"><span>Kota asal (ibu kota provinsi)</span><select class="sel" id="lnAsal">${caps.map((c) => `<option value="${esc(c.id)}"${c.id === T.asal ? ' selected' : ''}>${esc(c.n)} · ${esc(c.prov)}</option>`).join('')}</select></label>` : ''}
        <div class="kp-pd">${KB()} ${pdRef('lnTrans')}${T.dn === 'prov' ? ' ' + pdRef('lamp4') : ''}</div></div>`,
    sum: dnName(T), ok: true,
  });

  // 9. Biaya riil lain
  const riilRows = T.riil.map((r, i) => `<div class="ln-riil-r">
      ${r.k === 'lain' ? `<input class="inp" type="text" data-ru="${i}" maxlength="80" value="${esc(r.u)}" aria-label="Uraian biaya">` : `<span class="ln-ru">${esc(r.u)}</span>`}
      <select class="sel" data-rc="${i}" aria-label="Mata uang"><option value="IDR"${r.cur === 'IDR' ? ' selected' : ''}>Rp</option><option value="USD"${r.cur === 'USD' ? ' selected' : ''}>US$</option></select>
      <input class="inp n" type="text" inputmode="decimal" data-rv="${i}" value="${esc(r.v)}" placeholder="Jumlah" aria-label="Jumlah ${esc(r.u)}">
      <button type="button" class="icon-btn sm" data-delriil="${i}" aria-label="Hapus ${esc(r.u)}">${ic('x')}</button></div>`).join('');
  const pills = RIIL.filter(([k]) => (k !== 'jenazah' || J.jenazah) && (k === 'lain' || !T.riil.some((r) => r.k === k))).map(([k, u]) => `<button type="button" class="uj-xp" data-addriil="${k}"><span>${esc(u)}</span>${ic('plus')}</button>`).join('');
  const filled = T.riil.filter((r) => num(r.v));
  Q.push({
    id: 'riil', t: 'Ada biaya lain yang dibayar sesuai bukti?', tip: 'Lewati kalau belum tahu. Komponen ini dibayar sesuai kuitansi, bukan tarif SBM.', opt: true,
    help: `<ul class="ln-hint small">
      <li>Komponen ini dibayar <b>sesuai bukti (biaya riil)</b>; SBM tidak menetapkan angkanya (Pasal 13 PMK 227/2016).</li>
      <li>Contohnya: biaya aplikasi visa, airport tax dan retribusi, biaya yang dipersyaratkan negara tujuan, transportasi ke/dari bandara.</li>
      <li><b>Asuransi perjalanan (kesehatan)</b>: dibayar bila pelaksana belum punya asuransi kesehatan yang berlaku di luar negeri dan dibiayai APBN. Kelasnya Premium/Executive untuk Gol. A dan B, Standard/Deluxe untuk Gol. C dan D. ${pdRef('lnAsur')} ${pdRef('lnAsurKls')}</li>
      <li><b>Uang representasi</b> untuk pejabat yang ditugaskan sebagai ketua Misi/Delegasi RI. ${pdRef('lnRep')}</li>
      <li>Tiket SBM sudah termasuk asuransi selama di pesawat, tetapi tidak termasuk airport tax.</li>
    </ul>`,
    body: `<div class="ln-riil">${riilRows}</div>
      ${T.riil.length < 12 ? `<div class="uj-xpills ln-pills" role="group" aria-label="Tambah biaya riil">${pills}</div>` : ''}
      <div class="kp-pd">${pdRef('lnTrans')} ${pdRef('lnAsur')} ${pdRef('lnRep')}</div>`,
    sum: filled.length ? filled.map((r) => r.u).join(' · ') : 'Tidak ada', ok: true,
  });
  return Q;
}

// Jawaban ringkas tiap pertanyaan (dipakai halaman contoh kasus)
export const lnAnswers = (T) => questions(T).map((q) => ({ t: q.t, sum: q.sum }));

function formHtml(T) {
  const Q = questions(T);
  const ids = Q.map((q) => q.id);
  if (QALL) { ids.forEach((id) => QDONE.add(id)); QOPEN = null; QALL = false; }
  if (QOPEN && !ids.includes(QOPEN)) QOPEN = ids.find((id) => !QDONE.has(id)) || null;
  let reach = true;
  const cards = Q.map((q, i) => {
    const done = QDONE.has(q.id), open = QOPEN === q.id;
    const canOpen = reach || done;
    if (!done) reach = false;
    const st = open ? 'open' : done ? 'done' : canOpen ? 'next' : 'lock';
    const head = `<div class="lq-h"><span class="lq-n">${done && !open ? ic('check') : i + 1}</span>
      <div class="lq-t"><h3>${esc(q.t)}${q.opt ? ' <small class="muted">opsional</small>' : ''} ${tip(q.tip)}</h3>${done && !open ? `<p class="lq-sum">${esc(q.sum)}</p>` : ''}</div>
      ${!open && canOpen ? `<button type="button" class="btn sm" data-qopen="${q.id}">${done ? `${ic('pencil-line')} Ubah` : 'Isi'}</button>` : ''}</div>`;
    const last = i === Q.length - 1;
    const body = open ? `<div class="lq-b">${MAKSUD(q.help)}${q.body}
      <div class="lq-f">${q.ok ? '' : `<span class="lq-miss">${ic('info')}Isi dulu ${esc((q.miss || []).join(', '))}.</span>`}<button type="button" class="btn primary" data-qnext="${q.id}"${q.ok ? '' : ' disabled'}>${last ? 'Selesai' : q.opt && q.sum === 'Tidak ada' ? 'Lewati' : 'Lanjut'} ${ic('chevron-right')}</button></div></div>` : '';
    return `<section class="lq ${st}" data-q="${q.id}">${head}${body}</section>`;
  }).join('');
  return `<div class="card card-pad kp-form ln-qs">${cards}</div>`;
}

function resultHtml(T, res, effNotice) {
  if (!res.ready) return '<div class="empty small">Pilih negara untuk semua tujuan untuk menghitung perkiraan biaya.</div>';
  if (!res.total) return '<div class="empty small">Tambahkan minimal satu pelaksana di langkah 3.</div>';
  const { table, per } = resTable(res);
  const notes = [...res.notes];
  if (res.alt.length) notes.push(`Rute tiket dalam negeri lain yang juga tercantum: ${res.alt.map(esc).join('; ')}.`);
  if (res.missing.length) notes.push('Komponen yang tidak tercantum atau belum diisi tidak ikut dijumlahkan.');
  const warn = res.warn.length ? `<div class="callout warn">${ic('alert')}<div>${res.warn.map(esc).join('<br>')}</div></div>` : '';
  return `${effNotice()}${warn}
  <div class="card kp-res">
    <div class="kp-res-h"><div><div class="kp-title">Perkiraan biaya perjalanan dinas luar negeri</div><div class="muted small">${esc(summary(T, res))}</div></div>
      <div class="kp-actions">${editBtn()}<button type="button" class="btn primary" id="lnPdf">${ic('download')} Unduh PDF</button></div></div>
    ${table}${per}
    <div class="kp-foot muted small">Satuan biaya mengikuti SBM TA ${Y.y} (${esc(Y.src)})${res.effOn ? ', dengan persentase dibayar yang sedang aktif' : ''}. Angka luar negeri dalam dolar AS. Uang harian dibayar lumpsum dan sudah mencakup penginapan, makan, uang saku, dan transportasi lokal; komponen lain dibayar sesuai biaya riil (${esc(pdTxt('lnRiil'))}). ${res.hasUsd && !res.kurs ? 'Isi kurs untuk melihat total dalam Rupiah. ' : ''}${T.dest.length > 1 ? 'Tiket rute berantai: ruas pertama dan terakhir ½ dari tarif PP SBM, ruas antarnegara dari isian pengguna. ' : ''}${notes.map(esc).join(' ')}</div>
  </div>
  ${fold('Dasar hitungan', `<ul class="ln-hint small">
    <li>Golongan dan batas kelas pesawat: ${pdRef('lnGol')}</li>
    <li>Jenis perjalanan dan jumlah hari uang harian: ${pdRef('lnKomp')}</li>
    <li>Konversi jam perjalanan menjadi hari: ${pdRef('lnJam')}</li>
    <li>Uang harian waktu perjalanan paling tinggi 40%, atau 100% bila perlu menginap: ${pdRef('lnUh40')} ${pdRef('lnUh100')}</li>
    <li>Komponen dibayar riil, uang harian lumpsum sesuai SBM: ${pdRef('lnRiil')}</li>
  </ul>`)}`;
}
function summary(T, res) {
  const J = jOf(T.jenis);
  return `${routeTxt(T)} · ${J.noKeg ? '' : `${res.hK} hari kegiatan · `}${res.hJ} hari perjalanan · ${res.total} orang`;
}

// Fitur beta: pemberitahuan setiap kali halaman dibuka; masukan lewat halaman Beri Masukan
export const lnLoad = (T) => fixLN({ ...DEF(), ...JSON.parse(JSON.stringify(T)) });
export const LN_FB = '#/lainnya/masukan?jenis=koreksi&hal=' + encodeURIComponent('Perjadin Luar Negeri');
function betaNotice() {
  if (document.querySelector('.bdlg')) return;
  const prev = document.activeElement;
  const w = document.createElement('div');
  w.className = 'bdlg';
  w.innerHTML = `<div class="bdlg-back"></div><div class="bdlg-box" role="dialog" aria-modal="true" aria-labelledby="bdlgT" aria-describedby="bdlgD">
    <div class="bdlg-h"><span class="beta-tag">Beta</span><h2 id="bdlgT">Fitur Beta</h2></div>
    <div id="bdlgD"><p>Fitur Perjadin Luar Negeri masih dalam tahap uji coba dan belum diuji terhadap proses bisnis yang sebenarnya. Hasil perhitungan merupakan alat bantu dan perlu dicocokkan dengan PMK serta SBM yang berlaku.</p>
    <p>Apabila menemukan kesalahan, mohon sampaikan melalui menu <b>Beri Masukan</b>.</p></div>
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
    else if (e.key === 'Tab') { e.preventDefault(); ok.focus(); }
  };
  ok.onclick = close;
  document.addEventListener('keydown', key, true);
  window.addEventListener('hashchange', close);
  requestAnimationFrame(() => { w.classList.add('show'); ok.focus(); });
}

export function viewLuarNegeri(ui) {
  const T = load();
  let kurs = Number(store.get('kurs', 0)) || 0;
  const save = () => store.set(KEY, T);
  const html = `<div class="page-head"><h1 class="title">Perjadin Luar Negeri <a class="beta-tag" href="${LN_FB}" title="Fitur beta: sampaikan masukan bila ada kesalahan">Beta</a></h1><p class="subtitle">Perkiraan biaya perjalanan dinas jabatan ke luar negeri, 1 sampai ${MAX_NEG} negara tujuan, sesuai PMK 164/PMK.05/2015 sebagaimana diubah PMK 227/PMK.05/2016 dan PMK 181/PMK.05/2019, dengan angka SBM TA ${Y.y}. Isian bertanda Kebijakan PPK/satker bisa diubah; isian awalnya batas tertinggi.</p>${resetBtn('lnReset')}<a class="btn sm page-fb" href="${LN_FB}">${ic('megaphone')}<span><span class="pf-lg">Sampaikan </span>Masukan</span></a></div>
  <a class="ln-cxlink" href="#/luarnegeri/contoh">${ic('book-open')}<span>Baru pertama kali? <b>Lihat 8 contoh kasus</b> dan cara mengisinya</span>${ic('chevron-right')}</a>
  <div class="kp ln wz" id="lnRoot" data-wz="${WZ}"></div>`;
  const after = () => {
    const { $, $$, toast, effNotice, attachAC } = ui;
    const root = $('#lnRoot');
    const missingOf = () => {
      const m = [];
      T.dest.forEach((d, i) => { if (!d.neg) m.push(T.dest.length > 1 ? `negara tujuan ${i + 1}` : 'negara tujuan'); });
      if (!GOLN.some((g) => T.org[g.k] > 0) && !(T.loc && T.locN > 0)) m.push('jumlah pelaksana');
      return m;
    };
    const draw = () => {
      const res = computeLNJ(T, kurs);
      const miss = missingOf();
      wizUpdate(root, miss);
      $('.wz-s1', root).textContent = miss.length ? 'Belum lengkap' : `${T.dest.length} negara · ${res.total} orang`;
      if (miss.length && WZ === 2) { WZ = 1; wizGo(root, 1); }
      const rt = $('#lnRoute'); if (rt) rt.textContent = routeTxt(T);
      // tombol Lanjut pertanyaan yang terbuka ikut isian terbaru (saat angka sedang diketik)
      const oq = QOPEN && questions(T).find((q) => q.id === QOPEN), nb = QOPEN && $(`[data-qnext="${QOPEN}"]`, root);
      if (oq && nb) nb.disabled = !oq.ok;
      T.jam.forEach((j, r) => { const el = $(`[data-stp="jam:${r}"]`, root); if (el) el.nextElementSibling.textContent = `= ${jamHari(j)} hari`; });
      $('#lnHost').innerHTML = resultHtml(T, res, effNotice);
      const pdf = $('#lnPdf');
      if (pdf) pdf.onclick = async () => {
        pdf.disabled = true; const old = pdf.innerHTML; pdf.innerHTML = `${ic('clock')} Menyiapkan PDF…`;
        try {
          const J = jOf(T.jenis);
          res.custom = {
            title: 'Perkiraan Biaya Perjalanan Dinas Luar Negeri',
            info: [
              ['Jenis', J.n], ['Rute', routeTxt(T)],
              ...T.dest.map((d, i) => [`Tujuan ${i + 1}`, `${d.kota ? `${d.kota}, ` : ''}${d.neg}${J.noKeg ? '' : `, ${d.h} hari kegiatan`}`]),
              ['Waktu perjalanan', T.jam.map((j, r) => `ruas ${r + 1} ${j} jam = ${jamHari(j)} hari${T.inap[r] ? ' (menginap, 100%)' : ''}`).join('; ') + `; uang harian ${T.pct}%`],
              ['Pelaksana', res.people.map((p) => `${p.n}${p.kl ? `, ${KNM[p.kl]}` : ''} (${p.c})`).join('; ')],
              ...(res.kurs ? [['Kurs', `Rp${kursTxt(res.kurs)} per US$`]] : []),
            ],
            notes: [
              `Golongan Pelaksana SPD dan batas tertinggi kelas pesawat: ${pdTxt('lnGol')}. Golongan ditetapkan PPK (${pdTxt('lnPpk')}).`,
              `Uang harian (SBM, lumpsum) mencakup penginapan, uang makan, uang saku, dan transportasi lokal. Jumlah hari menurut jenis perjalanan: ${pdTxt('lnKomp')}.`,
              `Waktu perjalanan: jam diubah menjadi hari (${pdTxt('lnJam')}); uang harian ${T.pct}% (paling tinggi 40%, ${pdTxt('lnUh40')}), 100% bila perlu menginap saat transit atau setibanya (${pdTxt('lnUh100')}).`,
              'Tiket luar negeri SBM: pergi-pulang dari Jakarta, termasuk asuransi selama di pesawat, tidak termasuk airport tax; dibayar sesuai biaya riil.',
              ...(T.dest.length > 1 ? ['Rute berantai: tiket ruas pertama dan terakhir 1/2 dari tarif PP SBM; ruas antarnegara dari perkiraan pengguna.'] : []),
              ...(T.uhk !== 'biasa' ? [`Uang harian selama kegiatan ${T.pk}% (${T.uhk === 'akom' ? 'akomodasi disediakan pengundang, ' + pdTxt('lnKet') : 'kegiatan yang dihadiri Kepala Negara, ketentuan SBM'}).`] : []),
              ...(T.pas ? [`Suami/istri yang ikut: uang harian ${T.pasP}% dari uang harian suami/istrinya; golongan dan kelas disamakan (${pdTxt('lnKet')}, ${pdTxt('lnPihak')}).`] : []),
              ...(T.loc ? [`Pegawai setempat: uang harian ${T.locP}% dari tarif terendah (${pdTxt('lnKet')}).`] : []),
              ...(T.romb ? [`Golongan uang harian rombongan dinaikkan (${pdTxt('lnRomb')}).`] : []),
              ...(T.dn !== 'tidak' ? ['Ruas dalam negeri ke/dari Jakarta diperkirakan dengan SBM dalam negeri; penerapannya mengikuti kebijakan satker.'] : []),
              ...(res.lines.some((l) => l.cat === 'riil') ? ['Biaya riil lain diisi pengguna; bukan angka SBM.'] : []),
              ...res.warn,
              ...(res.kurs ? [`Total Rupiah memakai kurs Rp${kursTxt(res.kurs)} per US$ yang diisi pengguna.`] : []),
            ],
            perIntro: 'Uang harian luar negeri ditetapkan per golongan (A sampai D), sehingga setiap orang dalam golongan yang sama menerima rincian yang sama.',
            perSub: 'Komponen yang diterima satu orang di tiap golongan, untuk pengujian',
            file: `Perkiraan-Perjadin-LN-${T.dest.map((d) => d.kota || d.neg).join('-').replace(/[^\w]+/g, '-')}-TA${Y.y}.pdf`.replace(/-+/g, '-'),
          };
          const out = await buildPdf(res);
          const a = document.createElement('a'); a.href = URL.createObjectURL(out.blob); a.download = out.name;
          document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
          toast('PDF diunduh');
        } catch (err) { console.error(err); toast('PDF gagal dibuat'); } finally { pdf.disabled = false; pdf.innerHTML = old; }
      };
    };
    const render = (focusId) => {
      fixLN(T);
      root.innerHTML = wizHead(WZ, 'Jenis, tujuan, pelaksana', 'Rincian dan PDF') + formHtml(T) + wizBar()
        + `<div class="card card-pad ln-kursbox"><label class="kp-fld"><span>Kurs (Rp per US$) <small class="muted">opsional</small> ${tip('Angka SBM luar negeri dalam dolar AS. Isi kurs yang dipakai satker untuk melihat perkiraan total dalam Rupiah.')}</span><span class="kp-kurs"><b>Rp</b><input id="lnKurs" type="text" inputmode="decimal" autocomplete="off" placeholder="Kosongkan bila cukup US$" value="${kursTxt(kurs)}"></span></label></div>`
        + '<div id="lnHost"></div>';
      T.dest.forEach((d, i) => $('#lnD' + i, root) && attachAC('lnD' + i, (it) => {
        if (it.kind === 'kota') { T.dest[i].kota = it.n; T.dest[i].neg = negOfCity(it.n) || T.dest[i].neg; }
        else { T.dest[i].neg = it.n; T.dest[i].kota = cityOfNeg(it.n) || ''; }
        save(); render();
      }, lnSuggest));
      $$('[data-clear]', root).forEach((b) => b.onclick = () => { const inp = $('#' + b.dataset.clear); inp.value = ''; inp.focus(); inp.dispatchEvent(new Event('input')); });
      const kz = $('#lnKurs', root);
      kz.addEventListener('input', () => { const v = Number(kz.value.replace(/[^\d,]/g, '').replace(',', '.')); kurs = v > 0 ? v : 0; store.set('kurs', kurs); draw(); });
      kz.addEventListener('blur', () => { kz.value = kursTxt(kurs); });
      draw();
      if (focusId) setTimeout(() => $('#' + focusId)?.focus(), 30);
    };
    const get = (id) => {
      const [k, i] = id.split(':');
      if (k === 'h') return T.dest[i].h;
      if (k === 'jam') return T.jam[i];
      if (k === 'org') return T.org[i];
      if (k === 'pas') return T.pasOrg[i];
      return T[k];
    };
    const relayout = new Set(['org', 'pas', 'locN']);
    const apply = (el, v, keepText = false) => {
      const id = el.dataset.stp, min = Number(el.dataset.min), max = Number(el.dataset.max);
      v = Math.max(min, Math.min(max, Number.isFinite(v) ? Math.round(v) : min));
      const [k, i] = id.split(':');
      if (!keepText) el.querySelector('input').value = v;
      el.querySelector('[data-d="-1"]').disabled = v <= min;
      el.querySelector('[data-d="1"]').disabled = v >= max;
      if (k === 'h') T.dest[i].h = v;
      else if (k === 'jam') T.jam[i] = v;
      else if (k === 'org') { T.org[i] = v; if (T.pasOrg[i] > v) T.pasOrg[i] = v; }
      else if (k === 'pas') T.pasOrg[i] = v;
      else T[k] = v;
      save();
      if (relayout.has(k) && !keepText) { render(); return; }
      draw();
    };
    root.addEventListener('click', (e) => {
      const qo = e.target.closest('[data-qopen]');
      if (qo) { QOPEN = qo.dataset.qopen; render(); scrollQ(QOPEN); return; }
      const qn = e.target.closest('[data-qnext]');
      if (qn) {
        if (qn.disabled) return;
        QDONE.add(qn.dataset.qnext);
        const ids = questions(T).map((q) => q.id);
        QOPEN = ids.find((id) => !QDONE.has(id)) || null;
        render();
        if (QOPEN) scrollQ(QOPEN); else $('.wz-bar', root)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
      const kb = e.target.closest('[data-kbo]');
      if (kb) { const id = kb.dataset.kbo; if (KBO.has(id)) KBO.delete(id); else KBO.add(id); render(); return; }
      const jn = e.target.closest('[data-jen]');
      if (jn) { T.jenis = jn.dataset.jen; save(); render(); return; }
      const w = e.target.closest('button[data-wz]');
      if (w) { if (!w.disabled) { WZ = Number(w.dataset.wz); wizGo(root, WZ); } return; }
      const b = e.target.closest('.stp button');
      if (b) { const el = b.closest('.stp'); apply(el, get(el.dataset.stp) + Number(b.dataset.d)); return; }
      const del = e.target.closest('[data-del]');
      if (del) { const i = Number(del.dataset.del); T.dest.splice(i, 1); T.jam.splice(i + 1, 1); T.inap.splice(i + 1, 1); T.antar.splice(Math.max(0, i - 1), 1); save(); render(); return; }
      if (e.target.closest('#lnAdd')) { if (T.dest.length < MAX_NEG) { T.dest.push({ kota: '', neg: '', h: 1 }); T.jam.splice(T.dest.length - 1, 0, 0); T.inap.splice(T.dest.length - 1, 0, false); T.antar.push(''); save(); render('lnD' + (T.dest.length - 1)); } return; }
      const ar = e.target.closest('[data-addriil]');
      if (ar) { const d = RIIL.find((x) => x[0] === ar.dataset.addriil); T.riil.push({ k: d[0], u: d[1], cur: d[2], v: '' }); save(); render(); setTimeout(() => { const ins = $$('[data-rv]', root); ins[ins.length - 1]?.focus(); }, 40); return; }
      const dr = e.target.closest('[data-delriil]');
      if (dr) { T.riil.splice(Number(dr.dataset.delriil), 1); save(); render(); return; }
      const sg = e.target.closest('[data-uhk],[data-dn]');
      if (sg) { const k = sg.dataset.uhk != null ? 'uhk' : 'dn'; T[k] = sg.dataset[k]; save(); render(); }
    });
    root.addEventListener('change', (e) => {
      const t = e.target;
      if (t.id === 'lnAsal') { T.asal = t.value; save(); draw(); return; }
      if (t.id === 'lnRomb') { T.romb = t.checked; save(); render(); return; }
      if (t.id === 'lnPas') { T.pas = t.checked; save(); render(); return; }
      if (t.id === 'lnLoc') { T.loc = t.checked; save(); render(); return; }
      if (t.dataset.neg != null) { T.dest[Number(t.dataset.neg)].neg = t.value; save(); render(); return; }
      if (t.dataset.kelas != null) { T.kelas[t.dataset.kelas] = t.value; save(); draw(); return; }
      if (t.dataset.naik != null) { T.naik[t.dataset.naik] = t.value; save(); draw(); return; }
      if (t.dataset.inap != null) { T.inap[Number(t.dataset.inap)] = t.checked; save(); draw(); return; }
      if (t.dataset.rc != null) { T.riil[Number(t.dataset.rc)].cur = t.value; save(); draw(); }
    });
    root.addEventListener('input', (e) => {
      const t = e.target;
      const inp = t.closest('.stp-in');
      if (inp) { inp.value = inp.value.replace(/\D/g, ''); if (inp.value === '') return; apply(inp.closest('.stp'), Number(inp.value), true); return; }
      if (t.dataset.antar != null) { t.value = cleanAmt(t.value); T.antar[Number(t.dataset.antar)] = t.value; save(); draw(); return; }
      if (t.dataset.rv != null) { t.value = cleanAmt(t.value); T.riil[Number(t.dataset.rv)].v = t.value; save(); draw(); return; }
      if (t.dataset.ru != null) { T.riil[Number(t.dataset.ru)].u = t.value.replace(/[<>"'`\\]/g, '').slice(0, 80) || 'Lainnya'; save(); draw(); }
    });
    root.addEventListener('focusout', (e) => {
      const inp = e.target.closest('.stp-in'); if (!inp) return;
      const el = inp.closest('.stp'); apply(el, inp.value === '' ? get(el.dataset.stp) : Number(inp.value));
    });
    root.addEventListener('focusin', (e) => { const inp = e.target.closest('.stp-in'); if (inp) inp.select(); });
    root.addEventListener('keydown', (e) => { const inp = e.target.closest('.stp-in'); if (inp && e.key === 'Enter') inp.blur(); });
    const scrollQ = (id) => setTimeout(() => { const el = $(`[data-q="${id}"]`, root); if (!el) return; const y = el.getBoundingClientRect().top + window.scrollY - 90; window.scrollTo({ top: y, behavior: 'smooth' }); }, 30);
    const guard = resetGuard(toast);
    $('#lnReset').onclick = () => guard(() => { Object.assign(T, DEF()); WZ = 1; QDONE.clear(); KBO.clear(); QOPEN = 'jenis'; root.dataset.wz = '1'; save(); render(); window.scrollTo({ top: 0, behavior: 'smooth' }); toast('Isian dikembalikan ke awal'); });
    render();
    betaNotice();
  };
  return { html, after };
}
