// One-off: per-frame bass/kick envelope for the clip -> src/bass.json (0..1 per video frame). Run: node bass.mjs
import fs from 'node:fs';

// Reads the 16 kHz mono wav that transcribe.mjs already made (Remotion's bundled ffmpeg cannot write raw PCM).
const START = 13.5, DUR = 71.5, FPS = 30, SR = 16000;
const wav = fs.readFileSync('whisper.cpp/drown16k.wav');
const dataAt = wav.indexOf('data') + 8;
const all = new Int16Array(wav.buffer, wav.byteOffset + dataAt, (wav.length - dataAt) >> 1);
const pcm = all.subarray(START * SR, (START + DUR) * SR);

// two one-pole low-passes at ~120 Hz keep kick drum and bass
const a = 1 - Math.exp((-2 * Math.PI * 120) / SR);
let y1 = 0, y2 = 0;
const per = SR / FPS;
const env = [];
for (let f = 0; f * per < pcm.length; f++) {
  let sum = 0;
  const end = Math.min(pcm.length, Math.round((f + 1) * per));
  for (let i = Math.round(f * per); i < end; i++) {
    y1 += a * (pcm[i] / 32768 - y1);
    y2 += a * (y1 - y2);
    sum += y2 * y2;
  }
  env.push(Math.sqrt(sum / per));
}
const sorted = [...env].sort((x, y) => x - y);
const ref = sorted[Math.floor(sorted.length * 0.97)] || 1;
const norm = env.map((v) => Math.min(1, v / ref));
// level plus onset (rise above the recent average), so hits pop instead of a constant hum
const out = norm.map((v, i) => {
  const prev = norm.slice(Math.max(0, i - 8), i);
  const avg = prev.length ? prev.reduce((s, x) => s + x, 0) / prev.length : v;
  return +Math.min(1, 0.35 * v * v + 2.2 * Math.max(0, v - avg)).toFixed(3);
});
console.assert(out.length >= Math.round(DUR * FPS) - 1, 'envelope shorter than clip');
fs.writeFileSync('src/bass.json', JSON.stringify(out));
console.log(out.length, 'frames, mean', (out.reduce((s, x) => s + x, 0) / out.length).toFixed(3), 'max', Math.max(...out));
