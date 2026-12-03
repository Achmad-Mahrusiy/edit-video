# One-off: rough vocal isolation for better Whisper timing. Run: python -I vocals.py
# Reads whisper.cpp/drown16k-stereo.wav, writes whisper.cpp/drown16k-vocals.wav (16 kHz mono).
# Lead vocals sit in the centre; metalcore guitars are double-tracked wide. So keep mid (L+R) energy that the
# side (L-R) signal does not explain, and band-limit to the voice range.
import wave
import numpy as np

src, dst = 'whisper.cpp/drown16k-stereo.wav', 'whisper.cpp/drown16k-vocals.wav'
with wave.open(src, 'rb') as w:
    sr, ch = w.getframerate(), w.getnchannels()
    x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768
assert ch == 2, 'need stereo input'
L, R = x[0::2], x[1::2]
mid, side = (L + R) / 2, (L - R) / 2

n, hop = 1024, 256
win = np.hanning(n).astype(np.float32)
frames = 1 + (len(mid) - n) // hop
idx = np.arange(n)[None, :] + hop * np.arange(frames)[:, None]
M = np.fft.rfft(mid[idx] * win, axis=1)
S = np.fft.rfft(side[idx] * win, axis=1)

mask = np.clip((np.abs(M) - 1.3 * np.abs(S)) / (np.abs(M) + 1e-9), 0.03, 1.0)
freqs = np.fft.rfftfreq(n, 1 / sr)
mask *= ((freqs > 180) & (freqs < 5000))[None, :]  # drop kick/bass and cymbal wash
y_frames = np.fft.irfft(M * mask, n=n, axis=1) * win

out = np.zeros(len(mid), dtype=np.float32)
norm = np.zeros(len(mid), dtype=np.float32)
for f in range(frames):  # overlap-add
    out[f * hop:f * hop + n] += y_frames[f]
    norm[f * hop:f * hop + n] += win ** 2
out /= np.maximum(norm, 1e-6)
out *= 0.9 / max(1e-6, np.abs(out).max())

with wave.open(dst, 'wb') as w:
    w.setnchannels(1)
    w.setsampwidth(2)
    w.setframerate(sr)
    w.writeframes((out * 32767).astype(np.int16).tobytes())
print('wrote', dst, f'{len(out) / sr:.1f}s')
