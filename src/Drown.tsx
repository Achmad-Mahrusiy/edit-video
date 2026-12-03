import React from 'react';
import { AbsoluteFill, Audio, interpolate, staticFile, useCurrentFrame } from 'remotion';
import bassEnv from './bass.json';
import { CLIP_END, CLIP_START, LYRIC_LEAD, lines } from './data';
import { Typed } from './Typed';
import { C, FPS, mono, sans } from './theme';

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const HANDLE = '@mahrus.24';
const AUDIO_OUT: [number, number] = [83.7, CLIP_END]; // short fade so the hard cut at 1:24 does not click
// end card over the dimmed last line: the cut at 1:24 leaves ~1s after "drown" starts, so no black gap
const CARD_IN = 83.0;
const BASS_START = 13.5; // bass.json frame 0 is song 13.5s (bass.mjs)

export const Drown: React.FC = () => {
  const frame = useCurrentFrame();
  const songT = CLIP_START + frame / FPS; // what the audio is playing
  const t = songT + LYRIC_LEAD; // song time the visuals show
  // bass hits attack instantly and decay over ~4 frames (bass.json comes from bass.mjs)
  const env = bassEnv as number[];
  const bf = frame + Math.round((CLIP_START - BASS_START) * FPS);
  const bass = Math.max(...[0, 1, 2, 3, 4].map((k) => (env[bf - k] ?? 0) * Math.pow(0.7, k)));
  const fadeIn = interpolate(songT, [CLIP_START, CLIP_START + 0.4], [1, 0], clamp);
  const fadeOut = interpolate(songT, [CARD_IN - 0.15, CARD_IN + 0.2], [0, 0.9], clamp);

  const cardAge = songT - CARD_IN;
  const typed = HANDLE.slice(0, Math.floor(interpolate(cardAge, [0.05, 0.4], [0, HANDLE.length], clamp)));
  const cursorOn = cardAge < 0.4 || Math.floor(cardAge * 3) % 2 === 0;

  return (
    <AbsoluteFill>
      <Audio
        src={staticFile('drown.mp3')}
        trimBefore={Math.round(CLIP_START * FPS)}
        volume={(f) => interpolate(CLIP_START + f / FPS, AUDIO_OUT, [1, 0], clamp)}
      />
      <Typed lines={lines} t={t} fs={124} anchor={[0.58, 0.47]} bass={bass} />
      {/* vignette keeps the eye on the cursor line */}
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse 75% 55% at 55% 47%, transparent 45%, rgba(0,0,0,0.8) 100%)' }} />
      {/* watermark: above TikTok's caption area so the app UI does not cover it */}
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 330, textAlign: 'center', fontFamily: sans, fontSize: 40, fontWeight: 500, letterSpacing: 1, color: C.ink, opacity: 0.72 }}>
        {HANDLE}
      </div>
      <AbsoluteFill style={{ background: '#000', opacity: Math.max(fadeIn, fadeOut) }} />
      {cardAge >= 0 && (
        <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', fontFamily: mono, fontSize: 84, color: C.teal, textShadow: `0 0 28px ${C.teal}66` }}>
          <div style={{ whiteSpace: 'pre' }}>
            {typed}
            <span style={{ display: 'inline-block', width: 8, height: 96, marginLeft: 6, verticalAlign: 'middle', background: C.teal, opacity: cursorOn ? 1 : 0 }} />
          </div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};
