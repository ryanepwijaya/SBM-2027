// Halaman Pengumuman (#/pengumuman). Isi sekarang: ajakan menjadi penguji menu beta.
// Pendaftaran lewat DM Threads seperti Beri Masukan: pesan disusun di sini, disalin, lalu ditempel pengguna. Tidak ada data yang dikirim.
import { esc, store } from './store.js';
import { ic } from './icons.js';

// Ganti PGM_ID setiap ada pengumuman baru supaya titik penanda muncul lagi
export const PGM_ID = 'penguji-2026-12';
export const pgmSeen = () => store.get('seenpgm', '') === PGM_ID;

// Ringkasan untuk papan pengumuman di Beranda, terbaru di atas
export const PENGUMUMAN = [
  {
    h: '#/pengumuman', tgl: '22 Desember 2026', t: 'Dicari: Teman-teman Penguji Cek SBM',
    d: 'Beberapa menu perlu diuji oleh yang paham proses bisnisnya: Perjadin Luar Negeri, Dinas Pindah, Paket Kegiatan, Hitung Lembur, dan Hitung Pemeliharaan.',
  },
];

export function viewPengumuman({ $, $$, toast, copy, menus, author, authorLink, site, ver, onSeen }) {
  const html = `<div class="page-head"><h1 class="title">Pengumuman</h1></div>
  <article class="card card-pad pgm">
    <p class="pgm-date">${ic('calendar')} 22 Desember 2026</p>
    <h2 class="pgm-t">Dicari: Teman-teman Penguji Cek SBM</h2>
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
    if (!pgmSeen()) { store.set('seenpgm', PGM_ID); onSeen(); }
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
