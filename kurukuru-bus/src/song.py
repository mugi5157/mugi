"""くるくるバス – song data, timeline and synthesized instrumental.

The melody is the traditional (public domain) "The Wheels on the Bus".
Lyrics, arrangement and sounds are original.

Outputs:
  out/timeline.json  – timing data used by the animation renderer
  out/audio.wav      – full instrumental mix (melody included)
"""
import json
import os
import sys
import wave

import numpy as np

SR = 44100
BPM = 100
BEAT = 60.0 / BPM
KEY = 5  # transpose C -> F (brighter range for kids)
INTRO_BEATS = 16
VERSE_BEATS = 32
OUTRO_BEATS = 16
TAIL = 2.5

# ---------------------------------------------------------------- melody
# (beat offset from bar 1 of the verse, length in beats, midi note in C)
G3, B3, C4, D4, E4, G4 = 55, 59, 60, 62, 64, 67
VERSE_NOTES = [
    # line A: pickup + "wheels on the bus go" + "round and round"
    (-1, 1, G3), (0, 1, C4), (1, .5, C4), (1.5, .5, C4), (2, 1, C4), (3, 1, E4),
    (4, 1, G4), (5, 1, E4), (6, 2, C4),
    # line B
    (8, 1, D4), (9, 1, B3), (10, 2, G3),
    # line C
    (12, 1, G4), (13, 1, E4), (14, 1, C4),
    # line D (pickup at 15)
    (15, 1, G3), (16, 1, C4), (17, .5, C4), (17.5, .5, C4), (18, 1, C4), (19, 1, E4),
    (20, 1, G4), (21, 1, E4), (22, 2, C4),
    # line E: "all through the town"
    (24, 2, D4), (26, 1, G3), (27, 1, G3), (28, 3, C4),
]
LINE_OF_NOTE = [0] * 9 + [1] * 3 + [2] * 3 + [3] * 9 + [4] * 4
# notes that carry the onomatopoeia (sound-effect + visual "pop")
POP_NOTES = [6, 7, 8, 9, 10, 11, 12, 13, 14, 21, 22, 23]

CHORDS_C = {"C": [60, 64, 67], "F": [60, 65, 69], "G7": [59, 62, 65, 67]}
ROOT_C = {"C": 48, "F": 53, "G7": 43}
VERSE_CHORDS = ["C", "C", "G7", "C", "C", "C", "G7", "C"]
INTRO_CHORDS = ["C", "C", "G7", "C"]

# ---------------------------------------------------------------- lyrics
# each verse: key, label, head (6 chunks), onomatopoeia chunk ×3
VERSES = [
    dict(key="tire", label="タイヤ", head=["バ", "ス", "の", "タ", "イ", "ヤは"], sound="くる"),
    dict(key="wiper", label="ワイパー", head=["バ", "ス", "の", "ワ", "イ", "パー"], sound="シュッ"),
    dict(key="horn", label="ラッパ", head=["バ", "ス", "の", "ラッ", "パ", "は"], sound="プッ", last="プー"),
    dict(key="door", label="ドア", head=["バ", "ス", "の", "ド", "ア", "は"], sound="プシュッ", last="プシュー"),
    dict(key="signal", label="しんごう", head=["し", "ん", "ごう", "あ", "か", "で"], sound="ピタッ"),
    dict(key="chick", label="ひよこ", head=["ち", "い", "さ", "な", "ひ", "よこ"], sound="ピヨ"),
    dict(key="driver", label="うんてんしゅさん", head=["う", "ん", "てん", "しゅ", "さ", "ん"], sound="ニコ"),
    dict(key="all", label="みんな", head=["み", "ん", "な", "で", "う", "たう"], sound="ルン"),
]
TAIL_LINE = ["ま", "ち", "を", "いく"]


def verse_lines(v):
    s = v["sound"]
    last = v.get("last", s)
    trio = [s, s, last]
    return [v["head"] + trio, list(trio), list(trio), v["head"] + trio, list(TAIL_LINE)]


def t_of_beat(b):
    return b * BEAT


def build_timeline():
    verses = []
    notes = []
    for i, v in enumerate(VERSES):
        bar1 = INTRO_BEATS + VERSE_BEATS * i
        lines = verse_lines(v)
        line_notes = [[] for _ in lines]
        for n, (off, dur, midi) in enumerate(VERSE_NOTES):
            line_notes[LINE_OF_NOTE[n]].append(n)
        out_lines = []
        for li, chunks in enumerate(lines):
            idx = line_notes[li]
            assert len(idx) == len(chunks), (v["key"], li, len(idx), len(chunks))
            cs = []
            for c, n in zip(chunks, idx):
                off, dur, _ = VERSE_NOTES[n]
                cs.append(dict(text=c, t=round(t_of_beat(bar1 + off), 4),
                               d=round(dur * BEAT, 4), pop=n in POP_NOTES))
            out_lines.append(dict(chunks=cs, t0=cs[0]["t"], t1=round(cs[-1]["t"] + cs[-1]["d"], 4)))
        for n, (off, dur, midi) in enumerate(VERSE_NOTES):
            notes.append(dict(t=t_of_beat(bar1 + off), d=dur * BEAT, midi=midi + KEY,
                              verse=i, pop=n in POP_NOTES, idx=n))
        verses.append(dict(key=v["key"], label=v["label"],
                           start=round(t_of_beat(bar1 - 1), 4),
                           bar1=round(t_of_beat(bar1), 4),
                           end=round(t_of_beat(bar1 + VERSE_BEATS - 1), 4),
                           lines=out_lines))
    total_beats = INTRO_BEATS + VERSE_BEATS * len(VERSES) + OUTRO_BEATS
    duration = t_of_beat(total_beats) + TAIL
    return dict(bpm=BPM, beat=BEAT, intro_end=t_of_beat(INTRO_BEATS),
                outro_start=t_of_beat(INTRO_BEATS + VERSE_BEATS * len(VERSES)),
                duration=round(duration, 4), verses=verses), notes


# ---------------------------------------------------------------- synth helpers
def mtof(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def env_adsr(n, a, d, s, r_len, hold):
    """n samples total; hold = samples before release."""
    e = np.zeros(n)
    a_n, d_n = max(1, int(a * SR)), max(1, int(d * SR))
    i = np.arange(n)
    e = np.where(i < a_n, i / a_n,
                 np.where(i < a_n + d_n, 1 - (1 - s) * (i - a_n) / d_n, s))
    rel = np.clip(1 - (i - hold) / max(1, r_len * SR), 0, 1)
    return np.where(i < hold, e, e[min(hold, n - 1)] * rel)


class Mix:
    def __init__(self, seconds):
        self.n = int(seconds * SR)
        self.L = np.zeros(self.n)
        self.R = np.zeros(self.n)

    def add(self, sig, t, gain=1.0, pan=0.0):
        i0 = int(t * SR)
        if i0 >= self.n:
            return
        sig = sig[: self.n - i0]
        l = gain * np.sqrt(0.5 * (1 - pan))
        r = gain * np.sqrt(0.5 * (1 + pan))
        self.L[i0:i0 + len(sig)] += sig * l
        self.R[i0:i0 + len(sig)] += sig * r


def lead_voice(freq, dur):
    """Soft 'ocarina + mallet' lead."""
    n = int((dur + 0.25) * SR)
    t = np.arange(n) / SR
    vib = 1 + 0.004 * np.sin(2 * np.pi * 5.5 * t) * np.clip((t - 0.15) / 0.2, 0, 1)
    ph = 2 * np.pi * freq * np.cumsum(vib) / SR
    body = np.sin(ph) + 0.25 * np.sin(2 * ph) + 0.08 * np.sin(3 * ph)
    e = env_adsr(n, 0.015, 0.12, 0.7, 0.18, int(dur * 0.92 * SR))
    mallet = (np.sin(4 * ph) * 0.35 + np.sin(2 * ph) * 0.5) * np.exp(-t * 14)
    return (body * e + mallet) * 0.5


def glock(freq, dur=1.2):
    n = int(dur * SR)
    t = np.arange(n) / SR
    return (np.sin(2 * np.pi * freq * t) + 0.3 * np.sin(2 * np.pi * freq * 2.76 * t) * np.exp(-t * 9)) * np.exp(-t * 4.5) * 0.4


def pluck(freq, dur=1.0, bright=0.5, rng=None):
    """Vectorized Karplus–Strong (ukulele-ish)."""
    rng = rng or np.random.default_rng(1)
    N = max(2, int(SR / freq))
    n = int(dur * SR)
    blocks = n // N + 2
    buf = np.zeros(blocks * N)
    noise = rng.uniform(-1, 1, N)
    # soften excitation
    noise = np.convolve(noise, np.ones(3) / 3, mode="same") * (1 - bright) + noise * bright
    buf[:N] = noise
    decay = 0.996
    for b in range(1, blocks):
        prev = buf[(b - 1) * N: b * N]
        shifted = np.concatenate([[buf[(b - 1) * N - 1] if b > 1 else 0.0], prev[:-1]])
        buf[b * N:(b + 1) * N] = decay * 0.5 * (prev + shifted)
    out = buf[:n]
    fade = np.clip((n - np.arange(n)) / (0.05 * SR), 0, 1)
    return out * fade * 0.5


def bass_note(freq, dur):
    n = int((dur + 0.1) * SR)
    t = np.arange(n) / SR
    ph = 2 * np.pi * freq * t
    tri = 2 / np.pi * np.arcsin(np.sin(ph))
    e = env_adsr(n, 0.008, 0.2, 0.6, 0.08, int(dur * 0.85 * SR))
    return (0.7 * np.sin(ph) + 0.3 * tri) * e * 0.8


def kick():
    n = int(0.35 * SR)
    t = np.arange(n) / SR
    f = 50 + 110 * np.exp(-t * 30)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 9) * 0.9


def noise(n, seed):
    return np.random.default_rng(seed).uniform(-1, 1, n)


def hp(x, a=0.85):
    """simple one-pole high-pass"""
    y = np.empty_like(x)
    prev_x = prev_y = 0.0
    # vectorized-ish via lfilter replacement
    y = x - np.concatenate([[0], x[:-1]])
    return y * a


def bandish(x, k):
    """cheap low-pass by moving average of length k"""
    return np.convolve(x, np.ones(k) / k, mode="same")


def clap(seed):
    n = int(0.25 * SR)
    t = np.arange(n) / SR
    x = hp(noise(n, seed))
    e = np.exp(-t * 25)
    # three tiny bursts for a hand-clap feel
    for d in (0.0, 0.011, 0.022):
        i = int(d * SR)
        e[i:i + 200] += 0.6
    return x * e * 0.35


def shaker(seed):
    n = int(0.08 * SR)
    t = np.arange(n) / SR
    return hp(hp(noise(n, seed))) * np.exp(-t * 60) * np.sin(np.pi * np.clip(t / 0.08, 0, 1)) * 0.25


# ---------------------------------------------------------------- SFX
def sfx(kind, seed=0, last=False):
    rng_seed = 1000 + seed
    if kind == "tire":  # rising 'whirl'
        d = 0.35
        n = int(d * SR); t = np.arange(n) / SR
        f = 600 + 900 * (t / d)
        return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / d) * 0.25
    if kind == "wiper":  # swish
        d = 0.45
        n = int(d * SR); t = np.arange(n) / SR
        x = bandish(noise(n, rng_seed), 4) - bandish(noise(n, rng_seed), 40)
        return x * np.sin(np.pi * t / d) ** 2 * 0.9
    if kind == "horn":  # toy horn, two tones
        d = 0.55 if last else 0.22
        n = int(d * SR); t = np.arange(n) / SR
        sq = lambda f: np.tanh(4 * np.sin(2 * np.pi * f * t))
        x = 0.5 * sq(698.5) + 0.5 * sq(880.0)
        e = np.clip(t / 0.01, 0, 1) * np.clip((d - t) / 0.04, 0, 1)
        return bandish(x, 6) * e * 0.18
    if kind == "door":  # pshh air
        d = 0.7 if last else 0.32
        n = int(d * SR); t = np.arange(n) / SR
        x = hp(noise(n, rng_seed))
        return x * np.clip(t / 0.01, 0, 1) * np.exp(-t * (3 if last else 7)) * 0.45
    if kind == "signal":  # wood block 'pitat'
        d = 0.2
        n = int(d * SR); t = np.arange(n) / SR
        return (np.sin(2 * np.pi * 1200 * t) + 0.5 * np.sin(2 * np.pi * 1850 * t)) * np.exp(-t * 40) * 0.45
    if kind == "chick":  # chirp chirp
        d = 0.22
        n = int(d * SR); t = np.arange(n) / SR
        out = np.zeros(n)
        for k, st in enumerate((0.0, 0.1)):
            m = (t >= st) & (t < st + 0.08)
            tt = t[m] - st
            f = 2600 + 1400 * np.sin(np.pi * tt / 0.08)
            out[m] += np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * tt / 0.08)
        return out * 0.18
    if kind == "driver":  # sparkle
        out = np.zeros(int(0.6 * SR))
        for k, m in enumerate((84, 88, 91)):
            g = glock(mtof(m + KEY), 0.5)
            i = int(k * 0.04 * SR)
            out[i:i + len(g)] += g[: len(out) - i]
        return out * 0.45
    if kind == "all":  # clap + bell
        c = clap(rng_seed) * 1.4
        g = glock(mtof(96 + KEY - 12), 0.5) * 0.35
        out = np.zeros(max(len(c), len(g)))
        out[: len(c)] += c
        out[: len(g)] += g
        return out
    return np.zeros(1)


# ---------------------------------------------------------------- arrange
def render_audio(timeline, notes, path):
    mix = Mix(timeline["duration"])
    rng = np.random.default_rng(7)
    total_beats = INTRO_BEATS + VERSE_BEATS * len(VERSES) + OUTRO_BEATS

    # chord per bar for whole song
    bar_chords = list(INTRO_CHORDS)
    for _ in VERSES:
        bar_chords += VERSE_CHORDS
    bar_chords += ["C", "C", "G7", "C"]
    n_bars = total_beats // 4

    for bar in range(n_bars):
        ch = bar_chords[bar]
        t_bar = t_of_beat(bar * 4)
        final = bar == n_bars - 1
        # bass: root on 1, fifth on 3
        root = ROOT_C[ch] + KEY
        if final:
            mix.add(bass_note(mtof(root), BEAT * 3), t_bar, 0.55)
        else:
            mix.add(bass_note(mtof(root), BEAT * 1.6), t_bar, 0.55)
            mix.add(bass_note(mtof(root + 7 if ch != "G7" else root + 5), BEAT * 1.6), t_bar + 2 * BEAT, 0.5)
        # ukulele strums on 2 and 4 (and the "and" of 4) – down strums
        strums = [1, 3, 3.5] if not final else [0]
        for sb in strums:
            for k, m in enumerate(CHORDS_C[ch]):
                p = pluck(mtof(m + KEY), 0.9, rng=rng)
                mix.add(p, t_bar + sb * BEAT + k * 0.012, 0.32 if sb != 3.5 else 0.2, pan=0.35)
        # drums
        in_intro_first = bar < 2
        for b in range(4):
            tb = t_bar + b * BEAT
            if final and b > 0:
                break
            if b in (0, 2) and not in_intro_first:
                mix.add(kick(), tb, 0.55)
            if b in (1, 3) and not in_intro_first:
                mix.add(clap(bar * 4 + b), tb, 0.45, pan=-0.1)
            for h in (0, 0.5):
                mix.add(shaker(bar * 8 + b * 2 + int(h * 2)), tb + h * BEAT, 0.5 if h else 0.35, pan=-0.4)

    # final sting
    end_t = t_of_beat(total_beats - 4)
    for k, m in enumerate([60, 64, 67, 72, 76, 79, 84]):
        mix.add(glock(mtof(m + KEY), 2.0), end_t + k * 0.06, 0.35, pan=0.2)

    # intro / outro melody: bars 5–8 of the verse, instrumental
    tail_notes = [x for x in VERSE_NOTES if 16 <= x[0] < 31]
    for base in (0, INTRO_BEATS + VERSE_BEATS * len(VERSES)):
        for off, dur, midi in tail_notes:
            tb = t_of_beat(base + off - 16)
            mix.add(lead_voice(mtof(midi + KEY), dur * BEAT), tb, 0.38, pan=-0.05)
            mix.add(glock(mtof(midi + KEY + 12)), tb, 0.18, pan=0.25)

    # sung melody (lead) + sound effects
    for nt in notes:
        f = mtof(nt["midi"])
        mix.add(lead_voice(f, nt["d"]), nt["t"], 0.5, pan=-0.05)
        mix.add(glock(f * 2), nt["t"], 0.12, pan=0.25)
        if nt["pop"]:
            v = VERSES[nt["verse"]]
            is_last = nt["idx"] in (8, 11, 14, 23)
            mix.add(sfx(v["key"], seed=int(nt["t"] * 100), last=is_last), nt["t"] + 0.02, 0.9,
                    pan=0.3 if nt["idx"] % 2 else -0.3)

    # rain ambience in the wiper verse
    wv = timeline["verses"][1]
    d = wv["end"] - wv["start"] + 1.0
    n = int(d * SR)
    t = np.arange(n) / SR
    rain = hp(noise(n, 99)) * 0.05 * np.clip(t / 1.0, 0, 1) * np.clip((d - t) / 1.0, 0, 1)
    mix.add(rain, wv["start"] - 0.5, 1.0)

    # master: gentle bus compression via tanh, normalize
    L, R = mix.L, mix.R
    peak = max(np.abs(L).max(), np.abs(R).max())
    L, R = L / peak * 1.4, R / peak * 1.4
    L, R = np.tanh(L), np.tanh(R)
    peak = max(np.abs(L).max(), np.abs(R).max())
    L, R = L / peak * 0.89, R / peak * 0.89
    # fades
    fade = int(0.02 * SR)
    for ch_ in (L, R):
        ch_[:fade] *= np.linspace(0, 1, fade)
        ch_[-int(1.5 * SR):] *= np.linspace(1, 0, int(1.5 * SR)) ** 2
    data = np.stack([L, R], axis=1)
    pcm = (data * 32767).astype(np.int16)
    with wave.open(path, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())


def main():
    out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), "..", "out")
    os.makedirs(out, exist_ok=True)
    timeline, notes = build_timeline()
    with open(os.path.join(out, "timeline.json"), "w", encoding="utf-8") as f:
        json.dump(timeline, f, ensure_ascii=False, indent=1)
    if "--no-audio" not in sys.argv:
        render_audio(timeline, notes, os.path.join(out, "audio.wav"))
    print("duration", timeline["duration"])


if __name__ == "__main__":
    main()
