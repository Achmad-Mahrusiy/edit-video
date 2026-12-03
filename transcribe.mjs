// One-off: word timestamps for public/drown.mp3 -> whisper-out.json (raw Whisper words, matched to the real lyrics later)
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { installWhisperCpp, downloadWhisperModel, transcribe, toCaptions } from '@remotion/install-whisper-cpp';

const whisperPath = path.resolve('whisper.cpp');
const version = '1.5.5';
const model = process.argv[2] ?? 'base.en'; // e.g. `node transcribe.mjs medium.en`

await installWhisperCpp({ to: whisperPath, version });
await downloadWhisperModel({ model, folder: whisperPath });

// optional 2nd arg: a ready 16 kHz mono wav (e.g. whisper.cpp/drown16k-vocals.wav from vocals.py)
const wav = path.resolve(process.argv[3] ?? path.join('whisper.cpp', 'drown16k.wav'));
if (!fs.existsSync(wav)) {
  // whisper.cpp only reads 16 kHz mono wav
  execFileSync('npx', ['remotion', 'ffmpeg', '-y', '-i', 'public/drown.mp3', '-ar', '16000', '-ac', '1', `"${wav}"`], { stdio: 'inherit', shell: true });
}

const out = await transcribe({
  inputPath: wav,
  whisperPath,
  whisperCppVersion: version,
  model,
  tokenLevelTimestamps: true,
  splitOnWord: true,
  onProgress: (p) => process.stdout.write(`\r${Math.round(p * 100)}%`),
});
const { captions } = toCaptions({ whisperCppOutput: out });
const tag = process.argv[3] ? `-${path.basename(wav, '.wav')}` : '';
fs.writeFileSync(model === 'base.en' && !tag ? 'whisper-out.json' : `whisper-${model}${tag}.json`, JSON.stringify(captions, null, 1));
console.log(`\n${captions.length} words`);
