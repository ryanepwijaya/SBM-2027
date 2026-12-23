// Uji pencarian pintar: node scripts/uji_cari.mjs [2026]
// Tiap baris: kalimat awam | sasaran yang benar. Sasaran: e:<kunci entri>, a:<kunci alat>, p:<nomor pasal>, d:<id tempat|negara> (rencana dinas), t:<judul kartu, spasi jadi _>. Akhiran @2027: hanya diuji di TA 2027.
// Dianggap ketemu bila salah satu sasaran ada di kartu, pilihan, atau 3 hasil terkait. Gagal bila di bawah 95%.
import { readFileSync } from 'node:fs';
const root = new URL('../', import.meta.url), TH = process.argv[2] === '2026' ? 2026 : 2027;
const ls = new Map();
Object.assign(globalThis, {
  localStorage: { getItem: (k) => ls.get(k) ?? null, setItem: (k, v) => ls.set(k, v), removeItem: (k) => ls.delete(k), key: () => null, length: 0 },
  document: { documentElement: { dataset: {} }, createElement: () => ({}), addEventListener() {} }, window: globalThis,
  location: { search: TH === 2026 ? '?tahun=2026' : '', hash: '', pathname: '/' }, history: { replaceState() {} },
  matchMedia: () => ({ matches: false }),
  fetch: async (u) => ({ ok: true, json: async () => JSON.parse(readFileSync(new URL(u, root), 'utf8')) }),
});
const { loadData, S } = await import('../js/store.js');
const { loadWilayah } = await import('../js/rute.js');
const { loadPasal } = await import('../js/pasal.js');
const { ENTRIES } = await import('../js/catalog.js');
const { paham, baca } = await import('../js/paham.js');
const { ATURAN, AWAM, PILIHAN } = await import('../js/paham-kamus.js');
await loadData(); await loadWilayah(); await loadPasal();

const src = readFileSync(new URL('js/app.js', root), 'utf8');
const alat = new Map([...src.matchAll(/\{ k: '([a-z]+)', h: '(#\/[^']*)', t: '([^']*)', i: '([a-z-]+)'(?:, s: '[^']*')?(?:, beta: true)?, d: '([^']*)'/g)].map((m) => [m[1], { h: m[2], t: m[3], i: m[4], d: m[5] }]));

const UJI = readFileSync(new URL('uji_cari.txt', import.meta.url), 'utf8').split('\n').map((x) => x.trim()).filter((x) => x && !x.startsWith('#') && !(TH === 2026 && x.endsWith('@2027'))).map((x) => x.replace(/\s*@2027$/, '')).map((x) => x.split('|').map((y) => y.trim()));
let ok = 0, atas = 0; const gagal = [];
for (const [q, want] of UJI) {
  const h = paham(q, alat);
  const has = [];
  for (const k of h ? h.kartu : []) { if (k.t) has.push('t:' + k.t.replace(/ /g, '_')); for (const a of k.acts) has.push(a.h); for (const x of k.kutip || []) has.push('p:' + x.no); if (h.jenis === 'dinas') has.push('d:' + (h.c.negara ? h.c.negara.n : h.c.ke.id)); if (k.chips.includes('Kelas pesawat')) has.push('p:kelas'); }
  const utama = has.length;
  for (const x of h ? [...h.pilihan, ...h.terkait.slice(0, 3), ...h.saran.slice(0, 3)] : []) has.push(x.h);
  const cocok = (w, l) => l.some((x) => {
    if (w.startsWith('e:')) { const e = ENTRIES.find((y) => y.key === w.slice(2)); if (!e) throw new Error('kunci entri salah: ' + w); return x.startsWith(`#/b/${e.butir}?t=${e.table}`); }
    if (w.startsWith('a:')) { const t = alat.get(w.slice(2)); if (!t) throw new Error('kunci alat salah: ' + w); return x === t.h || x.startsWith(t.h + '?'); }
    return x === w || (w.startsWith('t:') && w.endsWith('_=_') && x.startsWith(w));
  });
  const ws = want.split(/\s+/);
  const kena = ws.some((w) => cocok(w, has));
  if (kena) ok++; if (ws.some((w) => cocok(w, has.slice(0, Math.max(utama, 1)))) || (kena && h.jenis === 'pilihan')) atas++;
  if (!kena) gagal.push(`${q}  → harusnya ${want}; dapat ${h ? h.jenis + ' ' + has.slice(0, 3).join(' , ') : 'kosong'}   [${baca(q).teks}]`);
}
// Kamus tidak boleh menunjuk ke entri, alat, atau pasal yang tidak ada
const { kutip } = await import('../js/pasal.js');
const rusak = [];
for (const k of Object.keys(AWAM)) if (!ENTRIES.some((e) => e.key === k)) rusak.push('AWAM ' + k);
for (const g of PILIHAN) for (const o of g.o) if (o[0] === 'e' ? !ENTRIES.some((e) => e.key === o[1]) : o[0] === 'a' && !alat.has(o[1])) rusak.push('PILIHAN ' + o[1]);
for (const a of ATURAN) for (const s of ['p', 'ln']) for (const x of a[s] || []) if (!kutip(s === 'ln' ? 'ln' : 'dn', ...x)) rusak.push(`ATURAN ${a.n} ${x}`);
// Tanya jawab: sumbernya harus ketemu, kunci tabel/alat harus ada, dan setiap angka di ringkasan harus ada di kutipannya
const { TANYA, ISTILAH, RINGKAS } = await import('../js/paham-tanya.js');
const { kutipTanya } = await import('../js/paham.js');
const KATA = { satu: 1, dua: 2, tiga: 3, empat: 4, lima: 5, enam: 6, tujuh: 7, delapan: 8, sembilan: 9, sepuluh: 10 };
const angka = (t) => new Set([...(t.replace(/,00\b/g, '').match(/\d+(?:[.,]\d+)*/g) || []).map((x) => x.replace(/[.,]/g, '')), ...t.toLowerCase().split(/[^a-z]+/).filter((x) => KATA[x]).map((x) => String(KATA[x]))]);
const cekJ = (nama, j, kt) => { const ada = angka(kt.map((k) => k.t + ' ' + k.x).join(' ')); for (const x of (j.match(/\d+(?:[.,]\d+)*/g) || [])) if (!ada.has(x.replace(/[.,]/g, ''))) rusak.push(`angka ${x} tidak ada di kutipan: ${nama}`); };
let nSumber = 0, nJawab = 0; const parBab = new Set(), butirBab = new Set(), pasalBab = new Set();
for (const q of [...TANYA, ...ISTILAH]) {
  const nm = q.q || q.t, kt = kutipTanya(q);
  if (q.e && !ENTRIES.some((e) => e.key === q.e)) rusak.push('kunci e ' + nm);
  if (q.a && !alat.has(q.a)) rusak.push('kunci a ' + nm);
  if (!kt) { if (TH === 2027 || process.argv.includes('--sumber')) (TH === 2027 ? rusak : gagal).push(`sumber tidak ada TA ${TH}: ${nm}`); continue; }
  if (q.q && !(paham(q.q, alat).kartu[0] || {}).j) rusak.push('judul tidak menjawab dirinya: ' + nm); if (q.q && paham(q.q, alat).kartu[0].t !== q.q) rusak.push('judul nyasar: ' + nm);
  nJawab++; nSumber += kt.length; cekJ(nm, typeof q.j === 'string' ? q.j : q.j[TH], kt);
  for (const [id, ...pt] of q.x || []) { butirBab.add(id); pt.forEach((s) => parBab.add(id + S.butir[id].pen.findIndex((z) => z.x.includes(s)))); }
  for (const k of kt) if (k.no) pasalBab.add(k.pdf.split('#')[0] + k.no);
}
for (const a of ATURAN) { const r = RINGKAS[a.n]; if (!r) { rusak.push('RINGKAS ' + a.n); continue; } [['p', 1], ['ln', 2]].forEach(([s, i]) => { if (a[s] && r[i]) cekJ(a.n + ' ' + s, r[i], a[s].map((x) => kutip(s === 'ln' ? 'ln' : 'dn', ...x))); else if (a[s] && !r[i]) rusak.push('RINGKAS kosong ' + a.n + ' ' + s); }); }
console.log(`Tanya jawab: ${nJawab} jawaban, ${nSumber} kutipan, ${parBab.size} paragraf Penjelasan dari ${butirBab.size} butir, ${pasalBab.size} pasal`);
// Angka di kartu harus sama persis dengan sel tabel: semua tabel per provinsi × provinsi, plus kolom yang disebut
const { moneyTxt, valueCols } = await import('../js/store.js');
let nAngka = 0;
const cekAngka = (q, key, nilai) => {
  const h = paham(q, alat), k = h && h.kartu[0]; if (!k) { rusak.push(`angka "${q}" tidak berkartu`); return; }
  const ada = [k.big, ...(k.rows || []).map((r) => r.v)].filter(Boolean);
  nAngka++;
  if (ada.length !== nilai.length || nilai.some((v) => !ada.includes(v))) rusak.push(`angka "${q}": ${ada} ≠ ${nilai}`);
};
const TB = { 'uh-dn': 'uang harian', penginapan: 'hotel', taksi: 'taksi bandara', 'konsumsi-diklat': 'konsumsi diklat', 'sewa-gedung': 'sewa gedung', 'honor-satpam': 'gaji honorer', 'pakaian-dinas': 'seragam', 'pemeliharaan-gedung': 'pemeliharaan gedung', 'sewa-insidentil': 'sewa mobil harian', 'daya-tahan-tubuh': 'extra fooding', 'inventaris-pegawai': 'meja kursi' };
for (const [key, kata] of Object.entries(TB)) {
  const e = ENTRIES.find((x) => x.key === key), t = S.butir[e.butir].tables[e.table], vc = valueCols(t);
  for (const p of S.provList) { const r = t.rows.find((x) => x.v && x.p === p.id); if (r) cekAngka(`${kata} ${p.nama}`, key, vc.map((i) => moneyTxt(t, r.n[i]))); }
}
{
  const t = S.butir['L1-36'].tables[0], [mk, sn] = valueCols(t), nas = t.rows.find((x) => x.v && !x.p), ti = S.butir['L1-27'].tables[0], vi = valueCols(ti);
  for (const p of S.provList) {
    const r = t.rows.find((x) => x.v && x.p === p.id), h = ti.rows.find((x) => x.v && x.p === p.id);
    cekAngka(`snack rapat ${p.nama}`, 'konsumsi-rapat', [moneyTxt(t, r.n[sn]), moneyTxt(t, nas.n[sn])]);
    cekAngka(`makan rapat ${p.nama}`, 'konsumsi-rapat', [moneyTxt(t, r.n[mk]), moneyTxt(t, nas.n[mk])]);
    [['eselon 1', 0], ['eselon 2', 1], ['eselon 3', 2], ['golongan 4', 2], ['eselon 4', 3], ['golongan 3', 3], ['golongan 2', 3]].forEach(([k, i]) => cekAngka(`hotel ${p.nama} ${k}`, 'penginapan', [moneyTxt(ti, h.n[vi[i]])]));
  }
}
console.log(`Angka dicocokkan: ${nAngka} kartu`);
console.log(gagal.join('\n'));
const pct = (n) => ((n / UJI.length) * 100).toFixed(1) + '%';
console.log(`TA ${TH}: ${UJI.length} kalimat, ketemu ${ok} (${pct(ok)}), jawaban utama ${atas} (${pct(atas)})`, rusak.length ? '\nRUSAK: ' + rusak.join('; ') : '');
if (process.argv.includes('--aturan')) for (const a of ATURAN) for (const s of ['p', 'ln']) for (const x of a[s] || []) { const k = kutip(s === 'ln' ? 'ln' : 'dn', ...x); console.log(`\n# ${a.n}\n${k.t}\n${k.x.slice(0, 260)}`); }
process.exit(ok / UJI.length < 0.95 || rusak.length ? 1 : 0);
