#!/usr/bin/env python3
"""Penjelasan tiap butir -> halaman PDF asli. Keluaran: js/hal-pen.js (HALPEN[tahun][butir] = [halaman paragraf ke-0, ke-1, ...], 0 = tidak ketemu).
Dipakai kutipan Penjelasan di pencarian pintar. Jalankan ulang bila data/sbm*.json atau PDF berubah."""
import json, re, subprocess, os
R = os.path.join(os.path.dirname(__file__), '..')
norm = lambda s: re.sub(r'[^a-z0-9]', '', s.lower())
out = {}
for y, d, pdf in ((2027, 'sbm.json', 'kmk-296-2026.pdf'), (2026, 'sbm-2026.json', 'pmk-32-2025.pdf')):
    hal = [norm(re.sub(r'-\s*\n\s*', '', p)) for p in subprocess.run(['pdftotext', '-layout', f'{R}/docs/{pdf}', '-'], capture_output=True, text=True).stdout.split('\f')]
    o, n, z = {}, 0, 0
    for b in json.load(open(f'{R}/data/{d}'))['butir']:
        # Penjelasan ada di satu rentang halaman per lampiran, terpisah dari tabelnya
        a, z2 = {2027: ((51, 67), (119, 125)), 2026: ((39, 60), (101, 109))}[y][b['lamp'] - 1]
        L = []
        for p in b['pen']:
            s = norm(p['x']); n += 1; h = 0
            for k in (60, 40, 26):
                for awal in (0, 30):
                    c = [i + 1 for i, t in enumerate(hal) if s[awal:awal + k] and len(s) > awal + 12 and s[awal:awal + k] in t and a <= i + 1 <= z2 and i + 1 > (L[-1] - 1 if L and L[-1] else 0)]
                    if c: h = c[-1] if len(c) <= 2 and not L else next((x for x in c if not L or not L[-1] or x >= L[-1]), c[-1]); break
                if h: break
            if not h: z += 1
            L.append(h)
        # yang tidak ketemu (rusak karena tata letak dua kolom) memakai halaman tetangganya bila kiri dan kanannya sama
        for i, h in enumerate(L):
            kiri, kanan = next((x for x in L[i::-1] if x), 0), next((x for x in L[i:] if x), 0)
            if not h and (kiri or kanan) and (kiri == kanan or not kiri or not kanan): L[i] = kiri or kanan
        o[b['id']] = L
    out[y] = o
    print(y, 'paragraf', n, 'tanpa halaman', z)
open(f'{R}/js/hal-pen.js', 'w').write('// Dibuat oleh scripts/build_hal_pen.py. Paragraf Penjelasan -> halaman PDF.\nexport const HALPEN = ' + json.dumps(out, separators=(',', ':')) + ';\n')
