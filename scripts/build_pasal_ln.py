#!/usr/bin/env python3
"""Bangun data/pmk-perjadin-ln.json: teks pasal PMK 164/PMK.05/2015 tentang Tata Cara Pelaksanaan Perjalanan Dinas
Luar Negeri, sebagaimana diubah PMK 227/PMK.05/2016 dan PMK 181/PMK.05/2019.

Ketiga PDF adalah salinan pindaian berlapis OCR. Salah baca OCR dibersihkan dengan dua cara:
1. otomatis: kata yang tidak dikenal diganti hanya bila hasil penggantian pola salah baca yang umum (cl→d, 1→r,
   rn→m, m→in, dst.) menghasilkan kata yang ada di kamus dari teks digital PMK 113/2012, PMK 54/2026, KMK 296/2026,
   dan PMK 32/2025; kata yang terpotong digabung bila gabungannya ada di kamus;
2. manual: daftar FIX di bawah, untuk salah baca yang tidak tertangkap cara 1 (semuanya dicek ke gambar halaman).
Kalimat aslinya tidak diubah. Pasal yang diubah ditampilkan dengan bunyi perubahan terakhir.
Jalankan: python3 scripts/build_pasal_ln.py  (butuh pdftotext dari poppler-utils)
"""
import importlib.util, itertools, json, re, subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location('bp', ROOT / 'scripts/build_pasal.py')
bp = importlib.util.module_from_spec(spec); spec.loader.exec_module(bp)
DOC = {k: ROOT / f'docs/pmk-{v}.pdf' for k, v in {'l164': '164-2015', 'l227': '227-2016', 'l181': '181-2019'}.items()}
OUT = ROOT / 'data/pmk-perjadin-ln.json'


def text(pdf, layout=False):
    return subprocess.run(['pdftotext', *(['-layout'] if layout else []), str(pdf), '-'], capture_output=True, text=True, check=True).stdout


def pages(pdf, first, last):
    out = []
    for p in range(first, last + 1):
        t = subprocess.run(['pdftotext', '-layout', '-f', str(p), '-l', str(p), str(pdf), '-'], capture_output=True, text=True, check=True).stdout
        out += [(p, ln) for ln in t.splitlines()]
    return out


# ---------- kamus dan perbaikan otomatis ----------
DIC = set()
for f in ['pmk-113-2012', 'pmk-54-2026', 'kmk-296-2026', 'pmk-32-2025']:
    DIC |= {w.lower() for w in re.findall(r'[A-Za-z]+', text(ROOT / f'docs/{f}.pdf'))}
_bad = re.compile(r'(^cl|cl$|[a-z]cl[aeiou]|1|rn)')
DIC |= {w.lower() for w in re.findall(r'[A-Za-z]+', text(DOC['l181'], True)) if len(w) > 3 and not _bad.search(w.lower())}
DIC |= set('''paspor visa exit permit business published premium executive standard deluxe asuransi bertolak kedatangan perwakilan
detasering pengumandahan magang konferensi lokakarya pameran promosi training kursus singkat short course penelitian doctoral post strata
jenazah pemetian angkutan nurse pengasuh difabel sekretaris pribadi kepala rumah tangga pembantu konsul jenderal kuasa usaha deputi wakil
tetap duta besar luar biasa berkuasa penuh misi delegasi representasi envoy special utusan khusus presiden perwira tinggi menengah tni polri
refund boarding pass airport tax retribusi maskapai kahar hambatan dirawat perawatan lumpsum rampung transit penginapan uang harian saku
lokal first eksekutif ekonomi kelas moda transportasi udara darat air pesawat bandar pelabuhan stasiun terminal bus diagnosa medis ijazah
penjemputan pengantaran menyandang penghasilan berumur kandung tiri angkat istri suami keluarga pengikut sah tujuan pindah golongan
klasifikasi rombongan setempat staff'''.split())
SUBS = [('cl', 'd'), ('1j', 'rj'), ('1', 'r'), ('1', 'i'), ('1', 'l'), ('rn', 'm'), ('m', 'ri'), ('m', 'ai'), ('m', 'in'), ('m', 'ni'), ('n', 'ri'),
        ('en', 'eri'), ('l', 'i'), ('i', 'l'), ('c', 'e'), ('e', 'c'), ('tn', 'm'), ('li', 'h'), ('ii', 'u'), ('u', 'ii'), ('h', 'b'), ('b', 'h'),
        ('j', 'i'), ('f', 't'), ('t', 'f'), ('a', 'o'), ('o', 'a'), ('1', 't')]
known = lambda w: w.lower() in DIC
keep = lambda src, w: w[:1].upper() + w[1:] if src[:1].isupper() else w


def wfix(w):
    if not re.fullmatch(r'[A-Za-z1]+', w) or known(w) or len(w) < 3 or w.startswith('Pasal') or w.isupper():
        return w
    lw = w.lower()
    for a, b in SUBS:
        if a in lw and lw.replace(a, b) in DIC:
            return keep(w, lw.replace(a, b))
    for (a, b), (c, d) in itertools.permutations(SUBS, 2):
        if a in lw:
            x = lw.replace(a, b)
            if c in x and x.replace(c, d) in DIC:
                return keep(w, x.replace(c, d))
    for a, b in SUBS:
        i = lw.find(a)
        while i >= 0:
            c = lw[:i] + b + lw[i + len(a):]
            if c in DIC:
                return keep(w, c)
            i = lw.find(a, i + 1)
    return w


def auto(s):
    toks = re.split(r'(\s+)', s)
    out, i = [], 0
    while i < len(toks):
        t = toks[i]
        if i + 2 < len(toks) and re.fullmatch(r'[A-Za-z1]+', t) and re.fullmatch(r'[A-Za-z1]+[,.;:)]?', toks[i + 2]) and len(toks[i + 1]) <= 2:
            nxt, pun = toks[i + 2], ''
            if nxt[-1] in ',.;:)':
                pun, nxt = nxt[-1], nxt[:-1]
            if not (known(t) and known(nxt)) and len(t) + len(nxt) >= 5 and not t.isupper():
                c = wfix(t + nxt)
                if known(c):
                    out.append(c + pun); i += 3; continue
        out.append(t); i += 1
    return re.sub(r'[A-Za-z1]+', lambda m: wfix(m.group(0)), ''.join(out))


# ---------- perbaikan manual (sebelum perbaikan otomatis) ----------
FIX = [
    (r'[­]', '-'), (r'[�·_~]', ' '), (r'(?<=[a-z])[:;]+(?=[a-z])', ''), (r'(?<=[a-z]),(?=[a-z])', ''), (r'(?<=[a-z])\.(?=[a-z]{2,}\b)', ''),
    (r'\bf3AB\b', 'BAB'), (r'\bRUANO\b', 'RUANG'), (r'\bBAB(IXA)\b', r'BAB \1'), (r'^(\s*)BABX\s*$', r'\1BAB X'), (r"^(\s*)p\W*asal\s+(\d+)", r'\1Pasal \2'), (r'^(\s*)Pasall\s*$', r'\1Pasal I'), (r'\bPasal(\d)', r'Pasal \1'),
    (r'\bPasal\s+(\d)\s(\d)\b', r'Pasal \1\2'), (r'\(\s*l\s*0\s*\)', '(10)'), (r'\(\s*(\d)\s*(\d)\s*\)', r'(\1\2)'), (r'\(\s*(\d)\s*\)', r'(\1)'),
    (r'\(\s*l\s*\)', '(1)'), (r'\(\s*(\d)\s*([a-z])\s*\)', r'(\1\2)'), (r'\bPMK\.OS\b', 'PMK.05'), (r'\b1 3 \(tiga belas\)', '13 (tiga belas)'),
    (r'\ba tau\b', 'atau'), (r'\bpad a\b', 'pada'), (r'\bdan/ atau\b', 'dan/atau'), (r'\bdanjatau\b', 'dan/atau'), (r'jbukti\b', '/bukti'),
    (r'jtanda\b', '/tanda'), (r'Pernyataanjtanda', 'Pernyataan/tanda'), (r'kuitansijbukti', 'kuitansi/bukti'), (r'\bpemberi tah uan\b', 'pemberitahuan'),
    (r'\bPelaksahaan\b', 'Pelaksanaan'), (r'\bLenibaran\b', 'Lembaran'), (r'\bun\.?tLtk\b', 'untuk'), (r'\bdalar[hr]i?\b', 'dalam'),
    (r'\bmerigambil\b', 'mengambil'), (r'^(\s*)pinas\b', r'\1Dinas'), (r'\bsatuart\b', 'satuan'), (r'\bmeriatausahakan\b', 'menatausahakan'),
    (r'\bIilempertanggungjawabkan\b', 'mempertanggungjawabkan'), (r'\bpettanggungjawaban\b', 'pertanggungjawaban'), (r'\bpnns1p\b', 'prinsip'),
    (r'\bbe18nja\b', 'belanja'), (r'\bbe18:nja\b', 'belanja'), (r'\bdengm\b', 'dengan'), (r'\bdeng;?:?m\b', 'dengan'), (r'\bberkenatn\b', 'berkenaan'), (r'\bberkena:;:tn\b', 'berkenaan'), (r'\bmekani:?;?;?me\b', 'mekanisme'), (r'\bmekanime\b', 'mekanisme'),
    (r'\bv:?1sa\b', 'visa'), (r'\bdipersyai\s*atkan\b', 'dipersyaratkan'), (r'\bPernyatac;?i\.?n\b', 'Pernyataan'), (r'\bPernyatacin\b', 'Pernyataan'),
    (r'\bbetkenaan\b', 'berkenaan'), (r'\bPimpirian\b', 'Pimpinan'), (r'\bmerterbitkan\b', 'menerbitkan'), (r'(?<![A-Za-z])enerbitan\b', 'Penerbitan'),
    (r'\batau basil\b', 'atau hasil'), (r'\(\s*ujuh puluh', '(tujuh puluh'), (r'\bPr\s?siden\b', 'Presiden'), (r'\bDirias\b', 'Dinas'),
    (r'\bstasilin\b', 'stasiun'), (r'\bhari1yang\s+ditetapkan', 'hari yang ditetapkan'), (r'\binakan\b', 'makan'), (r'\bhariah\b', 'harian'),
    (r'\bPerwakifan\b', 'Perwakilan'), (r'\bmembmya\b', 'membawa'), (r'\bketerarigan\b', 'keterangan'), (r'\btetpisahkan\b', 'terpisahkan'),
    (r'\bmepgenai\b', 'mengenai'), (r'\bPerrtbayaran\b', 'Pembayaran'), (r'\bdaii\b', 'dari'), (r'\bPennit\b', 'Permit'), (r'\bperhbatalan\b', 'pembatalan'),
    (r'\bpembebanari\b', 'pembebanan'), (r'\bsatua\s*$', 'satuan'), (r'\bPerjalarian\b', 'Perjalanan'), (r'\bpelaksanaah\b', 'pelaksanaan'),
    (r'\bmelipuh\b', 'meliputi'), (r'\bdetaser ing\b', 'detasering'), (r'\bsetirigkat\b', 'setingkat'), (r'\btercantuni\b', 'tercantum'),
    (r'\bPengertdalian\b', 'Pengendalian'), (r'\breftmd\b', 'refund'), (r'\bPendapatari\b', 'Pendapatan'), (r'\bs e bagaimana\b', 'sebagaimana'), (r'\b2 5 \(dua pul', '25 (dua pul'), (r'\bd i hotel\b', 'di hotel'), (r'\bM e n teri\b', 'Menteri'), (r'\bN e geri\b', 'Negeri'),
    (r'\bb e berapa\b', 'beberapa'), (r'\bp e ngundangan\b', 'pengundangan'), (r'\bB agi\b', 'Bagi'), (r'\bs aat\b', 'saat'), (r'\b9 7 ?/', '97/'),
    (r'\bDina s\b', 'Dinas'), (r'\bpe rjalanan\b', 'perjalanan'), (r'\btransp ortasi\b', 'transportasi'), (r'\baya t\b', 'ayat'),
    (r'\bperjala nan\b', 'perjalanan'), (r'\(Sa\)', '(5a)'), (r'\(la\)', '(1a)'), (r"\bayat' \(q\)", 'ayat (6)'), (r'\bclisetorkan\b', 'disetorkan'), (r'\bdanjabatan\b', 'dan jabatan'), (r'\bpe,\s*rjalanan\b', 'perjalanan'), (r'\bpenenma\b', 'penerima'), (r'\bpengmapan\b', 'penginapan'),
    (r'\bsepanJang\b', 'sepanjang'), (r'\bnegen\b', 'negeri'), (r'\b([Pp])erj alan an\b', r'\1erjalanan'), (r'\bse bagian\b', 'sebagian'),
    (r'\bsesum\b', 'sesuai'), (r'Perjalana\S\b', 'Perjalanan'), (r"\bya'ng\b", 'yang'), (r'\bcJabatan\b', 'Jabatan'), (r'\bBasil\b', 'Hasil'),
    (r'\bDinas,Jabatan\b', 'Dinas Jabatan'), (r'\byang\s*\.\s+selanjutnya', 'yang selanjutnya'), (r'^\s*\.\s+(?=selanjutnya)', ' '),
    (r'\bdapat\. mengakibatkan', 'dapat mengakibatkan'), (r'\byang- diberikan', 'yang diberikan'), (r'\s+ef\s+pada\b', ' pada'), (r'\bTansportasi\b', 'Transportasi'),
]
# Perbaikan pada teks blok (setelah baris digabung)
BFIX = [(r'\(\.1\)', '(1)'), (r'pada\.ayat', 'pada ayat'), (r'; \{ dan/atau /-,', '; dan/atau'), (r'\bs e bagaimana\b', 'sebagaimana'),
        (r'\bM e n te ri\b', 'Menteri'), (r'(\d) /PMK', r'\1/PMK'), (r'Dinas,\s?Jabatan', 'Dinas Jabatan'), (r'\bdicantumkan ef pada\b', 'dicantumkan pada'), (r'\bpemberi tah uan\b', 'pemberitahuan'), (r'(?<=negara\.) f$', ''), (r'Efs\s*i?\s*iensi', 'Efisiensi'), (r'prinsip-\s*prinsip', 'prinsip-prinsip'), (r'\s+([,.;:])', r'\1'), (r'\(\s+', '('), (r'\s+\)', ')'),
        (r'\s{2,}', ' '), (r'perundang- undangan', 'perundang-undangan'), (r'komponen- komponen', 'komponen-komponen')]


def headln(s):
    c = re.sub(r'[^A-Za-z]', '', s).upper()
    return (not c and not re.search(r'\d', s) and s.strip() in ('', '.', ',', '-', "'", '"')) or (not s.strip()) or \
        c in ('SALINAN', 'SALIN', 'AN') or bool(re.fullmatch(r'\s*-\s*\d+\s*-\s*', s)) or 'jdih' in s.lower() or \
        (c.startswith(('MENTER', 'MENTERIKE', 'MENTE')) and len(c) <= 17) or (c.startswith(('REPUB', 'PEPUB', 'EPUB', 'RFPUB')) and len(c) <= 19) or \
        c in ('MENTERIKEUANGAN', 'REPUBLIKINDONESIA', 'NDONESIA', 'INDONESIA')


def clean_lines(doc, first, last):
    out, lastl = [], ''
    for p, ln in pages(DOC[doc], first, last):
        if headln(ln):
            continue
        for a, b in FIX:
            ln = re.sub(a, b, ln)
        ln = auto(ln)
        ln = re.sub(r'^(\s*)(\d)\s(\d)\s?\.(?=\s)', r'\1\2\3.', ln)
        ln = re.sub(r'^(\s*)(\d+|[a-z])\s\.(?=\s)', r'\1\2.', ln)
        m = re.match(r'^(\s*)I\.(?=\s)', ln)
        if m:  # OCR membaca "1." atau "i." sebagai "I."
            ln = m.group(1) + ('i.' if lastl == 'h.' else '1.') + ln[m.end():]
        m = re.match(r'^\s*(\(\d+[a-z]?\)|[a-z]\.|\d+\.)\s', ln)
        if m:
            lastl = m.group(1)
        if ln.strip():
            out.append((p, ln))
    return out


def bfix(ps):
    for x in ps:
        for b in x['b']:
            for a, c in BFIX:
                b[2] = re.sub(a, c, b[2])
            b[2] = b[2].strip()
    return ps


def items_of(body):
    items, cur = [], None
    for p, ln in body:
        m = re.match(r'^\s*(\d+)\.\s+(Ketentuan|Di\s*antara|Mengubah|Menambahkan)\b(.*)$', ln)
        if m and int(m.group(1)) == len(items) + 1:
            cur = {'n': int(m.group(1)), 'ins': [m.group(2) + m.group(3)], 'lines': [], 'inHead': True}
            items.append(cur); continue
        if cur is None:
            continue
        if cur['inHead'] and not re.match(r'^\s*(Pasal\s+\d|BAB\s)', ln.strip()):
            cur['ins'].append(ln.strip()); continue
        cur['inHead'] = False
        cur['lines'].append((p, ln))
    return items


def main():
    # ---------- PMK 164/2015 ----------
    L = clean_lines('l164', 1, 26)
    s = next(i for i, (_, ln) in enumerate(L) if ln.strip() == 'BAB I')
    e = next(i for i, (_, ln) in enumerate(L) if re.search(r'Agar\s+setiap\s+orang', ln))
    p164 = bfix(bp.parse_body(L[s:e], 'l164'))
    nos = [x['no'] for x in p164]
    assert nos == [str(n) for n in range(1, 41)], nos

    # ---------- PMK 227/2016 ----------
    R = clean_lines('l227', 1, 15)
    i0 = next(i for i, (_, ln) in enumerate(R) if ln.strip() == 'Pasal I')
    i1 = next(i for i, (_, ln) in enumerate(R) if ln.strip() == 'Pasal II')
    ch227 = {}
    for it in items_of(R[i0 + 1:i1]):
        ins = re.sub(r'\s+', ' ', ' '.join(it['ins'])).strip()
        for ps in bfix(bp.parse_body(it['lines'], 'l227')):
            ps['ubah'] = f'PMK 227/2016 Pasal I angka {it["n"]}: {ins}'; ps['by'] = 'l227'
            ch227[ps['no']] = ps
    assert sorted(ch227) == sorted(['12', '13', '20', '25', '27', '29', '29A', '30', '31']), sorted(ch227)

    # ---------- PMK 181/2019 ----------
    T = clean_lines('l181', 1, 11)
    j0 = next(i for i, (_, ln) in enumerate(T) if ln.strip() == 'Pasal I')
    j1 = next(i for i, (_, ln) in enumerate(T) if ln.strip() == 'Pasal II')
    j2 = next(i for i, (_, ln) in enumerate(T) if re.search(r'Agar\s+setiap\s+orang', ln))
    ch181, bab9a = {}, None
    for it in items_of(T[j0 + 1:j1]):
        ins = re.sub(r'\s+', ' ', ' '.join(it['ins'])).strip()
        for ps in bfix(bp.parse_body(it['lines'], 'l181')):
            ps['ubah'] = f'PMK 181/2019 Pasal I angka {it["n"]}: {ins}'; ps['by'] = 'l181'
            ch181[ps['no']] = ps
            if ps['no'] == '29':
                bab9a = ps['bab']
    assert sorted(ch181) == ['29', '29A', '30'], sorted(ch181)

    out = []
    for x in list(ch227.values()) + list(ch181.values()):
        x['ubah'] = re.sub(r'\s+,', ',', x['ubah'])
    for ps in p164:
        no = ps['no']
        c = ch181.get(no) or ch227.get(no)
        if c:
            if no in ch181 and no in ch227:
                c['ubah'] += f' (sebelumnya diubah PMK 227/2016)'
            c['bab'] = bab9a if no == '29' else ps['bab']
            c['asli'] = {'src': 'l164', 'page': ps['page']}
            out.append(c)
        else:
            out.append(ps)
        if no == '29':
            a = ch181['29A']
            a['bab'] = bab9a; a['add'] = 'l227'
            a['ubah'] = 'Ditambahkan PMK 227/2016 (Pasal I angka 6), diubah PMK 181/2019 (Pasal I angka 1). Yang ditampilkan bunyi PMK 181/2019.'
            out.append(a)
    pII = {'no': 'II', 'bab': 'PMK 181/2019 · Ketentuan Peralihan dan Penutup', 'src': 'l181', 'page': T[j1][0], 'b': bfix([{'b': bp.blocks(T[j1 + 1:j2])}])[0]['b']}
    out.append(pII)

    lamp = [
        ['I', 'Format Surat Tugas (PMK 164/2015)', 27, 'l164'],
        ['A', 'Komponen Biaya Perjalanan Dinas Jabatan', 12, 'l181'], ['B', 'Golongan Pelaksana SPD dan Klasifikasi Moda Transportasi', 14, 'l181'],
        ['C', 'Format Surat Perjalanan Dinas (SPD)', 15, 'l181'], ['D', 'Format Rincian Biaya Perjalanan Dinas', 17, 'l181'],
        ['E', 'Format Surat Pernyataan Pembatalan Tugas Perjalanan Dinas', 18, 'l181'], ['F', 'Format Surat Pernyataan Pembebanan Biaya Pembatalan', 20, 'l181'],
        ['G', 'Format Daftar Pengeluaran Riil', 22, 'l181'], ['H', 'Format Surat Pernyataan Telah Melaksanakan Tugas Perjalanan Dinas', 23, 'l181'],
        ['VI', 'Klasifikasi Asuransi Perjalanan (PMK 164/2015)', 37, 'l164'],
    ]
    data = {
        'src': {
            'l164': {'s': 'PMK 164/2015', 'n': 'PMK Nomor 164/PMK.05/2015 tentang Tata Cara Pelaksanaan Perjalanan Dinas Luar Negeri', 'doc': 'docs/pmk-164-2015.pdf'},
            'l227': {'s': 'PMK 227/2016', 'n': 'PMK Nomor 227/PMK.05/2016 tentang Perubahan atas PMK Nomor 164/PMK.05/2015', 'doc': 'docs/pmk-227-2016.pdf'},
            'l181': {'s': 'PMK 181/2019', 'n': 'PMK Nomor 181/PMK.05/2019 tentang Perubahan Kedua atas PMK Nomor 164/PMK.05/2015', 'doc': 'docs/pmk-181-2019.pdf'},
        },
        'pasal': [{k: v for k, v in x.items() if k in ('no', 'bab', 'src', 'page', 'ubah', 'asli', 'by', 'add', 'b')} for x in out],
        'lamp': [{'no': a, 't': b, 'page': c, 'src': d} for a, b, c, d in lamp],
        'lampT': 'Lampiran yang berlaku: Lampiran I dan VI PMK 164/2015, Lampiran A–H PMK 181/2019',
    }
    # Sisa salah baca OCR (dicocokkan dengan halaman PDF)
    OCR = [('1 00%', '100%'), ('P O LRI', 'POLRI'), ('P OLRI', 'POLRI'), ('diterimanya k Kas', 'diterimanya ke Kas'), ('dalam negeri -ke', 'dalam negeri ke'), ('anggota. POLRI', 'anggota POLRI'), ('dilakukan:Perjalanan', 'dilakukan Perjalanan'), ('biaya- biaya', 'biaya-biaya'), ('dimaksud. pada', 'dimaksud pada'), ('Perjalanan - Dinas Jabatan: sebagaimana', 'Perjalanan Dinas Jabatan sebagaimana'), ('prioritas yang. berkaitan', 'prioritas yang berkaitan'), ('se bagaimana', 'sebagaimana'), ('alas an pembatalan', 'alasan pembatalan')]
    for x in data['pasal']:
        for b in x['b']:
            b[2] = re.sub(r'^\. ', '', b[2])
            for a, c in OCR:
                b[2] = b[2].replace(a, c)
    OUT.write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    print('pasal', len(data['pasal']), 'diubah', len(ch227) + len(ch181), 'ukuran', OUT.stat().st_size)


if __name__ == '__main__':
    main()
