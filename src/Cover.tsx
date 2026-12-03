import React from 'react';
import { AbsoluteFill } from 'remotion';
import { C, mono, sans } from './theme';

// TikTok cover (1080x1920). The profile grid crops to 3:4, so everything that matters sits between y 240 and 1680.
// Same editor language as the video: dim code context, one thrown error, the title as the only big word.
const HANDLE = '@mahrus.24';

// background code: generic, out of focus, only there for depth (like the past lines in the video)
const ghost = [
  'const lake = await depth.measure();',
  'if (signal.lost) retry(surface);',
  'for (const wave of tide) {',
  '  pressure += wave.weight;',
  '}',
  'export default sink;',
];

const Gutter: React.FC<{ n: number }> = ({ n }) => <span style={{ color: C.dim, opacity: 0.5, display: 'inline-block', width: 80 }}>{n}</span>;

export const Cover: React.FC = () => (
  <AbsoluteFill style={{ background: C.bg, fontFamily: mono, color: C.ink }}>
    {/* lamp light behind the title, same amber bloom the active line gets in the video */}
    <AbsoluteFill style={{ background: `radial-gradient(ellipse 60% 26% at 50% 50%, ${C.amber}2e, transparent 70%)` }} />

    <div style={{ position: 'absolute', left: 70, top: 300, fontSize: 40, lineHeight: 1.7, filter: 'blur(3px)', opacity: 0.35, whiteSpace: 'pre' }}>
      {ghost.map((l, i) => (
        <div key={i}><Gutter n={i + 1} />{l}</div>
      ))}
    </div>

    <div style={{ position: 'absolute', left: 70, right: 40, top: 760, whiteSpace: 'pre' }}>
      <div style={{ fontSize: 44, color: C.dim }}><Gutter n={7} />{'// bring me the horizon'}</div>
      <div style={{ fontSize: 56, marginTop: 18 }}>
        <Gutter n={8} />
        <span style={{ color: C.teal }}>throw</span> <span style={{ color: C.amber }}>new</span> Error(
      </div>
      <div style={{ display: 'flex', alignItems: 'center', marginTop: 8 }}>
        <span style={{ fontSize: 56, color: C.dim, opacity: 0.5, width: 80, flex: 'none' }}>9</span>
        <span
          style={{
            fontSize: 210,
            fontWeight: 600,
            letterSpacing: -6,
            lineHeight: 1.1,
            color: C.coral,
            textShadow: `0 0 40px ${C.coral}66`,
            textDecoration: `underline wavy ${C.coral}`,
            textDecorationThickness: 6,
            textUnderlineOffset: '0.16em',
          }}
        >
          "drown"
        </span>
        <span style={{ width: 14, height: 200, marginLeft: 10, background: C.amber, boxShadow: `0 0 24px ${C.amber}` }} />
      </div>
      <div style={{ fontSize: 56, marginTop: 30 }}><Gutter n={10} />);</div>
    </div>

    {/* editor diagnostic under the code: names the format without a marketing line */}
    <div style={{ position: 'absolute', left: 150, top: 1330, padding: '18px 26px', background: C.panel, border: `2px solid ${C.coral}55`, borderRadius: 8, fontSize: 34, color: C.ink }}>
      <span style={{ color: C.coral }}>Uncaught Error:</span> drown
      <div style={{ color: C.dim, fontSize: 30, marginTop: 6 }}>at lyric.video (drown.ts:9)</div>
    </div>

    <AbsoluteFill style={{ background: 'radial-gradient(ellipse 80% 60% at 50% 50%, transparent 50%, rgba(0,0,0,0.75) 100%)' }} />
    <div style={{ position: 'absolute', left: 0, right: 0, top: 1580, textAlign: 'center', fontFamily: sans, fontSize: 40, fontWeight: 500, letterSpacing: 1, opacity: 0.72 }}>
      {HANDLE}
    </div>
  </AbsoluteFill>
);
