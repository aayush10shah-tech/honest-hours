"""Narration with Kokoro (local, Apache-2.0): one clip per line of script.json.
Writes work/voice.wav and work/timeline.json (when each still starts and how long it stays).
Usage: python tts.py <dir with kokoro-v1.0.int8.onnx and voices-v1.0.bin>"""
import json, sys, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro

k = Kokoro(f"{sys.argv[1]}/kokoro-v1.0.int8.onnx", f"{sys.argv[1]}/voices-v1.0.bin")
SR, PRE = 24000, 0.35


def trim(x, th=0.006):
    idx = np.where(np.abs(x) > th)[0]
    return x[max(0, idx[0] - 600): idx[-1] + 1800] if len(idx) else x


parts, shots, t = [], [], 0.0
for line in json.load(open("script.json", encoding="utf8")):
    text = line["text"].replace("Claude Code", "Claude Code").replace("Ryze", "Rise")
    a, sr = k.create(text, voice="af_heart", speed=1.0, lang="en-us"); assert sr == SR
    a = trim(a.astype(np.float32))
    seg = np.concatenate([np.zeros(int(PRE * SR), np.float32), a, np.zeros(int(line["gap"] * SR), np.float32)])
    parts.append(seg); shots.append(dict(id=line["id"], start=round(t, 3), dur=round(len(seg) / SR, 3))); t += len(seg) / SR
v = np.concatenate(parts); v = v / np.abs(v).max() * 0.89
sf.write("work/voice.wav", v, SR)
json.dump(dict(duration=round(t, 3), shots=shots), open("work/timeline.json", "w"), indent=1)
for s in shots: print(f"{s['start']:7.2f} {s['dur']:5.2f} {s['id']}")
print("total", round(t, 1))
