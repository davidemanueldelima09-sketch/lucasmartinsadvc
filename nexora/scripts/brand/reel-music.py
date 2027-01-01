"""Trilha original do NEXORA (composição própria por código, livre de direitos).
Pop/corporativo leve, 104 BPM, Dó maior, I–V–vi–IV. Uso: python3 scripts/brand/reel-music.py saida.wav [segundos]"""
import sys, numpy as np
from scipy.signal import butter, sosfilt
from scipy.io import wavfile

SR = 44100; BPM = 104; BEAT = 60 / BPM; BAR = 4 * BEAT
DUR = float(sys.argv[2]) if len(sys.argv) > 2 else 34.0
N = int(SR * DUR); rng = np.random.default_rng(7)
L = np.zeros(N); R = np.zeros(N)
f = lambda m: 440.0 * 2 ** ((m - 69) / 12)
lp = lambda x, c: sosfilt(butter(2, c, "low", fs=SR, output="sos"), x)
hp = lambda x, c: sosfilt(butter(2, c, "high", fs=SR, output="sos"), x)
bp = lambda x, a, b: sosfilt(butter(2, [a, b], "band", fs=SR, output="sos"), x)

def add(buf, start, sig, gain=1.0):
    i = int(start * SR)
    if i >= N: return
    seg = sig[: N - i]; buf[i:i + len(seg)] += seg * gain

def env(n, a, r):
    e = np.ones(n); na, nr = int(a * SR), int(r * SR)
    if na: e[:na] = np.linspace(0, 1, na)
    if nr: e[-nr:] *= np.linspace(1, 0, nr)
    return e

def saw(freq, t): return 2 * ((t * freq) % 1) - 1

CHORDS = [[60, 64, 67], [55, 59, 62], [57, 60, 64], [53, 57, 60]]  # C, G, Am, F
bars = int(DUR / BAR) + 1
for b in range(bars):
    t0 = b * BAR; ch = CHORDS[b % 4]
    n = int(BAR * SR); t = np.arange(n) / SR
    # Pad: serras levemente desafinadas, filtradas e com ataque lento
    for side, det in ((L, -0.12), (R, 0.12)):
        pad = sum(saw(f(m + det), t) + saw(f(m + 12 + det), t) * 0.4 for m in ch)
        add(side, t0, lp(pad, 1500) * env(n, 0.35, 0.4), 0.05)
    # Baixo: fundamental em colcheias
    root = ch[0] - 24
    for k in range(8):
        nn = int(BEAT / 2 * SR); tt = np.arange(nn) / SR
        bass = np.sin(2 * np.pi * f(root) * tt) + 0.3 * lp(saw(f(root), tt), 500)
        e = np.exp(-tt * 6)
        for side in (L, R): add(side, t0 + k * BEAT / 2, bass * e, 0.16 if b >= 1 else 0.08)
    # Arpejo dedilhado em semicolcheias (alternando lados)
    arp = [ch[0] + 12, ch[1] + 12, ch[2] + 12, ch[1] + 24]
    for k in range(16):
        nn = int(0.35 * SR); tt = np.arange(nn) / SR
        m = arp[k % 4]
        pl = (np.sin(2 * np.pi * f(m) * tt) + 0.35 * np.sin(4 * np.pi * f(m) * tt)) * np.exp(-tt * 11)
        side = L if k % 2 == 0 else R
        add(side, t0 + k * BEAT / 4, pl, 0.07); add(R if side is L else L, t0 + k * BEAT / 4 + 0.012, pl, 0.03)
    # Bateria a partir do 3º compasso
    if b >= 2:
        for k in range(4):
            bt = t0 + k * BEAT
            if k in (0, 2):  # bumbo
                nn = int(0.4 * SR); tt = np.arange(nn) / SR
                kick = np.sin(2 * np.pi * (45 + 90 * np.exp(-tt * 30)) * tt) * np.exp(-tt * 9)
                for side in (L, R): add(side, bt, kick, 0.45)
            else:  # caixa/palma
                nn = int(0.25 * SR); tt = np.arange(nn) / SR
                sn = bp(rng.standard_normal(nn), 900, 5000) * np.exp(-tt * 18)
                add(L, bt, sn, 0.22); add(R, bt + 0.006, sn, 0.22)
        for k in range(8):  # chimbal em colcheias
            nn = int(0.08 * SR); tt = np.arange(nn) / SR
            hh = hp(rng.standard_normal(nn), 7000) * np.exp(-tt * 60)
            add(L if k % 2 else R, t0 + k * BEAT / 2, hh, 0.10 if k % 2 else 0.06)

# "Respiração" no ritmo do bumbo (sidechain suave) e fade final
t = np.arange(N) / SR
duck = 1 - 0.18 * np.exp(-((t % (2 * BEAT)) * 8))
fade = np.clip((DUR - t) / 2.5, 0, 1) * np.clip(t / 0.8, 0, 1)
mix = np.stack([L, R], axis=1) * (duck * fade)[:, None]
mix /= np.max(np.abs(mix)) * 1.12
wavfile.write(sys.argv[1], SR, (mix * 32767).astype(np.int16))
print("ok", DUR)
