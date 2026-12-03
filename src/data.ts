// Lyric lines with per-word onset times (seconds, song time) from Whisper medium.en DTW word points
// (`timestampMs` in whisper-medium.en.json); words are the real lyrics. `{word}` = one sung word,
// text outside braces is code punctuation. Each word lasts until the next one starts (held notes type slowly).
import rawJson from './lyrics.json';

type Raw = { tpl: string; times: number[]; kind?: 'err' };
export type Line = Raw & { ends: number[] };

export const CLIP_START = 47.0; // song seconds where the video starts (TikTok's sound window opens at 0:47)
export const CLIP_END = 84.0; // cut at 1:24, end card included
// Sync knob: how many seconds the visuals run ahead of the audio. Raise it if text feels late, lower if early.
export const LYRIC_LEAD = 0.35; // text a little ahead of the voice reads as on time; viewers said 0.15 still felt late
const MAX_HOLD = 1.4; // longest a phrase-final word is treated as held before a vocal break

// edited by hand or by sync.html (tap-to-sync), which reads and writes the same file
const raw = rawJson as Raw[];

const SUSTAIN = /[wnmyl]/i; // letters a singer can hold, so they may repeat at the end of a held word

// A held note is spelled out: "now" held 1.2s -> "nooooowww". Extra letters grow with the hold length;
// typing runs left to right across the hold, so the word visibly stretches while it is sung.
export const stretch = (word: string, dur: number) => {
  const n = Math.min(7, Math.round((dur - 0.35) / 0.13));
  if (n < 2) return word;
  const cut = word.replace(/(?<=[^aeiou])(e|es)$/i, ''); // silent e: alive -> aliv, waves -> wav
  const core = /[aeiou]/i.test(cut) ? cut : word; // but "me" keeps its only vowel
  const runs = [...core.matchAll(/[aeiou]+/gi)];
  const run = runs[runs.length - 1] ?? [...core.matchAll(/y/gi)].pop();
  if (!run || run.index === undefined) return word;
  const last = word[word.length - 1];
  const tail = SUSTAIN.test(last) && word === core ? Math.floor(n * 0.35) : 0;
  const v = run[0][0];
  return word.slice(0, run.index + 1) + v.repeat(n - tail) + word.slice(run.index + 1) + last.repeat(tail);
};
console.assert(stretch('now', 1.22) === 'noooooowww' && stretch('alive', 1.0) === 'aliiiiiive' && stretch('up', 0.3) === 'up' && stretch('me', 0.7) === 'meeee', 'stretch self-check');

const all: Line[] = raw.map((l, i) => {
  const nextLine = raw[i + 1]?.times[0] ?? Infinity;
  const ends = l.times.map((s, k) => l.times[k + 1] ?? Math.min(nextLine, s + MAX_HOLD));
  // only the phrase-final word is stretched: gaps inside a phrase are rhythm, not a held note
  const last = l.times.length - 1;
  let k = 0;
  const tpl = l.tpl.replace(/\{([^}]*)\}/g, (_, w: string) => {
    const j = k++;
    return `{${j === last ? stretch(w, ends[j] - l.times[j]) : w}}`;
  });
  return { ...l, tpl, ends };
});

// only lines sung inside the clip; earlier ones would otherwise show as already-typed history
export const lines = all.filter((l) => l.times[0] >= CLIP_START);

// self-check: words are in order and every word fits before the next line
lines.forEach((l, i) => l.times.forEach((s, k) => console.assert(s < l.ends[k] && (k === 0 || s > l.times[k - 1]) && l.ends[k] <= (lines[i + 1]?.times[0] ?? Infinity), `bad timing line ${i} word ${k}`)));
