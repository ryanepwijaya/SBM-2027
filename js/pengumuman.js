// Halaman Pengumuman: daftar (#/pengumuman) dan rinciannya (#/pengumuman/<id>). Beranda menampilkan yang utama, lalu yang terbaru.
// Pengumuman baru: tambah di awal SEMUA dan isi rinciannya di ISI. Titik penanda muncul lagi dengan sendirinya.
// Pendaftaran penguji lewat DM Threads seperti Beri Masukan: pesan disusun di sini, disalin, lalu ditempel pengguna. Tidak ada data yang dikirim.
import { esc, store } from './store.js';
import { ic } from './icons.js';

// Terbaru di atas. utama: true = selalu tampil paling atas dan besar di Beranda, walau ada yang lebih baru.
const SEMUA = [
  {
    id: 'tampilan-baru', tgl: '22 Desember 2026', t: 'Cek SBM Tampil Baru', i: 'sparkles',
    d: 'Beranda, menu, dan tombolnya ditata ulang. Alatnya juga bertambah. Ini semua yang baru sejak 12 Desember.',
  },
  {
    id: 'pencarian-pintar', tgl: '22 Desember 2026', t: 'Pencarian Sekarang Paham Bahasamu', i: 'search',
    d: 'Ketik seperti nanya ke teman, misalnya “nginep di jogja gol 3” atau “tiket hilang gimana”.',
  },
  {
    id: 'penguji', utama: true, tgl: '22 Desember 2026', t: 'Dicari: Teman-teman Penguji Cek SBM', i: 'users',
    d: 'Beberapa menu perlu diuji oleh yang paham proses bisnisnya: Perjadin Luar Negeri, Dinas Pindah, Paket Kegiatan, Hitung Lembur, dan Hitung Pemeliharaan.',
  },
].map((x) => ({ ...x, h: '#/pengumuman/' + x.id }));
export const PENGUMUMAN = [...SEMUA.filter((x) => x.utama), ...SEMUA.filter((x) => !x.utama)];
export const pgmSeen = () => store.get('seenpgm', '') === SEMUA[0].id; // titik penanda mengikuti yang terbaru, bukan yang utama
const lihat = (onSeen) => { if (!pgmSeen()) { store.set('seenpgm', SEMUA[0].id); onSeen(); } };

const kepala = (p) => `<a class="pgm-back" href="#/pengumuman">${ic('chevron-left')} Semua pengumuman</a>
  <article class="card card-pad pgm"><p class="pgm-date">${ic('calendar')} ${p.tgl}</p><h1 class="pgm-t">${esc(p.t)}</h1>`;
const butir = (l) => `<ul>${l.map((x) => `<li>${x}</li>`).join('')}</ul>`;
const CONTOH = [
  ['Cari angka', ['nginep di jogja buat gol 3 brp ya', 'gaji ob jakarta', 'snack rapat bandung']],
  ['Hitung dinas', ['berapa duit dinas ke surabaya 3 hari', 'dinas ke tokyo 5 hari']],
  ['Tanya aturan', ['tiket hilang gimana', 'rapat online boleh pesan snack', 'narasumber dari kantor sendiri dapat honor gak', 'mutasi jarak 40 km']],
  ['Tanya arti', ['apa itu lumpsum', 'arti OJ']],
  ['Kalimat umum', ['uang rapat', 'servis mobil dinas']],
  ['Salah ketik', ['uang haryan surabya', 'penginpan bandng']],
];
const ISI = {
  'tampilan-baru': () => `<p>Cek SBM ditata ulang supaya yang sering kamu pakai lebih dekat. Alamatnya tetap sama, dan favoritmu tidak hilang.</p>
    <p><a class="btn primary" href="#/?video=tampilan-baru">${ic('presentation')} Tonton videonya</a></p>
    <h3>Tampilan</h3>${butir([
    '<b>Beranda baru:</b> video, papan pengumuman, dan angka pemakaian minggu lalu.',
    '<b>Bilah bawah di komputer:</b> tombol sidebar, Favorit, kotak cari, Masukan &amp; Dukungan, Pengumuman, mode gelap, dan kalkulator jadi satu baris.',
    '<b>Lima tempat favorit</b> di bilah bawah. Klik <b>+</b>, pilih alatnya, selesai. Di HP, favorit ada di Beranda.',
    '<b>Kalkulator</b> di komputer sekarang selalu ada di pojok kanan bawah.',
  ])}
    <h3>Pencarian</h3>${butir([
    '<b>Paham bahasa sehari-hari,</b> termasuk singkatan dan salah ketik. <a href="#/pengumuman/pencarian-pintar">Lihat contohnya</a>.',
    '<b><a href="#/pasal">Cari Pasal Perjalanan Dinas</a>:</b> cari bunyi PMK perjalanan dinas dalam negeri dan luar negeri, lengkap dengan halaman PDF-nya.',
  ])}
    <h3>Alat baru</h3>${butir([
    '<b><a href="#/luarnegeri">Perjadin Luar Negeri</a></b> (Beta): isian bertahap untuk 1 sampai 3 negara, dengan penjelasan di tiap langkah dan <a href="#/luarnegeri/contoh">contoh kasus</a>.',
    '<b><a href="#/pindah">Dinas Pindah</a></b> (Beta): sekarang bisa untuk pindah ke, dari, dan antarperwakilan di luar negeri.',
  ])}
    <h3>Alat yang disempurnakan</h3>${butir([
    '<b><a href="#/alat/kegiatan">Paket Kegiatan</a></b> (Beta): jumlah paket dan hari uang harian diisi terpisah, ada hari tambahan sebelum atau sesudah kegiatan, dan ada transpor peserta.',
    '<b>Tanggal otomatis:</b> isi tanggal berangkat dan kembali, jumlah hari dan malam terhitung sendiri. Ada di Hitung Perjalanan, Uji Perjalanan, dan Perjadin (banyak asal).',
    '<b>Bagikan:</b> kirim hitunganmu lewat tautan. Isiannya ikut di dalam tautan, tidak disimpan di server.',
    '<b>Favorit untuk alat bantu:</b> ketuk bintang di kepala halaman alat.',
  ])}
    <h3>Lainnya</h3>${butir([
    '<b>Tanda Beta</b> di menu yang masih diuji, dengan tombol Masukan di halamannya.',
    '<b>Halaman Pengumuman,</b> yang sedang kamu baca ini.',
    'Perbaikan salah ketik pada beberapa bunyi pasal di Cari Pasal.',
  ])}
    <div class="pgm-soc">${ic('megaphone')}<div><b>Ada yang hilang atau bikin bingung?</b><p>Bilang aja lewat <a href="#/lainnya/masukan">Masukan &amp; Dukungan</a>. Tata letaknya masih bisa disesuaikan.</p></div></div>`,
  'pencarian-pintar': () => `<p>Dulu kamu harus tahu istilah resminya. Sekarang cukup ketik seperti nanya ke teman, lalu angkanya muncul langsung di kotak cari, lengkap dengan sumbernya.</p>
    <p><a class="btn primary" href="#/?video=pencarian-pintar">${ic('presentation')} Tonton videonya</a></p>
    <h3>Coba klik salah satu</h3>
    <div class="pgm-ct">${CONTOH.map(([t, l]) => `<div><b>${t}</b>${l.map((q) => `<a href="#/cari?q=${encodeURIComponent(q)}">${ic('search')}<span>${esc(q)}</span></a>`).join('')}</div>`).join('')}</div>
    <h3>Yang bisa dibacanya</h3>${butir([
    '<b>Tempat:</b> provinsi, kabupaten/kota, dan negara. Kota otomatis dicocokkan ke provinsinya.',
    '<b>Golongan, eselon, lama dinas, dan jumlah orang.</b> Isian ini ikut terbawa ke Hitung Perjalanan.',
    '<b>Pertanyaan aturan:</b> dijawab singkat, lalu ditampilkan bunyi asli PMK atau KMK-nya beserta halaman PDF. Yang jadi pegangan tetap bunyi aslinya.',
    '<b>Arti istilah dan satuan,</b> misalnya lumpsum, detasering, atau OJ.',
    '<b>Kalimat yang masih umum:</b> dia bertanya balik, tidak asal menebak.',
  ])}
    <h3>Perlu kamu tahu</h3>${butir([
    'Tanpa AI. Angkanya diambil dari tabel SBM yang sama dengan yang kamu buka di menu.',
    'Ketikanmu diproses di perangkatmu dan tidak dikirim ke mana-mana.',
    'Belum sempurna. Lihat baris <b>Dipahami sebagai</b> di atas jawabannya. Kalau meleset, ketuk <b>Laporkan pencarian ini</b>.',
  ])}`,
};

export function viewPengumuman(o) {
  const p = PENGUMUMAN.find((x) => x.id === o.id);
  if (p && p.id === 'penguji') return viewPenguji(o, p);
  if (p) return { html: `${kepala(p)}${ISI[p.id]()}</article>`, after: () => lihat(o.onSeen) };
  return {
    html: `<div class="page-head"><h1 class="title">Pengumuman</h1></div>
    <div class="card list pgm-list">${PENGUMUMAN.map((x) => `<a class="li" href="${x.h}"><span class="li-ico">${ic(x.i)}</span><div class="grow"><div class="t">${esc(x.t)}</div><div class="d">${esc(x.d)}</div><small>${x.tgl}</small></div>${ic('chev', 'chev')}</a>`).join('')}</div>`,
    after: () => lihat(o.onSeen),
  };
}

function viewPenguji({ $, $$, toast, copy, menus, author, authorLink, site, ver, onSeen }, p) {
  const html = `${kepala(p)}
    <p>Halo teman-teman! Beberapa menu Cek SBM perlu diuji oleh orang yang paham proses bisnisnya. Kalau kamu sehari-hari mengerjakan salah satunya, bantuanmu berarti banget.</p>
    <h3>Menu yang diuji</h3>
    <div class="pgm-menus">${menus.map((m) => `<a href="${m.h}">${ic(m.i)}<span>${esc(m.t)}</span>${ic('chevron-right')}</a>`).join('')}</div>
    <h3>Syarat</h3>
    <ul><li>Paham alur proses bisnisnya, atau mengerjakannya sehari-hari.</li><li>Boleh pilih satu menu saja.</li></ul>
    <h3>Yang dinilai</h3>
    <ul>
      <li><b>Alur:</b> urutan pengisiannya sudah sesuai praktik?</li>
      <li><b>Hitungan:</b> tarif, volume, dan hasilnya sudah benar?</li>
      <li><b>Kelengkapan:</b> ada komponen yang kurang atau tidak perlu?</li>
      <li><b>Kemudahan:</b> tampilannya enak dipakai dan istilahnya mudah dipahami?</li>
    </ul>
    <h3>Aturan diskusi</h3>
    <ul>
      <li>Acuannya regulasi nasional, yaitu PMK dan KMK, bukan kebijakan kantor masing-masing.</li>
      <li>Kalau mengoreksi hitungan atau aturan, sebutkan pasal atau lampirannya ya.</li>
      <li>Pakai data contoh. Jangan kirim data pegawai atau dokumen kantor.</li>
    </ul>
    <div class="pgm-soc">${ic('hand-heart')}<div><b>Dari kita, untuk kita</b><p>Cek SBM adalah proyek sosial. Tidak ada bayaran untuk penguji. Semuanya sukarela, supaya alat ini makin bermanfaat buat kita semua.</p></div></div>
  </article>
  <h2 class="group-title sec-h">${ic('users')} Daftar jadi penguji</h2>
  <div class="card card-pad fb-form">
    <p class="fb-lead">Pilih menu yang mau kamu uji. Boleh lebih dari satu.</p>
    <div class="pgm-pick" role="group" aria-label="Menu yang mau diuji">${menus.map((m, i) => `<label class="iv-lock"><input type="checkbox" data-pgm="${i}"><span>${esc(m.t)}</span></label>`).join('')}</div>
    <label class="fb-f fb-wide"><span>Cerita sedikit, biasanya kamu ngerjain apa? <small class="muted">(opsional)</small></span><textarea class="fb-in" id="pgmExp" rows="3" maxlength="600" placeholder="Santai aja, mis. sering bantu ngurus SPD di kantor. Nama kantor tidak perlu disebut."></textarea></label>
    <div class="fb-prev"><div class="fb-prev-h">${ic('file-text')} Pratinjau pesan</div><pre id="pgmPrev"></pre></div>
    <div class="fb-acts">
      <button class="btn primary" id="pgmSend" type="button">${ic('external-link')} Daftar lewat DM Threads</button>
      <button class="btn" id="pgmCopy" type="button">${ic('copy')} Salin pesan saja</button>
    </div>
    <p class="fb-how">Tombol di atas menyalin pesan lalu membuka profil Threads ${authorLink()}: ketuk <b>Kirim pesan</b>, lalu tempel.</p>
  </div>`;
  const after = () => {
    lihat(onSeen);
    const picked = () => $$('[data-pgm]').filter((c) => c.checked).map((c) => menus[Number(c.dataset.pgm)].t);
    const exp = () => $('#pgmExp').value.trim();
    const msg = () => ['[Daftar Penguji Cek SBM]', `Menu: ${picked().join(', ') || '(belum dipilih)'}`, ...(exp() ? [`Cerita: ${exp()}`] : []), '', `Dikirim dari ${site} · versi ${ver}`].join('\n');
    const draw = () => { $('#pgmPrev').textContent = msg(); };
    const ready = () => {
      if (!picked().length) { toast('Pilih menu yang mau diuji dulu'); $('[data-pgm]').focus(); return false; }
      return true;
    };
    $$('[data-pgm]').forEach((c) => c.addEventListener('change', draw));
    $('#pgmExp').addEventListener('input', draw);
    $('#pgmCopy').onclick = () => { if (ready()) copy(msg(), 'Pesan disalin'); };
    $('#pgmSend').onclick = () => {
      if (!ready()) return;
      copy(msg(), 'Pesan disalin. Tempel di DM Threads.');
      window.open(author.url, '_blank', 'noopener');
    };
    draw();
  };
  return { html, after };
}
