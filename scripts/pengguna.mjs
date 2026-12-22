// Angka pemakaian untuk Beranda ("Siapa aja yang bareng kita?"): Senin–Minggu terakhir dari Vercel Web Analytics.
// Dijalankan .github/workflows/pengguna.yml tiap Senin pagi. Butuh VERCEL_TOKEN (secret GitHub), tidak pernah ditulis ke berkas.
// Hari Vercel memakai UTC, jadi satu hari = 07.00–07.00 WIB. Hanya angka gabungan yang disimpan.
import { readFileSync, writeFileSync } from 'node:fs';

const OUT = new URL('../data/pengguna.json', import.meta.url);
const TEAM = 'team_2DmguuSlfjRj31By8nSOxl3n', PROJECT = 'sbm-2027', DAY = 864e5;

// Hitung ringkasan dari baris per hari, per jam (UTC), dan per jenis perangkat
export function ringkas(senin, harian, perJam, alat) {
  const sum = (a) => a.reduce((x, y) => x + y, 0);
  const jam = Array(24).fill(0);
  let malam = 0;
  for (const r of perJam) {
    const h = (new Date(r.timestamp).getUTCHours() + 7) % 24;
    jam[h] += r.pageviews;
    if (h >= 22 || h < 5) malam += r.pageviews;
  }
  const hari = harian.map((r) => r.visitors);
  const dev = (k) => alat.find((r) => r.deviceType === k)?.visitors || 0;
  const pc = dev('desktop'), hp = dev('mobile') + dev('tablet');
  return {
    dari: senin.toISOString().slice(0, 10), sampai: new Date(+senin + 6 * DAY).toISOString().slice(0, 10),
    dibuka: sum(harian.map((r) => r.pageviews)), hari, jam: jam.indexOf(Math.max(...jam)),
    pc: pc + hp ? Math.round((pc / (pc + hp)) * 100) : null, malam, pekan: sum(harian.slice(5).map((r) => r.pageviews)),
  };
}

async function tarik(by, a, b) {
  const q = new URLSearchParams({ projectId: PROJECT, teamId: TEAM, since: a.toISOString(), until: new Date(+b - 1000).toISOString(), limit: '100' });
  q.append('by', by);
  const r = await fetch(`https://api.vercel.com/v1/query/web-analytics/visits/aggregate?${q}`, { headers: { Authorization: `Bearer ${process.env.VERCEL_TOKEN}` } });
  if (!r.ok) throw new Error(`Vercel menjawab ${r.status} untuk "${by}": ${(await r.text()).slice(0, 200)}`);
  return (await r.json()).data;
}

async function main() {
  if (!process.env.VERCEL_TOKEN) throw new Error('VERCEL_TOKEN belum diisi di secret GitHub');
  const now = new Date();
  const hariIni = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const senin = new Date(hariIni - ((now.getUTCDay() + 6) % 7) * DAY - 7 * DAY); // Senin minggu lalu
  const at = (n) => new Date(+senin + n * DAY);
  const harian = await tarik('day', at(0), at(7));
  if (harian.length !== 7) throw new Error(`Harusnya 7 hari, dapat ${harian.length}`);
  // Paling banyak 100 baris per tarikan, jadi 168 jam dibagi dua
  const jam = [...await tarik('hour', at(0), at(4)), ...await tarik('hour', at(4), at(7))];
  const baru = ringkas(senin, harian, jam, await tarik('deviceType', at(0), at(7)));
  if (!baru.dibuka) throw new Error('Angka minggu ini kosong, data lama dipertahankan');
  const teks = JSON.stringify(baru) + '\n';
  if (teks === readFileSync(OUT, 'utf8')) { console.log('Tidak ada perubahan'); return; }
  writeFileSync(OUT, teks);
  console.log(teks);
}
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) main().catch((e) => { console.error(e.message); process.exit(1); });
