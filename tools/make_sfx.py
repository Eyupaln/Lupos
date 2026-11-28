# -*- coding: utf-8 -*-
"""Yeni ses efektlerini sıfırdan üretir (assets/sfx içine yazar).

İstersen bu dosyaları daha sonra beğendiğin ücretsiz seslerle
aynı isimle değiştirebilirsin. Ayrıntı: assets/sfx/OKU-BENI.md
"""
import math
import os
import random
import struct
import wave

SR = 44100
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.normpath(os.path.join(HERE, "..", "assets", "sfx"))


def clamp(v):
    return max(-1.0, min(1.0, v))


def write_wav(name, samples):
    path = os.path.join(OUT, name)
    with wave.open(path, "w") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        frames = bytearray()
        for s in samples:
            frames += struct.pack("<h", int(clamp(s) * 32000))
        w.writeframes(bytes(frames))
    print("yazildi:", path, len(samples) / SR, "sn")


def env(i, n, attack=0.006, release=0.08):
    t = i / SR
    dur = n / SR
    if t < attack:
        return t / attack
    if t > dur - release:
        return max(0.0, (dur - t) / release)
    return 1.0


def tone(freq, dur, vol=0.4, kind="sine"):
    n = int(SR * dur)
    out = []
    for i in range(n):
        t = i / SR
        if kind == "square":
            s = 1.0 if math.sin(2 * math.pi * freq * t) >= 0 else -1.0
        elif kind == "tri":
            s = 2 * abs(2 * (t * freq - math.floor(t * freq + 0.5))) - 1
        else:
            s = math.sin(2 * math.pi * freq * t)
        out.append(s * vol * env(i, n))
    return out


def concat(*parts):
    out = []
    for p in parts:
        out.extend(p)
    return out


def mix(*tracks):
    n = max(len(t) for t in tracks)
    out = [0.0] * n
    for t in tracks:
        for i, v in enumerate(t):
            out[i] += v
    return [clamp(v) for v in out]


def coin():
    return concat(
        tone(987.77, 0.055, 0.35, "square"),
        tone(1318.51, 0.13, 0.32, "square"),
    )


def levelup():
    return concat(
        tone(523.25, 0.09, 0.32, "tri"),
        tone(659.25, 0.09, 0.32, "tri"),
        tone(783.99, 0.09, 0.32, "tri"),
        tone(1046.50, 0.26, 0.34, "tri"),
    )


def unlock():
    return concat(
        tone(440.00, 0.07, 0.30, "tri"),
        tone(659.25, 0.07, 0.30, "tri"),
        tone(880.00, 0.18, 0.34, "tri"),
    )


def heart():
    n = int(SR * 0.24)
    out = []
    for i in range(n):
        t = i / SR
        decay = math.exp(-9 * t)
        s = math.sin(2 * math.pi * 72 * t) * 0.55 + math.sin(2 * math.pi * 58 * t) * 0.3
        out.append(s * decay * 0.6)
    return out


def swoosh():
    random.seed(7)
    n = int(SR * 0.28)
    out = []
    last = 0.0
    for i in range(n):
        t = i / SR
        # yumuşak yükselip alçalan gürültü
        env_v = math.sin(math.pi * min(1.0, t / 0.28)) ** 1.6
        last = last * 0.82 + (random.random() * 2 - 1) * 0.18
        out.append(last * env_v * 0.42)
    return out


def toggle():
    random.seed(11)
    n = int(SR * 0.05)
    out = []
    for i in range(n):
        t = i / SR
        decay = math.exp(-55 * t)
        s = (random.random() * 2 - 1) * 0.5 + math.sin(2 * math.pi * 1400 * t) * 0.25
        out.append(s * decay * 0.5)
    return out


def main():
    os.makedirs(OUT, exist_ok=True)
    write_wav("coin.wav", coin())
    write_wav("levelup.wav", levelup())
    write_wav("unlock.wav", unlock())
    write_wav("heart.wav", heart())
    write_wav("swoosh.wav", swoosh())
    write_wav("toggle.wav", toggle())


if __name__ == "__main__":
    main()
