// Bagikan isian alat bantu lewat tautan. Tanpa server: isian dikodekan di bagian # tautan
// (#/alat?bagi=…), yang tidak pernah dikirim peramban ke server. Skrip kecil di <head> memindahkan
// nilai bagi= ke window.__bagi dan menghapusnya dari alamat sebelum skrip statistik membaca URL.
// Isian dari tautan dianggap tidak tepercaya: dipaksa mengikuti bentuk isian bawaan tiap alat.
import { S, Y, DEFAULT_YEAR, store } from './store.js';
import { KP, KP_DEFAULT } from './hitung.js';
import { resolve } from './rute.js';
import { DEF as UJI_DEF, ujiWz } from './uji.js';
import { DEF as TJ_DEF, tujuanWz } from './tujuan.js';
import { DEF as PD_DEF, pindahWz } from './pindah.js';
import { DEF as LN_DEF, lnjWz, fixLN } from './luarnegeri.js';
import { DEF as MS_DEF, MS, reloadMS } from './massal.js';

const BAD_KEY = /[<>"'`&\\]/;
const cleanStr = (s) => String(s).slice(0, 200).replace(/[<>"'`\\]/g, '');
const clone = (v) => JSON.parse(JSON.stringify(v));

// Nilai sederhana (untuk isian berbentuk peta, mis. riil per komponen)
function prim(v) {
  if (typeof v === 'string') return cleanStr(v);
  if (typeof v === 'number') return Number.isFinite(v) ? v : undefined;
  if (typeof v === 'boolean') return v;
  return undefined;
}
// Paksa nilai v mengikuti bentuk templat t
function shape(t, v, depth = 0) {
  if (depth > 6) return clone(t);
  if (Array.isArray(t)) {
    if (!Array.isArray(v)) return clone(t);
    const item = t[0];
    if (item === undefined) return v.slice(0, 300).map((x) => (x && typeof x === 'object' ? looseObj(x, depth + 1) : prim(x))).filter((x) => x !== undefined);
    return v.slice(0, 300).map((x) => shape(item, x, depth + 1));
  }
  if (t && typeof t === 'object') {
    if (!v || typeof v !== 'object' || Array.isArray(v)) return clone(t);
    if (!Object.keys(t).length) return looseObj(v, depth + 1);
    const o = clone(t);
    for (const k of Object.keys(t)) if (Object.prototype.hasOwnProperty.call(v, k)) o[k] = shape(t[k], v[k], depth + 1);
    return o;
  }
  if (t === null) return typeof v === 'string' ? cleanStr(v) : null;
  if (typeof v !== typeof t) return t;
  return typeof v === 'string' ? cleanStr(v) : typeof v === 'number' ? (Number.isFinite(v) ? v : t) : v;
}
// Objek tanpa templat (peta): kunci aman, nilai sederhana atau objek kecil
function looseObj(v, depth) {
  const o = {};
  let n = 0;
  for (const [k, x] of Object.entries(v)) {
    if (++n > 400) break;
    if (!k || k.length > 200 || BAD_KEY.test(k) || k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
    const c = x && typeof x === 'object' && !Array.isArray(x) && depth < 5 ? looseObj(x, depth + 1) : Array.isArray(x) ? x.slice(0, 50).map(prim).filter((y) => y !== undefined) : prim(x);
    if (c !== undefined) o[k] = c;
  }
  return o;
}

const ys = () => Y.y;
// Kode tempat harus dikenal; kode asing diganti bawaan (asal) atau dikosongkan (tujuan)
const okPlace = (id) => { try { return !!id && !!resolve(id); } catch { return false; } };
const fixPlace = (o, k, dflt) => { if (o[k] && !okPlace(o[k])) o[k] = dflt; };
const FIX = {
  hitung: (v) => { fixPlace(v, 'dari', 'jakarta'); fixPlace(v, 'ke', ''); fixPlace(v, 'sahId', ''); },
  uji: (v) => { fixPlace(v, 'dari', 'jakarta'); fixPlace(v, 'ke', ''); },
  tujuan: (v) => { fixPlace(v, 'asal', 'jakarta'); v.dest = v.dest.filter((d) => !d.id || okPlace(d.id)); if (!v.dest.length) v.dest = TJ_DEF().dest; },
  pindah: (v) => { fixPlace(v, 'asal', 'jakarta'); fixPlace(v, 'ke', ''); },
  massal: (v) => { fixPlace(v, 'ke', ''); v.asal = v.asal.filter((a) => a && okPlace(a.id)); },
  luarnegeri: (v) => { fixLN(v); },
};
// Alat yang bisa dibagikan: alamat, judul, ambil/pasang isian
const TOOLS = {
  hitung: {
    t: 'Hitung Perjalanan', h: '#/hitung',
    get: () => { const s = clone(KP); delete s.kurs; return { s, w: KP.wz }; },
    set: (s) => {
      const keep = { kurs: KP.kurs };
      const v = shape(KP_DEFAULT, s);
      if (!['dn', 'dk'].includes(v.lingkup)) v.lingkup = 'dn';
      if (!['lk', 'diklat'].includes(v.jenis)) v.jenis = 'lk';
      v.hari = Math.max(1, Math.min(365, Math.round(v.hari) || 1)); v.malam = Math.max(0, Math.min(v.hari, Math.round(v.malam) || 0));
      for (const k of Object.keys(v.org)) v.org[k] = Math.max(0, Math.min(999, Math.round(v.org[k]) || 0));
      v.wz = v.wz === 2 ? 2 : 1;
      FIX.hitung(v);
      Object.assign(KP, v, keep);
    },
  },
  uji: { t: 'Uji Perjalanan', h: '#/uji', key: 'uji', def: UJI_DEF, wz: ujiWz },
  massal: {
    t: 'Perjadin (banyak asal)', h: '#/massal',
    get: () => ({ s: clone(MS) }),
    set: (s) => { const v = shape(MS_DEF, s); FIX.massal(v); v.v = 1; v.step = [1, 2, 3, 4].includes(v.step) ? v.step : 1; store.set('massal', v); reloadMS(); },
  },
  tujuan: { t: 'Perjadin (banyak tujuan)', h: '#/tujuan', key: 'tujuan', def: TJ_DEF, wz: tujuanWz },
  pindah: { t: 'Dinas Pindah', h: '#/pindah', key: 'pindah', def: PD_DEF, wz: pindahWz },
  luarnegeri: { t: 'Perjadin Luar Negeri', h: '#/luarnegeri', key: 'luarnegeri', def: LN_DEF, wz: lnjWz },
  'alat/invoice': { t: 'Hitung Invoice', h: '#/alat/invoice', key: 'invoice', def: () => ({ rows: [{ v: '', h: '', f: '1' }], lock: false, order: ['v'] }) },
  'alat/pajak': { t: 'Kalkulator Pajak', h: '#/alat/pajak', key: 'pajak', def: () => ({ n: 0, dari: null, incl: false, pot: {} }) },
  'alat/honor': { t: 'Hitung Honorarium', h: '#/alat/honor', key: 'honor', def: () => ({ rows: [{ st: 'np', o: '1', v: '', t: '' }], netto: false, lock: false, lockV: '1' }) },
  'alat/lembur': { t: 'Hitung Lembur', h: '#/alat/lembur', key: 'lembur', def: () => ({ rows: [{ st: 'g3', o: '1', h: '', j: '', lb: false }] }) },
  'alat/pemeliharaan': { t: 'Pemeliharaan & Operasional', h: '#/alat/pemeliharaan', key: () => `pemeliharaan:${ys()}`, def: () => ({ prov: 'dki', q: {}, months: {} }), prov: true },
  'alat/kegiatan': {
    t: 'Paket Kegiatan', h: '#/alat/kegiatan', key: () => `paket:${ys()}`, prov: true,
    def: () => ({ prov: 'dki', mode: 'luar', jenis: 'biasa', q: {}, months: {}, peserta: '', rapat: '1', makan: '1', snack: '1', paket: 'fullboard', hari: '1', tier: ['', '', ''], gedung: false, ghari: '1' }),
  },
};
const keyOf = (T) => (typeof T.key === 'function' ? T.key() : T.key);

export const shareKeyOf = (parts) => {
  const k = parts[0] === 'alat' ? `alat/${parts[1]}` : parts[0];
  return TOOLS[k] ? k : null;
};

// ---------- pengodean: JSON → deflate (bila didukung) → base64url ----------
const b64u = (bytes) => { let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const unb64u = (s) => { let b = s.replace(/-/g, '+').replace(/_/g, '/'); while (b.length % 4) b += '='; const bin = atob(b); const out = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i); return out; };
async function pipe(bytes, stream) { return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer()); }
async function encode(obj) {
  const raw = new TextEncoder().encode(JSON.stringify(obj));
  if (typeof CompressionStream === 'function') { try { return 'z' + b64u(await pipe(raw, new CompressionStream('deflate-raw'))); } catch { /* lanjut tanpa kompresi */ } }
  return 'j' + b64u(raw);
}
async function decode(s) {
  if (typeof s !== 'string' || s.length < 2 || s.length > 20000 || !/^[zj][A-Za-z0-9_-]+$/.test(s)) return null;
  let bytes = unb64u(s.slice(1));
  if (s[0] === 'z') {
    if (typeof DecompressionStream !== 'function') return null;
    bytes = await pipe(bytes, new DecompressionStream('deflate-raw'));
  }
  if (bytes.length > 200000) return null;
  return JSON.parse(new TextDecoder().decode(bytes));
}

// Tautan untuk isian alat saat ini
export async function shareLink(k) {
  const T = TOOLS[k];
  const g = T.get ? T.get() : { s: store.get(keyOf(T), null), w: T.wz?.get() };
  const data = await encode({ v: 1, t: k, y: Y.y, s: g.s ?? {}, ...(g.w ? { w: g.w } : {}) });
  return `${location.origin}${location.pathname}${Y.y === DEFAULT_YEAR ? '' : `?tahun=${Y.y}`}${T.h}?bagi=${data}`;
}

// Pasang isian dari tautan; kembalikan alamat alat, atau null bila tautan rusak
export async function openShared(raw) {
  let p;
  try { p = await decode(decodeURIComponent(raw)); } catch { return null; }
  if (!p || typeof p !== 'object' || p.v !== 1 || !TOOLS[p.t]) return null;
  const T = TOOLS[p.t];
  try {
    if (T.set) T.set(p.s);
    else {
      const v = shape(T.def(), p.s);
      if (T.prov && !S.prov[v.prov]) v.prov = 'dki';
      FIX[p.t]?.(v);
      store.set(keyOf(T), v);
      if (T.wz && Number.isFinite(p.w)) T.wz.set(p.w);
    }
  } catch (e) { console.error(e); return null; }
  return T.h;
}

export const shareTitle = (k) => TOOLS[k]?.t || 'Cek SBM';
