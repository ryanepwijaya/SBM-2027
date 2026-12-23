# SBM 2027

Aplikasi bantu baca **Standar Biaya Masukan TA 2027**: PMK Nomor 54 Tahun 2026 (norma) dan KMK Nomor 296 Tahun 2026 (rincian besaran). PWA yang bisa dipasang lewat Chrome HP, dengan tampilan utama untuk PC.

Seluruh 58 butir KMK aktif dalam 6 bab: Perjalanan Dinas, Honorarium, Fasilitas Pegawai, Barang & Jasa, Pemeliharaan, dan Bantuan.

Ada pilihan tahun: **TA 2027** (bawaan) dan **TA 2026** (PMK Nomor 32 Tahun 2025, satu dokumen berisi norma, besaran, dan Penjelasan). Tahun dipilih lewat tombol di topbar/beranda/Lainnya, disimpan di localStorage, dan ditulis di URL sebagai `?tahun=2026` agar tautan yang dibagikan membuka tahun yang sama.

## Struktur

- `index.html`, `css/app.css`, `js/*.js`: aplikasi statis tanpa build step
- `data/sbm.json`: TA 2027 — semua tabel, Penjelasan KMK, dan definisi PMK
- `data/sbm-2026.json`: TA 2026 — tabel dan Penjelasan PMK 32/2025, dengan kode butir yang sama dengan TA 2027 (nomor asli tetap di `lamp`/`no` dan kolom No)
- `docs/`: PDF asli PMK 54/2026, KMK 296/2026, dan PMK 32/2025 (dikompresi tanpa mengubah isi), serta PMK 113/PMK.05/2012 (lengkap dengan lampiran) dan PMK 119/2023 tentang perjalanan dinas dalam negeri (seksi Perjalanan Dinas di `#/lainnya/tentang`; `#/lainnya/perjadin` diarahkan ke sana)
- `sw.js`, `manifest.webmanifest`, `icons/`: PWA dan offline. Saat pertama dibuka (https), `sw.js` menyimpan tampilan, data TA 2027 dan 2026, serta pustaka `vendor/` (Unduh PDF dan Excel), jadi semuanya jalan tanpa internet. PDF asli di `docs/` baru tersimpan setelah dibuka sekali. Permintaan non-navigasi yang gagal saat offline tidak lagi dijawab dengan `index.html`.
- `data/wilayah.json`: 38 provinsi + 514 kab/kota (idn-area-data v4.0.1, ODbL, sumber Kemendagri) dipetakan ke baris KMK untuk fitur Rute
- `scripts/`: pipeline ekstraksi dari PDF

## Membangun ulang data

```bash
pdftotext -layout docs/kmk-296-2026.pdf /tmp/kmk.txt
pdftotext -layout docs/pmk-54-2026.pdf /tmp/pmk.txt
python3 scripts/dump_rows.py docs/kmk-296-2026.pdf /tmp/rows.json
python3 scripts/build_tables.py /tmp/rows.json /tmp/tables.json
python3 scripts/build_text.py /tmp/pmk.txt /tmp/kmk.txt /tmp/tables.json /tmp/text.json
python3 scripts/build_data.py /tmp/tables.json /tmp/text.json data/sbm.json
python3 scripts/validate.py data/sbm.json /tmp/kmk.txt   # cek silang dengan ekstraksi teks
# data wilayah (unduh paket idn-area-data dari npm lebih dulu)
python3 scripts/build_wilayah.py <folder data idn-area-data>/ data/sbm.json data/wilayah.json
```

### TA 2026

```bash
cd scripts/y2026
pdftotext -layout pmk-32-2025.pdf /tmp/pmk26.txt
python3 dump_lines.py pmk-32-2025.pdf /tmp/lines.json
python3 build_tables.py /tmp/lines.json /tmp/tables26.json
python3 validate.py /tmp/tables26.json /tmp/pmk26.txt
python3 build_text.py /tmp/pmk26.txt /tmp/tables26.json /tmp/text26.json
python3 build_data.py /tmp/tables26.json /tmp/text26.json map.json ../../data/sbm.json ../../data/sbm-2026.json
```

`map.json` memetakan nomor butir PMK 32/2025 ke kode butir TA 2027. Penyesuaian teks per tahun (poin penting, catatan dokumen, dasar hukum sifat) ada di `YEAR_PATCH` pada `js/catalog.js`.

## Alat Bantu

- **Perjalanan Dinas** (alat bantu): SBM Perjalanan (`#/rute`), Hitung Perjalanan (`#/hitung`, `js/hitung.js`), Perjadin (banyak asal) (`#/massal`, `js/massal.js`), Perjadin (banyak tujuan) (`#/tujuan`, `js/tujuan.js`), dan Dinas Pindah (`#/pindah`, `js/pindah.js`).
- **Biaya Per Wilayah** (`#/daerah`, `#/daerah/p/<id>?vs=<id>,<id>`, `#/daerah/ln`): semua satuan biaya per provinsi dikelompokkan per bab (tertutup secara bawaan), bisa dibandingkan sampai 3 provinsi; tab Luar negeri untuk uang harian per negara dan tiket per kota. `#/bandingkan` lama dialihkan ke sini.
- **Perubahan SBM** (`#/perubahan`, `js/perubahan.js`; tahun sebelumnya → tahun terpilih, kosong bila pembandingnya tidak ada): naik/turun/baru/dihapus per angka, saringan bab/kata kunci, unduh Excel. **Unduh Tabel Biaya** (`#/unduh`): tiap tabel SBM tahun terpilih sebagai Excel, atau semua sekaligus.
- **Belanja Kegiatan** (`js/pbj.js`, sebelumnya Pengadaan Barang/Jasa): Hitung Invoice (`#/alat/invoice`; Vol × harga satuan × frekuensi, alur Tab tanpa mouse, kunci frekuensi = 1) dan Kalkulator Pajak (`#/alat/pajak?n=`; PPN dan pajak pemotongan/pemungutan termasuk PPh 4(2) non-UMKM per objek; sakelar "Nilai sudah termasuk PPN" (dasar hitung dicari agar dasar + PPN = nilai persis); kartu Netto diterima penyedia = total tagihan − potongan yang dicentang; dibulatkan ke rupiah terdekat). Hitung Honorarium (`#/alat/honor`; status PNS/PPPK gol I/II 0%, III 5%, IV/pejabat negara 15% final; Non-PNS memakai tarif progresif Pasal 17 ayat (1) huruf a UU PPh × 50% bruto per orang per pembayaran, tidak kumulatif (PMK 168/2023 Pasal 12 ayat (3); `pphBP`, dan `brutoBP` untuk mode netto); jumlah orang per baris, rekap per status, mode tarif netto; kunci semua Vol ke angka tertentu). Invoice, Pajak, Honorarium, dan Paket Kegiatan bisa diunduh sebagai PDF lewat `buildTablePdf` di `js/hitung.js`.
- Hitung Perjalanan punya dua lingkup: dalam negeri luar kota dan dalam kota (transpor kegiatan PP × hari, plus uang harian dan representasi dalam kota bila lebih dari 8 jam). Lingkup luar negeri dipindah ke Perjadin Luar Negeri (isian/tautan lama berlingkup `ln` dibuka sebagai luar kota).
- **Perjadin Luar Negeri** (`#/luarnegeri`, `js/luarnegeri.js`): perjalanan dinas jabatan ke 1–3 negara, dasar PMK 164/PMK.05/2015 s.t.d.t.d. PMK 227/2016 dan PMK 181/2019 (PDF di `docs/`, rujukan `ln*` di `REF_PD`). Yang pasti dari PMK dihitung: golongan Pelaksana SPD A (1.a), A (1.b), B, C, D dan batas kelas pesawat Lampiran B (pilihan kelas di atas batas tidak ditampilkan), konversi jam ke hari Pasal 8 ayat (4) (`jamHari`), uang harian 100% saat perlu menginap Pasal 13 ayat (5a), batas hari/orang per jenis Lampiran A (peringatan, bukan pemotongan). Yang berupa "paling tinggi" atau ditetapkan PPK/KPA dibuka dengan isian awal = batas, diberi chip `.chip.kbj` "Kebijakan PPK/satker": persen uang harian waktu perjalanan (≤40%), akomodasi disediakan (≤30%, hanya jenis konferensi/pameran/training), kegiatan Kepala Negara (≤30%, ketentuan SBM), pasangan (≤80%), pegawai setempat (≤80% tarif Gol. D), golongan rombongan dinaikkan, ruas dalam negeri (tidak dihitung / taksi Jakarta / dari ibu kota provinsi dengan SBM dalam negeri, kelas Lampiran IV PMK 113: Gol. A Bisnis, lainnya Ekonomi). Tiket: 1 negara = PP SBM; rute berantai = ruas pertama dan terakhir ½ PP, ruas antarnegara isian pengguna (US$/orang). Tarif uang harian waktu perjalanan = negara tujuan ruas (ruas pulang = negara terakhir). Biaya riil isian (visa, airport tax, bandara, asuransi, representasi, pemetian jenazah, penginapan riil, lainnya) dalam Rp atau US$. `fixLN` merapikan isian dari perangkat dan tautan berbagi. Panduan golongan (`golGuide`, dipakai juga di Dinas Pindah) menampilkan Lampiran B apa adanya. Pemetaan kota tiket ke negara uang harian tetap di `js/ln.js`.
  - **Isi data** (v1.14.0): 7 langkah dalam satu halaman dua kolom, polanya sama dengan Hitung Perjalanan (`questions(T)`: jenis, negara tujuan + hari kegiatan, waktu perjalanan, pelaksana + kelas pesawat, tempat berangkat, ketentuan khusus, biaya riil). Jenis hanya menampilkan yang dipilih, daftar lengkapnya lewat "Ganti" (`JBUKA`). Dua langkah terakhir opsional dan terlipat. Penjelasan menempel di pilihannya lewat (i); "Penjelasan lanjutan" (`q.more`) hanya untuk keterangan yang tidak tercakup pilihan. Semua dari bunyi PMK; perkiraan tiket rute berantai disebut sebagai perkiraan aplikasi. Jam perjalanan per ruas paling sedikit 1 jam. Kelas pesawat tertinggi Gol. A (1.a) ditulis "First Class". Isian kebijakan tampil sebagai baris `kbLine` (nilai + "batas tertinggi"/"diubah" + Ubah). Kurs ada di langkah Estimasi (`.ln-kursbox`, di luar `#lnHost` agar fokus tidak hilang).
  - **Contoh kasus** (`#/luarnegeri/contoh`, `js/lncontoh.js`): 8 kasus (`CASES`, isian parsial dirapikan `lnLoad`). Ringkasan jawaban dari `lnAnswers(T)` dan hasil dari `computeLNJ` yang sama dengan kalkulator, jadi angka selalu cocok dan ikut TA. "Coba di kalkulator" menyimpan isian ke store lalu membuka `#/luarnegeri`. Jam perjalanan dan tiket antarnegara di contoh adalah misalan (disebut di halaman).
- `finish`/`perOrang` di `js/hitung.js`: baris isian pengguna (`manual`) ikut rincian per orang bila punya `perAll` atau `per`; `only` (daftar kunci orang) membatasi baris `perAll` ke sebagian orang (mis. pegawai setempat tidak ikut taksi/tiket). `res.custom.perIntro`/`perSub` mengganti teks halaman Rincian per Orang di PDF.
- Hitung Perjalanan mengalikan satuan biaya SBM dengan volume (hari, malam, orang). Ketentuan PMK 113/PMK.05/2012 s.t.d.d. PMK 119/2023 hanya dipakai bila berupa rumus atas angka SBM, selalu dengan rujukan pasal (`REF_PD`/`pdRef` di `js/store.js`, chip kuning bertaut ke halaman PDF): kelas pesawat per tingkat Lampiran IV (`KELAS_IV`; Tingkat A boleh pilih Ekonomi lewat `kelasCellIV`/`kelasOf`, tingkat lain dikunci Ekonomi), label Lumpsum/Biaya riil per komponen (Pasal 10 ayat (5); dinas pindah Pasal 18 ayat (2)), taksi/transport darat 2 kali (Pasal 8 ayat (3) huruf a). Langkah 4 "Ketentuan tambahan" (luar kota): penginapan tidak di hotel 30% lumpsum (Pasal 8 ayat (5)), Tempat Sah (Pasal 8 ayat (3b): estimasi dari Tempat Sah per arah dibanding batas estimasi dari Tempat Kedudukan, total alternatif = total − batas + min(estimasi, batas)), dan biaya layanan/bagasi isian pengguna (Pasal 8 ayat (3) huruf c, baris `manual`, bukan angka SBM).
- Tiket sekali jalan (Perjadin banyak tujuan, Dinas Pindah) = ½ dari tarif PP SBM; ini hitungan aplikasi karena tabel tiket memuat tarif PP, dan ditulis begitu di layar dan PDF. PDF dibuat di peramban dengan jsPDF + jspdf-autotable (`vendor/`, lisensi MIT).
- Perjadin (banyak asal): satu kegiatan di satu kota, peserta dari banyak kota asal (wizard 4 langkah: acara, kota asal, jumlah peserta, hasil). Mode tanpa paket rapat (uang harian penuh + penginapan) atau paket rapat fullboard (tarif paket per tingkat × hari paket + uang harian fullboard; sisa hari uang harian biasa, sisa malam penginapan). Bisa tempel dari Excel. Unduh PDF (ringkasan di halaman 1, lalu rincian per kota atau per provinsi) dan Excel (SheetJS `xlsx.mini`, `vendor/`, lisensi Apache-2.0). Isian hanya di memori selama halaman terbuka, tidak ada server atau akun.
- Perjadin (banyak tujuan): satu surat tugas, rute berantai asal → tujuan 1 → … → asal, paling banyak 3 tujuan. Tiap ruas dihitung sekali jalan dengan mesin SBM Perjalanan: taksi di kota keberangkatan dan kedatangan 1 kali, transport darat 1 kali, tiket ½ tarif PP (bawaan, karena tabel tiket memuat tarif PP) atau tarif PP penuh. Uang harian, penginapan, dan representasi per provinsi tujuan, hari/malam per tujuan. PDF memakai `buildPdf` dengan `res.custom`. Isian di `sbm27:tujuan`.
- Dinas Pindah: dalam negeri (transportasi sekali jalan pegawai + anggota keluarga, kelas Lampiran IV; pembantu rumah tangga 1 orang tarif Gol. I untuk Eselon I–III (Pasal 17 ayat (4)–(5)), tanpa uang harian; uang harian provinsi tujuan 3 hari + hari transit (maks. 2 per transit) + hari tertahan untuk pegawai dan tiap anggota keluarga (Pasal 20 ayat (3)); volume barang dari Lampiran VI per golongan dan status keluarga; pengepakan dan angkutan barang Lamp. I angka 24 per moda, truk jarak dekat 50% lewat pertanyaan bertahap Jawa/Madura → kurang dari 100/50 km (Pasal 23 ayat (2)–(3)); km diisi pengguna; angkutan kereta dan laut "sesuai tarif berlaku" tidak dijumlahkan) dan luar negeri (PMK 164/2015 Pasal 21–22 s.t.d.t.d. PMK 181/2019: golongan pegawai A–D, kelas tiket pegawai dan keluarga yang sah paling tinggi sesuai Lampiran B, pengikut kelas terendah Published; nurse/pengasuh anak dan pengikut lain dibatasi menurut jabatan di perwakilan (3/2/0); tiket Lamp. I angka 28 arah Jakarta → perwakilan atau sebaliknya; antarperwakilan (cross-posting) isian pengguna sesuai ketentuan SBM (ditetapkan KPA/PPK); uang harian 3 hari untuk pegawai dengan tarif negara pilihan pengguna (kebijakan satker; PMK tidak menyebut negaranya); barang pindahan tidak dihitung karena SBM tidak memuatnya; US$ + kurs bersama). Isian di `sbm27:pindah`.
- **Hitung Lembur** (`#/alat/lembur`, `js/alat2.js`): baris per status (ASN gol. I–IV dari Lamp. I angka 22; Non-ASN dan satpam/pengemudi/kebersihan/pramubakti dari angka 30) × orang × hari × jam; uang makan lembur per hari hanya bila ≥ 2 jam. Centang hari libur: uang lembur 200% (PMK 125/PMK.05/2009; Perdirjen Perbendaharaan untuk Non-ASN), uang makan tetap. Tanpa PPh. Baris dicocokkan menurut urutan kelompok, bukan kode (kode beda tiap tahun).
- **Bilah bawah PC** (`.taskbar`, `js/bilah.js`, >= 1024px), seperti taskbar. Warnanya putih (variabel `--tb-*`) supaya tidak menyatu dengan sidebar navy; di mode gelap lebih terang dari sidebar. Kiri: tombol ciut/lebar sidebar, bintang (halaman Favorit), dan 5 tempat alat favorit; tempat kosong tampil sebagai "+" (tanpa saran alat) yang membuka daftar pilihan `#tbPick`. Daftarnya memakai `saved` yang sama dengan halaman Favorit; bila lebih dari 5, yang tampil 5 terbaru dan "+" diganti tombol Ubah favorit. Tengah: kotak cari, membuka jendela cari yang sama (Ctrl K) dengan kotak ketik di bawah. Kanan: Beri Masukan, Pengumuman (titik penanda bila belum dibuka), tema, dan tombol kalkulator; ketiganya tidak ada lagi di sidebar. Di HP favorit tampil sebagai deretan tombol di Beranda (`[data-favs]`), Masukan dan Pengumuman di Lainnya. Tingginya `--taskbar` (0 di HP); elemen lengket di bawah (`.wz-bar`, kalkulator, toast, sidebar) menambahkan nilai itu, dan JS memakai `taskH()`. HP tetap memakai `.bottomnav`.
- **Beranda** (`js/beranda.js`): video, papan pengumuman, "Siapa aja yang bareng kita?", blok Dari Aceh sampai Papua (ke Biaya Per Wilayah, ikonnya dari `js/prov-art.js`), dan kartu pembuat di paling bawah (`pembuatHtml`, isinya dari `AUTHOR` di app.js). Hanya kartu video yang berwarna penuh; papan pengumuman, angka, dan blok provinsi berlatar permukaan biasa (netral, permintaan pemilik), aksen emas hanya di ikon dan titik. Tidak ada judul yang tampil; `h1`-nya hanya untuk pembaca layar.
  - Video: isi `VIDEO` (berkas di `video/`, poster, durasi, judul, penjelasan, tombol). Isinya daftar, tampil bergantian di satu tempat seperti galeri: panah, titik, atau geser di HP; yang pertama tampil lebih dulu. Bergeser sendiri tiap 6 detik dan berputar terus berapa pun jumlah videonya; penghitungnya animasi CSS `hmIsi` pada titik aktif (ubah lamanya di sana). Jeda saat disorot, dipilih lewat keyboard, diputar, di luar layar, atau lewat tombol jeda; mati bila pengguna meminta gerakan dikurangi. `#/?video=<id>` langsung memilih satu video. Setiap video ditutup dengan "Ketik di Google: cek sbm" lalu alamat lengkap cek-sbm.vercel.app. Berkas baru dimuat saat diputar dan tidak masuk cache service worker.
  - Papan pengumuman: daftar `SEMUA` di `js/pengumuman.js`, terbaru di atas; yang `utama: true` (sekarang ajakan penguji) selalu paling atas. Di Beranda tampil 1 besar + 2 baris, sisanya lewat Lihat semua.
  - Angka pemakaian: `data/pengguna.json`, ditarik `scripts/pengguna.mjs` lewat `.github/workflows/pengguna.yml` tiap Senin 07.07 WIB. Perlu secret GitHub `VERCEL_TOKEN`. Hari mengikuti UTC (07.00-07.00 WIB). Bila gagal, angka lama tetap tampil. Kartu terakhir bergantian tiap minggu (malam hari / akhir pekan).
- **Pencarian pintar** (`js/paham.js`, kamus `js/paham-kamus.js`): kalimat bebas dibakukan (`GANTI`, `FRASA`, salah ketik), dibaca tempat/golongan/lama/jumlah orang, lalu dicocokkan berurutan: pertanyaan aturan (`ATURAN`, kutipan pasal lewat `kutip()`), rencana dinas, alat (`MENUJU`), kalimat umum (`PILIHAN`, tanya balik), jenis satuan biaya (`AWAM`). Didahului **tanya jawab ketentuan** (`js/paham-tanya.js`): `TANYA` (pertanyaan, ringkasan `j`, sumber, pola `w`), `ISTILAH`, dan `RINGKAS` (ringkasan untuk `ATURAN`). Semua ditulis tangan. Aturan menulisnya: `j` hanya merangkum kalimat yang dikutip di bawahnya, tanpa menambah syarat atau angka; sumbernya (`x` potongan Penjelasan SBM, `m` pasal PMK SBM, `cu` ketentuan umum, `p`/`ln` pasal perjalanan dinas) dicari per tahun anggaran, dan pertanyaan yang sumbernya tidak ada di tahun itu tidak ditampilkan. `scripts/uji_cari.mjs` menggagalkan uji bila sumber tidak ketemu, angka di `j` tidak ada di kutipan, atau judul pertanyaan tidak menjawab dirinya sendiri. Nomor halaman Penjelasan dari `js/hal-pen.js` (`python3 scripts/build_hal_pen.py`, jalankan ulang bila `data/sbm*.json` berubah). Tanpa AI dan tanpa server. Angka hanya dari `S`. Bila tidak yakin, hasil `js/search.js` yang tampil. Setiap mengubah kamus jalankan `node scripts/uji_cari.mjs` dan `node scripts/uji_cari.mjs 2026` (kalimat uji di `scripts/uji_cari.txt`; gagal di bawah 95%); laporan pencarian dari pengguna sebaiknya ditambahkan ke sana. `#/hitung?dari=&ke=&hari=&malam=&tk=&org=` mengisi Hitung Perjalanan.
- **Penanda Beta** (`js/beta.js`): beri `beta: true` pada alat di `TOOLS` (app.js). Router lalu memanggil `addBeta(nama)`: label Beta di judul, tombol Sampaikan Masukan (membuka Masukan & Dukungan dengan nama halaman terisi), dan pemberitahuan setiap kali halaman dibuka; sidebar dan daftar Alat Bantu ikut berlabel. Sekarang: Perjadin Luar Negeri, Dinas Pindah, Paket Kegiatan, Lembur, Pemeliharaan. Selesai diuji? Hapus `beta: true`; menu di halaman Pengumuman ikut berkurang.
- **Pengumuman** (`#/pengumuman`, `js/pengumuman.js`): daftar semua pengumuman, isinya di `#/pengumuman/<id>`. Menambah pengumuman: taruh di urutan pertama `SEMUA` dan tulis isinya di `ISI`; titik penanda (`seenpgm`) menyala sendiri. `penguji` = ajakan menjadi penguji, daftar menunya diambil dari alat yang `beta`; pendaftaran menyusun pesan untuk ditempel di DM Threads, tidak mengirim data. Di HP dibuka dari Lainnya.
- **Hitung Pemeliharaan dan Operasional** (`#/alat/pemeliharaan`): gedung (L2-10, per m²), kendaraan dinas (L2-9 semua tabel), sarana kantor (L2-8) per provinsi; volume × satuan biaya per tahun × bulan/12. **Paket Kegiatan** (`#/alat/kegiatan`): konsumsi rapat di kantor (L1-36, rapat biasa per provinsi atau rapat koordinasi tingkat menteri/eselon I) atau paket halfday/fullday/fullboard di luar kantor (L1-29 per tingkat peserta, fullboard + uang harian fullboard; jumlah paket (OP) dan hari uang harian (OH) diisi terpisah, `uhari`, tanpa rumus otomatis karena SBM tidak menetapkan konversinya; tautan lama tanpa `uhari` disamakan dengan jumlah paket), hari tambahan sebelum/sesudah kegiatan untuk fullboard (uang harian perjadin L1-25 dan penginapan L1-27, paling banyak 1 hari sebelum dan 1 hari sesudah, penjelasan SBM L1-29), transpor (dalam kabupaten/kota L2-4 per orang/kali, atau luar kota isian pengguna; Lampiran V PMK 113/2012), sewa gedung pertemuan (L2-17), honorarium narasumber/moderator/pembawa acara/panitia (L1-9; kolom kedua kosong dianggap 1). Fungsi `itemsOf(butir, tabel, provinsi)` membuat daftar butir dari tabel SBM mana pun.

## Uji Perjalanan

Persentase SBM: komponen yang dicentang Sesuai SBM dihitung riil = SBM × persen (bawaan 100%, 1–100). Input "Dibayar …% dari SBM" di atas tabel (`T.pctDef`) berlaku untuk semua yang dicentang; tiap baris bisa diubah sendiri (`T.pct[k]`). Total SBM, total riil, selisih (riil komponen SBM − SBM), dan kelebihan batas tertinggi (bila ada) hanya ditampilkan di bilah melayang "Lanjut ke dokumen"; baris Total di tabel dihapus.

Komponen lain di tagihan ditambah lewat pil pilihan cepat (`XOPT` di `js/uji.js`: Tiket pesawat (hanya bila SBM tidak memuat tiket rute itu), Tiket kereta api, Tiket kapal laut, Tiket bus/travel, BBM, Tol, Parkir, Sewa kendaraan, Bagasi, Lainnya). Uraian terisi otomatis dan terkunci; hanya Lainnya yang uraiannya bisa diubah (bawaan "Lainnya"). Setelah pil diklik, kursor langsung ke kolom jumlah.

`#/uji` (`js/uji.js`): satu pelaksana, perjalanan dinas luar kota dalam negeri. Komponen dan sifatnya diambil dari `compute()` Hitung Perjalanan (SBM 100%, tanpa persentase dibayar); tiga halaman: Isi data (perjalanan, lama, pelaksana) → Kertas kerja (penyandingan SBM dan riil per komponen: centang Sesuai SBM atau isi angka riil, 0 bila tidak ditagihkan; selisih dan status langsung diperbarui; komponen lain tidak diuji) → Dokumen (ringkasan, pilihan komponen tanpa bukti, dan tiga unduhan Word: Kuitansi, Rincian Biaya format Lampiran II, Daftar Pengeluaran Riil format Lampiran IX; tanpa kop dan identitas, dibuat oleh `js/docx-mini.js` tanpa pustaka luar). Setiap klik unduh wajib melewati peringatan `confirmDraft` (dokumen bukan final; tunduk pada PMK/KMK, kebijakan pejabat perbendaharaan, dan kebijakan internal satker; Cek SBM tidak bertanggung jawab), dengan centang pernyataan sebelum tombol Unduh draf aktif. Tiket diuji per arah (berangkat/pulang, masing-masing ½ tarif PP SBM). Komponen batas tertinggi yang melebihi SBM dicantumkan sebesar SBM. Status: sesuai, di bawah SBM, melebihi batas tertinggi (sifat BT), di atas acuan (dapat dilampaui), tidak tercantum di SBM. Ringkasan kelebihan di atas batas tertinggi dan PDF "Lembar Uji Perjalanan Dinas". 

## Tombol Reset

Semua alat memakai `resetBtn(id)` (`js/store.js`) di kepala halaman, di luar langkah, posisi kanan atas yang sama. Reset perlu ditekan dua kali dalam 3 detik (`resetGuard` atau pola serupa), mengosongkan semua isian, dan alat berlangkah kembali ke langkah 1. Tombol "Kosongkan" daftar kota asal di Perjadin (banyak asal) tetap di langkahnya karena hanya menghapus daftar itu.

## Biaya Per Wilayah: kelompok pulau dan ilustrasi provinsi

Daftar provinsi `#/daerah` dikelompokkan per pulau besar (`PULAU` di `app.js`: Sumatra, Jawa, Bali dan Nusa Tenggara, Kalimantan, Sulawesi, Maluku dan Papua). Tiap kotak provinsi sama tinggi (2 baris nama + 1 baris ibu kota) dan diberi ilustrasi garis ikon provinsi yang digambar sendiri (`js/prov-art.js`, kotak 100×100, garis `vector-effect: non-scaling-stroke`), samar dan terpotong di sisi kanan. Hover mengikuti kartu Beranda (tepi navy, judul warna tautan).

## Tema

Bawaan tema terang (`store.get('theme', 'light')` dan skrip awal di `index.html`). Pilihan "Otomatis" mengikuti sistem. Mengubah skrip inline di `index.html` = hitung ulang hash sha256 di CSP `vercel.json`.

## Kalkulator melayang

`js/calc.js` (`initCalc()` di `app.js`) memasang tombol bulat di pojok kanan bawah setiap halaman. Elemennya ditempel di `<body>`, di luar `#main`, jadi tetap ada saat pindah halaman dan tidak ikut di-scroll. Tiga keadaan (`data-mode`): `fab` (tertutup), `open` (panel), `min` (pil berisi hasil terakhir). Tombol, pil, dan panel (lewat kepalanya) bisa ditarik; saat dilepas menempel ke pojok terdekat (`data-corner`: `br` bawaan, `bl`, `tr`, `tl`; pojok kiri di PC menyesuaikan lebar sidebar). Ketuk tanpa menarik = buka. Di PC tombolnya menetap di ujung kanan bilah bawah (selalu tampak, tidak bisa ditarik; klik lagi = tutup), sedangkan pil dan panel tetap bisa digeser. Tombol/pil di pojok bawah otomatis naik bila ada `.wz-bar` lengket di bawah layar. Perhitungan memakai parser sendiri (CSP tanpa `unsafe-eval`): × ÷ didahulukan, `a + b%` = a + a×b/100, selain itu `b%` = b/100; tampilan format Indonesia, maksimal 2 desimal. Keyboard aktif saat fokus di panel dan tidak diteruskan ke pintasan halaman ("/" tidak membuka pencarian) (angka, + - * / x, %, koma/titik = koma, Enter, Backspace, Delete = bersihkan, Esc = selesai ambil angka/minimalkan). "Ambil angka": klik angka mana pun di halaman (teks maupun isian) untuk dimasukkan; klik berikutnya otomatis ditambah "+"; selama mode ini klik tidak menjalankan tautan/tombol halaman. "Tempel": klik tombolnya lalu klik kotak isian mana pun di halaman; hasil dimasukkan ke kotak itu (memicu event `input` dan `change` sehingga halaman langsung menghitung ulang), lalu mode tempel selesai. Kotak terkunci (readonly/disabled) ditolak. "Salin" menyalin hasil tanpa titik ribuan. Tidak ada yang disimpan.

## Penyimpanan

`store` di `js/store.js` hanya menulis ke localStorage untuk pilihan pengguna: `year`, `theme`, `rail`, `saved` (favorit), `recent`, `qhist`, `seenfb` (halaman Masukan sudah pernah dibuka) (daftar `KEEP`). Semua kunci lain (draf alat bantu, kurs, simulasi persentase dibayar `eff:*`, filter Perubahan SBM) disimpan di `Map` memori: tetap ada saat pindah halaman di dalam aplikasi, kosong lagi saat halaman dimuat ulang atau ditutup. Saat modul dimuat, sisa kunci `sbm27:*` di luar `KEEP` dari versi lama dihapus. Menambah kunci yang memang perlu bertahan = tambahkan ke `KEEP`.

## Struktur menu

Satu tab, satu peran. Satu halaman memakai satu nama yang sama di menu, sidebar, judul, breadcrumb, dan pencarian.

- **Rujukan PDF di halaman butir** (`pdfBtn`): di PC tampil di ujung kanan baris lokasi (`#topAct`, diisi lewat argumen kedua `setCrumbs`) supaya selalu terlihat; di HP tetap di bawah judul.
- **Rujukan PDF di Alat Bantu** (`js/rujukan.js`, PC saja): tombol yang sama di `#topAct`. Daftarnya dibaca dari yang sedang tampil: chip rujukan (`a.chip.ref`, `.pmk`), tautan `#/b/...&r=`, dan `data-ruj` (`rujAttr`) pada baris tanpa chip; `MutationObserver` memperbaruinya saat isian atau langkah berubah. Satu rujukan = tautan langsung, lebih = panel. Bila belum ada rujukan di layar dipakai dokumen dasar per alat (`DASAR`). Invoice, Pajak, dan Honorarium tidak punya tombol karena PDF ketentuan pajaknya tidak ada di `docs/`.
  - Halaman per baris tabel: `js/hal.js`, dibuat `scripts/build_hal.py` (butuh `pdftotext`). Jalankan ulang bila data SBM atau PDF berubah. Butir yang tidak cocok penuh diarahkan ke halaman pertama tabelnya.
- **Tabel butir** (`fitTable` di `js/app.js`): tabel yang muat selebar layar diberi kelas `.penuh` (gulir ikut halaman; `.tbl-tools` dan judul kolom menempel di bawah bilah atas); yang lebih lebar tetap di dalam kotak agar bisa digeser. Di HP (≤640px) tabel dengan lebih dari satu kolom nilai punya pilihan kolom (`.kol`, `opt.only` di `renderTable`); bawaannya Semua, pilihan diingat selama halaman terbuka.
- **Total hasil** (`resTop` di `js/hitung.js`): blok angka di atas tabel, dipakai semua alat yang memakai `resTable`.
- **Halaman Alat Bantu** (`viewAlat`): kotaknya memakai gaya Biaya Per Wilayah (`.prov-grp`, `.prov`) dengan ikon alat sebagai gambar garis (`.al-art`) dan keterangan pendek (`s` di `TOOLS`); keterangan panjang (`d`) tetap dipakai di Favorit dan sebagai judul saat disorot. Dibuka dari bilah bawah di HP dan dari judul kelompok di sidebar di PC (`.side-all`, begitu juga Bab satuan biaya ke Jelajah).
- **Jelajah**: bacaan, dengan gaya kotak yang sama dengan Alat Bantu. Bab satuan biaya + Referensi (`REF_LINKS` di `js/bab.js`): Dasar Hukum & PDF (`#/lainnya/tentang`, seksi SBM tahun berjalan dan seksi PMK Perjalanan Dinas `#pd`), Catatan Umum KMK/PMK, Singkatan Satuan, Catatan atas Dokumen. Breadcrumb: Referensi → `#/jelajah`.
- **Alat Bantu**: semua yang dihitung, diisi, atau diunduh. Grup Belanja Kegiatan berisi Invoice, Kalkulator Pajak, Honorarium, Paket Kegiatan, Lembur, Pemeliharaan; termasuk juga grup Data SBM (Perubahan SBM `#/perubahan`, Unduh Tabel Biaya `#/unduh`).
- **Lainnya**: Favorit, kartu Masukan & Dukungan (bingkai emas), Pengaturan (tahun anggaran, tampilan, pasang aplikasi), dan Tentang aplikasi (`#/lainnya/aplikasi`: penafian, sumber data dan lisensi, versi yang dibaca dari `VERSION` di `sw.js`). Link "Selengkapnya" di footer menuju Tentang aplikasi.
- Sidebar PC: Beranda, Favorit, Alat bantu, Bab satuan biaya, Referensi (tautan langsung), Aplikasi (Pengaturan, Tentang aplikasi).

## Bahasa desain

- **Navy**: tombol utama dan pilihan aktif (di mode gelap: kuning).
- **Biru muda** (`--info-bg`, `--info-line`, `--info-ink`): catatan (`.callout`, `.qt-note`, `.kp-foot`, `.tx-foot`), rujukan (`.chip.pmk`), label Beta, baris yang sedang diisi.
- **Kuning**: hanya total, tombol terpenting, tanda baru (`.new-dot`), dan peringatan (`.warn`).
- **Merah**: PDF, Reset, Batas Tertinggi.
- **Judul bagian** satu gaya (blok "Judul bagian" di akhir `css/app.css`): 16px/700 dengan ikon atau nomor dalam kotak biru muda. Kelas: `.group-title`, `.prov-gh`, `.kp-h`, `.tx-gh`, `.qt-h h2`, `h2.sec`, `.ps-bab h2`, `.lq-n`.
- **Sudut kotak**: kartu di halaman `--radius` (12px), jendela melayang 16px.
- **Pilihan yang mengganti isi halaman** (Dalam/Luar negeri, bagian tabel): kotak besar `.fb-big` lewat `kotakTab()` di `js/icons.js`. Tanpa keterangan, kotaknya otomatis ringkas (`.fb-sm`).
- **Keterangan** hanya bila menambah informasi di luar judulnya. Bagian yang belum ada isinya (mis. rekap) tidak ditampilkan.
- **Isian perjalanan** hanya menampilkan yang dipakai: `peopleTable()` (baris tingkat/golongan yang berangkat, sisanya lewat tombol Tambah; semua baris tetap ada di halaman dengan `hidden`) dan `lipat()` (langkah opsional terlipat, terbuka sendiri bila ada isinya), keduanya di `js/hitung.js`.
- **Tabel dengan 4 kolom nilai atau lebih di HP** jadi daftar rincian (`daftarRinci()` di `js/app.js`): satu angka utama bisa diganti di kepala daftar, sisanya muncul saat baris diketuk. Tabel 2–3 kolom tetap tabel.
- **Tombol pilihan di dalam isian** satu gaya: `.kp-seg`, `.kol`, `.theme-pick`. Kapsul bulat hanya untuk saran kata kunci.

## Masukan & Dukungan

Di PC tombolnya ada di bilah bawah dan membuka menu kecil (`MENU` di `js/bilah.js`): laporkan angka, sampaikan ide, salin tautan, dukung. Halamannya punya dua kartu pilihan (`.fb-big`).

`#/lainnya/masukan` (`viewFeedback` di `js/app.js`). Tidak ada server: formulir (jenis a/b/c, tahun anggaran, halaman, angka di aplikasi vs peraturan, rujukan, uraian) menyusun pesan teks, lalu tombol "Salin & buka Threads" menyalinnya dan membuka profil `AUTHOR.url` untuk dikirim lewat DM. Parameter `jenis`, `ta`, `hal`, `ruj` mengisi formulir lebih dulu; tombol "Laporkan angka" di detail butir memakainya (rujukan butir dan kode baris yang dibuka). Titik emas (`fbDot()`) tampil di sidebar, tab Lainnya, dan kartu Lainnya sampai halaman dibuka sekali (`seenfb`). Halaman juga memuat ketentuan masukan (hanya ketentuan nasional berbasis PMK/KMK, tanpa kebijakan internal kantor), Bantu sebarkan, Ikuti pembaruan, dan Prinsip Cek SBM. Halaman dibagi dua tab (`.seg`, pindah tanpa memuat ulang supaya isian formulir tetap ada; `?tab=dukung` membuka tab kedua): **Masukan** (formulir + ketentuan) dan **Dukungan** (Dukung Cek SBM, Bantu sebarkan, Ikuti pembaruan, Prinsip). Kartu Dukung Cek SBM hanya berisi satu tombol ke halaman Saweria (`SUPPORT.url`); nominal dan pembayaran, termasuk QRIS, diurus Saweria. Set `SUPPORT.on = false` untuk menyembunyikan seksi itu beserta kalimat dukungan di kartu Lainnya.

## Paragraf rata kiri-kanan

Teks penjelasan beberapa baris (butir peraturan, catatan, penafian, catatan kaki alat, isi tooltip, modal peringatan) rata kiri-kanan dengan baris terakhir rata kiri; daftar pemilihnya ada di akhir `css/app.css` dan `PROSE` di `js/hyph.js` (keduanya harus sama). Peramban belum punya kamus pemenggalan bahasa Indonesia, jadi `js/hyph.js` menyisipkan tanda pisah lunak (U+00AD) di batas suku kata dan titik putus tak terlihat (U+200B) setelah garis miring antarkata, lewat `MutationObserver` untuk konten yang dirender ulang. Saat menyalin, kedua karakter itu dibuang dari clipboard. Label, tombol, judul, tabel, angka, dan deskripsi kartu pendek tidak dibuat rata kiri-kanan.

## Alur dua halaman

Hitung Perjalanan, Perjadin (banyak tujuan), dan Dinas Pindah memakai alur `wizHead`/`wizBar`/`wizUpdate`/`wizGo` (`js/hitung.js`): halaman 1 Isi data, halaman 2 Estimasi biaya. Tombol Cek estimasi aktif setelah semua isian wajib lengkap (daftar kekurangan tampil di bilah bawah). Elemen akar memakai `data-wz="1|2"`; CSS menyembunyikan form atau hasil. Dinas Pindah selalu dibuka di Dalam negeri.

## PDF

PDF Hitung Perjalanan, Perjadin (banyak tujuan), dan Dinas Pindah selalu memuat halaman **Rincian per Orang** (`perOrang`/`pdfPerOrang`): komponen per orang untuk tiap tingkat (biaya per orang dalam satu tingkat SBM selalu sama), lalu rekonsiliasi ke total halaman 1 (komponen bersama seperti barang pindahan dan biaya layanan, serta selisih pembulatan bila ada).

Semua PDF memakai `pdfHead` dan `pdfFooter` (`js/hitung.js`): kaki halaman berisi disclaimer dengan bagian tebal (bukan dokumen resmi; keputusan pembayaran dan pertanggungjawaban wajib dicek ke PMK/KMK aslinya) dan tautan cek-sbm.vercel.app, tanpa nama akun.

## Favorit alat bantu

Halaman alat bantu (semua sub-alat di `TOOLS` plus Biaya Per Wilayah) punya tombol bintang `.page-fav` di kepala halaman (`addFavBtn`, dicocokkan lewat path hash ke `TOOL_FAV`). Kuncinya `alat:<k>` di daftar `saved` yang sama dengan satuan biaya, jadi urutan terbaru berlaku bersama. `favItems()` dipakai Akses cepat Beranda (maks. 8), halaman Favorit (dikelompokkan Alat bantu / Satuan biaya), hitungan di Lainnya, dan tanda bintang di halaman Alat Bantu.


## Tanggal perjalanan

`js/tanggal.js`: baris Tanggal (opsional) di Hitung Perjalanan, Uji Perjalanan, dan Perjadin (banyak asal). `hmOf` menghitung hari = selisih kalender + 1 dan malam = selisih kalender (maks. 365 hari); hasilnya mengisi stepper Hari/Malam dan tetap bisa diubah. Mengubah hari/malam secara manual mengosongkan tanggal. Rentang tanggal ikut di ringkasan, PDF (baris Lama), dan baris ringkas Uji.

## Bagikan lewat tautan

`js/bagi.js`: tombol Bagikan (`.page-share`, di sebelah Reset) pada Hitung, Uji, Perjadin banyak asal/tujuan, Dinas Pindah, Invoice, Pajak, Honorarium, Lembur, Pemeliharaan, dan Paket Kegiatan. Isian disimpan di hash `#/<alat>?bagi=<z|j><base64url>` (z = deflate-raw lewat CompressionStream, j = JSON polos), jadi tidak pernah terkirim ke server. Script inline ketiga di `<head>` memindahkan `bagi=` ke `window.__bagi` dan menghapusnya dari URL sebelum script analytics membaca alamat (hash script ini ada di CSP `vercel.json`). Muatan dari tautan dianggap tidak tepercaya: dibentuk ulang ke bentuk bawaan tiap alat (`shape`), teks dibersihkan, kunci berbahaya ditolak, ID tempat divalidasi dengan `resolve()`. Tautan > 8000 karakter ditolak.

## Cari Pasal Perjalanan Dinas

`#/pasal` (`js/pasal.js`), data `data/pmk-perjadin.json` dibangun oleh `scripts/build_pasal.py` dari teks PMK 113/PMK.05/2012 (teks digital) dan PMK 119/2023 (OCR, dikoreksi lewat daftar `FIX_119`; koreksi hanya untuk salah baca OCR yang sudah dicek ke gambar halaman, bukan mengubah bunyi). Pasal yang diubah (1, 2, 3, 8, 27, 32) memakai bunyi PMK 119/2023 dengan tautan ke bunyi awal; Pasal 36A–36E ditambahkan; Lampiran I–IX hanya judul + halaman PDF. Pencarian per ayat (semua kata harus ada, alias dpr/spd/up/ls/kkp), "pasal N" membuka pasal utuh. Hasil pasal juga muncul di palet Ctrl K dan halaman Cari.

```
python3 scripts/build_pasal.py   # membaca docs/pmk-113-2012.pdf dan docs/pmk-119-2023.pdf (perlu pdftotext)
```

Kumpulan kedua, **luar negeri** (`?set=ln`): `data/pmk-perjadin-ln.json` dari `scripts/build_pasal_ln.py`. Ketiga PDF (PMK 164/PMK.05/2015, 227/PMK.05/2016, 181/PMK.05/2019) adalah pindaian berlapis OCR. Pembersihan: (1) otomatis, kata yang tidak dikenal diganti hanya bila pola salah baca umum (cl→d, 1→r, rn→m, …) menghasilkan kata yang ada di kamus dari teks digital PMK 113/2012, PMK 54/2026, KMK 296/2026, PMK 32/2025; kata terpotong digabung bila gabungannya ada di kamus; (2) daftar `FIX`/`BFIX` untuk sisanya (dicek ke gambar halaman). Pasal 12, 13, 20, 25, 27, 31 memakai bunyi PMK 227/2016; Pasal 29, 29A (BAB IXA) dan 30 memakai bunyi PMK 181/2019; Pasal II PMK 181/2019 (peralihan) ikut. Lampiran: Lampiran I dan VI PMK 164/2015 plus Lampiran A–H PMK 181/2019 (judul + halaman PDF). Skrip memeriksa nomor pasal 1–40 dan daftar pasal yang diubah; bila OCR berubah, assert akan gagal. Halaman Cari Pasal punya tab Dalam negeri/Luar negeri dan memberi petunjuk bila kata kunci juga ada di kumpulan lain; palet Ctrl K dan halaman Cari menggabungkan hasil kedua kumpulan.

```
python3 scripts/build_pasal_ln.py   # membaca docs/pmk-164-2015.pdf, pmk-227-2016.pdf, pmk-181-2019.pdf (+ PDF digital sebagai kamus)
```

Semua perubahan 12–22 Desember 2026 sudah dicatat di `RILIS` sebagai 1.6.0 sampai 1.9.1.

## Statistik kunjungan

Vercel Web Analytics (anonim, tanpa cookie) lewat `<script defer src="/_vercel/insights/script.js">` di `index.html` dan template `scripts/build_seo.mjs`. Diaktifkan di dashboard Vercel (Analytics). Versi HTML tidak punya dukungan rute: perpindahan `#/...` tidak tercatat sebagai halaman terpisah. Tanpa script inline, jadi hash CSP tidak berubah; `connect-src 'self'` sudah mencakup `/_vercel/insights/*`. Teks Tentang aplikasi (Penyimpanan, Statistik kunjungan) harus tetap sesuai bila ini diubah.

## Riwayat Versi

`#/lainnya/versi` (`viewVersi` di `js/app.js`, data di `js/versi.js`). Tidak punya menu sendiri: dibuka dari Tentang aplikasi (baris Riwayat versi), tidak muncul di sidebar, kartu Lainnya, maupun pencarian. Nomor versi untuk pengguna memakai **MAYOR.MINOR.PERBAIKAN**: mayor = tahun anggaran baru atau perubahan besar (TA 2028 → 2.0.0), minor = fitur/menu baru, perbaikan = koreksi angka, rumus, atau tampilan. `APP_VER` = entri pertama `RILIS`; tampil di Tentang aplikasi, kaki halaman (teks biasa), dan pesan Beri Masukan. `VERSION` di `sw.js` tetap kode cache. **Setiap deploy yang terlihat pengguna: tambah entri di `RILIS` dan naikkan `VERSION`.**

## Menambah atau mengubah entri

1. Entri Perjalanan Dinas ada di `js/catalog.js`; bab lain di `js/entries-more.js` (nama, sinonim pencarian, poin penting dari Penjelasan).
2. Struktur sidebar dan halaman bab ada di `js/bab.js`.
3. Naikkan `VERSION` di `sw.js` dan tambah entri di `js/versi.js`.

## SEO: halaman teks statis

Aplikasi memakai alamat `#/…`, yang dianggap Google sebagai satu halaman. Supaya tiap satuan biaya bisa muncul di pencarian ("sbm hotel 2027", "uang harian sbm 2026"), `node scripts/build_seo.mjs` membuat halaman HTML statis tanpa JavaScript dari data yang sama: `sbm-2027/` dan `sbm-2026/` (daftar per tahun), `sbm/` (daftar semua tahun, dibuat dari `YEARS`; tujuan tautan "Versi teks semua tahun" di kaki halaman, jadi kaki halaman tidak perlu diubah saat ada TA baru), `sbm-<tahun>/<slug>/` (satu entri `ENTRIES` di `js/catalog.js`: tabel lengkap, pengertian, ketentuan, rujukan, tombol ke aplikasi), plus `sitemap.xml` dan `robots.txt`. Gaya di `css/seo.css` (mandiri, tidak memakai `app.css`). **Jalankan ulang skrip ini setiap kali `data/sbm*.json` atau `js/catalog.js` berubah**, lalu commit hasilnya. `index.html` memuat data terstruktur `WebSite` (`name: Cek SBM`) agar Google menampilkan nama situs "Cek SBM", bukan "Vercel".
