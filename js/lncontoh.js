// Contoh kasus Perjadin Luar Negeri. Angka hasil dihitung mesin yang sama dengan kalkulator (computeLNJ),
// jadi selalu sama dengan hasil di kalkulator dan ikut tahun anggaran yang dipilih. Jam perjalanan dan tiket
// antarnegara di contoh adalah misalan, bukan data penerbangan.
import { esc, fmt, store, fold, pdRef, Y } from './store.js';
import { ic } from './icons.js';
import { resTable, fmtUsd } from './hitung.js';
import { computeLNJ, lnLoad, lnAnswers, lnjWz } from './luarnegeri.js';
import { betaFb, betaTag } from './beta.js';

const LN_FB = betaFb('Perjadin Luar Negeri');

const O = (o) => ({ a1: 0, a2: 0, b: 0, c: 0, d: 0, ...o });
export const CASES = [
  {
    id: 'dasar', t: 'Seminar 3 hari di Tokyo', tag: 'Kasus dasar',
    story: 'Misalkan dua pegawai PNS golongan III/a (Golongan D) menghadiri seminar 3 hari di Tokyo. Penerbangan Jakarta–Tokyo dan sebaliknya masing-masing 8 jam.',
    learn: ['Jam perjalanan diubah menjadi hari: 8 jam = 1 hari per ruas.', 'Uang harian hari perjalanan paling tinggi 40%; hari kegiatan 100%.'],
    refs: ['lnJam', 'lnUh40'],
    T: { jenis: 'konferensi', dest: [{ kota: 'Tokyo', neg: 'Jepang', h: 3 }], jam: [8, 8], org: O({ d: 2 }) },
  },
  {
    id: 'akom', t: 'Seminar dengan hotel dari panitia', tag: 'Uang harian 30%',
    story: 'Kasus yang sama dengan contoh pertama, tetapi panitia seminar menyediakan hotel bagi peserta.',
    learn: ['Untuk konferensi, pameran, dan training yang akomodasinya disediakan, uang harian selama kegiatan paling tinggi 30%.', 'Uang harian hari perjalanan tetap 40%.'],
    refs: ['lnKet'],
    T: { jenis: 'konferensi', dest: [{ kota: 'Tokyo', neg: 'Jepang', h: 3 }], jam: [8, 8], org: O({ d: 2 }), uhk: 'akom', pk: 30 },
  },
  {
    id: 'berantai', t: 'Kunjungan ke 3 negara', tag: 'Rute berantai',
    story: 'Misalkan satu pegawai Golongan C dan satu pegawai Golongan D berkunjung ke Den Haag (2 hari), lalu Brussel (2 hari), lalu Paris (1 hari). Tiket antarnegara diperkirakan US$150 dan US$120 per orang.',
    learn: ['Tarif uang harian mengikuti negara tempat kegiatan.', 'Tiket ruas pertama dan terakhir diperkirakan ½ tarif pergi-pulang SBM; tiket antarnegara dari perkiraan sendiri karena SBM tidak memuatnya.'],
    refs: ['lnTrans'],
    T: { jenis: 'tusi', dest: [{ kota: 'Den Haag', neg: 'Belanda', h: 2 }, { kota: 'Brussel', neg: 'Belgia', h: 2 }, { kota: 'Paris', neg: 'Perancis', h: 1 }], jam: [18, 3, 3, 17], antar: ['150', '120'], org: O({ c: 1, d: 1 }) },
  },
  {
    id: 'transit', t: 'Harus menginap saat transit', tag: 'Uang harian 100%',
    story: 'Misalkan satu pegawai Golongan C ke New York selama 2 hari kegiatan. Saat berangkat, ia harus menginap di kota transit karena penerbangan lanjutan baru esok hari, dan penginapannya tidak ditanggung maskapai. Perjalanan berangkat 30 jam, pulang 26 jam.',
    learn: ['30 jam = 2 hari dan 26 jam = 2 hari.', 'Ruas yang perlu menginap saat transit mendapat uang harian 100%; ruas lain tetap paling tinggi 40%.'],
    refs: ['lnJam', 'lnUh100'],
    T: { jenis: 'tusi', dest: [{ kota: 'New York', neg: 'Amerika Serikat', h: 2 }], jam: [30, 26], inap: [true, false], org: O({ c: 1 }) },
  },
  {
    id: 'rombongan', t: 'Rombongan pejabat dan staf', tag: 'Golongan dinaikkan',
    story: 'Misalkan seorang Pejabat Eselon I (Golongan A 1.b) berangkat ke sidang 3 hari di Jenewa bersama dua staf Golongan D. Supaya bisa menginap di tempat yang sama, PPK menaikkan golongan uang harian staf satu tingkat ke tarif Golongan C.',
    learn: ['Perjalanan rombongan yang tidak terpisahkan: golongan uang harian dapat dinaikkan supaya menginap di satu tempat (Pasal 15 ayat (4) dan (5)).', 'Kelas pesawat staf tetap mengikuti golongannya sendiri.'],
    refs: ['lnRomb'],
    T: { jenis: 'konferensi', dest: [{ kota: 'Geneva', neg: 'Swiss', h: 3 }], jam: [18, 18], org: O({ a2: 1, d: 2 }), romb: true, naik: { a1: 'A', a2: 'A', b: 'B', c: 'C', d: 'C' } },
  },
  {
    id: 'pasangan', t: 'Suami/istri ikut mendampingi', tag: 'Uang harian 80%',
    story: 'Misalkan seorang Pejabat Eselon II (Golongan B) bertugas 4 hari di Seoul, dan istrinya diizinkan ikut.',
    learn: ['Uang harian istri/suami paling tinggi 80% dari uang harian suami/istrinya.', 'Golongan dan kelas pesawatnya disamakan dengan suami/istrinya.'],
    refs: ['lnKet', 'lnPihak'],
    T: { jenis: 'tusi', dest: [{ kota: 'Seoul', neg: 'Korea Selatan', h: 4 }], jam: [7, 7], org: O({ b: 1 }), pas: true, pasP: 80, pasOrg: O({ b: 1 }) },
  },
  {
    id: 'daerah', t: 'Berangkat dari Surabaya', tag: 'Ruas dalam negeri',
    story: 'Misalkan satu pegawai Golongan D dari kantor di Surabaya mengikuti training 2 hari di Kuala Lumpur, berangkat lewat Jakarta.',
    learn: ['Tiket luar negeri SBM dihitung pergi-pulang dari Jakarta.', 'Perjalanan Surabaya–Jakarta pergi-pulang diperkirakan dengan SBM perjalanan dinas dalam negeri.'],
    refs: ['lnTrans', 'lamp4'],
    T: { jenis: 'training', dest: [{ kota: 'Kuala Lumpur', neg: 'Malaysia', h: 2 }], jam: [3, 3], org: O({ d: 1 }), dn: 'prov', asal: '35.78' },
  },
  {
    id: 'jenazah', t: 'Menjemput jenazah', tag: 'Batas 5 hari, 4 orang',
    story: 'Misalkan dua pegawai Golongan D menjemput jenazah pegawai yang meninggal saat menjalankan tugas negara di Jeddah. Mereka berada di sana 3 hari; perjalanan berangkat dan pulang masing-masing 10 jam.',
    learn: ['Uang harian untuk jenis ini paling lama 5 hari dan paling banyak untuk 4 orang.', '3 hari di Jeddah + 1 hari berangkat + 1 hari pulang = 5 hari, masih dalam batas.', 'Biaya pemetian dan angkutan jenazah dibayar sesuai biaya riil.'],
    refs: ['lnKomp'],
    T: { jenis: 'jenazah', dest: [{ kota: 'Jeddah', neg: 'Saudi Arabia', h: 3 }], jam: [10, 10], org: O({ d: 2 }) },
  },
];

const money = (res) => [res.tot.USD ? fmtUsd(res.tot.USD) : '', res.tot.IDR ? fmt(res.tot.IDR) : ''].filter(Boolean).join(' + ');

export function viewLnContoh(ui) {
  const cards = CASES.map((c, i) => {
    const T = lnLoad(c.T);
    const res = computeLNJ(T, 0);
    const ans = lnAnswers(T);
    const { table, per } = res.ready && res.total ? resTable(res) : { table: '', per: '' };
    return `<article class="card card-pad lx-card" id="${c.id}">
      <div class="lx-h"><span class="lx-n">${i + 1}</span><div><h2>${esc(c.t)}</h2><span class="chip lx-tag">${esc(c.tag)}</span></div></div>
      <p class="lx-story">${esc(c.story)}</p>
      <div class="lx-learn"><b>${ic('circle-help')} Yang ditunjukkan</b><ul>${c.learn.map((x) => `<li>${esc(x)}</li>`).join('')}</ul><div class="kp-pd">${c.refs.map((r) => pdRef(r)).join(' ')}</div></div>
      ${fold(`${ic('list-checks')} Cara mengisinya`, `<ol class="lx-ans">${ans.map((a) => `<li><b>${esc(a.t)}</b><span>${esc(a.sum)}</span></li>`).join('')}</ol>`)}
      <div class="lx-res"><div><small>Perkiraan total (TA ${Y.y})</small><b>${res.ready ? esc(money(res)) : '–'}</b>${res.warn?.length ? `<p class="small lx-warn">${ic('alert')}${res.warn.map(esc).join(' ')}</p>` : ''}</div>
        <button type="button" class="btn primary" data-coba="${c.id}">${ic('calculator')} Coba di kalkulator</button></div>
      ${table ? fold('Rincian hitungan', table + per) : ''}
    </article>`;
  }).join('');
  const html = `<div class="page-head"><h1 class="title">Contoh Kasus Perjadin Luar Negeri ${betaTag('Perjadin Luar Negeri')}</h1>
      <p class="subtitle">Delapan contoh untuk aturan yang paling sering membingungkan. Hasilnya dihitung dengan kalkulator yang sama dan SBM TA ${Y.y}.</p></div>
    <div class="callout warn lx-note">${ic('info')}<div>Contoh ini ilustrasi dan belum diuji terhadap proses bisnis yang sebenarnya. Jam perjalanan dan tiket antarnegara adalah misalan. Cocokkan dengan PMK dan SBM yang berlaku; bila menemukan kesalahan, <a href="${LN_FB}">sampaikan melalui Beri Masukan</a>.</div></div>
    <nav class="lx-toc">${CASES.map((c, i) => `<a href="#/luarnegeri/contoh" data-go="${c.id}"><span>${i + 1}</span>${esc(c.t)}</a>`).join('')}</nav>
    <div class="lx-list">${cards}</div>
    <p class="lx-back"><a class="btn" href="#/luarnegeri">${ic('chevron-left')} Kembali ke Perjadin Luar Negeri</a></p>`;
  const after = () => {
    const root = document.querySelector('.lx-list')?.parentElement;
    root?.addEventListener('click', (e) => {
      const g = e.target.closest('[data-go]');
      if (g) { e.preventDefault(); const el = document.getElementById(g.dataset.go); if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 80, behavior: 'smooth' }); return; }
      const b = e.target.closest('[data-coba]');
      if (!b) return;
      const c = CASES.find((x) => x.id === b.dataset.coba);
      store.set('luarnegeri', lnLoad(c.T));
      lnjWz.set(1);
      location.hash = '#/luarnegeri';
      ui.toast && ui.toast(`Contoh "${c.t}" dimuat ke kalkulator`);
    });
  };
  return { html, after };
}
