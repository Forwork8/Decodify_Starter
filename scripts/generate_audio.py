#!/usr/bin/env python3
"""Original audio synthesis for DECODIFY: THE LAST FERRY.

Everything is generated locally with numpy — no downloaded audio, no licensing
questions. The music direction is original and Bengali-folk *inspired*:
dotara-like plucked strings (additive pluck), bamboo-flute-like melody tones,
and dhol-like drum hits. Compositions are original; no existing folk song or
film track is reproduced.

    python3 scripts/generate_audio.py            (writes .wav files)
    ffmpeg is then used to encode compact .ogg copies

Voices (voice-*.ogg) are generated separately with espeak-ng Bengali
phonemes — see scripts/generate_voices.sh.
"""

import numpy as np
import os
import subprocess

SR = 22050
OUT = os.path.join(os.path.dirname(__file__), "..", "public", "audio")
os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(7)


def midi(m):
    return 440.0 * 2 ** ((m - 69) / 12.0)


def adsr(n, a=0.01, d=0.08, s=0.0, r=0.05):
    """Attack/decay/sustain/release envelope as a length-n array."""
    an, dn, rn = int(a * SR), int(d * SR), int(r * SR)
    an, dn, rn = max(1, an), max(1, dn), max(1, rn)
    env = np.zeros(n)
    ai = min(an, n)
    env[:ai] = np.linspace(0, 1, ai)
    if an < n:
        di = min(an + dn, n)
        env[an:di] = np.linspace(1, s, di - an)
        if an + dn < n:
            ri = max(an + dn, n - rn)
            env[an + dn:ri] = s
            if ri < n:
                env[ri:] = np.linspace(s, 0, n - ri)
    return env


def pluck(freq, dur, gain=0.5, bright=1.0):
    """Dotara-like plucked string: additive harmonics, faster decay on top."""
    n = int(dur * SR)
    t = np.arange(n) / SR
    out = np.zeros(n)
    for k in range(1, 13):
        amp = (1.0 / k ** 1.6) * bright
        if amp < 0.004:
            break
        decay = np.exp(-t * (3.2 + 2.6 * k))
        out += amp * decay * np.sin(2 * np.pi * freq * k * t)
    # attack noise for the "pick"
    pick = rng.normal(0, 1, int(0.006 * SR)) * 0.4
    out[:len(pick)] += pick
    return gain * out * np.exp(-t * 0.4)


def flute(freq, dur, gain=0.42):
    """Bamboo-flute-like tone: vibrato + breath."""
    n = int(dur * SR)
    t = np.arange(n) / SR
    vib = 1 + 0.006 * np.sin(2 * np.pi * 5.2 * t + 0.4)
    out = np.sin(2 * np.pi * freq * vib * t)
    out += 0.32 * np.sin(2 * np.pi * 2 * freq * t)
    out += 0.12 * np.sin(2 * np.pi * 3 * freq * t)
    breath = rng.normal(0, 1, n)
    breath = np.convolve(breath, np.ones(24) / 24, mode="same") * 0.05
    env = adsr(n, a=0.06, d=0.1, s=0.72, r=0.12)
    return gain * (out + breath) * env


def dhol_low(gain=0.55, dur=0.30):
    """Dhol 'dha': pitch-swept bass membrane."""
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = 150 * np.exp(-t * 9) + 52
    phase = 2 * np.pi * np.cumsum(f) / SR
    out = np.sin(phase) * np.exp(-t * 13)
    click = rng.normal(0, 1, int(0.004 * SR)) * 0.5
    out[:len(click)] += click
    return gain * out


def dhol_high(gain=0.3, dur=0.10):
    """Dhol 'ta': tight treble slap."""
    n = int(dur * SR)
    t = np.arange(n) / SR
    noise = rng.normal(0, 1, n)
    noise = np.convolve(noise, np.ones(6) / 6, mode="same")
    out = noise * np.exp(-t * 60) + 0.4 * np.sin(2 * np.pi * 740 * t) * np.exp(-t * 40)
    return gain * out


def bell(freq, dur=0.9, gain=0.3):
    """Metal bell: inharmonic partials."""
    n = int(dur * SR)
    t = np.arange(n) / SR
    out = np.zeros(n)
    for ratio, amp, dk in [(1.0, 1.0, 4), (2.76, 0.5, 7), (5.40, 0.25, 11), (8.93, 0.12, 16)]:
        out += amp * np.sin(2 * np.pi * freq * ratio * t) * np.exp(-t * dk)
    return gain * out * adsr(n, a=0.002, d=0.1, s=0.4, r=0.2)


def horn(freq=118.0, dur=0.85, gain=0.5):
    """Ferry horn: two detuned low voices, slow attack."""
    n = int(dur * SR)
    t = np.arange(n) / SR
    out = np.zeros(n)
    for f in (freq, freq * 1.5 + 1.5):
        vib = 1 + 0.004 * np.sin(2 * np.pi * 6 * t)
        for h, a in [(1, 1.0), (2, 0.45), (3, 0.22), (4, 0.1)]:
            out += a * np.sin(2 * np.pi * f * h * vib * t)
    out /= 2.8
    return gain * out * adsr(n, a=0.07, d=0.1, s=0.85, r=0.18)


def noise_bed(dur, cutoff=500.0, gain=0.05, lfo=0.13):
    """River / wind ambience bed with a slow swell."""
    n = int(dur * SR)
    alpha = 1 - np.exp(-2 * np.pi * cutoff / SR)
    x = rng.normal(0, 1, n)
    out = np.zeros(n)
    acc = 0.0
    for i in range(n):
        acc += alpha * (x[i] - acc)
        out[i] = acc
    t = np.arange(n) / SR
    swell = 0.72 + 0.28 * np.sin(2 * np.pi * lfo * t)
    return gain * out * swell


def crickets(dur, gain=0.035):
    """Evening cricket chirps."""
    n = int(dur * SR)
    out = np.zeros(n)
    t = 0.0
    while t < dur:
        burst_len = int(0.032 * SR)
        idx = int(t * SR)
        m = min(n, idx + burst_len)
        seg = np.arange(m - idx)
        chirp = np.sin(2 * np.pi * 4300 * seg / SR) * np.exp(-seg / (SR * 0.004))
        out[idx:m] += chirp
        t += 0.42 + rng.random() * 0.7
    return gain * out


def sweep(f0, f1, dur, gain=0.3, kind="sine"):
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = f0 + (f1 - f0) * (t / dur)
    phase = 2 * np.pi * np.cumsum(f) / SR
    out = np.sin(phase) if kind == "sine" else np.sign(np.sin(phase)) * 0.6
    return gain * out * adsr(n, a=0.008, d=0.12, s=0.3, r=0.1)


def sparkle(notes, note_dur=0.09, gain=0.32, inst=None):
    """Quick arpeggio of sine pings."""
    out = []
    for f in notes:
        n = int(note_dur * SR)
        t = np.arange(n) / SR
        s = (np.sin(2 * np.pi * f * t) + 0.4 * np.sin(2 * np.pi * 2 * f * t))
        out.append(gain * s * np.exp(-t * 18))
    return np.concatenate(out)


# ------------------------------------------------------------- rendering
def render_cyclic(events, total, tail_margin=1.0):
    """Render (time, samples) events into a length-total buffer, wrapping
    event tails around the end so the loop is seamless."""
    T = int(total * SR)
    buf = np.zeros(T)
    for t0, s in events:
        start = int(t0 * SR) % T
        m = len(s)
        if m <= 0:
            continue
        idx = (np.arange(m) + start) % T
        buf[idx] += s
    return buf


def soft_clip(x, drive=1.0):
    x = x * drive
    return np.tanh(x)


def normalize(x, peak=0.9):
    m = np.max(np.abs(x)) or 1.0
    return x * (peak / m)


def write_wav(name, data, peak=0.85):
    data = normalize(np.asarray(data), peak)
    pcm = (data * 32767).astype(np.int16)
    import wave
    path = os.path.join(OUT, name + ".wav")
    with wave.open(path, "w") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())
    print("wrote", path)


# note shortcuts (D major pentatonic family)
D3, G3, A3, B3 = midi(50), midi(55), midi(57), midi(59)
D4, E4, Fs4, A4, B4 = midi(62), midi(64), midi(66), midi(69), midi(71)
D5, E5, Fs5, A5, B5 = midi(74), midi(76), midi(78), midi(81), midi(83)
D6 = midi(86)


# ============================================================== MUSIC
def music_title():
    """Gentle evening theme — dotara arpeggio, flute answer, low drone."""
    T = 20.0
    beat = 60 / 90.0  # 90 bpm
    events = []
    # low drone (D3+A3 pad: slow-beating sines, cyclic-safe)
    n = int(T * SR)
    t = np.arange(n) / SR
    drone = 0.10 * (np.sin(2 * np.pi * D3 * t) + 0.6 * np.sin(2 * np.pi * A3 * t + 0.2))
    drone *= 0.8 + 0.2 * np.sin(2 * np.pi * 0.1 * t)
    events.append((0.0, drone))
    # dotara arpeggio cycle
    arp = [D4, A4, D5, Fs5, A5, Fs5, D5, A4]
    for cycle in range(6):
        base = cycle * 2 * beat * 2
        for i, f in enumerate(arp):
            events.append((base + i * beat / 2, pluck(f, 1.1, 0.4)))
    # flute phrase bars 5-8
    phrase = [(0, B4, 1.0), (1, A4, 0.75), (1.75, Fs4, 1.0), (2.75, A4, 1.25),
              (4.0, D5, 1.0), (5.0, E5, 0.75), (5.75, Fs5, 1.5),
              (7.5, A4, 1.0), (8.5, Fs4, 1.0), (9.5, A4, 1.5)]
    for beat_off, f, dur in phrase:
        events.append((8 * beat + beat_off * beat, flute(f, dur + 0.2, 0.34)))
    # soft dhol each bar
    for b in range(9):
        events.append((b * 2 * beat, dhol_low(0.28)))
    return soft_clip(render_cyclic(events, T), 0.9)


def music_village():
    """Bright morning village air — flute lead over plucked bass and soft dhol."""
    T = 24.0
    beat = 60 / 110.0
    events = []
    bass = [D3, D3, A3, B3, D3, D3, A3, G3]
    for bar in range(12):
        for i, f in enumerate([bass[bar % 8]] if False else [bass[bar % 8], bass[bar % 8]]):
            pass
    # walking pluck bass: 2 per bar
    for bar in range(12):
        b0 = bar * 2 * beat
        f = bass[bar % 8]
        events.append((b0, pluck(f, 0.8, 0.42)))
        events.append((b0 + beat, pluck(f, 0.8, 0.30)))
        if bar % 4 == 3:
            events.append((b0 + beat * 1.5, pluck(bass[(bar + 1) % 8], 0.6, 0.26)))
    # flute lead: A A B A / D' B A Fs / A B D' E' / D' B A A (each 2 beats/4 = ?) keep simple 2-bar phrases
    lead = [D5, E5, Fs5, E5, D5, B4, A4, B4, D5, E5, Fs5, A5, Fs5, E5, D5, B4, A4, Fs4, A4, B4, A4, Fs4, E4, D4]
    for i, f in enumerate(lead):
        events.append((i * beat, flute(f, beat * 0.95 + 0.1, 0.30)))
    # harmony pluck echo every 2 beats
    for i in range(0, 24, 2):
        events.append((i * beat + beat * 0.5, pluck(lead[i] / 2, 0.7, 0.18)))
    # dhol: dha on 1, ta on the and
    for bar in range(12):
        b0 = bar * 2 * beat
        events.append((b0, dhol_low(0.5)))
        events.append((b0 + beat * 0.5, dhol_high(0.22)))
        events.append((b0 + beat, dhol_low(0.34)))
    return soft_clip(render_cyclic(events, T), 0.9)


def music_bazaar():
    """Playful market energy — busier percussion and staccato plucks."""
    T = 24.0
    beat = 60 / 120.0
    events = []
    # busy pluck riff (16ths-ish, staccato)
    riff = [D4, A4, D5, A4, Fs4, A4, D5, A4, E4, A4, E5, A4, Fs4, A4, E5, A4,
            D4, A4, D5, A4, Fs4, A4, D5, A4, B3, Fs4, B4, Fs4, A4, Fs4, D5, Fs4]
    for i, f in enumerate(riff):
        events.append((i * beat / 2, pluck(f, 0.5, 0.34, bright=1.2)))
    # bass
    for bar in range(12):
        b0 = bar * 2 * beat
        events.append((b0, pluck(D3, 0.7, 0.4)))
        events.append((b0 + beat * 0.75, pluck(D3, 0.5, 0.28)))
    # melody plucks (higher, sparse)
    mel = [(0, D5), (2, E5), (4, Fs5), (6, A5), (8, Fs5), (10, E5), (12, D5), (14, B4)]
    for half, f in mel:
        events.append((half * beat, pluck(f, 0.9, 0.30)))
    # rickshaw bells
    for t0 in (4 * beat, 12 * beat, 20 * beat):
        events.append((t0, bell(D6, 0.5, 0.10)))
    # dhol groove: dha . ta dha . ta (busy)
    for bar in range(12):
        b0 = bar * 2 * beat
        events.append((b0, dhol_low(0.5)))
        events.append((b0 + beat * 0.5, dhol_high(0.2)))
        events.append((b0 + beat * 0.75, dhol_high(0.15)))
        events.append((b0 + beat, dhol_low(0.3)))
        events.append((b0 + beat * 1.5, dhol_high(0.18)))
    return soft_clip(render_cyclic(events, T), 0.9)


def music_river():
    """Wide slow river air with a gentle water bed baked in."""
    T = 24.0
    beat = 60 / 76.0
    events = []
    n = int(T * SR)
    t = np.arange(n) / SR
    drone = 0.11 * (np.sin(2 * np.pi * D3 * t) + 0.7 * np.sin(2 * np.pi * A3 * t + 0.3))
    events.append((0.0, drone))
    events.append((0.0, noise_bed(T, cutoff=420, gain=0.045, lfo=0.09)))
    # slow flute phrases
    ph = [(0, A4, 2.0), (2, B4, 2.0), (4, D5, 3.0), (7, A4, 2.0),
          (9, Fs4, 2.0), (11, A4, 2.0), (13, E5, 2.5), (16, D5, 3.0),
          (19, B4, 2.0), (21, A4, 2.5)]
    for beat_off, f, dur in ph:
        events.append((beat_off * beat, flute(f, dur * beat + 0.3, 0.33)))
    # sparse deep dhol
    for t0 in (0, 8, 16):
        events.append((t0 * beat, dhol_low(0.3)))
    # occasional pluck shimmer
    for t0, f in [(5 * beat, D5), (13 * beat, Fs5), (22 * beat, A4)]:
        events.append((t0, pluck(f, 1.4, 0.16)))
    return soft_clip(render_cyclic(events, T), 0.9)


def music_forest():
    """Evening mangroves — sparse plucks, crickets, warm resolution."""
    T = 28.0
    beat = 60 / 70.0
    events = []
    n = int(T * SR)
    t = np.arange(n) / SR
    pad = 0.09 * (np.sin(2 * np.pi * D3 * t) + 0.6 * np.sin(2 * np.pi * A3 * t + 0.1))
    events.append((0.0, pad))
    events.append((0.0, crickets(T, gain=0.05)))
    # sparse plucks, rising warmth
    ph = [(0, D4), (2, Fs4), (4, A4), (7, D5), (10, B4), (12, A4),
          (14, Fs4), (17, A4), (20, D5), (22, E5), (24, Fs5)]
    for beat_off, f in ph:
        events.append((beat_off * beat, pluck(f, 1.8, 0.30)))
    # twinkle firefly notes
    for t0, f in [(6.5 * beat, D6), (13.5 * beat, A5), (19.5 * beat, Fs5), (26 * beat, A5)]:
        events.append((t0, sparkle([f], 0.12, 0.10)))
    # warm resolution chord at the end
    for f in (D4, Fs4, A4, D5):
        events.append((25 * beat, pluck(f, 2.2, 0.20)))
    for t0 in (0, 14):
        events.append((t0 * beat, dhol_low(0.22)))
    return soft_clip(render_cyclic(events, T), 0.9)


def music_home():
    """Homecoming — warm swelling chord, gentle flute, twinkles."""
    T = 16.0
    events = []
    n = int(T * SR)
    t = np.arange(n) / SR
    swell = 0.5 - 0.5 * np.cos(2 * np.pi * t / T)  # one full cycle, cyclic-safe
    pad = 0.16 * swell * (np.sin(2 * np.pi * D3 * t) + 0.7 * np.sin(2 * np.pi * A3 * t) + 0.5 * np.sin(2 * np.pi * D4 * t))
    events.append((0.0, pad))
    for t0, f, d in [(1.0, A4, 1.4), (2.4, B4, 1.2), (3.6, D5, 2.0), (6.0, E5, 1.2), (7.2, D5, 2.2),
                     (9.8, B4, 1.4), (11.2, A4, 2.4)]:
        events.append((t0, flute(f, d + 0.2, 0.32)))
    for t0, notes in [(6.0, [D5, Fs5, A5]), (11.5, [D5, A5, D6])]:
        for i, f in enumerate(notes):
            events.append((t0 + i * 0.12, sparkle([f], 0.3, 0.08)))
    for f in (D4, Fs4, A4):
        events.append((4.8, pluck(f, 2.5, 0.20)))
        events.append((10.5, pluck(f, 2.5, 0.22)))
    return soft_clip(render_cyclic(events, T), 0.9)


# =============================================================== SFX
def sfx_all():
    out = {}
    out["sfx-jump"] = sweep(300, 640, 0.16, 0.34)
    n_land = int(0.12 * SR)
    t_land = np.arange(n_land) / SR
    thud = sweep(140, 60, 0.12, 0.4)
    noise_l = rng.normal(0, 1, n_land) * 0.10 * np.exp(-t_land / 0.012)
    out["sfx-land"] = soft_clip(thud + noise_l)
    out["sfx-coin"] = sparkle([E5, A5], 0.07, 0.36)
    # mishti: three-note rise + shimmer
    n1 = pluck(D5, 0.3, 0.4); n2 = pluck(Fs5, 0.3, 0.4); n3 = pluck(A5, 0.4, 0.45)
    out["sfx-mishti"] = soft_clip(np.concatenate([n1, n2, n3]) * 0.9)
    out["sfx-hurt"] = soft_clip(sweep(300, 120, 0.22, 0.4, kind="square") * 0.7)
    # funny splash: descending wobble bloop + splash noise
    n = int(0.55 * SR)
    t = np.arange(n) / SR
    f = 500 * np.exp(-t * 5) + 90
    bloop = np.sin(2 * np.pi * np.cumsum(f) / SR + 8 * np.sin(2 * np.pi * 16 * t))
    spl = np.convolve(rng.normal(0, 1, n), np.ones(10) / 10, mode="same") * np.exp(-t * 6)
    out["sfx-splash"] = soft_clip(0.42 * bloop * np.exp(-t * 2.5) + 0.30 * spl)
    out["sfx-spring"] = soft_clip(sweep(200, 900, 0.28, 0.32) + 0.2 * sweep(400, 1600, 0.28, 0.15))
    out["sfx-signal"] = sparkle([midi(83), midi(88)], 0.16, 0.3)
    out["sfx-dock-bell"] = bell(midi(69), 1.1, 0.4)
    out["sfx-ferry-horn"] = horn(110.0, 0.9, 0.5)
    out["sfx-ferry-lastcall"] = np.concatenate([bell(midi(76), 0.5, 0.34), np.zeros(int(0.12 * SR)), bell(midi(76), 0.5, 0.34)])
    out["sfx-ferry-depart"] = soft_clip(np.concatenate([horn(123.0, 0.55, 0.45), noise_bed(0.5, 300, 0.22, 4)]))
    out["sfx-ferry-arrive"] = soft_clip(np.concatenate([bell(midi(69), 0.7, 0.35), np.zeros(int(0.18 * SR)), sweep(120, 55, 0.22, 0.45)]))
    # tea pour: glug glug
    def glug(f0, f1):
        n = int(0.14 * SR)
        t = np.arange(n) / SR
        f = f0 + (f1 - f0) * t / n
        return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 18) * 0.5
    out["sfx-tea-pour"] = soft_clip(np.concatenate([
        glug(260, 130), np.zeros(int(0.06 * SR)), glug(240, 110), np.zeros(int(0.06 * SR)), glug(220, 95)]))
    # glass clink: two high partials, very short
    n = int(0.3 * SR)
    t = np.arange(n) / SR
    out["sfx-tea-clink"] = (np.sin(2 * np.pi * 2100 * t) + 0.5 * np.sin(2 * np.pi * 3480 * t)) * np.exp(-t * 30) * 0.3
    out["sfx-rickshaw-bell"] = np.concatenate([sparkle([D6], 0.3, 0.20), np.zeros(int(0.08 * SR)), sparkle([D6], 0.3, 0.16)])
    out["sfx-mg-perfect"] = sparkle([A4, D5, Fs5], 0.09, 0.36)
    out["sfx-mg-miss"] = soft_clip(sweep(360, 200, 0.3, 0.28, kind="sine") * 0.8)
    # victory: short original flute + pluck phrase
    out["sfx-victory"] = soft_clip(np.concatenate([
        flute(D5, 0.5, 0.4), flute(E5, 0.5, 0.4), flute(Fs5, 0.5, 0.42), flute(A5, 0.9, 0.45),
        pluck(D5, 0.5, 0.3), pluck(A5, 0.8, 0.3),
    ]))
    # gameover: slow minor descend
    out["sfx-gameover"] = soft_clip(np.concatenate([
        flute(midi(69), 0.6, 0.4), flute(midi(67), 0.6, 0.4), flute(midi(66), 0.6, 0.4), flute(midi(62), 1.3, 0.42),
    ]))
    # homecoming: warm chord + twinkle
    n = int(2.2 * SR)
    t = np.arange(n) / SR
    chord = sum(np.sin(2 * np.pi * f * t) * np.exp(-t * 1.4) for f in (D4, Fs4, A4, D5))
    out["sfx-homecoming"] = soft_clip(0.10 * chord + np.concatenate([sparkle([A5, D6], 0.4, 0.12), np.zeros(n - len(sparkle([A5, D6], 0.4, 0.12)))]))
    out["sfx-ui-click"] = sparkle([midi(81)], 0.06, 0.2)
    return out


def main():
    print("== music ==")
    write_wav("music-title", music_title())
    write_wav("music-village", music_village())
    write_wav("music-bazaar", music_bazaar())
    write_wav("music-river", music_river())
    write_wav("music-forest", music_forest())
    write_wav("music-home", music_home())
    print("== sfx ==")
    for name, data in sfx_all().items():
        write_wav(name, data, peak=0.8)
    print("ALL AUDIO DONE")


if __name__ == "__main__":
    main()
