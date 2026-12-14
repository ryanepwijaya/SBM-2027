// Dinas Pindah: perkiraan biaya perjalanan dinas pindah dalam negeri dan luar negeri.
// DN: transportasi sekali jalan pegawai + keluarga (mesin SBM Perjalanan), uang harian, pengepakan dan angkutan barang (Lamp. I angka 24).
// LN: PMK 164/PMK.05/2015 s.t.d.t.d. PMK 181/2019 Pasal 21–22: tiket pindah sekali jalan Jakarta ⇄ perwakilan (Lamp. I angka 28, US$)
// untuk pegawai dan keluarga yang sah sesuai golongan (Lampiran B, batas tertinggi), pengikut kelas terendah, uang harian 3 hari
// untuk pegawai (tarif negara = kebijakan satker), antarperwakilan (cross-posting) ditetapkan KPA/PPK sesuai ketentuan SBM.
// Ketentuan PMK 113/PMK.05/2012 yang dipakai (rumus atas angka SBM): kelas pesawat Lampiran IV, pembantu rumah tangga
// Pasal 17 ayat (4)-(5), semua komponen lumpsum Pasal 18 ayat (2), uang harian Pasal 20 ayat (3), pengepakan 50% jarak dekat
// Pasal 23 ayat (2)-(3), volume barang Lampiran VI. Jarak (km) diisi pengguna.
import { S, Y, esc, fmt, store, tip, valueCols, pdRef, pdTxt, resetBtn, resetGuard } from './store.js';
import { resolve, computeRoute, rowBy, placeLabel } from './rute.js';
import { ic } from './icons.js';
import { TINGKAT, plain, adder, finish, manualLine, resTable, buildPdf, kursTxt, KELAS_IV, TIER_A, kelasNm, wizHead, wizBar, wizUpdate, wizGo, editBtn, wizCols } from './hitung.js';
import { GOLN, golGuide, KB } from './luarnegeri.js';
import { uhTable, negRow, negList } from './ln.js';

let WZ = 1; // halaman alur: 1 isi data, 2 estimasi
export const pindahWz = { get: () => WZ, set: (n) => { WZ = n === 2 ? 2 : 1; } };

const KEY = 'pindah';
export const DEF = () => ({ lingkup: 'dn', asal: 'jakarta', ke: '', tk: 'e4', kelasP: 'bis', kel: 0, tiket: 'half', transit: 0, hTransit: 0, tahan: 0, prt: false, gol: 'III', stat: 'tidak', moda: 'truk', jawa: '', dekat: '', km: '', per: '', arah: 'out', kln: 'pub', glP: 'd', jbt: 'lain', nurse: 0, ikut: 0, uhNeg: '', xTiket: '' });
// Lampiran VI: satuan volume pengepakan dan angkutan barang (m³) per status keluarga dan golongan
const VOL6 = { anak: { IV: 25, III: 20, II: 15, I: 10 }, tanpa: { IV: 15, III: 12, II: 9, I: 6 }, tidak: { IV: 5, III: 4, II: 3, I: 2 } };
const STAT = [['anak', 'Berkeluarga dengan anak'], ['tanpa', 'Berkeluarga tanpa anak'], ['tidak', 'Tidak berkeluarga']];
const GOLS = ['IV', 'III', 'II', 'I'];
// Pasal 17 ayat (4): pegawai negeri paling rendah golongan IV atau pejabat eselon III boleh membawa 1 pembantu rumah tangga
const PRT_OK = ['e1', 'e2', 'e3'];
const uhDays = (T) => 3 + T.hTransit + T.tahan;
const MODA = [['kereta', 'Kereta api'], ['truk', 'Truk'], ['laut', 'Angkutan laut/sungai']];
const KLN = [['pub', 'Published'], ['bus', 'Business'], ['first', 'First']];
const KLN_ORD = { pub: 0, bus: 1, first: 2 };
const KLN_MAX = { a1: 'first', a2: 'bus', b: 'bus', c: 'pub', d: 'pub' }; // Lampiran B PMK 181/2019
// Pasal 21 ayat (5): pengikut selain nurse/pengasuh anak menurut jabatan di perwakilan
const JBT = [['kepala', 'Duta Besar LBBP / Wakil Tetap RI / Kepala Perwakilan', 3], ['wakil', 'Wakil Kepala Perwakilan, Deputi Wakil Tetap, Konsul Jenderal, Konsul Kepala Perwakilan, Kuasa Usaha Tetap', 2], ['lain', 'Pejabat/pegawai lainnya', 0]];
const ikutMax = (T) => (JBT.find((j) => j[0] === T.jbt) || JBT[2])[2];
const num = (s) => { const v = Number(String(s ?? '').replace(/\./g, '').replace(',', '.')); return Number.isFinite(v) && v > 0 ? v : 0; };
const dec = (n) => String(n).replace('.', ',');

function load() {
  const T = DEF();
  const d = store.get(KEY, null);
  if (d && typeof d === 'object') for (const k of Object.keys(T)) if (d[k] != null && typeof d[k] === typeof T[k]) T[k] = d[k];
  if (!TINGKAT.some((t) => t.k === T.tk)) T.tk = 'e4';
  T.lingkup = 'dn'; // selalu dibuka di dalam negeri
  if (T.kelasP !== 'eko') T.kelasP = 'bis';
  if (!VOL6[T.stat]) T.stat = 'tidak';
  if (!GOLS.includes(T.gol)) T.gol = 'III';
  T.hTransit = Math.min(T.hTransit, 2 * T.transit);
  if (!KLN_MAX[T.glP]) T.glP = 'd';
  if (KLN_ORD[T.kln] == null || KLN_ORD[T.kln] > KLN_ORD[KLN_MAX[T.glP]]) T.kln = KLN_MAX[T.glP];
  if (!['out', 'in', 'x'].includes(T.arah)) T.arah = 'out';
  if (!JBT.some((j) => j[0] === T.jbt)) T.jbt = 'lain';
  T.nurse = Math.max(0, Math.min(5, Math.round(T.nurse) || 0)); T.ikut = Math.max(0, Math.min(ikutMax(T), Math.round(T.ikut) || 0));
  if (T.uhNeg && !negList().includes(T.uhNeg)) T.uhNeg = '';
  T.xTiket = String(T.xTiket || '').replace(/[^\d,]/g, '').slice(0, 10);
  if (!PRT_OK.includes(T.tk)) T.prt = false;
  return T;
}
const peopleOf = (T) => {
  const t = TINGKAT.find((x) => x.k === T.tk);
  const kl = TIER_A.includes(T.tk) ? T.kelasP : KELAS_IV[T.tk];
  const ps = [{ ...t, c: 1, kl }];
  if (T.kel > 0) ps.push({ k: 'kel', n: 'Anggota keluarga', h: t.h, rep: null, c: T.kel, kl });
  if (T.prt && PRT_OK.includes(T.tk)) ps.push({ k: 'prt', n: 'Pembantu rumah tangga (tarif Gol. I)', h: 3, rep: null, c: 1, kl: KELAS_IV.e4 });
  return ps;
};
const pindahRows = () => {
  const t = S.butir['L1-24'].tables[0];
  const groups = [];
  for (const r of t.rows) { if (r.g) groups.push({ g: r.g, rows: [] }); else if (r.v && groups.length) groups[groups.length - 1].rows.push(r); }
  return { t, groups };
};
const perwakilanRows = () => S.butir['L1-28'].tables[0].rows.filter((r) => r.v);

function computeDN(T) {
  const O = resolve(T.asal), D = T.ke ? resolve(T.ke) : null;
  if (!O || !D) return { ready: false };
  const people = peopleOf(T);
  const total = people.reduce((a, p) => a + p.c, 0);
  const lines = [];
  const add = adder(lines);
  const alt = [], notes = [];
  const f = T.tiket === 'full' ? 1 : 0.5;
  let hasTiket = false;
  const r = computeRoute(O, D);
  const G = `Transportasi ${plain(O.label)} → ${plain(D.label)}`;
  const LS = { byr: 'L', byrRef: 'pindahLs' };
  if (r.sameKab) notes.push('Kota asal dan tujuan berada di kabupaten/kota yang sama; transportasi antarkota tidak dihitung.');
  else {
    for (const sec of r.sec.filter((s) => ['Keberangkatan', 'Perjalanan', 'Kedatangan'].includes(s.h))) {
      for (const it of sec.items) {
        const row = it.code ? rowBy(it.bid, it.code, it.ti) : null;
        const base = { g: G, sec: sec.h, cat: it.bid === 'L2-6' ? 'tiket' : it.bid === 'L2-5' ? 'taksi' : 'darat', bid: it.bid, ti: it.ti, code: it.code, label: plain(it.title), ...LS };
        if (!row) { add({ ...base, n: null, qty: 0, vol: 'Tidak tercantum di tabel; mengacu harga riil/pasar', missing: true }); continue; }
        if (it.bid === 'L2-6') {
          if (hasTiket) { alt.push(plain(it.title)); continue; }
          hasTiket = true;
          for (const p of people) { const bis = p.kl === 'bis'; add({ ...base, label: `${plain(it.title)} · ${bis ? 'Bisnis' : 'Ekonomi'}${f === 1 ? '' : ' · sekali jalan'}`, sub: p.n, n: row.n[bis ? 3 : 4], qty: p.c * f, vol: `${f === 1 ? 'tarif PP penuh' : 'sekali jalan (½ tarif PP)'} × ${p.c} orang`, per: p.k, perQty: f }); }
        } else if (it.bid === 'L2-5') add({ ...base, n: row.n[3], qty: total, vol: `1 kali × ${total} orang`, perAll: 1 });
        else if (it.bid === 'L2-2' || it.bid === 'L2-3') add({ ...base, n: row.n[4], qty: total, vol: `1 kali (sekali jalan) × ${total} orang`, perAll: 1 });
      }
    }
  }
  // Uang harian provinsi tujuan untuk pegawai dan tiap anggota keluarga yang sah (Pasal 20 ayat (3))
  const tUH = S.butir['L1-25'].tables[0];
  const rUH = tUH.rows.find((x) => x.p === D.prov);
  const days = uhDays(T);
  const rinci = [`3 hari setelah tiba`, T.hTransit ? `${T.hTransit} hari transit` : '', T.tahan ? `${T.tahan} hari tertahan` : ''].filter(Boolean).join(' + ');
  for (const p of people.filter((x) => x.k !== 'prt')) add({ g: 'Uang harian', cat: 'uh', bid: 'L1-25', ti: 0, code: rUH?.c, label: `Uang harian · ${S.prov[D.prov].nama}`, sub: `${p.n} · ${rinci}`, n: rUH ? rUH.n[valueCols(tUH)[0]] : null, qty: days * p.c, vol: `${days} hari × ${p.c} orang`, per: p.k, perQty: days, missing: !rUH, ...LS, pd: 'uhPindah' });
  // Pengepakan dan angkutan barang: volume Lampiran VI; darat jarak dekat 50% (Pasal 23 ayat (2)-(3))
  const { groups } = pindahRows();
  const gi = MODA.findIndex((m) => m[0] === T.moda);
  const grp = groups[gi];
  const m3 = VOL6[T.stat][T.gol], km = num(T.km);
  const half = T.moda === 'truk' && T.jawa && T.dekat === 'y';
  const fb = half ? 0.5 : 1, pre = half ? '50% × ' : '';
  const GB = `Pengepakan dan angkutan barang · ${MODA[gi][1]}`;
  if (grp && m3) {
    grp.rows.forEach((row) => {
      const unit = row.v[2];
      const base = { g: GB, cat: 'barang', bid: 'L1-24', ti: 0, code: row.c, label: row.v[1], ...LS, pd: half ? 'barang50' : null };
      if (row.n[3] == null) { add({ ...base, label: `${row.v[1]}${/laut/i.test(row.v[1]) ? '' : ' (kereta api)'}`, n: null, qty: 0, vol: 'Sesuai tarif yang berlaku; tidak dijumlahkan', missing: true, pd: null }); return; }
      if (/km/i.test(unit)) {
        if (!km) { add({ ...base, label: `${row.v[1]}${T.moda === 'laut' ? ' darat' : ''}`, n: row.n[3], qty: 0, vol: 'Isi jarak (km) untuk menghitung' }); return; }
        add({ ...base, label: `${row.v[1]}${T.moda === 'laut' ? ' darat' : ''}`, n: row.n[3], qty: km * m3 * fb, vol: `${pre}${dec(km)} km × ${dec(m3)} m³` });
      } else add({ ...base, n: row.n[3], qty: m3 * fb, vol: `${pre}${dec(m3)} m³` });
    });
  }
  return finish({ lingkup: 'pindah', O, D, alt, hasTiket, notes, f, m3, km, half, days, rinci }, lines, people);
}

function computeLN(T, kurs) {
  const row = T.per ? perwakilanRows().find((r) => r.v[1] === T.per) : null;
  if (!row) return { ready: false };
  const G = GOLN.find((g) => g.k === T.glP);
  const people = [{ k: 'peg', n: `Pegawai (${G.s})`, c: 1, kl: T.kln }];
  if (T.kel > 0) people.push({ k: 'kel', n: 'Keluarga yang sah', c: T.kel, kl: T.kln });
  const ik = T.nurse + T.ikut;
  if (ik > 0) people.push({ k: 'ikut', n: 'Pengikut (nurse/pengasuh anak dan lainnya)', c: ik, kl: 'pub' });
  const lines = [];
  const add = adder(lines);
  const dir = T.arah === 'out' ? `Jakarta → ${T.per}` : T.arah === 'in' ? `${T.per} → Jakarta` : `Antarperwakilan → ${T.per}`;
  const g = 'Tiket pindah luar negeri (sekali jalan)';
  if (T.arah === 'x') {
    const v = Number(String(T.xTiket).replace(',', '.')) || 0;
    const tot = people.reduce((a, p) => a + p.c, 0);
    if (v) manualLine(lines, { g, cat: 'tiketln', cur: 'USD', label: 'Tiket antarperwakilan (perkiraan; ditetapkan KPA/PPK)', n: v, unit: v, qty: tot, amount: v * tot, vol: `${tot} orang`, perAll: 1 });
    else lines.push({ g, cat: 'tiketln', cur: 'USD', n: null, unit: null, amount: null, qty: 0, label: 'Tiket antarperwakilan', vol: 'Isi perkiraan tarif per orang', missing: true, t: null, ref: null });
  } else {
    for (const p of people) {
      const ci = KLN.findIndex((k) => k[0] === p.kl);
      const col = (T.arah === 'out' ? 3 : 6) + ci;
      add({ g, cat: 'tiketln', bid: 'L1-28', ti: 0, code: row.c, label: `Tiket ${dir} · ${KLN[ci][1]}`, sub: p.n, n: row.n[col], qty: p.c, vol: `${p.c} orang`, per: p.k, missing: row.n[col] == null });
    }
  }
  if (T.uhNeg) {
    const nr = negRow(T.uhNeg), tU = uhTable();
    const col = tU.cols.findIndex((c) => c.replace(/\s/g, '') === 'Gol.' + G.g);
    add({ g: 'Uang harian', cat: 'uhln', bid: 'L1-26', ti: 0, code: nr?.c, label: `Uang harian 3 hari · ${T.uhNeg}`, sub: `Pegawai · Gol. ${G.g}`, n: nr ? nr.n[col] : null, qty: 3, vol: '3 hari × 1 orang', per: 'peg', perQty: 3, missing: !nr, pd: 'lnPindah' });
  }
  return finish({ lingkup: 'pindahln', alt: [], hasTiket: true, notes: [], dir }, lines, people, kurs);
}

const seg = (name, opts, cur) => `<div class="kp-seg" role="radiogroup">${opts.map(([v, t]) => `<button type="button" role="radio" aria-checked="${v === cur}" class="${v === cur ? 'on' : ''}" data-${name}="${v}">${esc(t)}</button>`).join('')}</div>`;
const stp = (id, val, min, max, label) => `<div class="stp sm" data-stp="${id}" data-min="${min}" data-max="${max}"><button type="button" data-d="-1" aria-label="Kurangi ${esc(label)}"${val <= min ? ' disabled' : ''}>−</button><input class="stp-in" type="text" inputmode="numeric" maxlength="3" value="${val}" aria-label="${esc(label)}"><button type="button" data-d="1" aria-label="Tambah ${esc(label)}"${val >= max ? ' disabled' : ''}>+</button></div>`;

function formHtml(T, ui, kurs) {
  const ok = PRT_OK.includes(T.tk);
  const tkSel = `<label class="kp-fld"><span>Tingkat pegawai</span><select class="sel" id="pdTk">${TINGKAT.map((t) => `<option value="${t.k}"${t.k === T.tk ? ' selected' : ''}>${esc(t.n)}</option>`).join('')}</select></label>
    <div class="kp-row"><span class="kp-lbl">Anggota keluarga ${tip('Jumlah anggota keluarga yang sah yang ikut pindah (Pasal 17 ayat (3) PMK 113/PMK.05/2012). Kelas transportasinya sama dengan pegawai (Lampiran IV).')}</span>${stp('kel', T.kel, 0, 20, 'Anggota keluarga')}</div>
    ${T.lingkup === 'dn' && ok ? `<label class="iv-lock"><input type="checkbox" id="pdPrt"${T.prt ? ' checked' : ''}><span>Membawa 1 pembantu rumah tangga ${tip('Pegawai negeri paling rendah golongan IV atau pejabat eselon III boleh membawa 1 pembantu rumah tangga, dengan biaya sesuai tingkat pegawai negeri golongan I (Pasal 17 ayat (4) dan (5)). Uang harian tidak dihitung karena Pasal 20 ayat (3) menyebut pegawai dan anggota keluarga yang sah.')}</span></label><div class="kp-pd">${pdRef('prt')}</div>` : ''}`;
  if (T.lingkup === 'ln') {
    const rows = perwakilanRows();
    const G = GOLN.find((g) => g.k === T.glP);
    const ikm = ikutMax(T);
    return `<div class="card card-pad kp-form">
      <div class="kp-step"><h2 class="kp-h"><span class="step">1</span>Tujuan pindah</h2>
        ${seg('lingkup', [['dn', 'Dalam negeri'], ['ln', 'Luar negeri']], T.lingkup)}
        <div class="kp-row"><span class="kp-lbl">Arah</span>${seg('arah', [['out', 'Jakarta → perwakilan'], ['in', 'Perwakilan → Jakarta'], ['x', 'Antarperwakilan']], T.arah)}</div>
        <label class="kp-fld"><span>${T.arah === 'in' ? 'Perwakilan asal' : 'Perwakilan tujuan'}</span><select class="sel" id="pdPer"><option value="">Pilih perwakilan…</option>${rows.map((r) => `<option${r.v[1] === T.per ? ' selected' : ''}>${esc(r.v[1])}</option>`).join('')}</select></label>
        ${T.arah === 'x' ? `<label class="kp-fld"><span>Perkiraan tiket antarperwakilan per orang ${tip('Ketentuan SBM tiket pindah luar negeri: besaran tiket antarperwakilan (cross-posting) sesuai informasi perusahaan travel dan ditetapkan KPA/PPK, dengan memperhatikan efisiensi, efektivitas, dan kewajaran.')}</span><span class="kp-kurs"><b>US$</b><input id="pdX" type="text" inputmode="decimal" autocomplete="off" placeholder="mis. 1.200" value="${esc(T.xTiket)}"></span></label><div class="kp-pd">${KB('Ditetapkan KPA/PPK')} <a class="chip ref" href="#/b/L1-28">Ketentuan tiket pindah luar negeri (SBM)</a></div>` : ''}
        <label class="kp-fld"><span>Kurs (Rp per US$) ${tip('Opsional. Tiket pindah luar negeri dalam dolar AS. Isi kurs yang dipakai satker untuk melihat perkiraan dalam Rupiah.')}</span><span class="kp-kurs"><b>Rp</b><input id="pdKurs" type="text" inputmode="decimal" autocomplete="off" placeholder="Kosongkan bila cukup US$" value="${esc(kursTxt(kurs))}"></span></label>
      </div>
      <div class="kp-step"><h2 class="kp-h"><span class="step">2</span>Pegawai, keluarga, dan pengikut</h2>
        <label class="kp-fld"><span>Golongan pegawai</span><select class="sel" id="pdGlP">${GOLN.map((g) => `<option value="${g.k}"${g.k === T.glP ? ' selected' : ''}>${esc(g.s)}</option>`).join('')}</select></label>
        ${golGuide()}
        ${T.arah === 'x' ? '' : `<div class="kp-row"><span class="kp-lbl">Kelas tiket</span>${seg('kln', KLN.filter(([k]) => KLN_ORD[k] <= KLN_ORD[KLN_MAX[T.glP]]), T.kln)}</div>
        <div class="muted small kp-note">Paling tinggi ${esc(G.pes)} untuk ${esc(G.s)}; keluarga yang sah mengikuti kelas pegawai, pengikut kelas terendah (Published). ${pdRef('lnGol')} ${pdRef('lnPindah')}</div>`}
        <div class="kp-row"><span class="kp-lbl">Keluarga yang sah ${tip('Istri/suami yang sah; anak kandung, anak tiri, dan anak angkat yang sah berumur paling tinggi 25 tahun pada waktu berangkat, belum pernah menikah, dan tidak berpenghasilan; atau anak lebih dari 25 tahun yang menyandang difabel menurut surat keterangan dokter dan tidak berpenghasilan.')}</span>${stp('kel', T.kel, 0, 20, 'Keluarga yang sah')}</div>
        <div class="kp-pd">${pdRef('lnKel')}</div>
        <label class="kp-fld"><span>Jabatan di perwakilan (untuk jumlah pengikut)</span><select class="sel" id="pdJbt">${JBT.map(([k, t]) => `<option value="${k}"${k === T.jbt ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></label>
        <div class="kp-row"><span class="kp-lbl">Nurse/pengasuh anak ${tip('Boleh 1 orang bila membawa anak di bawah 13 tahun atau anak yang menurut surat keterangan dokter menyandang difabel. Untuk anak difabel, jumlahnya sesuai jumlah anak tersebut.')}</span>${stp('nurse', T.nurse, 0, 5, 'Nurse atau pengasuh anak')}</div>
        ${ikm ? `<div class="kp-row"><span class="kp-lbl">Pengikut lain (paling banyak ${ikm}) ${tip(ikm === 3 ? 'Sekretaris pribadi, kepala rumah tangga, dan pembantu rumah tangga.' : 'Sekretaris pribadi atau kepala rumah tangga atau pembantu rumah tangga.')}</span>${stp('ikut', T.ikut, 0, ikm, 'Pengikut lain')}</div>` : ''}
        <div class="kp-pd">${pdRef('lnPengikut')}</div>
        <label class="kp-fld"><span>Uang harian 3 hari untuk pegawai: tarif negara ${tip('PMK: uang harian dinas pindah dibayarkan selama 3 hari, untuk pegawai saja (tidak untuk keluarga dan pengikut). PMK tidak menyebut tarif negara mana yang dipakai; pilih sesuai kebijakan satker.')}</span><select class="sel" id="pdUhNeg"><option value="">Tidak dihitung</option>${negList().map((n) => `<option${n === T.uhNeg ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
        <div class="kp-pd">${KB()} ${pdRef('lnPindah')}</div>
      </div>
    </div>`;
  }
  const thr = T.jawa === 'y' ? 100 : 50;
  const kmN = num(T.km);
  const kmWarn = T.dekat && kmN && ((T.dekat === 'y') !== (kmN < thr)) ? `<div class="muted small kp-warn">${ic('alert')} Jarak yang diisi ${dec(kmN)} km; periksa kembali jawaban ini.</div>` : '';
  return `<div class="card card-pad kp-form">
    <div class="kp-step"><h2 class="kp-h"><span class="step">1</span>Tujuan pindah</h2>
      ${seg('lingkup', [['dn', 'Dalam negeri'], ['ln', 'Luar negeri']], T.lingkup)}
      <div class="route-form">${ui.placeField('pdAsal', 'Dari', placeLabel(T.asal), 'Kota/kabupaten asal')}${ui.placeField('pdKe', 'Ke', T.ke ? placeLabel(T.ke) : '', 'Kota/kabupaten tempat kerja baru')}</div>
      <div class="kp-row"><span class="kp-lbl">Tiket ${tip('Tabel tiket SBM memuat tarif pergi-pulang (PP), sedangkan pindah sekali jalan. Tiket sekali jalan dihitung ½ dari tarif PP SBM.')}</span>${seg('tiket', [['half', 'Sekali jalan'], ['full', 'Tarif PP penuh']], T.tiket)}</div>
      <div class="muted small kp-mini">${T.tiket === 'half' ? 'Sekali jalan = ½ dari tarif PP di tabel tiket SBM.' : 'Memakai tarif PP di tabel tiket SBM apa adanya.'} Taksi dan transport darat 1 kali.</div>
      <div class="kp-row"><span class="kp-lbl">Kelas pesawat</span>${TIER_A.includes(T.tk) ? seg('kelasP', [['bis', 'Bisnis'], ['eko', 'Ekonomi']], T.kelasP) : `<span class="kp-kc eko" title="Dikunci sesuai Lampiran IV">${ic('lock')}Ekonomi</span>`}</div>
      <div class="kp-pd">${pdRef('lamp4')}</div>
    </div>
    <div class="kp-step"><h2 class="kp-h"><span class="step">2</span>Pegawai dan keluarga</h2>${tkSel}</div>
    <div class="kp-step"><h2 class="kp-h"><span class="step">3</span>Uang harian</h2>
      <div class="kp-row"><span class="kp-lbl">Setelah tiba di tempat baru</span><b class="kp-fix">3 hari</b></div>
      <div class="kp-row"><span class="kp-lbl">Jumlah transit ${tip('Bila perjalanan tidak dapat dilakukan langsung. Tiap kali menunggu sambungan diberikan uang harian paling lama 2 hari.')}</span>${stp('transit', T.transit, 0, 10, 'Jumlah transit')}</div>
      ${T.transit ? `<div class="kp-row"><span class="kp-lbl">Hari menunggu transit <small class="muted">maks. ${2 * T.transit}</small></span>${stp('hTransit', T.hTransit, 0, 2 * T.transit, 'Hari menunggu transit')}</div>` : ''}
      <div class="kp-row"><span class="kp-lbl">Hari tertahan ${tip('Sebanyak hari tertahan bila pegawai jatuh sakit dalam perjalanan dinas pindah (menurut keputusan KPA), atau mendapat perintah melakukan tugas lain dari pejabat penerbit surat tugas.')}</span>${stp('tahan', T.tahan, 0, 30, 'Hari tertahan')}</div>
      <div class="muted small kp-note">Total ${uhDays(T)} hari, untuk pegawai dan tiap anggota keluarga yang sah, memakai uang harian provinsi tujuan. ${pdRef('uhPindah')}</div>
    </div>
    <div class="kp-step"><h2 class="kp-h"><span class="step">4</span>Barang pindahan</h2>
      <div class="kp-row"><span class="kp-lbl">Golongan pegawai</span>${seg('gol', GOLS.map((g) => [g, g]), T.gol)}</div>
      <div class="kp-row"><span class="kp-lbl">Status</span></div>${seg('stat', STAT, T.stat).replace('class="kp-seg"', 'class="kp-seg kp-seg-w"')}
      <div class="kp-row"><span class="kp-lbl">Volume barang</span><b class="kp-fix">${VOL6[T.stat][T.gol]} m³</b></div>
      <div class="kp-pd">${pdRef('lamp6')}</div>
      <div class="kp-row"><span class="kp-lbl">Moda</span></div>${seg('moda', MODA, T.moda)}
      ${T.moda !== 'kereta' ? `<div class="pk-grid pd-grid"><label class="pk-f"><span>Jarak${T.moda === 'laut' ? ' darat' : ''} (km)</span><input class="iv-in" id="pdKm" inputmode="decimal" autocomplete="off" placeholder="0" value="${esc(T.km)}"></label></div>` : ''}
      ${T.moda === 'truk' ? `<div class="kp-q">
        <div class="kp-row"><span class="kp-lbl">Pindah di Pulau Jawa/Madura?</span>${seg('jawa', [['y', 'Ya'], ['n', 'Tidak']], T.jawa)}</div>
        ${T.jawa ? `<div class="kp-row"><span class="kp-lbl">Jaraknya kurang dari ${thr} km?</span>${seg('dekat', [['y', 'Ya'], ['n', 'Tidak']], T.dekat)}</div>${kmWarn}` : ''}
        ${T.jawa && T.dekat === 'y' ? `<div class="callout small">${ic('info')}<div>Pengepakan dan angkutan barang dengan kendaraan angkutan darat dihitung <b>50%</b> dari satuan biaya SBM. ${pdRef('barang50')}</div></div>` : ''}
      </div>` : ''}
      <div class="muted small kp-note">${T.moda === 'kereta' ? 'Angkutan kereta api sesuai tarif yang berlaku (tidak tercantum angkanya).' : T.moda === 'laut' ? 'Angkutan laut/sungai sesuai tarif yang berlaku; yang dihitung pengepakan dan angkutan daratnya.' : 'Jarak diisi menurut daftar jarak resmi atau keterangan instansi berwenang (Pasal 22 ayat (2)).'}</div>
    </div>
  </div>`;
}

function resultHtml(T, res, effNotice) {
  if (!res.ready) return `<div class="empty small">${T.lingkup === 'ln' ? 'Pilih perwakilan tujuan.' : 'Pilih kota asal dan kota tujuan pindah.'}</div>`;
  const { table, per } = resTable(res);
  const notes = [...res.notes];
  if (res.alt.length) notes.push(`Rute tiket lain yang juga tercantum: ${res.alt.map(esc).join('; ')}. Perhitungan memakai rute pertama.`);
  if (res.missing.length) notes.push('Komponen yang tidak tercantum angkanya di tabel tidak ikut dijumlahkan.');
  const sum = T.lingkup === 'ln'
    ? `${res.dir} · ${res.total} orang`
    : `${plain(res.O.label)} → ${plain(res.D.label)} · ${res.total} orang · uang harian ${res.days} hari · ${dec(res.m3)} m³ barang`;
  const base = T.lingkup === 'ln'
    ? `Tiket pindah luar negeri sekali jalan dalam dolar AS sesuai SBM, termasuk asuransi, tidak termasuk airport tax. Semua komponen dinas pindah dibayar lumpsum (${pdRef('lnPindah')}). Biaya barang pindahan diberikan sesuai SBM, tetapi SBM TA ${Y.y} tidak memuat satuan biaya barang pindahan luar negeri, jadi tidak dihitung. Pembayaran paling cepat 31 hari kalender sebelum pelaksanaan (${pdRef('lnBayar')}).${res.hasUsd && !res.kurs ? ' Isi kurs untuk melihat total dalam Rupiah.' : ''}`
    : `Transportasi dihitung sekali jalan: taksi di kota asal dan tujuan masing-masing 1 kali, transport darat 1 kali, tiket ${res.f === 1 ? 'tarif PP penuh' : 'sekali jalan (½ dari tarif PP SBM)'}. Uang harian mengikuti provinsi tujuan. Semua komponen dinas pindah dibayar lumpsum dan merupakan batas tertinggi (${pdRef('pindahLs')}).`;
  return `${effNotice()}
  <div class="card kp-res">
    <div class="kp-res-h"><div><div class="kp-title">Perkiraan biaya perjalanan dinas pindah${T.lingkup === 'ln' ? ' luar negeri' : ''}</div><div class="muted small">${esc(sum)}</div></div>
      <div class="kp-actions">${editBtn()}<button type="button" class="btn primary" id="pdPdf">${ic('download')} Unduh PDF</button></div></div>
    ${table}${per}
    <div class="kp-foot muted small">Satuan biaya mengikuti SBM TA ${Y.y} (${esc(Y.src)})${res.effOn ? ', dengan persentase dibayar yang sedang aktif' : ''}. ${base} ${notes.join(' ')}</div>
  </div>`;
}

export function viewPindah(ui) {
  const T = load();
  let kurs = Number(store.get('kurs', 0)) || 0;
  const save = () => store.set(KEY, T);
  const html = `<div class="page-head"><h1 class="title">Dinas Pindah</h1><p class="subtitle">Perkiraan biaya perjalanan dinas pindah. Dalam negeri: tiket atau transport sekali jalan untuk pegawai dan keluarga, taksi, uang harian, serta pengepakan dan angkutan barang (${S.butir['L1-24'].lamp === 1 ? 'Lamp. I' : 'Lamp. II'} angka ${S.butir['L1-24'].no}). Luar negeri: tiket pindah sekali jalan untuk pegawai, keluarga yang sah, dan pengikut (${S.butir['L1-28'].lamp === 1 ? 'Lamp. I' : 'Lamp. II'} angka ${S.butir['L1-28'].no}) serta uang harian 3 hari, sesuai PMK 164/PMK.05/2015 s.t.d.t.d. PMK 181/PMK.05/2019.</p>${resetBtn('pdReset')}</div>
  <div class="kp pd wz" id="pdRoot" data-wz="${WZ}"></div>`;
  const after = () => {
    const { $, $$, toast, effNotice } = ui;
    const root = $('#pdRoot');
    const calc = () => (T.lingkup === 'ln' ? computeLN(T, kurs) : computeDN(T));
    const missingOf = () => {
      const m = [];
      if (T.lingkup === 'ln') { if (!T.per) m.push('perwakilan'); else if (T.arah === 'x' && !Number(String(T.xTiket).replace(',', '.'))) m.push('perkiraan tiket antarperwakilan'); return m; }
      if (!T.ke) m.push('kota tujuan pindah');
      if (T.moda !== 'kereta' && !num(T.km)) m.push('jarak (km)');
      if (T.moda === 'truk') { if (!T.jawa) m.push('jawaban Pulau Jawa/Madura'); else if (!T.dekat) m.push(`jawaban jarak kurang dari ${T.jawa === 'y' ? 100 : 50} km`); }
      return m;
    };
    const draw = () => {
      const res = calc();
      const miss = missingOf();
      wizUpdate(root, miss);
      $('.wz-s1', root).textContent = miss.length ? 'Belum lengkap' : (T.lingkup === 'ln' ? res.dir : `${plain(res.O.label)} → ${plain(res.D.label)}`);
      if (miss.length && WZ === 2) { WZ = 1; wizGo(root, 1); }
      $('#pdHost').innerHTML = resultHtml(T, res, effNotice);
      const pdf = $('#pdPdf');
      if (pdf) pdf.onclick = async () => {
        pdf.disabled = true; const old = pdf.innerHTML; pdf.innerHTML = `${ic('clock')} Menyiapkan PDF…`;
        try {
          const ppl = ['Pegawai', `${TINGKAT.find((t) => t.k === T.tk).n}${T.kel ? `, ditambah ${T.kel} anggota keluarga` : ''}`];
          res.custom = T.lingkup === 'ln' ? {
            title: 'Perkiraan Biaya Perjalanan Dinas Pindah Luar Negeri',
            info: [['Arah', res.dir], ['Pegawai', GOLN.find((g) => g.k === T.glP).s], ...(T.arah === 'x' ? [] : [['Kelas', KLN.find((k) => k[0] === T.kln)[1]]]), ['Keluarga', `${T.kel} orang`], ['Pengikut', `${T.nurse + T.ikut} orang`], ['Uang harian', T.uhNeg ? `3 hari, tarif ${T.uhNeg} (kebijakan satker)` : 'Tidak dihitung'], ...(res.kurs ? [['Kurs', `Rp${kursTxt(res.kurs)} per US$`]] : [])],
            notes: [
              `Tiket pindah luar negeri sekali jalan dalam dolar AS sesuai SBM (termasuk asuransi, tidak termasuk airport tax). Kelas pegawai dan keluarga yang sah paling tinggi sesuai golongan (${pdTxt('lnGol')}); pengikut kelas terendah (${pdTxt('lnPindah')}).`,
              ...(T.arah === 'x' ? ['Tiket antarperwakilan (cross-posting) sesuai informasi perusahaan travel dan ditetapkan KPA/PPK (ketentuan SBM).'] : []),
              `Uang harian dinas pindah 3 hari untuk pegawai (${pdTxt('lnPindah')}); tarif negara mengikuti kebijakan satker.`,
              `Semua komponen dibayar lumpsum. Biaya barang pindahan sesuai SBM; SBM TA ${Y.y} tidak memuat satuan biaya barang pindahan luar negeri.`,
              `Jumlah pengikut menurut jabatan: ${pdTxt('lnPengikut')}.`,
              ...(res.kurs ? [`Total Rupiah memakai kurs Rp${kursTxt(res.kurs)} per US$ yang diisi pengguna.`] : []),
            ],
            file: `Perkiraan-Dinas-Pindah-LN-${T.per.replace(/[^\w]+/g, '-')}-TA${Y.y}.pdf`,
          } : {
            title: 'Perkiraan Biaya Perjalanan Dinas Pindah',
            info: [['Asal', plain(res.O.label)], ['Tujuan', `${plain(res.D.label)} (${S.prov[res.D.prov].nama})`], ppl, ['Uang harian', `${res.days} hari (${res.rinci})`], ['Barang', `${dec(res.m3)} m³ (Gol. ${T.gol}, ${STAT.find((x) => x[0] === T.stat)[1].toLowerCase()}), ${MODA.find((m) => m[0] === T.moda)[1]}${res.km ? `, ${dec(res.km)} km` : ''}${res.half ? ', dihitung 50%' : ''}`]],
            notes: [
              `Transportasi sekali jalan: taksi di kota asal dan tujuan masing-masing 1 kali, transport darat 1 kali, tiket ${res.f === 1 ? 'tarif PP penuh' : 'sekali jalan (1/2 dari tarif PP SBM, karena tabel tiket memuat tarif pergi-pulang)'}.`,
              `Kelas pesawat mengikuti ${pdTxt('lamp4')}; semua komponen dibayar lumpsum dan merupakan batas tertinggi (${pdTxt('pindahLs')}).`,
              `Uang harian 3 hari setelah tiba, ditambah hari transit (paling lama 2 hari per transit) dan hari tertahan, untuk pegawai dan tiap anggota keluarga yang sah (${pdTxt('uhPindah')}).`,
              `Volume barang mengikuti ${pdTxt('lamp6')}; jarak diisi pengguna.`,
              ...(res.half ? [`Pengepakan dan angkutan barang darat dihitung 50% karena jarak kurang dari ${T.jawa === 'y' ? '100 km di Pulau Jawa/Madura' : '50 km di luar Pulau Jawa/Madura'} (${pdTxt('barang50')}).`] : []),
              ...(T.prt && PRT_OK.includes(T.tk) ? [`Pembantu rumah tangga 1 orang dengan tarif golongan I (${pdTxt('prt')}).`] : []),
              ...res.notes,
            ],
            file: `Perkiraan-Dinas-Pindah-${plain(res.D.label).replace(/[^\w]+/g, '-')}-TA${Y.y}.pdf`.replace(/-+/g, '-'),
          };
          const out = await buildPdf(res);
          const a = document.createElement('a'); a.href = URL.createObjectURL(out.blob); a.download = out.name;
          document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
          toast('PDF diunduh');
        } catch (err) { console.error(err); toast('PDF gagal dibuat'); } finally { pdf.disabled = false; pdf.innerHTML = old; }
      };
    };
    const render = () => {
      root.innerHTML = wizHead(WZ, 'Tujuan, keluarga, barang', 'Rincian dan PDF') + formHtml(T, ui, kurs) + wizBar() + '<div id="pdHost"></div>';
      wizCols($('.kp-form', root));
      if ($('#pdAsal')) {
        ui.attachAC('pdAsal', (it) => { T.asal = it.id; save(); draw(); });
        ui.attachAC('pdKe', (it) => { T.ke = it.id; save(); draw(); });
      }
      $$('[data-clear]', root).forEach((b) => b.onclick = () => { const inp = $('#' + b.dataset.clear); inp.value = ''; inp.focus(); inp.dispatchEvent(new Event('input')); });
      draw();
    };
    const apply = (el, v, keepText = false) => {
      const min = Number(el.dataset.min), max = Number(el.dataset.max);
      v = Math.max(min, Math.min(max, Number.isFinite(v) ? v : min));
      if (!keepText) el.querySelector('input').value = v;
      el.querySelector('[data-d="-1"]').disabled = v <= min;
      el.querySelector('[data-d="1"]').disabled = v >= max;
      T[el.dataset.stp] = v; save();
      if (el.dataset.stp === 'transit') { T.hTransit = Math.min(T.hTransit, 2 * v); save(); render(); return; }
      draw();
      if (T.lingkup === 'dn') { const all = $$('.kp-note', root); const u = all.find((x) => x.textContent.startsWith('Total ')); if (u) u.firstChild.textContent = `Total ${uhDays(T)} hari, untuk pegawai dan tiap anggota keluarga yang sah, memakai uang harian provinsi tujuan. `; }
    };
    root.addEventListener('click', (e) => {
      const w = e.target.closest('button[data-wz]');
      if (w) { if (!w.disabled) { WZ = Number(w.dataset.wz); wizGo(root, WZ); } return; }
      const b = e.target.closest('.stp button');
      if (b) { const el = b.closest('.stp'); apply(el, T[el.dataset.stp] + Number(b.dataset.d)); return; }
      const sg = e.target.closest('[data-lingkup],[data-tiket],[data-moda],[data-arah],[data-kln],[data-gol],[data-stat],[data-jawa],[data-dekat],[data-kelasp]');
      if (!sg) return;
      const k = ['lingkup', 'tiket', 'moda', 'arah', 'kln', 'gol', 'stat', 'jawa', 'dekat', 'kelasp'].find((x) => sg.dataset[x] != null);
      if (k === 'kelasp') { T.kelasP = sg.dataset.kelasp; save(); $$('[data-kelasp]', root).forEach((x) => { x.classList.toggle('on', x === sg); x.setAttribute('aria-checked', String(x === sg)); }); draw(); return; }
      if (T[k] === sg.dataset[k]) return;
      T[k] = sg.dataset[k];
      if (k === 'jawa') T.dekat = '';
      save();
      if (['lingkup', 'moda', 'gol', 'stat', 'jawa', 'dekat', 'tiket', 'arah'].includes(k)) render();
      else { $$(`[data-${k}]`, root).forEach((x) => { x.classList.toggle('on', x === sg); x.setAttribute('aria-checked', String(x === sg)); }); draw(); }
    });
    root.addEventListener('input', (e) => {
      const inp = e.target.closest('.stp-in');
      if (inp) { inp.value = inp.value.replace(/\D/g, ''); if (inp.value !== '') apply(inp.closest('.stp'), Number(inp.value), true); return; }
      if (e.target.id === 'pdKm') {
        const el = e.target; el.value = el.value.replace(/[^\d,.]/g, '').replace('.', ',').replace(/,(?=.*,)/g, '');
        T.km = el.value; save(); draw(); return;
      }
      if (e.target.id === 'pdX') { e.target.value = e.target.value.replace(/[^\d,]/g, '').slice(0, 10); T.xTiket = e.target.value; save(); draw(); return; }
      if (e.target.id === 'pdKurs') {
        const v = Number(e.target.value.replace(/[^\d,]/g, '').replace(',', '.'));
        kurs = v > 0 ? v : 0; store.set('kurs', kurs); draw();
      }
    });
    root.addEventListener('focusout', (e) => {
      const inp = e.target.closest('.stp-in'); if (inp) { const el = inp.closest('.stp'); apply(el, inp.value === '' ? T[el.dataset.stp] : Number(inp.value)); }
      if (e.target.id === 'pdKurs') e.target.value = kursTxt(kurs);
    });
    const guard = resetGuard(toast);
    $('#pdReset').onclick = () => guard(() => { Object.assign(T, DEF()); WZ = 1; root.dataset.wz = '1'; save(); render(); window.scrollTo({ top: 0, behavior: 'smooth' }); toast('Isian dikembalikan ke awal'); });
    root.addEventListener('focusin', (e) => { const inp = e.target.closest('.stp-in, #pdKm'); if (inp) inp.select(); });
    root.addEventListener('focusout', (e) => { if (e.target.id === 'pdKm' && T.dekat) render(); });
    root.addEventListener('keydown', (e) => { const inp = e.target.closest('.stp-in'); if (inp && e.key === 'Enter') inp.blur(); });
    root.addEventListener('change', (e) => {
      if (e.target.id === 'pdTk') { T.tk = e.target.value; if (!PRT_OK.includes(T.tk)) T.prt = false; save(); render(); }
      if (e.target.id === 'pdPrt') { T.prt = e.target.checked; save(); draw(); }
      if (e.target.id === 'pdPer') { T.per = e.target.value; save(); draw(); }
      if (e.target.id === 'pdGlP') { T.glP = e.target.value; T.kln = KLN_MAX[T.glP]; save(); render(); }
      if (e.target.id === 'pdJbt') { T.jbt = e.target.value; T.ikut = Math.min(T.ikut, ikutMax(T)); save(); render(); }
      if (e.target.id === 'pdUhNeg') { T.uhNeg = e.target.value; save(); draw(); }
    });
    render();
  };
  return { html, after };
}
