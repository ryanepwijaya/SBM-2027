"""Peta baris tabel SBM -> halaman PDF, untuk butir yang tabelnya lebih dari satu halaman.

Hasil: js/hal.js. Isi per tahun: {butir: {tabel: [[indeks baris pertama, halaman], ...]}}.
Baris dicari di teks PDF berdasarkan nomor (lengkap, mis. 6.32, atau ruas terakhirnya, mis. 32.) dan semua angkanya, berurutan. Jalankan ulang bila data atau PDF berubah:
    python3 scripts/build_hal.py
"""
import json, re, subprocess, sys

out, bad = {}, 0
for y, dj, pdf in ((2027, 'data/sbm.json', 'docs/kmk-296-2026.pdf'), (2026, 'data/sbm-2026.json', 'docs/pmk-32-2025.pdf')):
    B = json.load(open(dj))['butir']
    B = B if isinstance(B, list) else list(B.values())
    res = {}
    for b in B:
        pg = b['pages']
        if len(pg) < 2:
            continue
        toks = {p: subprocess.run(['pdftotext', '-layout', '-f', str(p), '-l', str(p), pdf, '-'], capture_output=True, text=True).stdout for p in pg}
        line = {p: [l.strip() for l in t.split('\n')] for p, t in toks.items()}
        cur, n, hit, r_ = 0, 0, 0, {}
        sq = lambda x: re.sub(r'\s+', '', x)
        lines = {p: [(l, sq(l)) for l in ls] for p, ls in line.items()}
        for ti, t in enumerate(b['tables']):
            seq, wait = [], None
            for i, r in enumerate(t['rows']):
                if not r.get('v'):  # judul kelompok ikut halaman baris di bawahnya
                    wait = i if wait is None else wait
                    continue
                code = str(r['v'][0] or r['c']).strip().rstrip('.')
                ang = [sq(x) for j, x in enumerate(r['v']) if j and x and r.get('n') and r['n'][j] is not None]
                pat = re.compile(r'^(%s|%s)[.)]?(?=\s|$)' % (re.escape(code), re.escape(code.split('.')[-1])))
                n += 1
                f = next((k for k in range(cur, len(pg)) if any(pat.match(l) and all(x in q for x in ang) for l, q in lines[pg[k]])), None)
                if f is None:
                    if '-v' in sys.argv: print('   ', b['id'], r['v'])
                else:
                    hit += 1
                    cur = f
                if not seq or seq[-1][1] != pg[cur]:
                    seq.append([i if wait is None else wait, pg[cur]])
                wait = None
            r_[ti] = seq
        seen = sorted({p for s in r_.values() for _, p in s})
        ok = hit == n and seen == pg
        flag = '' if ok else '  <-- tidak dipakai (tautan ke halaman pertama tabel)'
        if ok:
            res[b['id']] = r_
        bad += bool(flag)
        print(y, b['id'], f'{hit}/{n}', 'halaman', seen, 'dari', pg, flag)
    out[y] = res
js = '// Dibuat oleh scripts/build_hal.py. Baris tabel -> halaman PDF: [indeks baris pertama, halaman].\nexport const HAL = ' + json.dumps(out, separators=(',', ':')) + ';\n'
open('js/hal.js', 'w').write(js)
print(len(js), 'bait;', bad, 'butir tanpa peta')
