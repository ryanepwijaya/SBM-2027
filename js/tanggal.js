// Isian tanggal berangkat–kembali yang mengisi jumlah hari dan malam.
// Hari dihitung termasuk hari berangkat dan hari kembali; malam = jumlah malam di antara keduanya.
// Ini hitungan kalender biasa, angkanya tetap bisa diubah dengan stepper.
import { tip } from './store.js';

const BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const ISO = /^\d{4}-\d{2}-\d{2}$/;
const parse = (s) => { if (!ISO.test(String(s || ''))) return null; const [y, m, d] = s.split('-').map(Number); const t = Date.UTC(y, m - 1, d); return Number.isFinite(t) ? t : null; };

// Nilai tanggal dari luar (tautan berbagi, state lama) dipaksa ke bentuk YYYY-MM-DD atau kosong
export const cleanTgl = (v) => (Array.isArray(v) ? [0, 1].map((i) => (parse(v[i]) != null ? v[i] : '')) : ['', '']);

// { h, m } bila kedua tanggal sah dan kembali ≥ berangkat (paling lama 365 hari), selain itu null
export function hmOf(tgl) {
  const a = parse(tgl?.[0]), b = parse(tgl?.[1]);
  if (a == null || b == null || b < a) return null;
  const n = Math.round((b - a) / 86400000);
  return n > 364 ? null : { h: n + 1, m: n };
}

export function tglTxt(tgl) {
  if (!hmOf(tgl)) return '';
  const [y1, m1, d1] = tgl[0].split('-').map(Number), [y2, m2, d2] = tgl[1].split('-').map(Number);
  if (tgl[0] === tgl[1]) return `${d1} ${BLN[m1 - 1]} ${y1}`;
  if (y1 === y2 && m1 === m2) return `${d1}–${d2} ${BLN[m2 - 1]} ${y2}`;
  if (y1 === y2) return `${d1} ${BLN[m1 - 1]} – ${d2} ${BLN[m2 - 1]} ${y2}`;
  return `${d1} ${BLN[m1 - 1]} ${y1} – ${d2} ${BLN[m2 - 1]} ${y2}`;
}

const TIP = 'Opsional. Isi tanggal berangkat dan kembali, jumlah hari dan malam terisi sendiri: hari dihitung termasuk hari berangkat dan hari kembali, malam adalah jumlah malam di antaranya. Angkanya tetap bisa diubah; bila diubah, tanggal dikosongkan.';

export function tglRow(id, tgl, cls = 'kp-row') {
  const t = cleanTgl(tgl);
  return `<div class="${cls} tg-row"><span class="kp-lbl">Tanggal ${tip(TIP)}</span>
    <div class="tg"><input type="date" class="tg-in" id="${id}A" value="${t[0]}" aria-label="Tanggal berangkat"><span class="tg-sd" aria-hidden="true">s.d.</span><input type="date" class="tg-in" id="${id}B" value="${t[1]}" min="${t[0]}" aria-label="Tanggal kembali"></div>
    <small class="tg-msg muted" id="${id}M" aria-live="polite"></small></div>`;
}

// onDates(tgl, hm): dipanggil setiap tanggal berubah; hm null bila belum lengkap atau tidak sah
export function wireTgl(root, id, onDates) {
  const A = root.querySelector('#' + id + 'A'), B = root.querySelector('#' + id + 'B'), M = root.querySelector('#' + id + 'M');
  if (!A || !B) return;
  const msg = () => {
    const tgl = [A.value, B.value], hm = hmOf(tgl);
    if (M) M.textContent = hm ? `${hm.h} hari ${hm.m} malam` : A.value && B.value ? 'Tanggal kembali harus sama dengan atau sesudah tanggal berangkat' : '';
    return { tgl, hm };
  };
  const on = () => {
    B.min = A.value || '';
    const { tgl, hm } = msg();
    onDates(cleanTgl(tgl), hm);
  };
  A.addEventListener('change', on); B.addEventListener('change', on);
  msg();
}

// Kosongkan isian tanggal di layar (dipakai saat hari/malam diubah manual)
export function clearTgl(root, id) {
  for (const s of ['A', 'B']) { const i = root.querySelector('#' + id + s); if (i) i.value = ''; }
  const M = root.querySelector('#' + id + 'M'); if (M) M.textContent = '';
}
