"""Synthesizes the promo soundtrack: a warm 120 BPM lo-fi bed plus UI sounds.

The UI sounds come from build/sfx.json, which `node scripts/render.mjs --sfx` exports from the
same timeline that drives the picture, so every tap, swipe and keystroke lines up.
Writes build/soundtrack.wav (44.1 kHz stereo).
"""

import json
import wave
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
SR = 44100
BEAT = 0.5  # 120 BPM
PLAN = json.loads((ROOT / "build/sfx.json").read_text())
DUR = float(PLAN["duration"])
N = int(SR * DUR)
GROOVE_START, GROOVE_END = PLAN["grooveStart"], PLAN["grooveEnd"]
LIFT = PLAN["lift"]  # second half adds a shaker
INTRO_HIT, OUTRO_HIT = PLAN["impacts"]
rng = np.random.default_rng(7)

music = np.zeros((N, 2))
sfx = np.zeros((N, 2))


def hz(note):
    """MIDI note number to frequency."""
    return 440.0 * 2 ** ((note - 69) / 12)


def place(buf, t, sig, gain=1.0, pan=0.0):
    i = int(t * SR)
    if i >= N:
        return
    sig = sig[: N - i]
    left = gain * np.cos((pan + 1) * np.pi / 4) * np.sqrt(2)
    right = gain * np.sin((pan + 1) * np.pi / 4) * np.sqrt(2)
    buf[i : i + len(sig), 0] += sig * left
    buf[i : i + len(sig), 1] += sig * right


def tvec(dur):
    return np.arange(int(dur * SR)) / SR


def band(noise, lo, hi):
    spec = np.fft.rfft(noise)
    f = np.fft.rfftfreq(len(noise), 1 / SR)
    spec[(f < lo) | (f > hi)] = 0
    return np.fft.irfft(spec, len(noise))


def env(t, attack, decay):
    a = np.clip(t / attack, 0, 1) if attack > 0 else 1
    return a * np.exp(-t / decay)


# ── Instruments ──
def keys(note, dur=1.6, vel=1.0):
    """Electric-piano-ish: a few partials with faster-decaying overtones."""
    t = tvec(dur)
    f = hz(note)
    s = np.sin(2 * np.pi * f * t) * env(t, 0.004, 0.9)
    s += 0.45 * np.sin(2 * np.pi * 2 * f * t + 0.3) * env(t, 0.002, 0.35)
    s += 0.12 * np.sin(2 * np.pi * 3 * f * t) * env(t, 0.002, 0.18)
    s *= 1 + 0.08 * np.sin(2 * np.pi * 4.5 * t)
    fade = np.clip((dur - t) / 0.08, 0, 1)
    return s * fade * vel


def pad(notes, dur):
    t = tvec(dur)
    s = np.zeros_like(t)
    for n in notes:
        for d in (-0.08, 0.0, 0.07):
            f = hz(n + d)
            s += np.sin(2 * np.pi * f * t) + 0.25 * np.sin(2 * np.pi * 2 * f * t)
    shape = np.clip(t / 0.6, 0, 1) * np.clip((dur - t) / 0.5, 0, 1)
    return s * shape / (len(notes) * 3)


def bass(note, dur=0.45):
    t = tvec(dur)
    f = hz(note)
    s = np.sin(2 * np.pi * f * t) + 0.3 * np.sin(2 * np.pi * 2 * f * t)
    s = np.tanh(1.6 * s) * env(t, 0.006, 0.35) * np.clip((dur - t) / 0.04, 0, 1)
    return s


def kick():
    t = tvec(0.42)
    f = 46 + 110 * np.exp(-t / 0.045)
    ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) * env(t, 0.001, 0.16) + 0.15 * band(rng.standard_normal(len(t)), 1500, 6000) * env(t, 0, 0.004)


def clap():
    t = tvec(0.3)
    n = band(rng.standard_normal(len(t)), 900, 4500)
    e = sum(env(np.clip(t - o, 0, None), 0.001, 0.012) * (t >= o) for o in (0, 0.011, 0.022))
    return n * (0.6 * e + env(t, 0.001, 0.09))


def hat(open_=False):
    t = tvec(0.25 if open_ else 0.06)
    return band(rng.standard_normal(len(t)), 7000, 15000) * env(t, 0.001, 0.07 if open_ else 0.018)


def shaker():
    t = tvec(0.08)
    return band(rng.standard_normal(len(t)), 5000, 11000) * env(t, 0.012, 0.02)


def bell(note, dur=2.5):
    t = tvec(dur)
    f = hz(note)
    s = np.sin(2 * np.pi * f * t) * env(t, 0.002, 1.1)
    s += 0.5 * np.sin(2 * np.pi * 2.76 * f * t) * env(t, 0.002, 0.4)
    s += 0.25 * np.sin(2 * np.pi * 5.4 * f * t) * env(t, 0.001, 0.15)
    return s


def whoosh(dur=0.6, rising=True):
    t = tvec(dur)
    n = rng.standard_normal(len(t))
    out = np.zeros_like(t)
    steps = 12
    for k in range(steps):
        lo = 300 * 2 ** (k / 2.2) if rising else 300 * 2 ** ((steps - k) / 2.2)
        seg = band(n, lo, lo * 2.5)
        w = np.exp(-(((t / dur) - k / steps) ** 2) / 0.01)
        out += seg * w
    return out * np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 1.5


# ── Arrangement ──
# Dmaj9 – Bm9 – Gmaj7 – Asus/A, one chord per 2-second bar
CHORDS = [
    (50, [62, 66, 69, 73, 76]),
    (47, [62, 66, 69, 71, 74]),
    (43, [62, 66, 67, 71, 74]),
    (45, [61, 64, 66, 69, 73]),
]

for bar in range(int(np.ceil(DUR / 2.0))):
    t0 = bar * 2.0
    root, notes = CHORDS[bar % 4]
    place(music, t0, pad(notes, 2.15), 0.10)
    if t0 >= GROOVE_END:
        continue
    # keys: stab on 1 and the "and" of 2, a lighter echo on 4
    if t0 >= 2:
        for off, vel in ((0.0, 1.0), (0.75, 0.6), (1.5, 0.45)):
            for i, n in enumerate(notes[:4]):
                place(music, t0 + off + i * 0.012, keys(n, 1.2, vel), 0.075, pan=(i - 1.5) * 0.25)
    if GROOVE_START <= t0 < GROOVE_END:
        place(music, t0, bass(root), 0.42)
        place(music, t0 + 0.75, bass(root, 0.25), 0.3)
        place(music, t0 + 1.0, bass(root + 7 if bar % 2 else root, 0.4), 0.36)
        place(music, t0 + 1.5, bass(root + 12, 0.2), 0.22)

beats = np.arange(0, DUR, BEAT)
kick_times = []
for b, t in enumerate(beats):
    if not (GROOVE_START <= t < GROOVE_END):
        continue
    pos = b % 4
    if pos in (0, 2):
        place(music, t, kick(), 0.75)
        kick_times.append(t)
    if pos == 2 and (b // 4) % 2:
        place(music, t + 0.75 * BEAT, kick(), 0.4)
    if pos in (1, 3):
        place(music, t, clap(), 0.28, pan=0.05)
    for k, swing in ((0, 0.0), (1, 0.035)):
        place(music, t + k * BEAT / 2 + swing, hat(open_=(pos == 3 and k == 1)), 0.07 if k else 0.1, pan=0.35)
    if t >= LIFT:  # second half lifts with a shaker
        for k in range(4):
            place(music, t + k * BEAT / 4 + 0.012 * (k % 2), shaker(), 0.05 + 0.03 * (k == 2), pan=-0.4)

# Big hits on the wipes, riser into the first one
place(music, INTRO_HIT, kick(), 0.9)
place(music, INTRO_HIT, band(rng.standard_normal(int(1.6 * SR)), 3000, 14000) * env(tvec(1.6), 0.002, 0.45), 0.12)
place(music, INTRO_HIT - 1.9, whoosh(1.9, rising=True), 0.09)
place(music, OUTRO_HIT, kick(), 0.8)
place(music, OUTRO_HIT, pad([50, 57, 62, 66, 69, 73, 76], DUR - OUTRO_HIT), 0.22)
place(music, OUTRO_HIT, band(rng.standard_normal(int(2.0 * SR)), 3000, 14000) * env(tvec(2.0), 0.002, 0.6), 0.1)

# Sidechain: duck the bed a little under each kick
duck = np.ones(N)
for t in kick_times:
    i = int(t * SR)
    d = tvec(0.3)
    seg = 1 - 0.35 * np.exp(-d / 0.09)
    duck[i : i + len(seg)] = np.minimum(duck[i : i + len(seg)], seg[: N - i])
music *= duck[:, None]

# ── UI sounds from the picture's timeline ──
cues = PLAN["cues"]
TILE_NOTES = [62, 64, 66, 69, 71, 74, 76, 78, 81, 83]
log_n = 0
for c in cues:
    t, kind = c["t"], c["type"]
    if kind == "tap":
        d = tvec(0.06)
        s = np.sin(2 * np.pi * (1500 - 5000 * d) * d) * env(d, 0.0005, 0.012)
        s += 0.4 * band(rng.standard_normal(len(d)), 2000, 8000) * env(d, 0, 0.003)
        place(sfx, t - 0.01, s, 0.22)
    elif kind == "swipe":
        place(sfx, t, whoosh(c["dur"] + 0.25, rising=False), 0.05)
    elif kind == "key":
        d = tvec(0.03)
        place(sfx, t, band(rng.standard_normal(len(d)), 1500, 7000) * env(d, 0, 0.005), 0.12, pan=rng.uniform(-0.2, 0.2))
    elif kind == "log":
        place(sfx, t, bell([81, 83, 86][log_n % 3], 0.9), 0.1)
        log_n += 1
    elif kind == "sparkle":
        for i, n in enumerate((74, 78, 81, 85, 86)):
            place(sfx, t + i * 0.05, bell(n + 12, 0.6), 0.045, pan=-0.4 + i * 0.2)
    elif kind == "whoosh":
        place(sfx, t, whoosh(0.55), 0.16)
    elif kind == "chime":
        place(sfx, t, bell(88, 1.2), 0.08)
        place(sfx, t + 0.12, bell(93, 1.4), 0.08)
    elif kind == "reveal":
        place(sfx, t, whoosh(0.5), 0.07)
        place(sfx, t + 0.05, bell(86, 0.8), 0.03)
    elif kind == "tile":
        place(sfx, t, keys(TILE_NOTES[c["i"]] + 12, 0.7), 0.13, pan=-0.5 + c["i"] * 0.11)
    elif kind == "bell":
        place(sfx, t, bell(86, 1.0), 0.16)
        place(sfx, t, bell(74, 1.0), 0.09)

mix = music + sfx
fade = np.clip((DUR - np.arange(N) / SR) / 0.9, 0, 1)
mix *= fade[:, None]
mix = np.tanh(1.2 * mix / np.max(np.abs(mix)))
mix *= 0.89 / np.max(np.abs(mix))

out = ROOT / "build/soundtrack.wav"
out.parent.mkdir(exist_ok=True)
with wave.open(str(out), "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes((mix * 32767).astype("<i2").tobytes())
print(f"wrote {out}")
