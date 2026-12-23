// Pencarian pintar: membaca kalimat sehari-hari, lalu menyusun jawaban dari tabel SBM atau kutipan pasal.
// Semuanya berjalan di perangkat (tanpa AI, tanpa server). Angka selalu diambil dari S (data/sbm*.json), pasal dari data/pmk-perjadin*.json.
// Kamus dan pola: js/paham-kamus.js. Uji: node scripts/uji_cari.mjs
import { ENTRIES, SIFAT } from './catalog.js';
import { S, Y, norm, esc, moneyTxt, effVal, valueCols, shortCol, unitCol, lampShort, rapatTiers, PMKPD } from './store.js';
import { W } from './rute.js';
import { BABS } from './bab.js';
import { TINGKAT, KELAS_IV, autoMalam } from './hitung.js';
import { kutip } from './pasal.js';
import { ic } from './icons.js';
import { GANTI, FRASA, KOTA_LN, AWAM, PILIHAN, MENUJU, ATURAN, UMUM } from './paham-kamus.js';
import { TANYA, ISTILAH, RINGKAS, PMKSBM } from './paham-tanya.js';
import { HALPEN } from './hal-pen.js';

// Kata yang tidak menentukan isi pertanyaan
const HAMPA = new Set(('di ke dari untuk yang dan atau berapa sbm biaya satuan besaran kmk pmk tahun 2027 2026 standar masukan nya apa apakah cara aturan ketentuan peraturan tarif harga '
  + 'per orang kalau jika saja gimana ya dong sih deh kok nih tuh itu ini ada adalah aku saya kami kita mereka dia mau ingin pengen tolong bantu min kak bang mas mbak pak bu gan bro sis '
  + 'dapat dapatnya bisa boleh harus sudah belum tidak dengan pada oleh karena sama juga lagi kena jadi maka supaya agar nominal jumlah total besarnya nilai budget anggaran pagu plafon jatah batas maksimal maksimum max minimal '
  + 'info cek lihat cari tahu tau tanya nanya mohon berapakah dimana mana kapan siapa kenapa bayar dibayar membayar sekali sekitar kira hitung hitungan resmi terbaru sekarang nanti saat waktu selama sebagai seorang satu acara buat bikin kantor pegawai pns asn provinsi kota kabupaten kab wilayah daerah').split(' '));
const RINGAN = new Set(['kantor', 'pegawai', 'pns', 'asn', 'acara', 'anggaran', 'hitung', 'sewa', 'satu', 'dapat', 'waktu', 'saat', 'selama']); // hampa untuk cakupan, tetapi tetap dicocokkan sebagai frasa

const ANGKA = { satu: 1, dua: 2, tiga: 3, empat: 4, lima: 5, enam: 6, tujuh: 7, delapan: 8, sembilan: 9, sepuluh: 10, seminggu: 7, sehari: 1, semalam: 1, sebulan: 30 };
const ROM = { 1: 'i', 2: 'ii', 3: 'iii', 4: 'iv', i: 'i', ii: 'ii', iii: 'iii', iv: 'iv', satu: 'i', dua: 'ii', tiga: 'iii', empat: 'iv' };
const KAPITAL = (s) => s.replace(/(^|[\s/])([a-z])/g, (m) => m.toUpperCase());

const UMUM_SENDIRI = new Set(['sewa', 'servis', 'beli', 'pengadaan', 'uang', 'honor', 'biaya']); // terlalu umum bila berdiri sendiri
// Kata yang muncul di judul kolom tetapi tidak menunjuk satu kolom tertentu
const KOLOM_UMUM = new Set(['seragam', 'pakaian', 'dinas', 'kerja', 'operasional', 'gedung', 'besaran', 'satuan', 'anggota']);
let KM = null, tahun = 0;

/* ---------- persiapan kamus ---------- */
const DICT = new Map([...Object.entries(GANTI), ...Object.entries(FRASA)]);
const MAXN = Math.max(...[...DICT.keys()].map((k) => k.split(' ').length));
function baku(tokens) {
  const out = [];
  for (let i = 0; i < tokens.length;) {
    let hit = null;
    for (let n = Math.min(MAXN, tokens.length - i); n > 0 && !hit; n--) {
      const k = tokens.slice(i, i + n).join(' ');
      if (DICT.has(k)) hit = [DICT.get(k), n];
    }
    if (hit) { out.push(...hit[0].split(' ')); i += hit[1]; } else { out.push(tokens[i]); i++; }
  }
  return out;
}
const bakuTxt = (s) => baku(norm(s).split(' ')).join(' ');

const ABAIKAN_SYN = /^(golongan|gol|eselon|kab|kabupaten|kota tujuan|bisnis|ekonomi|pp|pulang pergi|pergi pulang|rute|negara|perwakilan|published|business|first|lo|som|ln|dalam kota|luar kota|8 jam|delapan jam|diklat|pelatihan|bus|pc|cat|sidang|laporan akhir|laporan antara|pegawai baru|perawatan|servis kendaraan|pindah|mutasi|bandara|operasional kendaraan)\b/;
function siapkan() {
  if (KM && tahun === Y.y) return;
  tahun = Y.y;
  const topik = [];
  for (const e of ENTRIES) {
    const set = new Set([bakuTxt(e.name)]);
    e.syn.filter((s) => !ABAIKAN_SYN.test(norm(s))).forEach((s) => set.add(bakuTxt(s)));
    (AWAM[e.key] || []).forEach((s) => set.add(bakuTxt(s)));
    topik.push({ e, fr: [...set].filter((s) => s && !UMUM_SENDIRI.has(s)).map((s) => s.split(' ')) });
  }
  const df = new Map();
  for (const t of topik) for (const w of new Set(t.fr.flat())) df.set(w, (df.get(w) || 0) + 1);

  // Tempat: nama kabupaten/kota, provinsi, negara, dan kota di luar negeri
  const tempat = new Map();
  const add = (n, v) => { const k = norm(n); if (k && (!tempat.has(k) || tempat.get(k).rank > v.rank)) tempat.set(k, v); };
  for (const p of S.provList) {
    const v = p.id === 'dki' ? { j: 'kota', id: 'jakarta', n: 'Jakarta', p: 'dki', rank: 0 } : { j: 'prov', id: 'p-' + p.id, n: p.nama, p: p.id, rank: 0 };
    [p.nama, ...p.alias, p.nama.replace('Sumatra', 'Sumatera')].forEach((n) => { add(n, v); add(bakuTxt(n), v); });
  }
  add('jakarta', { j: 'kota', id: 'jakarta', n: 'Jakarta', p: 'dki', rank: 0 });
  for (const r of W.data.places) {
    const inti = r.n.replace(/^(Kab\.|Kota) /, ''), v = { j: 'kota', id: r.dki ? 'jakarta' : r.id, n: r.dki ? 'Jakarta' : r.n, p: r.p, reg: r, rank: r.t === 'kota' ? 1 : 2 };
    add(inti, v); (r.a || []).forEach((a) => add(a, v));
    add(r.n, { ...v, rank: 0 }); add(r.n.replace(/^Kab\./, 'Kabupaten'), { ...v, rank: 0 });
  }
  add('yogyakarta', { j: 'prov', id: 'p-diy', n: 'DI Yogyakarta', p: 'diy', rank: -1 });
  const neg = S.butir['L1-26'].tables[0].rows.filter((r) => r.v);
  for (const r of neg) add(r.v[1], { j: 'negara', n: r.v[1], r, rank: 0 });
  for (const [k, n] of Object.entries(KOTA_LN)) { const r = neg.find((x) => x.v[1] === n); if (r) add(k, { j: 'negara', n, kota: k, r, rank: 0 }); }

  const pilih = new Map();
  for (const g of PILIHAN) for (const w of g.w) pilih.set(bakuTxt(w), g);
  // Kosakata untuk membetulkan salah ketik
  const kenal = new Set([...HAMPA, ...UMUM, ...Object.keys(ANGKA), ...Object.keys(ROM)]), sasaran = new Set();
  const masuk = (s, t) => s.split(' ').forEach((w) => { if (w.length > 1) { kenal.add(w); if (t && w.length > 3) sasaran.add(w); } });
  topik.forEach((t) => t.fr.forEach((f) => masuk(f.join(' '), true)));
  // Kota di luar negeri hanya dikenali bila ditulis benar, supaya kata biasa tidak berubah jadi nama kota
  for (const [k, v] of tempat) { masuk(k); if (!v.kota) k.split(' ').forEach((w) => { if (w.length > 4) sasaran.add(w); }); }
  [...pilih.keys()].forEach((k) => masuk(k, true));
  [...DICT].forEach(([k, v]) => { masuk(k); masuk(v, true); });
  // Tanya jawab: pola "a|b & c|!d" menjadi [{ y: [' a ', ' b '], t: true }, ...]; kata-katanya ikut dikenal pembetul salah ketik
  const pola = (w) => w.split(' & ').map((g) => { const t = !g.startsWith('!'); return { t, y: [...new Set((t ? g : g.slice(1)).split('|').map((x) => bakuTxt(x)))].filter(Boolean) }; });
  const tanya = TANYA.map((q) => ({ q, w: q.w.map(pola) }));
  tanya.forEach((x) => x.w.flat().forEach((g) => g.y.forEach((a) => masuk(a)))); // dikenal, tetapi tidak jadi sasaran pembetulan
  const istilah = new Map();
  ISTILAH.forEach((x) => x.n.forEach((n) => { istilah.set(bakuTxt(n), x); istilah.set(norm(n), x); masuk(bakuTxt(n)); masuk(norm(n)); }));
  for (const b of S.data.butir) for (const x of [b.def, ...b.pen.map((z) => z.x)]) masuk(norm(x));
  ('hilang rusak batal bagasi boleh perpanjang perpanjangan delay keluarga kereta paspor asuransi geotagging pertanggungjawaban uang muka ditanggung penyelenggara representasi permintaan sendiri sakit meninggal kwitansi laporan dokumen syarat tanggal cuti kampung pajak perubahan unduh golongan eselon kecelakaan kembalikan dikembalikan fiktif lumpsum sekolah berkas menteri wamen siapa kapan bagaimana mahal melebihi').split(' ').forEach((w) => { kenal.add(w); sasaran.add(w); });
  KM = { tanya, istilah, topik, df, tempat, pilih, kenal, pokok: sasaran, sasaran: [...sasaran], maxT: Math.max(...[...tempat.keys()].map((k) => k.split(' ').length)) };
}

// Jarak salah ketik (sisip, hapus, ganti, tukar dua huruf)
function jarak(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return 9;
  const d = [Array.from({ length: b.length + 1 }, (_, j) => j)];
  for (let i = 1; i <= a.length; i++) {
    d[i] = [i];
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[a.length][b.length];
}
function betulkan(w) {
  if (w.length > 6 && w.endsWith('nya') && KM.pokok.has(w.slice(0, -3))) return w.slice(0, -3);
  if (w.length < 4 || /\d/.test(w) || KM.kenal.has(w) || DICT.has(w)) return w;
  for (const suf of ['nya', 'ku', 'mu', 'kah', 'lah', 'an']) {
    const x = w.endsWith(suf) ? w.slice(0, -suf.length) : '';
    if (x.length > 2 && (KM.kenal.has(x) || DICT.has(x))) return x;
  }
  for (const pre of ['di', 'nge', 'ng', 'ke', 'ter', 'pe']) {
    const x = w.startsWith(pre) ? w.slice(pre.length) : '';
    if (x.length > 3 && (DICT.has(x) || KM.kenal.has(x))) return x;
  }
  const max = w.length >= 7 ? 2 : 1;
  let best = w, bd = max + 1;
  for (const v of KM.sasaran) {
    if (v[0] !== w[0] && max < 2) continue;
    const d = jarak(w, v, max) + (v[0] !== w[0] ? 0.5 : 0);
    if (d < bd) { bd = d; best = v; }
  }
  return best;
}

/* ---------- membaca kalimat ---------- */
export function baca(qRaw) {
  siapkan();
  const asal = norm(String(qRaw).replace(/([aiueoAIUEO])\1{2,}|([a-zA-Z])\2{3,}/g, '$1$2')).split(' ').filter(Boolean).slice(0, 40);
  let tk = baku(asal), betul = false;
  tk = baku(tk.map((w) => { const x = betulkan(w); if (x !== w && !w.startsWith(x)) betul = true; return x; }));
  const c = { teks: tk.join(' '), betul };
  let s = ` ${c.teks} `;

  // Tingkat jabatan/golongan
  const ambil = (re, f) => { s = s.replace(re, (...m) => { f(m); return ' '; }); };
  ambil(/ eselon (i{1,3}|iv|[1-4]|satu|dua|tiga|empat) ?([ab](?= ))?/, (m) => { const r = ROM[m[1]]; c.eselon = r; c.tk = { i: 'e1', ii: 'e2', iii: 'e3', iv: 'e4' }[r]; c.tkN = `Eselon ${r.toUpperCase()}`; });
  ambil(/ golongan (i{1,3}|iv|[1-4]|satu|dua|tiga|empat) ?([a-e](?= ))?/, (m) => { const r = ROM[m[1]]; c.gol = r; c.tk ||= r === 'iv' ? 'e3' : 'e4'; c.tkN = [c.tkN, `Golongan ${r.toUpperCase()}`].filter(Boolean).join(', '); });
  ambil(/ golongan ([abcd])(?= )/, (m) => { c.golLn = m[1]; });
  ambil(/ (menteri|wamen|wakil menteri|pejabat negara)(?= )/, (m) => { if (!c.tk) { c.tk = 'pn'; c.tkN = m[1] === 'menteri' ? 'Menteri' : 'Pejabat Negara/Wakil Menteri'; } });
  // Lama dan jumlah orang ("8 jam" bukan lama perjalanan)
  const num = '(\\d{1,3}|' + Object.keys(ANGKA).filter((k) => !k.startsWith('se') || k === 'sembilan' || k === 'sepuluh').join('|') + ')';
  const n = (x) => ANGKA[x] || Number(x);
  ambil(new RegExp(` ${num} hari(?= )`), (m) => { c.hari = n(m[1]); });
  ambil(new RegExp(` ${num} malam(?= )`), (m) => { c.malam = n(m[1]); });
  ambil(/ (seminggu|sehari)(?= )/, (m) => { c.hari ||= ANGKA[m[1]]; });
  ambil(new RegExp(` ${num} orang(?= )`), (m) => { c.org = n(m[1]); });
  if (c.malam && !c.hari) c.hari = c.malam + 1;

  // Tempat, beserta kata depan sebelumnya
  const w = s.trim().split(/\s+/), sisa = [], tpt = [];
  for (let i = 0; i < w.length;) {
    let hit = null;
    for (let k = Math.min(KM.maxT, w.length - i); k > 0 && !hit; k--) { const t = KM.tempat.get(w.slice(i, i + k).join(' ')); if (t) hit = [t, k]; }
    if (hit && !(hit[1] === 1 && HAMPA.has(w[i]))) {
      tpt.push({ ...hit[0], dp: sisa.length ? sisa[sisa.length - 1] : '' });
      i += hit[1];
    } else { sisa.push(w[i]); i++; }
  }
  c.sisa = sisa.filter(Boolean);
  const dn = tpt.filter((t) => t.j !== 'negara'), neg = tpt.find((t) => t.j === 'negara');
  c.negara = neg || null;
  c.dari = dn.find((t) => t.dp === 'dari') || null;
  c.ke = dn.find((t) => t.dp === 'ke' && t !== c.dari) || null;
  const lain = dn.filter((t) => t !== c.dari && t !== c.ke);
  if (!c.ke && c.dari && lain.length) c.ke = lain[0];
  else if (!c.dari && c.ke && lain.length) c.dari = lain[0];
  else if (!c.dari && !c.ke && lain.length >= 2) { [c.dari, c.ke] = lain; } else if (!c.dari && !c.ke) c.ke = lain[0] || null;
  else if (c.dari && !c.ke) { c.ke = c.dari; c.dari = null; }
  if (c.dari && c.ke && c.dari.id === c.ke.id) c.dari = null;
  c.ln = !!neg || / luar negeri /.test(` ${c.teks} `);
  c.isi = c.sisa.filter((x) => !HAMPA.has(x) && !/^\d$/.test(x));
  return c;
}

/* ---------- menebak jenis biaya ---------- */
function nilai(c) {
  const ada = c.sisa.filter((x) => !HAMPA.has(x) || RINGAN.has(x)), set = new Set(ada), str = ` ${ada.join(' ')} `;
  const bobot = (w) => (HAMPA.has(w) ? 0.35 : 1 + 1 / (KM.df.get(w) || 1));
  const out = [];
  for (const t of KM.topik) {
    let best = 0, pakai = null;
    for (const f of t.fr) {
      const inti = f.filter((w) => !HAMPA.has(w) || RINGAN.has(w));
      if (!inti.length || !inti.every((w) => set.has(w)) || inti.every((w) => HAMPA.has(w))) continue;
      const sc = inti.reduce((a, w) => a + bobot(w), 0) * (str.includes(` ${inti.join(' ')} `) ? 1.12 : 1);
      if (sc > best) { best = sc; pakai = inti; }
    }
    if (best) out.push({ e: t.e, sc: best, pakai });
  }
  out.sort((a, b) => b.sc - a.sc);
  const isi = c.isi.filter((x) => !['uang', 'dinas', 'perjadin'].includes(x));
  for (const o of out) o.cak = isi.length ? isi.filter((x) => o.pakai.includes(x)).length / isi.length : 1;
  return out;
}

/* ---------- menyusun jawaban ---------- */
const eh = (k) => ENTRIES.find((e) => e.key === k);
const satuan = (u) => {
  const m = { OH: 'per orang per hari (OH)', OB: 'per orang per bulan (OB)', OJ: 'per orang per jam (OJ)', OP: 'per orang per paket (OP)', OK: 'per orang per kegiatan (OK)', OT: 'per orang per tahun (OT)' }[u];
  return m || (u ? 'per ' + String(u).replace(/^per /i, '').split('/').map((x) => x.trim().toLowerCase()).join(' per ') : '');
};
const href = (e, r, extra = '') => `#/b/${e.butir}?t=${e.table}${r ? `&r=${encodeURIComponent(r.c)}` : ''}${extra}`;
const sumber = (b, r) => `${Y.src} ${lampShort(b)}${r && r.c ? `, nomor ${r.c}` : ''}. ${SIFAT[b.sifat].label}.`;
const uang = (t, r, i) => moneyTxt(t, r.n[i], r.cu || t.cur);
const rentang = (t, rows, i) => {
  const v = rows.filter((r) => r.n[i] != null).sort((a, b) => a.n[i] - b.n[i]);
  if (!v.length) return '';
  const a = uang(t, v[0], i), z = uang(t, v[v.length - 1], i);
  return a === z ? a : `${a} – ${z}`;
};
const wilayah = (c) => { const x = c.ke || c.dari; return x ? { pid: x.p, n: S.prov[x.p]?.nama, kota: x.j === 'kota' && x.id !== 'jakarta' ? x.n : '' } : null; };

function jawabEntri(e, c) {
  const b = S.butir[e.butir], t = b.tables[e.table], vc = valueCols(t), rows = t.rows.filter((r) => r.v);
  const uc = unitCol(t), wl = wilayah(c);
  const k = { chips: [e.name], t: e.name, src: sumber(b), acts: [{ t: 'Buka tabel', h: href(e), i: 'list' }] };
  if (c.tkN) k.chips.push(c.tkN);
  const unitOf = (r) => satuan(uc ? r.v[uc.i] : '');

  if (e.key === 'uh-ln' && c.negara) {
    const r = c.negara.r;
    k.chips.push(c.negara.n); k.t += `, ${c.negara.n}`; k.u = unitOf(r); k.src = sumber(b, r);
    k.rows = vc.filter((i) => !c.golLn || t.cols[i].toLowerCase() === `gol. ${c.golLn}`).map((i) => ({ l: t.cols[i].replace('Gol.', 'Golongan'), v: uang(t, r, i) }));
    k.acts = [{ t: 'Hitung Perjadin Luar Negeri', h: '#/luarnegeri', i: 'plane-takeoff' }, { t: 'Buka tabel', h: href(e, r), i: 'list' }];
    return k;
  }
  if (e.key === 'tiket-ln') {
    const kt = c.negara && c.negara.kota ? rows.filter((r) => norm(r.v[1]) === c.negara.kota) : [];
    if (kt.length) { const r = kt[0]; k.chips.push(r.v[1]); k.t += `, Jakarta – ${r.v[1]} PP`; k.rows = vc.map((i) => ({ l: t.cols[i], v: uang(t, r, i) })); k.src = sumber(b, r); k.acts[0].h = href(e, r); } else k.note = 'Tulis nama kotanya, mis. tiket ke Tokyo.';
    return k;
  }
  if (e.key === 'tiket-dn') {
    const nm = (x) => x && (x.id === 'jakarta' ? 'JAKARTA' : x.reg ? W.ticketByReg[x.reg.id] : W.ticketByReg[W.data.capital[x.p]]);
    const A = nm(c.dari), B = nm(c.ke), up = (x) => x && x.toUpperCase();
    if (c.ke && (c.dari || c.ke.id !== 'jakarta')) {
      const a = c.dari ? A : 'JAKARTA';
      const r = a && B && rows.find((x) => { const p = [up(x.v[1]), up(x.v[2])]; return p.includes(up(a)) && p.includes(up(B)); });
      k.chips.push(`${c.dari ? c.dari.n : 'Jakarta'} → ${c.ke.n}`);
      const ruteH = `#/rute?dari=${encodeURIComponent(c.dari ? c.dari.id : 'jakarta')}&ke=${encodeURIComponent(c.ke.id)}`;
      if (r) {
        k.t = `Tiket pesawat ${r.v[1]} – ${r.v[2]}, pergi pulang`; k.src = sumber(b, r); k.rows = vc.map((i) => ({ l: t.cols[i], v: uang(t, r, i) }));
        k.acts = [{ t: 'SBM Perjalanan rute ini', h: ruteH, i: 'signpost' }, { t: 'Buka tabel', h: href(e, r), i: 'list' }];
        if (!c.dari) k.note = 'Kota asal tidak ditulis, jadi dianggap dari Jakarta.';
      } else { k.note = `Rute ini tidak tercantum dalam tabel tiket ${Y.src}. Lihat semua satuan biaya yang relevan di SBM Perjalanan.`; k.acts = [{ t: 'SBM Perjalanan rute ini', h: ruteH, i: 'signpost' }, { t: 'Buka tabel tiket', h: href(e), i: 'list' }]; }
      return k;
    }
    k.rows = vc.map((i) => ({ l: t.cols[i], v: rentang(t, rows, i) })); k.u = 'pergi pulang'; k.note = 'Tulis dua kota untuk angka pastinya, mis. tiket jakarta makassar.';
    return k;
  }
  if (e.key === 'rapat') {
    const tiers = rapatTiers();
    if (wl) {
      k.chips.push(wl.n); k.t += `, ${wl.n}`; k.u = 'per orang per paket (OP)';
      k.rows = tiers.flatMap((g) => { const r = g.rows.find((x) => x.p === wl.pid); return r ? [{ l: g.name, v: vc.map((i) => `${t.cols[i]} ${uang(t, r, i)}`).join('<br>'), html: true }] : []; });
      const r0 = tiers.map((g) => g.rows.find((x) => x.p === wl.pid)).find(Boolean); k.acts[0].h = href(e, r0);
    } else { k.rows = vc.map((i) => ({ l: t.cols[i], v: rentang(t, rows, i) })); k.u = 'per orang per paket (OP)'; k.note = 'Tambahkan nama provinsi atau kota untuk angka pastinya.'; }
    k.acts.push({ t: 'Hitung Paket Kegiatan', h: '#/alat/kegiatan', i: 'presentation' });
    return k;
  }
  if (e.key === 'bodetabek' || e.key === 'darat') {
    const tj = c.ke && c.ke.reg ? norm(c.ke.reg.n) : '', al = c.ke && c.ke.reg ? [tj, tj.replace(/^kab /, ''), tj.replace(/^kota /, '')] : [];
    const r = tj && rows.find((x) => norm(x.v[2]) === tj) || (tj && rows.find((x) => al.includes(norm(x.v[2]).replace(/^(kab|kota) /, '')) && (!x.p || x.p === c.ke.p)));
    if (r) { k.chips.push(r.v[2]); k.t = `Transport ${r.v[1]} – ${r.v[2]}`; k.big = uang(t, r, vc[0]); k.u = unitOf(r); k.src = sumber(b, r); k.acts[0].h = href(e, r); return k; }
    if (e.key === 'bodetabek') k.rows = rows.map((x) => ({ l: `${x.v[1]} – ${x.v[2]}`, v: uang(t, x, vc[0]) }));
    else { k.big = rentang(t, rows, vc[0]); k.u = 'per orang sekali jalan'; k.note = 'Tulis nama kabupaten/kotanya untuk angka pastinya, mis. transport ke kab malang.'; }
    return k;
  }
  // Tabel per provinsi
  const pr = rows.filter((r) => r.p);
  if (pr.length > 20) {
    const nas = rows.filter((r) => !r.p);
    const tier = e.key === 'penginapan' && c.tk ? vc[TINGKAT.find((x) => x.k === c.tk).h] : null;
    // Tabel yang satuannya berbeda tiap kolom (mis. Kebutuhan Dasar Perkantoran)
    const uk = (r, i) => (/: Satuan$/.test(t.cols[i - 1] || '') ? satuan(r.v[i - 1]) : '');
    let cols = tier ? [tier] : vc;
    if (!tier && vc.length > 1) { // kolom yang disebut dalam kalimat, mis. "satpam" atau "bus besar"
      const sk = vc.map((i) => { const x = bakuTxt(t.cols[i]).split(' '); return c.sisa.filter((y) => !HAMPA.has(y) && !KOLOM_UMUM.has(y) && x.includes(y)).length + (e.key === 'uh-dn' && /delapan/.test(t.cols[i].toLowerCase()) && /\b(8|delapan) jam\b/.test(c.teks) ? 2 : 0); });
      const mx = Math.max(...sk); if (mx > 0 && sk.filter((x) => x === mx).length < vc.length) cols = vc.filter((_, i) => sk[i] === mx);
    }
    if (wl) {
      const r = pr.filter((x) => x.p === wl.pid);
      k.chips.push(wl.kota ? `${wl.kota} (${wl.n})` : wl.n); k.t += `, ${wl.n}`;
      if (!r.length) { k.note = `Tidak tercantum dalam tabel ${Y.srcKind} untuk provinsi ini.`; return k; }
      k.src = sumber(b, r[0]); k.u = unitOf(r[0]); k.acts[0].h = href(e, r[0]);
      if (r.length === 1 && cols.length === 1) { k.big = uang(t, r[0], cols[0]); if (vc.length > 1) k.sub = shortCol(t.cols[cols[0]]); } else k.rows = r.flatMap((x) => cols.map((i) => ({ l: cols.length > 1 || r.length === 1 ? shortCol(t.cols[i]) : x.v[1], s: uk(x, i), v: uang(t, x, i) })));
      if (nas.length && nas.length <= 2 && k.big) { k.rows = [{ l: grupDari(t, r[0]) || wl.n, v: k.big }, ...nas.map((x) => ({ l: x.v[1], v: uang(t, x, cols[0]) }))]; k.big = null; } else if (nas.length === 1 && k.rows) k.rows.push(...cols.map((i) => ({ l: `${nas[0].v[1]}: ${shortCol(t.cols[i])}`, v: uang(t, nas[0], i) })));
    } else {
      k.u = unitOf(pr[0]);
      if (cols.length === 1) { k.big = rentang(t, pr, cols[0]); if (vc.length > 1) k.sub = shortCol(t.cols[cols[0]]); } else k.rows = cols.map((i) => ({ l: shortCol(t.cols[i]), s: uk(pr[0], i), v: rentang(t, pr, i) }));
      if (nas.length && nas.length <= 2 && k.big) { k.rows = [...nas.map((x) => ({ l: x.v[1], v: uang(t, x, cols[0]) })), { l: grupDari(t, pr[0]) || 'Per provinsi', v: k.big }]; k.big = null; }
      k.note = 'Berbeda tiap provinsi. Tambahkan nama provinsi atau kota untuk angka pastinya.';
    }
    if (e.key === 'uh-dn' || e.key === 'penginapan' || e.key === 'taksi') k.acts.push(c.ke ? { t: 'Hitung Perjalanan', h: hitungH(c), i: 'calculator' } : { t: 'Hitung Perjalanan', h: '#/hitung', i: 'calculator' });
    if (e.key === 'konsumsi-rapat') k.acts.push({ t: 'Hitung Paket Kegiatan', h: '#/alat/kegiatan', i: 'presentation' });
    return k;
  }
  // Tabel nasional: baris yang paling cocok dengan kalimat
  let g = '';
  const isi = [];
  for (const r of t.rows) { if (r.g) { g = r.g; continue; } if (r.v) isi.push({ r, g, l: bakuTxt(`${r.v[1]} ${g}`).split(' '), lab: norm(r.v[1]) }); }
  const kata = c.sisa.filter((x) => !HAMPA.has(x));
  for (const x of isi) {
    x.sc = kata.filter((w) => x.l.includes(w)).length;
    if (c.eselon) x.sc += new RegExp(`\\beselon ${c.eselon}\\b`).test(x.lab) || (['iii', 'iv'].includes(c.eselon) && /eselon iii ke bawah/.test(x.lab)) ? 2 : 0;
    if (c.gol) x.sc += cocokGol(x.lab, c.gol) ? 2 : 0;
    if (c.tk === 'pn') x.sc += /menteri|pejabat negara/.test(x.lab) ? 2 : 0;
  }
  const mx = Math.max(...isi.map((x) => x.sc));
  let pakai = mx > 0 ? isi.filter((x) => x.sc === mx) : isi;
  if (pakai.length > 6) pakai = isi.length <= 6 ? isi : [];
  if (!pakai.length) { k.note = 'Besarannya berbeda menurut rincian di tabel.'; if (!vc.length) return k; k.lite = true; return k; }
  const lbl = (x) => (x.g && !norm(x.r.v[1]).includes(norm(x.g)) && (new Set(pakai.map((y) => y.g)).size > 1 || pakai.length === 1) ? `${x.g}: ${x.r.v[1]}` : x.r.v[1]);
  const us = new Set(pakai.map((x) => unitOf(x.r)));
  if (pakai.length === 1 && vc.length === 1) { const x = pakai[0]; k.big = uang(t, x.r, vc[0]); k.u = unitOf(x.r); k.sub = lbl(x); k.src = sumber(b, x.r); k.acts[0].h = href(e, x.r); } else {
    if (us.size === 1) k.u = [...us][0];
    k.rows = pakai.flatMap((x) => vc.filter((i) => x.r.n[i] != null).map((i) => ({ l: vc.length > 1 ? `${lbl(x)}, ${shortCol(t.cols[i])}` : lbl(x), s: us.size > 1 ? unitOf(x.r) : '', v: uang(t, x.r, i) })));
  }
  if (/^lembur/.test(e.key)) k.acts.push({ t: 'Hitung Lembur', h: '#/alat/lembur', i: 'clock' });
  else if (/^honor|narasumber/.test(e.key)) k.acts.push({ t: 'Hitung Honorarium dan pajaknya', h: '#/alat/honor', i: 'hand-coins' });
  else if (e.key === 'dalam-kota') k.acts.push({ t: 'Hitung Perjalanan', h: '#/hitung', i: 'calculator' });
  else if (/^pemeliharaan/.test(e.key)) k.acts.push({ t: 'Hitung Pemeliharaan', h: '#/alat/pemeliharaan', i: 'wrench' });
  return k;
}
function grupDari(t, r) { let g = ''; for (const x of t.rows) { if (x.g) g = x.g; if (x === r) return g; } return ''; }
function cocokGol(lab, g) {
  const m = lab.match(/golongan ((?:i{1,3}|iv)(?: (?:dan|sampai dengan) (?:i{1,3}|iv))?)/);
  return !!m && m[1].split(/ (?:dan|sampai dengan) /).includes(g);
}

const hitungH = (c) => `#/hitung?dari=${encodeURIComponent(c.dari ? c.dari.id : 'jakarta')}&ke=${encodeURIComponent(c.ke.id)}${c.hari ? `&hari=${c.hari}` : ''}${c.malam ? `&malam=${c.malam}` : ''}${c.tk ? `&tk=${c.tk}` : ''}${c.org ? `&org=${c.org}` : ''}`;
function jawabDinas(c) {
  if (c.negara) {
    const k = jawabEntri(eh('uh-ln'), c);
    k.chips = ['Perjalanan dinas luar negeri', c.negara.kota ? `${KAPITAL(c.negara.kota)} (${c.negara.n})` : c.negara.n, ...(c.hari ? [`${c.hari} hari`] : [])];
    const tk = c.negara.kota && S.butir['L2-7'].tables[0].rows.find((r) => r.v && norm(r.v[1]) === c.negara.kota);
    if (tk) { const t = S.butir['L2-7'].tables[0]; k.rows.push(...valueCols(t).filter((i) => tk.n[i] != null).map((i) => ({ l: `Tiket Jakarta – ${tk.v[1]} PP, ${t.cols[i]}`, v: uang(t, tk, i) }))); }
    k.note = 'Uang harian per orang per hari. Rincian menurut lama kegiatan, golongan, dan rute ada di Perjadin Luar Negeri.';
    return k;
  }
  const D = c.ke, O = c.dari, hr = c.hari || 1, uh = S.butir['L1-25'].tables[0], hi = S.butir['L1-27'].tables[0], tq = S.butir['L2-6'].tables[0];
  const ru = uh.rows.find((r) => r.p === D.p), rh = hi.rows.find((r) => r.p === D.p), iu = valueCols(uh)[0], vh = valueCols(hi);
  const tujuanJkt = D.id === 'jakarta' && !O;
  const k = { chips: ['Perjalanan dinas', tujuanJkt ? 'Ke Jakarta' : `${O ? O.n : 'Jakarta'} → ${D.n}`], rows: [], t: `Perjalanan dinas ke ${D.n}` };
  if (c.hari) k.chips.push(`${c.hari} hari`);
  if (c.tkN) k.chips.push(c.tkN);
  if (ru) k.rows.push({ l: 'Uang harian luar kota', s: hr > 1 ? `${uang(uh, ru, iu)} × ${hr} hari` : 'per hari', v: hr > 1 ? moneyTxt({ ...uh, rows: [] }, effVal(uh, ru.n[iu]) * hr, 'IDR') : uang(uh, ru, iu) });
  const nm = (x) => (x.id === 'jakarta' ? 'JAKARTA' : x.reg ? W.ticketByReg[x.reg.id] : W.ticketByReg[W.data.capital[x.p]]);
  const A = O ? nm(O) : 'JAKARTA', B = nm(D);
  const rt = !tujuanJkt && A && B && tq.rows.find((r) => r.v && [r.v[1], r.v[2]].map((x) => x.toUpperCase()).every((x) => [A, B].includes(x)));
  if (rt) valueCols(tq).filter((i) => !c.tk || (KELAS_IV[c.tk] === 'bis' ? /bisnis/i : /ekonomi/i).test(tq.cols[i])).forEach((i) => k.rows.push({ l: `Tiket pesawat PP, ${tq.cols[i].toLowerCase()}`, v: uang(tq, rt, i) }));
  const bd = !O && D.reg && S.butir['L2-3'].tables[0].rows.find((r) => r.v && norm(r.v[2]) === norm(D.reg.n));
  if (bd) k.rows.push({ l: `Transport Jakarta – ${bd.v[2]}`, s: 'per orang per kali', v: uang(S.butir['L2-3'].tables[0], bd, valueCols(S.butir['L2-3'].tables[0])[0]) });
  if (rh) { const i = c.tk ? vh[TINGKAT.find((x) => x.k === c.tk).h] : null; k.rows.push({ l: 'Penginapan per malam', s: i ? c.tkN : 'menurut eselon/golongan', v: i ? uang(hi, rh, i) : `${uang(hi, rh, vh[vh.length - 1])} – ${uang(hi, rh, vh[0])}` }); }
  k.note = `Per orang, angka tabel SBM.${tujuanJkt ? ' Kota asal belum ditulis, jadi transportnya belum tampil.' : O ? '' : ' Kota asal tidak ditulis, jadi dianggap dari Jakarta; bisa diganti.'} Taksi dan transpor lain ada di Hitung Perjalanan.`;
  k.src = `${Y.src} ${lampShort(S.butir['L1-25'])}, ${lampShort(S.butir['L1-27'])}${rt ? `, dan ${lampShort(S.butir['L2-6'])}` : ''}.`;
  k.acts = tujuanJkt ? [{ t: 'Hitung Perjalanan', h: '#/hitung', i: 'calculator' }, { t: 'Semua biaya DKI Jakarta', h: '#/daerah/p/dki', i: 'map' }]
    : [{ t: 'Hitung lengkap, isian sudah terisi', h: hitungH(c), i: 'calculator' }, { t: 'SBM Perjalanan', h: `#/rute?dari=${encodeURIComponent(O ? O.id : 'jakarta')}&ke=${encodeURIComponent(D.id)}`, i: 'signpost' }];
  return k;
}

// Kelas pesawat dalam negeri menurut Lampiran IV PMK 113/2012 (sumber yang sama dengan Hitung Perjalanan)
function kartuKelas(c) {
  const d = PMKPD.p113;
  return { chips: ['Kelas pesawat', ...(c.tkN ? [c.tkN] : [])], t: 'Kelas pesawat perjalanan dinas dalam negeri', rows: TINGKAT.filter((x) => !c.tk || x.k === c.tk).map((x) => ({ l: x.n, v: KELAS_IV[x.k] === 'bis' ? 'Bisnis' : 'Ekonomi' })), src: 'Lampiran IV PMK 113/PMK.05/2012, Fasilitas Transpor.', acts: [{ t: 'Buka PDF Lampiran IV', h: `${d.doc}#page=33`, i: 'file-text', x: true }] };
}
const PEGANG = 'Kalimat di atas cuma ringkasan. Yang jadi pegangan tetap bunyi aslinya.';
/* Tanya jawab ketentuan SBM: kutipan Penjelasan, pasal PMK SBM, atau pasal PMK perjalanan dinas. null bila tidak ada di tahun yang dipilih */
// PMK 32/2025 menulis "Aparatur Sipil Negara" dan "satuan kerja", KMK 296/2026 "ASN" dan "satker"
const samaBunyi = (s) => s.replace(/Aparatur Sipil Negara( \(ASN\))?/g, 'ASN').replace(/satuan kerja/gi, 'satker').replace(/\s*\/\s*/g, '/');
export function kutipTanya(q) {
  const out = [];
  let lengkap = true;
  for (const [id, ...pt] of q.x || []) {
    const b = S.butir[id], idx = [...new Set(pt.map((s) => b.pen.findIndex((z) => samaBunyi(z.x).includes(samaBunyi(s)))))];
    if (idx.some((i) => i < 0)) { lengkap = false; continue; }
    const hal = (HALPEN[Y.y][id] || [])[idx[0]] || 0;
    out.push({ t: `Penjelasan ${lampShort(b)} · ${Y.src}${hal ? `, hal. ${hal}` : ''}`, x: idx.map((i) => { const z = b.pen[i]; return `${z.m && z.t !== 'h' ? z.m + ' ' : ''}${z.x}`; }).join('\n'), pdf: `${Y.doc}${hal ? `#page=${hal}` : ''}` });
  }
  for (const [l, ...pt] of q.cu || []) {
    const z = pt.map((s) => (S.data.catatan_umum[l] || []).find((y) => y.x.includes(s)));
    if (z.some((y) => !y)) { lengkap = false; continue; }
    out.push({ t: `Ketentuan umum Lampiran ${l === 'L1' ? 'I' : 'II'} · ${Y.src}`, x: z.map((y) => `${y.m || ''} ${y.x}`.trim()).join('\n'), pdf: Y.doc });
  }
  const ms = q.m && (Array.isArray(q.m) ? q.m : q.m[Y.y]);
  if (q.m && !ms) lengkap = false;
  for (const no of ms || []) { const P = PMKSBM[Y.y], a = P.b.find((y) => y[0] === no); if (a) out.push({ t: `Pasal ${no} ${P.s}, hal. ${a[1]}`, x: a[2], pdf: `${P.doc}#page=${a[1]}` }); else lengkap = false; }
  for (const s of ['p', 'ln']) for (const y of q[s] || []) { const k = kutip(s === 'ln' ? 'ln' : 'dn', ...y); if (k) out.push(k); else lengkap = false; }
  return lengkap && out.length ? out : null;
}
// "X itu untuk apa / untuk siapa / syaratnya apa": paragraf Penjelasan butirnya yang paling banyak memuat kata pertanyaannya
const NIAT = /\b(untuk apa|untuk siapa|buat apa|apa itu|itu apa|apa sih|maksud(nya)?|arti(nya)?|pengertian|definisi|siapa|berhak|syarat(nya)?|ketentuan(nya)?|aturan(nya)?|penjelasan(nya)?|kapan|boleh|dapat apa|gimana|kenapa)\b/;
export function kutipPen(b, c) {
  const kata = [...new Set(c.isi)];
  let best = null;
  b.pen.forEach((z, i) => {
    if (z.t === 'h' || z.x.length < 70) return;
    const s = ` ${bakuTxt(z.x)} `, n = kata.filter((w) => s.includes(` ${w} `)).length;
    if (!best || n > best.n) best = { i, n };
  });
  if (!best) return null;
  const hal = (HALPEN[Y.y][b.id] || [])[best.i] || 0, z = b.pen[best.i];
  return { t: `Penjelasan ${lampShort(b)} · ${Y.src}${hal ? `, hal. ${hal}` : ''}`, x: `${z.m ? z.m + ' ' : ''}${z.x}`, pdf: `${Y.doc}${hal ? `#page=${hal}` : ''}` };
}
function kartuTanya(q, c) {
  const kt = kutipTanya(q); if (!kt) return null;
  const e = q.e && ENTRIES.find((x) => x.key === q.e), wl = wilayah(c), j = typeof q.j === 'string' ? q.j : q.j[Y.y];
  const r = e && wl && S.butir[e.butir].tables[e.table].rows.find((x) => x.v && x.p === wl.pid);
  const acts = [{ t: 'Buka PDF', h: kt[0].pdf, i: 'file-text', x: true }];
  if (e) acts.unshift({ t: 'Lihat tabelnya', h: href(e, r), i: 'list' });
  else if (kt[0].no) acts.unshift({ t: 'Baca pasalnya', h: `#/pasal?q=${encodeURIComponent('pasal ' + kt[0].no)}${q.ln ? '&set=ln' : ''}`, i: 'scroll-text' });
  return { chips: [e ? e.name : q.ln ? 'Perjalanan dinas luar negeri' : q.p ? 'Perjalanan dinas' : 'Standar Biaya Masukan'], t: q.q || q.t, j, kutip: kt, note: PEGANG, acts };
}
// Pola terbaik: semua kelompok ada dengan kata yang berbeda; makin banyak kelompok makin kuat
function cariTanya(c) {
  const t0 = ` ${c.teks}${c.negara ? ' luar negeri' : ''} `, s = t0 + '|' + t0.replace(/\d+/g, 'xx'); // xx = angka berapa pun, mis. "xx kursi"
  let best = null;
  for (const x of KM.tanya) for (const w of x.w) {
    if (c.ln && x.q.p && !x.q.ln && !x.q.x) continue; // aturan dalam negeri tidak dipakai untuk pertanyaan luar negeri
    let sc = 0, ok = true; const pakai = new Set();
    for (const g of w) {
      const kena = g.y.filter((a) => s.includes(` ${a} `));
      if (!g.t) { if (kena.length) { ok = false; break; } continue; }
      const baru = kena.filter((a) => !pakai.has(a) && ![...pakai].some((b) => ` ${b} `.includes(` ${a} `))).sort((a, b) => b.length - a.length);
      if (!baru.length) { ok = false; break; }
      pakai.add(baru[0]); sc += 1 + (baru[0].split(' ').length - 1) * 0.2 + baru[0].length * 0.01;
    }
    if (ok && (!best || sc > best.sc) && kutipTanya(x.q)) best = { q: x.q, sc };
  }
  return best;
}
// "apa itu lumpsum", "arti OH", "ppk itu apa"
function cariIstilah(qRaw) {
  const m = ` ${norm(qRaw)} `, tanya = / (itu siapa|siapa itu|apa itu|apa sih|apaan sih|itu apa|apa arti(nya)?|apa maksud(nya)?|yang dimaksud|arti(nya)?|maksud(nya)?|pengertian(nya)?|definisi(nya)?|kepanjangan(nya)?|singkatan(nya)?|adalah apa) /;
  const singkat = /^ (satuan )?[a-z]{2,4} $/.test(m);
  if (!tanya.test(m) && !singkat) return null;
  const s = m.replace(tanya, ' ').replace(/ (apa|itu|sih|dari|ya|dong|kak|min|pak|bu|sbm|adalah|dengan|dimaksud|yang|dalam|satuan|kata|istilah|apa) /g, ' ').replace(/ (apa|itu|sih|dari|ya|dong|sbm|adalah|dengan|yang|dalam|satuan|kata|istilah) /g, ' ').trim();
  const u = S.data.singkatan.find((x) => x[0].toLowerCase() === s);
  if (u) return { chips: ['Satuan di tabel SBM'], t: `${u[0]} = ${u[1]}`, j: `Tarif bersatuan ${u[0]} dihitung ${u[1].toLowerCase().replace('/', ' per ').replace('orang', 'per orang')}.`, src: `Daftar singkatan satuan ${Y.src}.`, acts: [{ t: 'Semua singkatan', h: '#/lainnya/singkatan', i: 'book-open' }] };
  if (!tanya.test(m)) return null;
  return KM.istilah.get(s) || KM.istilah.get(bakuTxt(s)) || null;
}
function kartuAturan(a, c) {
  const ln = (c.ln && a.ln) || a.set === 'ln';
  const kt = (ln ? a.ln : a.p).map((x) => kutip(ln ? 'ln' : 'dn', ...x)).filter(Boolean);
  if (!kt.length) return null;
  const rk = RINGKAS[a.n], j = rk && rk[ln ? 2 : 1];
  return { chips: [a.n, ln ? 'Perjalanan dinas luar negeri' : 'Perjalanan dinas'], ...(j ? { t: rk[0], j } : {}), kutip: kt, note: j ? PEGANG : 'Kutipan bunyi pasal, tanpa tafsiran dari aplikasi.', acts: [{ t: 'Baca pasalnya', h: `#/pasal?q=${encodeURIComponent('pasal ' + kt[0].no)}${ln ? '&set=ln' : ''}`, i: 'scroll-text' }, { t: 'Buka PDF', h: kt[0].pdf, i: 'file-text', x: true }] };
}

/* ---------- pintu masuk ---------- */
// alat: Map kunci → { h, t, i, d } dari app.js. Hasil: { kartu: [], pilihan: [], tanya, cat, terkait: [], saran: [], c } atau null bila tidak yakin
export function paham(qRaw, alat) {
  if (norm(qRaw).length < 3 || !W.data) return null;
  const c = baca(qRaw), q = c.teks, h = { c, kartu: [], pilihan: [], terkait: [], saran: [] };
  const wl = wilayah(c);
  const opsi = (o) => {
    if (o[0] === 'a') { const t = alat.get(o[1]); return t && { t: o[2] || t.t, d: o[2] ? t.t : t.d, h: t.h, i: t.i, k: 'Alat' }; }
    if (o[0] === 'b') { const b = BABS.find((x) => x.key === o[1]); return b && { t: o[2], d: b.desc, h: `#/bab/${b.key}`, i: b.icon, k: 'Bab' }; }
    const e = eh(o[1]); if (!e) return null;
    const r = wl && S.butir[e.butir].tables[e.table].rows.find((x) => x.v && x.p === wl.pid);
    return { t: (o[2] || e.name) + (r ? ` · ${wl.n}` : ''), d: o[2] ? e.name : e.desc, h: href(e, r), i: e.icon, k: 'Tabel' };
  };
  const tk = (k, t) => { const x = opsi(['a', k, t]); if (x) h.terkait.push(x); };
  const te = (k, t) => { const x = opsi(['e', k, t]); if (x) h.terkait.push(x); };
  if (/^pasal \d+[a-z]?$/.test(norm(qRaw)) || /^\d+(\.\d+)+$/.test(String(qRaw).trim())) return null;

  // 0. Arti istilah
  const is = cariIstilah(qRaw);
  if (is) { const k = is.acts ? is : kartuTanya(is, c); if (k) { h.kartu.push(k); if (is.e) te(is.e); h.jenis = 'istilah'; return h; } }

  // 1. Pertanyaan ketentuan: tanya jawab Penjelasan SBM (makin rinci makin didahulukan) dan aturan perjalanan dinas
  const pas0 = TANYA.find((x) => norm(x.q) === norm(qRaw)), pasT = pas0 && kutipTanya(pas0) ? { q: pas0, sc: 99 } : null; // judul pertanyaan yang diklik
  let ty = pasT || cariTanya(c);
  if (ty && ty.sc < 3 && c.hari && (c.ke || c.negara) && /\b(dinas|perjadin|spd|tugas)\b/.test(q)) ty = null; // tujuan dan lama sudah jelas: hitung dinasnya
  const at = ATURAN.filter((a) => a.re.test(q) && (a.set !== 'ln' || c.ln || /asuransi|paspor|exit permit|visa/.test(q)));
  if (ty && (!at.length || ty.sc >= 3 || ty.q.u)) {
    h.kartu.push(kartuTanya(ty.q, c)); h.jenis = 'aturan'; h.id = ty.q.q;
    if (at.length && ty.sc < 4 && !ty.q.u) { const k = kartuAturan(at[0], c); if (k) h.kartu.push(k); }
    if (ty.q.a) tk(ty.q.a);
    if (/^honor/.test(ty.q.e || '')) tk('honor'); if (ty.q.e === 'rapat' || ty.q.e === 'konsumsi-rapat') tk('kegiatan');
    // Pertanyaan lain di butir atau aturan yang sama
    const ini = TANYA.indexOf(ty.q), sejenis = (x) => (ty.q.e ? x.e === ty.q.e : ty.q.m || ty.q.cu ? x.m || x.cu : ty.q.ln ? x.ln : x.p && !x.ln);
    TANYA.map((x, i) => [x, (i - ini + TANYA.length) % TANYA.length]).filter(([x, i]) => i && sejenis(x)).sort((a, b) => a[1] - b[1]).some(([x]) => { if (kutipTanya(x)) h.terkait.push({ t: x.q, d: 'Pertanyaan lain', h: '#/cari?q=' + encodeURIComponent(x.q), i: 'search', k: 'Tanya' }); return h.terkait.length >= 3; });
    return h;
  }
  if (at.length) {
    const a = at[0];
    if (a.kelas && !c.ln) h.kartu.push(kartuKelas(c));
    const k = kartuAturan(a, c); if (k) h.kartu.push(k);
    if (a.lnKelas && c.ln) tk('luarnegeri', 'Kelas pesawat menurut golongan luar negeri');
    const k2 = !a.kelas && (ty ? kartuTanya(ty.q, c) : at[1] ? kartuAturan(at[1], c) : null); if (k2) h.kartu.push(k2);
    if (ty) h.id = ty.q.q;
    if (a.e) te(a.e); if (a.a) tk(a.a);
    h.jenis = 'aturan';
    if (h.kartu.length) return h;
  }

  const inti = c.isi.join(' '), tanpaUang = c.isi.filter((x) => x !== 'uang').join(' '), penuh = c.sisa.filter((x) => !HAMPA.has(x) || RINGAN.has(x)).join(' ');
  let grup = KM.pilih.get(penuh) || KM.pilih.get(inti) || KM.pilih.get(tanpaUang);
  const skor = nilai(c), top = skor[0];
  // Tidak persis sama: pakai pilihan umum bila lebih banyak menjelaskan kalimat daripada satu jenis biaya mana pun
  if (!grup && c.isi.length) {
    const set = new Set(penuh.split(' '));
    let mx = 0, g0 = null;
    for (const [k, g] of KM.pilih) { const f = k.split(' ').filter((x) => x !== 'uang'); if (f.length && f.length > mx && !UMUM_SENDIRI.has(k) && f.every((x) => set.has(x)) && f.some((x) => !HAMPA.has(x))) { mx = f.length; g0 = g; } }
    const isi = c.isi.filter((x) => x !== 'uang');
    if (g0 && mx / Math.max(1, isi.length) >= 0.5 && (!top || mx > top.pakai.filter((x) => x !== 'uang').length)) grup = g0;
  }
  const dinas = /\b(dinas|perjadin|spd|perjalanan|tugas|berangkat|pergi|bertugas|kunjungan|kunker|monev|uang saku|dl)\b/.test(q);
  const mauDinas = !c.isi.filter((x) => !/^(uang|dinas|perjadin|spd|perjalanan|tugas|berangkat|pergi)$/.test(x)).length || (!top || top.cak < 0.5 || (top.sc < 1.6 && c.isi.length < 2)) || /^(uang )?(dinas|perjadin|spd|perjalanan dinas|perjalanan|dinas luar kota|dinas luar|tugas|berangkat|pergi)$/.test(inti);

  // Ongkos/transpor ke kota tertentu
  if (c.ke && c.ke.reg && !c.dari && /^(uang )?(ongkos|transpor)( darat)?$/.test(inti)) {
    const e = eh(S.butir['L2-3'].tables[0].rows.some((r) => r.v && norm(r.v[2]) === norm(c.ke.reg.n)) ? 'bodetabek' : 'darat');
    h.kartu.push(jawabEntri(e, c)); tk('rute', `Semua biaya ke ${c.ke.n}`); te('taksi'); h.jenis = 'entri'; return h;
  }

  // 2. Rencana perjalanan: ada tujuan dan kata "dinas" (atau hanya dua nama kota / "ke X")
  const tuju = c.negara || (c.ke && (c.ke.id !== 'jakarta' || dinas));
  const hanyaTempat = (!c.isi.length || !top) && ((c.dari && c.ke) || / ke /.test(` ${q} `) || c.hari);
  if (tuju && ((dinas && mauDinas) || hanyaTempat)) {
    if (/\bpindah\b/.test(q)) { /* ditangani di bawah */ } else if (/\brapat\b/.test(q) && !c.negara) { /* pilihan rapat */ } else {
      h.kartu.push(jawabDinas(c)); h.jenis = 'dinas';
      if (!c.negara) { te('uh-dn'); te('penginapan'); tk('uji', 'Sudah pulang? Cek tagihannya'); } else { tk('ln'); te('tiket-ln'); }
      return h;
    }
  }
  if (c.negara && !c.isi.length) { h.kartu.push(jawabDinas(c)); h.jenis = 'dinas'; tk('ln'); return h; }

  // 3. Alat dan halaman tertentu
  for (const [re, k] of MENUJU) if (re.test(q)) {
    const t = alat.get(k); if (!t) break;
    h.kartu.push({ chips: [t.t], t: t.t, note: t.d, acts: [{ t: `Buka ${t.t}`, h: t.h, i: t.i }] }); h.jenis = 'alat';
    if (k === 'honor') { te('honor-narasumber'); tk('pajak'); }
    if (k === 'uji') { tk('hitung'); tk('pasal', 'Aturan pertanggungjawaban'); }
    if (k === 'pajak') { tk('invoice'); tk('honor', 'PPh 21 honorarium'); }
    if (k === 'lembur') te('lembur-asn');
    if (k === 'kegiatan') { te('rapat'); te('konsumsi-rapat'); }
    return h;
  }
  if (/\bpindah\b/.test(q) && c.ke && !(top && top.cak >= 0.9 && top.e.key === 'pengepakan' && /barang/.test(q))) {
    const t = alat.get('pindah');
    h.kartu.push({ chips: ['Dinas pindah', c.ke.n], t: `Perjalanan dinas pindah ke ${c.ke.n}`, note: t.d, acts: [{ t: `Buka ${t.t}`, h: t.h, i: t.i }] }); te('pengepakan'); h.jenis = 'alat';
    return h;
  }

  // 4. Kalimat umum: tanya balik
  const langsung = c.ke && /^(uang harian|tiket|pesawat|tiket pesawat|uang saku|uang tiket|harga tiket)$/.test(inti);
  if (c.ln && !c.negara && top && /^(tiket-dn|uh-dn)$/.test(top.e.key)) { h.kartu.push(jawabEntri(eh(top.e.key === 'uh-dn' ? 'uh-ln' : 'tiket-ln'), c)); tk('luarnegeri'); tk('ln'); h.jenis = 'entri'; return h; }
  if (c.negara && (/^(uang harian|uang saku|tiket|tiket pesawat|pesawat|uang makan|makan|hotel|penginapan|menginap)$/.test(inti) || (top && /^(tiket-dn|uh-dn|uh-ln|tiket-ln|penginapan)$/.test(top.e.key)))) {
    const tkt = /tiket|pesawat|terbang/.test(inti), k = jawabEntri(eh(tkt ? 'tiket-ln' : 'uh-ln'), c);
    if (/hotel|inap/.test(inti)) k.note = 'Uang harian luar negeri sudah mencakup biaya penginapan (Pasal 13 ayat (4) PMK 164/2015).';
    h.kartu.push(k); if (tkt) h.terkait.push({ t: `Uang harian ${c.negara.n}`, d: 'Uang Harian Luar Negeri', h: href(eh('uh-ln'), c.negara.r), i: 'globe', k: 'Tabel' }); tk('luarnegeri'); h.jenis = 'entri'; return h;
  }
  if (grup && !langsung) {
    h.tanya = 'Maksudnya yang mana?'; h.cat = grup.cat; h.pilihan = grup.o.map(opsi).filter(Boolean); h.jenis = 'pilihan';
    return h;
  }

  // 5. Jenis satuan biaya
  if (langsung) { h.kartu.push(jawabEntri(eh(/tiket|pesawat/.test(inti) ? 'tiket-dn' : 'uh-dn'), c)); te(/tiket|pesawat/.test(inti) ? 'taksi' : 'penginapan'); h.jenis = 'entri'; return h; }
  if (top && (top.cak >= 0.34 || c.isi.length <= 1)) {
    const seri = skor.filter((x) => x.sc >= top.sc * 0.97 && x.cak === top.cak);
    if (seri.length > 1) { h.tanya = 'Maksudnya yang mana?'; h.pilihan = seri.slice(0, 6).map((x) => opsi(['e', x.e.key])); h.jenis = 'pilihan'; return h; }
    const kj = jawabEntri(top.e, c), kp = NIAT.test(q) && kutipPen(S.butir[top.e.butir], c); if (kp) kj.kutip = [kp];
    h.kartu.push(kj); h.jenis = 'entri';
    const lain = new Set([top.e.key]);
    for (const x of skor.slice(1)) { if (h.terkait.length >= 3) break; if (!lain.has(x.e.key) && x.sc >= top.sc * 0.45) { lain.add(x.e.key); te(x.e.key); } }
    if (c.ke && !lain.has('uh-dn') && top.e.key === 'penginapan') te('uh-dn');
    return h;
  }
  if (c.ke && !c.isi.length) return null; // nama daerah saja: hasil biasa sudah tepat

  // 6. Tidak yakin: beri dugaan terdekat
  const set = new Set(c.isi);
  h.saran = [...skor.map((x) => x.e.key), ...KM.topik.map((t) => ({ k: t.e.key, n: t.fr.reduce((m, f) => Math.max(m, f.filter((w) => set.has(w) && !['uang', 'biaya'].includes(w)).length / f.length), 0) })).filter((x) => x.n >= 0.5).sort((a, b) => b.n - a.n).map((x) => x.k)]
    .filter((k, i, a) => a.indexOf(k) === i).slice(0, 4).map((k) => opsi(['e', k]));
  // Bertanya ketentuan satu jenis biaya yang cukup jelas: tampilkan bunyi Penjelasannya
  if (top && NIAT.test(q) && c.isi.length > 1 && top.cak >= 0.2 && !(skor[1] && skor[1].sc > top.sc * 0.9)) {
    const kp = kutipPen(S.butir[top.e.butir], c);
    if (kp) { h.kartu.push({ chips: [top.e.name], t: top.e.name, kutip: [kp], acts: [{ t: 'Lihat tabelnya', h: href(top.e), i: 'list' }, { t: 'Buka PDF', h: kp.pdf, i: 'file-text', x: true }] }); h.saran.shift(); h.terkait = h.saran; h.saran = []; h.jenis = 'entri'; return h; }
  }
  h.jenis = 'saran';
  return h;
}

/* ---------- tampilan ---------- */
// Isi kartu; tautannya memakai data-pi berurutan mulai n agar ikut tombol panah di jendela cari
export function kartuHtml(k, n = 0, chip = true) {
  const baris = k.rows && k.rows.length ? `<table class="jw-t">${k.rows.map((r) => `<tr><td>${esc(r.l)}${r.s ? `<small>${esc(r.s)}</small>` : ''}</td><td>${r.html ? r.v : esc(r.v)}</td></tr>`).join('')}</table>` : '';
  const kt = (k.kutip || []).map((x) => `<h3${k.j ? ' class="jw-k"' : ''}>${esc(x.t)}</h3><blockquote>${esc(x.x)}</blockquote>`).join('');
  return `<article class="jw">${chip ? `<div class="jw-u"><span>Dipahami sebagai</span>${k.chips.map((x) => `<b>${esc(x)}</b>`).join('')}</div>` : ''}
    <div class="jw-b">${k.t ? `<h3>${esc(k.t)}</h3>` : ''}${k.j ? `<p class="jw-j">${esc(k.j)}</p>` : ''}${k.sub ? `<p class="jw-s">${esc(k.sub)}</p>` : ''}${k.big ? `<div class="jw-n">${esc(k.big)}${k.u ? `<small>${esc(k.u)}</small>` : ''}</div>` : k.u && baris ? `<p class="jw-s">${esc(k.u[0].toUpperCase() + k.u.slice(1))}</p>` : ''}${baris}${kt}${k.note ? `<p>${esc(k.note)}</p>` : ''}${k.src ? `<p class="jw-src">Sumber: ${esc(k.src)}</p>` : ''}</div>
    <div class="jw-f">${k.acts.map((a, i) => `<a class="btn${i ? '' : ' primary'}" href="${esc(a.h)}" data-pi="${n + i}"${a.x ? ' target="_blank" rel="noopener"' : ''}>${ic(a.i)}${esc(a.t)}</a>`).join('')}</div></article>`;
}
