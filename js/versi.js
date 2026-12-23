// Riwayat versi Cek SBM. Entri terbaru paling atas; APP_VER diambil dari entri pertama.
// Penomoran MAYOR.MINOR.PERBAIKAN:
//   mayor  = tahun anggaran baru atau perubahan besar (TA 2028 → 2.0.0)
//   minor  = fitur atau menu baru
//   perbaikan = koreksi angka/rumus atau perbaikan tampilan
// Setiap deploy yang terlihat pengguna: tambah entri di sini (dan naikkan VERSION di sw.js).
// kind: 'fitur' | 'perbaikan' | 'rilis' | 'awal' | 'lain'. Teks boleh memuat <b>; konten statis, bukan isian pengguna.

export const RILIS = [
  {
    v: '1.14.2', d: '2026-12-23', kind: 'lain',
    items: ['<b>Di layar laptop kecil</b>, nama tingkat pelaksana tidak lagi terjepit dan kolom Selisih di Uji Perjalanan tidak lagi menimpa kolom Riil.'],
  },
  {
    v: '1.14.1', d: '2026-12-23', kind: 'lain',
    items: ['<b>Tabel tarif di Hitung Lembur</b> tidak lagi terpotong di HP.'],
  },
  {
    v: '1.14.0', d: '2026-12-23', kind: 'lain',
    items: [
      '<b>Isian perjalanan lebih ringkas:</b> hanya tingkat atau golongan yang berangkat yang tampil, sisanya lewat tombol Tambah. Bagian opsional dilipat. Berlaku di Hitung Perjalanan, Perjadin (banyak tujuan), dan Perjadin Luar Negeri.',
      '<b>Perjadin Luar Negeri</b> sekarang satu halaman, sama dengan Hitung Perjalanan. Hari kegiatan diisi langsung di negaranya dan kelas pesawat di baris golongannya.',
      '<b>Tabel berkolom banyak di HP</b> jadi daftar: ketuk satu baris untuk melihat semua angkanya, tanpa geser ke samping.',
    ],
  },
  {
    v: '1.13.11', d: '2026-12-23', kind: 'lain',
    items: [
      '<b>Keterangan yang berulang</b> dibuang, mis. di jenis perjalanan luar negeri. Tarif di Hitung Lembur sekarang berbentuk tabel.',
      '<b>Rekap per status</b> di Hitung Honorarium dan Hitung Lembur hanya memuat status yang sudah diisi.',
      '<b>Letak</b> tombol tukar kota, label total, dan judul bagian di Jelajah dirapikan.',
    ],
  },
  {
    v: '1.13.10', d: '2026-12-23', kind: 'lain',
    items: ['<b>Pilihan bagian halaman</b> memakai kotak besar yang sama dengan Masukan &amp; Dukungan: Cari Pasal, Biaya Per Wilayah, dan tabel yang punya beberapa bagian, mis. pengadaan kendaraan dan bahan makanan.'],
  },
  {
    v: '1.13.9', d: '2026-12-23', kind: 'lain',
    items: ['<b>Sudut kotak</b> di Beranda, Masukan &amp; Dukungan, dan hasil pencarian disamakan dengan halaman lain.'],
  },
  {
    v: '1.13.8', d: '2026-12-23', kind: 'lain',
    items: ['<b>Judul bagian</b> di semua halaman sekarang satu gaya: ukuran sama, dengan ikon atau nomor dalam kotak biru muda.'],
  },
  {
    v: '1.13.7', d: '2026-12-23', kind: 'lain',
    items: [
      '<b>Warna diseragamkan:</b> catatan dan rujukan sekarang biru muda. Kuning khusus untuk total, tombol terpenting, dan tanda baru; peringatan tetap kuning.',
      '<b>Tombol pilihan</b> di semua halaman memakai satu bentuk yang sama.',
      'Kotak atas di Paket Kegiatan dan Hitung Pemeliharaan, serta menu Lainnya, disamakan dengan halaman lain.',
    ],
  },
  {
    v: '1.13.6', d: '2026-12-23', kind: 'perbaikan',
    items: ['Tombol <b>Semua singkatan</b> di hasil pencarian satuan (mis. arti OJ) sekarang membuka halaman yang benar.'],
  },
  {
    v: '1.13.5', d: '2026-12-23', kind: 'lain',
    items: ['Keterangan <b>Dukung Cek SBM</b> diperjelas: untuk hosting dan langganan Claude.'],
  },
  {
    v: '1.13.4', d: '2026-12-23', kind: 'lain',
    items: [
      '<b>Beri Masukan</b> sekarang bernama <a href="#/lainnya/masukan">Masukan &amp; Dukungan</a>, dengan dua pilihan yang lebih jelas di atas halamannya.',
      'Di komputer, tombolnya membuka menu kecil: laporkan angka keliru, sampaikan ide, bagikan ke rekan, atau dukung Cek SBM.',
    ],
  },
  {
    v: '1.13.3', d: '2026-12-23', kind: 'lain',
    items: ['Kartu sapaan di <b>Beranda</b> sekarang pakai foto, biar kenal.'],
  },
  {
    v: '1.13.2', d: '2026-12-23', kind: 'lain',
    items: [
      '<b>Tulisan di bagian bawah halaman</b> dirapikan: keterangan, bantuan, dan referensi sekarang terpisah.',
      'Versi teks SBM dikumpulkan di <a href="/sbm/">satu halaman untuk semua tahun</a>.',
    ],
  },
  {
    v: '1.13.1', d: '2026-12-23', kind: 'lain',
    items: ['<b>Beranda</b> punya kartu sapaan di bagian bawah. Ada ide atau nemu yang keliru, tinggal sapa di Threads.'],
  },
  {
    v: '1.13.0', d: '2026-12-23', kind: 'fitur',
    items: [
      '<b>Kotak cari bisa ditanya soal ketentuan,</b> bukan cuma angka. Coba <a href="#/cari?q=rapat%20online%20boleh%20pesan%20snack">rapat online boleh pesan snack</a> atau <a href="#/cari?q=tim%20sudah%20jalan%203%20tahun">tim sudah jalan 3 tahun</a>.',
      'Jawabannya singkat, dan bunyi asli KMK atau PMK-nya selalu ada di bawahnya, lengkap dengan halaman PDF.',
      'Bisa tanya arti istilah dan satuan, misalnya <a href="#/cari?q=apa%20itu%20lumpsum">apa itu lumpsum</a> atau <a href="#/cari?q=arti%20OJ">arti OJ</a>.',
    ],
  },
  {
    v: '1.12.4', d: '2026-12-23', kind: 'lain',
    items: ['Perjadin (banyak asal): tabel jumlah per komponen tidak terpotong lagi di laptop dan HP.'],
  },
  {
    v: '1.12.3', d: '2026-12-22', kind: 'lain',
    items: ['<b>Jelajah</b> memakai kotak yang sama dengan Alat Bantu dan Biaya Per Wilayah.'],
  },
  {
    v: '1.12.2', d: '2026-12-22', kind: 'lain',
    items: ['<b>Beranda</b> dibuat lebih tenang: papan pengumuman, angka pengguna, dan Dari Aceh sampai Papua sekarang berlatar putih.'],
  },
  {
    v: '1.12.1', d: '2026-12-22', kind: 'fitur',
    items: [
      '<b>Halaman Alat Bantu</b> tampil baru: kotaknya sama dengan Biaya Per Wilayah, dengan keterangan yang lebih singkat.',
      'Di komputer, judul <b>Alat Bantu</b> dan <b>Bab Satuan Biaya</b> di sidebar bisa diklik untuk melihat semuanya.',
    ],
  },
  {
    v: '1.11.0', d: '2026-12-22', kind: 'fitur',
    items: [
      '<b>Total di paling atas:</b> hasil Hitung Perjalanan, banyak tujuan, Luar Negeri, dan Dinas Pindah langsung menampilkan perkiraan total, rinciannya di bawah.',
      '<b>Tabel di HP:</b> tabel dengan beberapa kolom angka bisa dipilih satu kolom saja, misalnya satu tingkat jabatan, dan tombol di atasnya diringkas jadi ikon.',
      '<b>Tabel ikut gulir halaman.</b> Kotak cari dan judul kolom tetap terlihat di atas, dan ada tombol Penjelasan untuk langsung ke bawah.',
      'Di HP, tombol kalkulator menyingkir saat halaman digulir ke bawah supaya tidak menutupi angka.',
      'Rekap Hitung Lembur di HP tidak bertumpuk lagi.',
    ],
  },
  {
    v: '1.10.0', d: '2026-12-22', kind: 'fitur',
    items: ['<b>Cek di PMK/KMK asli</b> sekarang ada juga di Alat Bantu (komputer), di pojok kanan atas. Daftar rujukannya mengikuti isian dan langsung membuka halaman PDF yang dipakai.'],
  },
  {
    v: '1.9.5', d: '2026-12-22', kind: 'lain',
    items: ['<b>Cek di PMK/KMK asli</b> di komputer pindah ke pojok kanan atas, jadi tetap terlihat saat tabel digulir.'],
  },
  {
    v: '1.9.4', d: '2026-12-22', kind: 'lain',
    items: ['<b>Bilah bawah di komputer</b> sekarang putih, supaya beda dengan sidebar.'],
  },
  {
    v: '1.9.3', d: '2026-12-22', kind: 'lain',
    items: ['<b>Video di Beranda</b> bergeser sendiri tiap 6 detik. Berhenti saat disorot atau diputar, dan bisa dijeda.'],
  },
  {
    v: '1.9.2', d: '2026-12-22', kind: 'lain',
    items: [
      '<b>Beranda:</b> tiap bagian sekarang punya warna sendiri, dan tulisan judul di atasnya dihapus supaya video langsung terlihat.',
      'Blok baru <b>Dari Aceh sampai Papua</b> di Beranda untuk membuka Biaya Per Wilayah.',
    ],
  },
  {
    v: '1.9.1', d: '2026-12-22', kind: 'perbaikan',
    items: [
      '<b>Pencarian:</b> harga snack rapat tingkat menteri dan harga seragam dinas yang sempat mengambil kolom keliru sudah dibetulkan. Satuan tiap kolom ikut ditampilkan.',
      '<b>Cari Pasal:</b> salah ketik pada beberapa bunyi pasal diperbaiki.',
    ],
  },
  {
    v: '1.9.0', d: '2026-12-22', kind: 'fitur',
    items: [
      '<b>Pencarian paham bahasa sehari-hari,</b> termasuk singkatan dan salah ketik. Angka, perkiraan biaya dinas, dan kutipan pasal muncul langsung di kotak cari.',
      '<b>Beranda baru:</b> video, papan pengumuman, dan angka pemakaian minggu lalu.',
      '<b>Bilah bawah di komputer:</b> tombol sidebar, favorit, kotak cari, Beri Masukan, Pengumuman, mode gelap, dan kalkulator dalam satu baris.',
      '<b>Lima tempat favorit</b> di bilah bawah. Di HP, favorit tampil di Beranda.',
    ],
  },
  {
    v: '1.8.0', d: '2026-12-22', kind: 'fitur',
    items: [
      '<b>Paket Kegiatan:</b> hari uang harian diisi terpisah dari jumlah paket, ada hari tambahan sebelum atau sesudah kegiatan, dan ada transpor peserta.',
      'Halaman <b>Pengumuman</b>, dimulai dari ajakan menjadi penguji.',
      '<b>Tanda Beta</b> di Dinas Pindah, Paket Kegiatan, Hitung Lembur, dan Hitung Pemeliharaan, menyusul Perjadin Luar Negeri.',
    ],
  },
  {
    v: '1.7.1', d: '2026-12-18', kind: 'perbaikan',
    items: [
      '<b>Perjadin Luar Negeri:</b> isian dibuat bertahap dengan penjelasan di tiap pilihan, ditambah halaman contoh kasus.',
    ],
  },
  {
    v: '1.7.0', d: '2026-12-14', kind: 'fitur',
    items: [
      'Fitur baru <b>Perjadin Luar Negeri</b> (Beta) sesuai PMK 164/PMK.05/2015 s.t.d.t.d. PMK 181/PMK.05/2019.',
      '<b>Dinas Pindah</b> bisa untuk pindah ke, dari, dan antarperwakilan di luar negeri.',
      '<b>Cari Pasal:</b> ditambah kumpulan PMK perjalanan dinas luar negeri.',
      'Alat bantu bisa dijadikan <b>favorit</b> lewat bintang di kepala halaman.',
    ],
  },
  {
    v: '1.6.0', d: '2026-12-12', kind: 'fitur',
    items: [
      'Fitur baru <b>Cari Pasal Perjalanan Dinas</b>: cari bunyi pasal PMK, lengkap dengan halaman PDF-nya.',
      '<b>Tanggal otomatis:</b> isi tanggal berangkat dan kembali, jumlah hari dan malam terhitung sendiri.',
      '<b>Bagikan:</b> kirim hitungan lewat tautan. Isiannya ikut di dalam tautan, tidak disimpan di server.',
    ],
  },
  {
    v: '1.5.2', d: '2026-12-11', kind: 'lain',
    items: ['Statistik kunjungan anonim tanpa cookie (Vercel Web Analytics) untuk memahami pemakaian aplikasi. Isian alat bantu tetap tidak dikirim ke mana pun; rinciannya ada di Tentang aplikasi.'],
  },
  {
    v: '1.5.1', d: '2026-12-11', kind: 'perbaikan',
    items: [
      'Teks penjelasan di beberapa halaman dirapikan agar lebih ringkas.',
    ],
  },
  {
    v: '1.5.0', d: '2026-12-11', kind: 'fitur',
    items: [
      '<b>Riwayat Versi</b> di Tentang aplikasi: daftar perubahan di setiap pembaruan, lengkap dengan nomor versi.',
      'Nomor versi tampil di Tentang aplikasi dan di kaki halaman.',
    ],
  },
  {
    v: '1.4.1', d: '2026-12-10', kind: 'perbaikan',
    items: [
      '<b>Hitung Honorarium:</b> PPh 21 Non-PNS kini memakai tarif progresif Pasal 17 UU PPh × 50% bruto, sesuai PMK 168/2023 Pasal 12 ayat (3). Sebelumnya flat 2,5%.',
      'Unduh PDF dan Excel tetap bisa dipakai tanpa internet setelah aplikasi dipasang.',
    ],
  },
  {
    v: '1.4.0', d: '2026-12-03', kind: 'fitur',
    items: [
      'Menu <b>Beri Masukan</b> dengan tab Masukan (laporkan angka keliru, usulan fitur, hal lain) dan Dukungan.',
      'Tombol <b>Laporkan angka</b> di setiap satuan biaya.',
      'Setiap satuan biaya TA 2027 dan TA 2026 punya halaman sendiri yang bisa ditemukan lewat Google.',
    ],
  },
  {
    v: '1.3.0', d: '2026-11-24', kind: 'fitur',
    items: [
      '<b>Kalkulator melayang</b> di semua halaman: bisa digeser, diperkecil, mengambil angka dari halaman, dan menempelkan hasil ke kotak isian.',
      '<b>Uji Perjalanan:</b> pilihan cepat komponen lain (kereta, kapal, bus, BBM, tol, parkir, sewa kendaraan, bagasi), persentase SBM yang dibayar, serta total dan selisih di bilah bawah.',
      '<b>Biaya Per Wilayah</b> dikelompokkan per pulau, dengan ilustrasi 38 provinsi.',
      'Grup Pengadaan Barang/Jasa berganti nama menjadi <b>Belanja Kegiatan</b>.',
      'Isian alat bantu tidak lagi disimpan di perangkat: muat ulang halaman, isian kosong lagi.',
      'Tema bawaan: terang.',
    ],
  },
  {
    v: '1.2.0', d: '2026-11-23', kind: 'fitur',
    items: [
      'Fitur baru <b>Uji Perjalanan</b>: kertas kerja penyandingan SBM dan riil per komponen dengan status otomatis, serta tiga draf Word (Kuitansi, Rincian Biaya, Daftar Pengeluaran Riil).',
      'Peringatan draf wajib dibaca sebelum setiap unduhan dokumen.',
      'Tombol Reset seragam di kepala setiap alat bantu.',
      'Struktur menu dirapikan: Jelajah, Alat Bantu, dan Lainnya.',
    ],
  },
  {
    v: '1.1.0', d: '2026-11-23', kind: 'fitur',
    items: [
      '<b>Hitung Perjalanan</b> memakai ketentuan PMK 113/PMK.05/2012 s.t.d.d. PMK 119/2023 dengan rujukan pasal: kelas pesawat per tingkat, label lumpsum/biaya riil, penginapan tidak di hotel 30%, Tempat Sah, serta biaya layanan dan bagasi.',
      '<b>Dinas Pindah</b> sesuai Pasal 17, 20, dan 23 serta Lampiran VI.',
      'PDF perjalanan dinas punya halaman Rincian per Orang.',
      'Unduh PDF untuk Invoice, Kalkulator Pajak, Honorarium, dan Paket Kegiatan.',
      'PDF PMK perjalanan dinas dilampirkan di Dasar Hukum & PDF.',
    ],
  },
  {
    v: '1.0.0', d: '2026-11-21', kind: 'rilis',
    items: [
      'Seluruh 58 butir SBM dalam 6 bab, TA 2027 dan TA 2026, dengan pencarian.',
      'Alat bantu perjalanan dinas: SBM Perjalanan, Hitung Perjalanan, Perjadin banyak asal dan banyak tujuan, Dinas Pindah.',
      'Biaya Per Wilayah, Invoice, Kalkulator Pajak, Honorarium, Lembur, Pemeliharaan, Paket Kegiatan, Perubahan SBM, dan Unduh Tabel Biaya.',
      'Bisa dipasang sebagai aplikasi di HP dan PC.',
    ],
  },
  {
    v: '0.x', d: '2026-11-18', d2: '2026-11-20', kind: 'awal',
    items: ['Pengembangan awal: dari perjalanan dinas TA 2027 sampai semua bab dan TA 2026.'],
  },
];

export const APP_VER = RILIS[0].v;
export const APP_DATE = RILIS[0].d;

export const KIND = {
  fitur: 'Fitur baru',
  perbaikan: 'Perbaikan',
  rilis: 'Rilis publik',
  awal: 'Sebelum rilis',
  lain: 'Pembaruan',
};

const BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
export function tgl(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} ${BLN[m - 1]} ${y}`;
}
export function tglRentang(a, b) {
  const [ya, ma, da] = a.split('-').map(Number), [yb, mb, db] = b.split('-').map(Number);
  return ya === yb && ma === mb ? `${da}–${db} ${BLN[mb - 1]} ${yb}` : `${tgl(a)} – ${tgl(b)}`;
}
