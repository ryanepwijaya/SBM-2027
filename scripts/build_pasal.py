#!/usr/bin/env python3
"""Bangun data/pmk-perjadin.json: teks pasal PMK 113/PMK.05/2012 dan perubahannya dalam PMK 119 Tahun 2023.

Sumber: docs/pmk-113-2012.pdf (teks digital) dan docs/pmk-119-2023.pdf (salinan pindaian berlapis OCR).
Teks PMK 119/2023 dibersihkan dari salah baca OCR yang pasti (daftar FIX_119); kalimat aslinya tidak diubah,
termasuk rujukan yang tertulis apa adanya di dokumen. Pasal yang diubah ditampilkan dengan bunyi PMK 119/2023.
Jalankan: python3 scripts/build_pasal.py  (butuh pdftotext dari poppler-utils)
"""
import json, re, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DOC113, DOC119 = ROOT / 'docs/pmk-113-2012.pdf', ROOT / 'docs/pmk-119-2023.pdf'
OUT = ROOT / 'data/pmk-perjadin.json'


def pages(pdf, first, last):
    out = []
    for p in range(first, last + 1):
        t = subprocess.run(['pdftotext', '-layout', '-f', str(p), '-l', str(p), str(pdf), '-'], capture_output=True, text=True, check=True).stdout
        for ln in t.splitlines():
            out.append((p, ln))
    return out


HEAD = re.compile(r'^\s*(MENTERI\s*KEUANGAN|REPUBLIK INDONESIA|SALINAN|-\s*\d+\s*-|jdih\.kemenkeu\.go\.id|[/(I]\s*)$')

FIX_119 = [
    (r'\bclan\b', 'dan'), (r'se bagaimana', 'sebagaimana'), (r'se bagian', 'sebagian'), (r'anggaran\. pada', 'anggaran pada'), (r'\bmengena1\b', 'mengenai'), (r'pegawai negen\b', 'pegawai negeri'),
    (r'pengmapan', 'penginapan'), (r'pos1s1', 'posisi'), (r'\(\s*l\s*a\)', '(1a)'), (r'\(\s*l\s*b\)', '(1b)'), (r'\(\s*1\s*b\)', '(1b)'),
    (r'\(\s*1\s*a\)', '(1a)'), (r'\(\s+1\)', '(1)'), (r'ke berangkatan', 'keberangkatan'), (r'pemerin tahan', 'pemerintahan'),
    (r'\bPasal(\d)', r'Pasal \1'), (r'BABIXA', 'BAB IXA'), (r'(\w)\s*/\s+(\w)', r'\1/\2'), (r'(\w)\s+/\s*(\w)', r'\1/\2'),
    (r'\ba tau\b', 'atau'), (r'working space\}', 'working space)'), (r'chief \.financial', 'chief financial'),
    (r'^(\s*)J\.(\s+lamanya)', r'\1j.\2'), (r'^(\s*)1\.(\s+Tempat Tujuan;)', r'\1i.\2'), (r'^(\s*)1\.(\s+tanggal kembali;)', r'\1l.\2'),
    (r'Perj alanan', 'Perjalanan'), (r'biaya \.$', 'biaya'), (r'Nega ra', 'Negara'), (r'tenta ng', 'tentang'),
]
# Label di awal baris yang sebenarnya lanjutan kalimat ("... pada ayat" + "(1) huruf b ...")
CONT = re.compile(r'\b(ayat|huruf|angka|Pasal\s+\d+[A-Z]?)$')
SMALL = {'dan', 'atau', 'di', 'ke', 'dari', 'bagi', 'yang', 'untuk', 'dengan', 'pada', 'dalam'}
def title_id(s):
    w = s.title().split(' ')
    return ' '.join(x.lower() if i and x.lower() in SMALL else x for i, x in enumerate(w))

LBL = re.compile(r'^(\(\d+[a-z]?\)|[a-z]\.|\d+\.)\s+(.*)$')


def blocks(lines):
    """Gabungkan baris tata letak menjadi blok [tingkat, label, teks]."""
    out, ctx = [], {'ayat': False, 'huruf': False}
    for _, raw in lines:
        s = re.sub(r'\s+', ' ', raw).strip()
        if not s:
            continue
        m = LBL.match(s)
        if m and out and CONT.search(out[-1][2]):
            m = None
        if m:
            lbl, txt = m.group(1), m.group(2)
            if lbl.startswith('('):
                lvl = 0; ctx['ayat'] = True; ctx['huruf'] = False
            elif re.match(r'[a-z]\.', lbl):
                lvl = 1 if ctx['ayat'] or ctx.get('angka') else 0; ctx['huruf'] = True
            else:
                lvl = (2 if ctx['ayat'] else 1) if ctx['huruf'] else (1 if ctx['ayat'] else 0); ctx['angka'] = not ctx['huruf'] and not ctx['ayat']
            out.append([lvl, lbl, txt])
        elif out:
            prev = out[-1][2]
            out[-1][2] = prev + s if prev.endswith('-') and not prev.endswith(' -') else prev + ' ' + s
        else:
            out.append([0, '', s])
    for b in out:
        b[2] = re.sub(r'\s+([,;:.)])', r'\1', b[2]).replace('( ', '(').strip()
    return out


def parse_body(lines, src):
    """Pecah baris menjadi BAB dan Pasal; kembalikan daftar pasal {no, bab, page, b}."""
    res, bab, cur, i = [], '', None, 0
    while i < len(lines):
        p, ln = lines[i]
        s = ln.strip()
        mb = re.match(r'^BAB\s+([IVXL]+A?)$', s)
        mp = re.match(r'^Pasal\s+(\d+[A-Z]?)$', s)
        if mb:
            title = []
            j = i + 1
            while j < len(lines) and not re.match(r'^\s*Pasal\s+\d', lines[j][1]) and len(title) < 4:
                t = lines[j][1].strip()
                if t and not HEAD.match(lines[j][1]):
                    title.append(t)
                j += 1
            bab = f"BAB {mb.group(1)} · {title_id(' '.join(title))}" if title else f'BAB {mb.group(1)}'
            i = j
            continue
        if mp:
            cur = {'no': mp.group(1), 'bab': bab, 'src': src, 'page': p, 'lines': []}
            res.append(cur)
        elif cur is not None and not HEAD.match(ln):
            cur['lines'].append((p, ln))
        i += 1
    for c in res:
        c['b'] = blocks(c.pop('lines'))
    return res


def main():
    # ---------- PMK 113/2012: halaman batang tubuh 1–23 ----------
    L = [(p, ln) for p, ln in pages(DOC113, 1, 23) if not HEAD.match(ln)]
    start = next(i for i, (_, ln) in enumerate(L) if ln.strip() == 'BAB I')
    end = next(i for i, (_, ln) in enumerate(L) if re.search(r'Agar\s+setiap\s+orang\s+mengetahuinya', ln))
    p113 = parse_body(L[start:end], 'p113')
    nos = [x['no'] for x in p113]
    assert nos == [str(n) for n in range(1, 44)], nos

    # ---------- PMK 119/2023 ----------
    R = []
    for p, ln in pages(DOC119, 1, 12):
        if HEAD.match(ln):
            continue
        for a, b in FIX_119:
            ln = re.sub(a, b, ln)
        R.append((p, ln))
    i0 = next(i for i, (_, ln) in enumerate(R) if ln.strip() == 'Pasal I')
    i1 = next(i for i, (_, ln) in enumerate(R) if ln.strip() == 'Pasal II')
    i2 = next(i for i, (_, ln) in enumerate(R) if re.search(r'Agar\s+setiap\s+orang\s+mengetahuinya', ln))
    body = R[i0 + 1:i1]
    # Pisahkan per angka perubahan: "1. Ketentuan Pasal 1 diubah ..." / "7. Di antara BAB IX ..."
    items, cur = [], None
    for p, ln in body:
        m = re.match(r'^\s*(\d+)\.\s+(Ketentuan|Di antara)\b(.*)$', ln)
        if m and int(m.group(1)) == (len(items) + 1):
            cur = {'n': int(m.group(1)), 'ins': [m.group(2) + m.group(3)], 'lines': [], 'inHead': True}
            items.append(cur)
            continue
        if cur is None:
            continue
        if cur['inHead'] and not re.match(r'^\s*(Pasal\s+\d|BAB\s)', ln.strip()) and ln.strip():
            cur['ins'].append(ln.strip())
            continue
        cur['inHead'] = False
        cur['lines'].append((p, ln))
    changed, added = {}, []
    for it in items:
        ins = re.sub(r'\s+', ' ', ' '.join(it['ins'])).strip()
        for ps in parse_body(it['lines'], 'p119'):
            ps['ubah'] = f'PMK 119/2023 Pasal I angka {it["n"]}: {ins}'
            if ps['no'] in nos:
                changed[ps['no']] = ps
            else:
                ps['bab'] = 'BAB IXA · Perjalanan Dinas Jabatan Menggunakan Sistem Elektronik Perjalanan Dinas'
                added.append(ps)
    assert sorted(changed) == ['1', '2', '27', '3', '32', '8'], sorted(changed)
    assert [a['no'] for a in added] == ['36A', '36B', '36C', '36D', '36E'], [a['no'] for a in added]

    out = []
    for ps in p113:
        if ps['no'] in changed:
            c = changed[ps['no']]
            c['bab'] = ps['bab']
            c['asli'] = {'src': 'p113', 'page': ps['page']}
            out.append(c)
        else:
            out.append(ps)
        if ps['no'] == '36':
            out.extend(added)
    # Pasal II PMK 119/2023 (peralihan dan mulai berlaku)
    pII = {'no': 'II', 'bab': 'PMK 119/2023 · Ketentuan Peralihan dan Penutup', 'src': 'p119', 'page': R[i1][0], 'b': blocks(R[i1 + 1:i2])}
    out.append(pII)

    lamp = [
        ['I', 'Format Surat Perjalanan Dinas (SPD)', 24], ['II', 'Format Rincian Biaya Perjalanan Dinas', 26],
        ['III', 'Komponen Biaya Perjalanan Dinas Jabatan', 27], ['IV', 'Fasilitas Transpor bagi Pelaksana SPD dan Keluarga', 33],
        ['V', 'Rincian Biaya Perjalanan Dinas Jabatan untuk Mengikuti Kegiatan Rapat, Seminar, dan Sejenisnya', 34],
        ['VI', 'Satuan Volume Pengepakan dan Angkutan Barang', 36], ['VII', 'Format Surat Pernyataan Pembatalan Tugas Perjalanan Dinas Jabatan', 37],
        ['VIII', 'Format Surat Pernyataan Pembebanan Biaya Pembatalan Perjalanan Dinas Jabatan', 39], ['IX', 'Format Daftar Pengeluaran Riil', 41],
    ]
    data = {
        'src': {
            'p113': {'s': 'PMK 113/2012', 'n': 'PMK Nomor 113/PMK.05/2012 tentang Perjalanan Dinas Dalam Negeri bagi Pejabat Negara, Pegawai Negeri, dan Pegawai Tidak Tetap', 'doc': 'docs/pmk-113-2012.pdf'},
            'p119': {'s': 'PMK 119/2023', 'n': 'PMK Nomor 119 Tahun 2023 tentang Perubahan atas PMK Nomor 113/PMK.05/2012', 'doc': 'docs/pmk-119-2023.pdf'},
        },
        'pasal': [{k: v for k, v in x.items() if k in ('no', 'bab', 'src', 'page', 'ubah', 'asli', 'b')} for x in out],
        'lamp': [{'no': a, 't': b, 'page': c} for a, b, c in lamp],
    }
    # Pasal 14: lapisan teks PDF berisi tanda kurung dan nomor catatan yang tidak tampak di halaman cetaknya
    for x in data['pasal']:
        if x['no'] == '14':
            for b in x['b']:
                for a, c in [('Dalam (hal', 'Dalam hal'), ('melebihi 1 jumlah', 'melebihi jumlah'), ('Tugas/SPD) dan', 'Tugas/SPD dan'), ('Tambahan (uang', 'Tambahan uang'), ('representasi, 3 dan', 'representasi, dan'), ('sebagaimana) dimaksud', 'sebagaimana dimaksud'), ('jumlah 4 hari', 'jumlah hari'), ('SPD harus) meng', 'SPD harus meng'), ('Ketentuan (pengembalian', 'Ketentuan pengembalian'), ('penginapan, 5 uang', 'penginapan, uang'), ('dalam) Kota', 'dalam Kota')]:
                    b[2] = b[2].replace(a, c)
    OUT.write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    print('pasal', len(data['pasal']), 'diubah', len(changed), 'baru', len(added), 'ukuran', OUT.stat().st_size)


if __name__ == '__main__':
    main()
