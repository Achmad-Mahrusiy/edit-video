import React, { useMemo } from 'react';
import { Easing } from 'remotion';
import { Line } from './data';
import { C, FPS, H, W, mono } from './theme';

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

type Ch = { ch: string; at: number; word: number; wStart: number; wEnd: number };

// Every character gets a reveal time. A word's letters are spread across the time the singer holds it,
// so a long held note types slowly and a fast run types fast. Punctuation lands with the word after it.
const charsOf = (l: Line, wordBase: number): Ch[] => {
  const parts = l.tpl.split(/\{([^}]*)\}/);
  const out: Ch[] = [];
  l.times.forEach((start, i) => {
    const sungEnd = l.ends[i];
    // inner words snap in (fast vocals); only the phrase-final word types across its held note
    const last = i === l.times.length - 1;
    const typeDur = Math.min(Math.max((sungEnd - start) * 0.85, 0.08), last ? 1.6 : 0.2);
    const lead = parts[2 * i];
    const word = parts[2 * i + 1];
    for (const ch of lead) out.push({ ch, at: start, word: -1, wStart: start, wEnd: sungEnd });
    [...word].forEach((ch, j) => {
      const k = word.length > 1 ? j / (word.length - 1) : 0;
      out.push({ ch, at: start + typeDur * Math.pow(k, 0.85), word: wordBase + i, wStart: start, wEnd: sungEnd });
    });
  });
  const lastEnd = l.ends[l.ends.length - 1];
  for (const ch of parts[parts.length - 1]) out.push({ ch, at: lastEnd, word: -1, wStart: lastEnd, wEnd: lastEnd });
  return out;
};

const KW = new Set(['if', 'throw']);
const tokenRe = /(\s+)|("[^"]*"?)|(\?\.|&&|\+)|([A-Za-z_'][\w']*)|(.)/g;

// Colour per character: active line takes its hue; past lines use plain editor colours.
const colorsOf = (text: string, kind: Line['kind'], hue?: string) => {
  const cols: { color: string; italic: boolean }[] = [];
  let m: RegExpExecArray | null;
  tokenRe.lastIndex = 0;
  while ((m = tokenRe.exec(text))) {
    const [tok, ws, str, op, ident] = m;
    let color = C.dim;
    let italic = false;
    if (ws) color = C.ink;
    else if (str) color = kind === 'err' ? C.coral : hue ?? C.amber;
    else if (op) color = C.dim;
    else if (ident) {
      if (KW.has(ident)) [color, italic] = [kind === 'err' ? C.coral : C.amber, true];
      else if (hue) color = hue;
      else color = text[tokenRe.lastIndex] === '(' ? C.teal : C.ink;
    }
    for (let i = 0; i < tok.length; i++) cols.push({ color, italic });
  }
  return cols;
};

const PastLine: React.FC<{ text: string; kind: Line['kind'] }> = ({ text, kind }) => {
  const cols = colorsOf(text, kind);
  return (
    <span style={kind === 'err' ? { textDecoration: `underline wavy ${C.coral}`, textUnderlineOffset: '0.14em' } : undefined}>
      {[...text].map((ch, i) => (
        <span key={i} style={{ color: cols[i]?.color, fontStyle: cols[i]?.italic ? 'italic' : 'normal' }}>{ch}</span>
      ))}
    </span>
  );
};

type Props = { lines: Line[]; t: number; fs: number; anchor: [number, number]; bass: number };

export const Typed: React.FC<Props> = ({ lines, t, fs, anchor, bass }) => {
  const chars = useMemo(() => {
    let base = 0;
    return lines.map((l) => {
      const c = charsOf(l, base);
      base += l.times.length;
      return c;
    });
  }, [lines]);
  const words = useMemo(() => lines.flatMap((l) => l.times), [lines]);
  const cw = fs * 0.6; // Plex Mono advance width
  const lh = fs * 1.5;
  const gutter = cw * 3;

  const activeAt = (tt: number) => {
    let a = 0;
    lines.forEach((l, i) => {
      if (l.times[0] <= tt) a = i;
    });
    return a;
  };
  const wordAt = (tt: number) => {
    let w = -1;
    words.forEach((s, i) => {
      if (s <= tt) w = i;
    });
    return w;
  };
  const shown = (i: number, tt: number) => chars[i].filter((c) => c.at <= tt).length;

  // Camera goal: cursor, a tilt that flips side on every word, and a zoom that alternates per line.
  const target = (tt: number) => {
    const a = activeAt(tt);
    const wi = wordAt(tt);
    return [shown(a, tt) * cw, a * lh + lh / 2, wi < 0 ? 0 : wi % 2 ? 0.4 : -0.4, a % 2 ? 1.08 : 1];
  };
  const smooth = (tt: number) => {
    const acc = [0, 0, 0, 0];
    let sw = 0;
    for (let k = 0; k < 10; k++) {
      const w = Math.pow(0.74, k);
      target(tt - k / FPS).forEach((v, i) => (acc[i] += v * w));
      sw += w;
    }
    return acc.map((v) => v / sw);
  };
  const [tx, ty, rot, zoom] = smooth(t);
  const [px, py] = smooth(t - 1 / FPS);

  const a = activeAt(t);
  const line = lines[a];
  const wi = wordAt(t);
  const punch = wi < 0 ? 0 : Math.exp(-(t - words[wi]) * 9); // 1 on each word hit, gone in ~0.3s
  // In a vocal break the camera holds the last line and slowly breathes in.
  const lastSung = line.ends[line.ends.length - 1];
  const idle = clamp01((t - lastSung - 0.6) / 2.5);
  const drift = Easing.inOut(Easing.sin)(idle);

  const s = zoom * (1 + 0.02 * punch + 0.012 * bass + 0.08 * drift);
  const [ax, ay] = [anchor[0] * W, anchor[1] * H];
  const camX = Math.max(tx, (ax - 40) / s - gutter); // line start stays pinned near the left edge
  const camY = ty;

  // 3D: the editor plane leans away and swings slowly; every word adds a small alternating roll.
  const rx = 8 + 1.5 * Math.sin(t * 0.25);
  const ry = -10 + 3 * Math.sin(t * 0.17 + 1) + 3 * drift;

  // Motion blur only on fast camera jumps; RGB split on word hits, bass hits and jumps.
  const vx = Math.abs(tx - px) * FPS;
  const vy = Math.abs(ty - py) * FPS;
  const mbX = Math.min(Math.max(0, vx - 900) * 0.004, 6);
  const mbY = Math.min(Math.max(0, vy - 300) * 0.006, 12);
  const ca = Math.min(1.5 * punch + 1.2 * bass + Math.max(0, Math.hypot(vx, vy) - 1500) * 0.001, 6);
  const useFx = mbX + mbY > 0.4 || ca > 0.6;

  const hue = line.kind === 'err' ? C.coral : a % 2 ? C.amber : C.teal;
  const act = chars[a].filter((c) => c.at <= t);
  const actText = act.map((c) => c.ch).join('');
  const cols = colorsOf(actText, line.kind, hue);
  const typing = act.length < chars[a].length;
  const cursorOn = typing || Math.floor(t * 2.2) % 2 === 0;

  const activeLine = act.map((c, i) => {
    const age = t - c.at;
    const dir = c.word % 2 ? 1 : -1;
    const e = Easing.out(Easing.back(1.7))(clamp01(age / 0.24));
    const f = clamp01(age / 0.12);
    const flash = Math.exp(-age * 7); // fresh letters burn white, then cool into the line colour
    const singing = c.word >= 0 && t >= c.wStart && t <= c.wEnd + 0.08; // glow for exactly as long as the word is sung
    const glow = singing ? 0.32 + 0.25 * bass : 0.16;
    return (
      <span
        key={i}
        style={{
          display: 'inline-block',
          color: `color-mix(in srgb, #ffffff ${Math.round(flash * 85)}%, ${cols[i].color})`,
          fontStyle: cols[i].italic ? 'italic' : 'normal',
          textShadow: `0 0 ${fs * glow}px ${cols[i].color}${singing ? 'cc' : '77'}, 0 0 ${fs * glow * 2.6}px ${cols[i].color}44`,
          transform: `translateY(${(1 - e) * dir * fs * 0.28}px) scale(${(1.25 - 0.25 * e) * (singing ? 1.03 : 1)}) rotate(${(1 - e) * dir * 3}deg)`,
          opacity: 0.2 + 0.8 * f,
          filter: f < 1 ? `blur(${(1 - f) * fs * 0.07}px)` : undefined,
        }}
      >
        {c.ch}
      </span>
    );
  });

  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', fontFamily: mono, background: C.bg, filter: useFx ? 'url(#fx)' : undefined }}>
      <svg width={0} height={0} style={{ position: 'absolute' }} aria-hidden>
        <filter id="fx" x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
          <feGaussianBlur in="SourceGraphic" stdDeviation={`${mbX.toFixed(2)} ${mbY.toFixed(2)}`} result="b" />
          <feColorMatrix in="b" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r" />
          <feOffset in="r" dx={-ca} dy={0} result="r2" />
          <feColorMatrix in="b" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="g" />
          <feColorMatrix in="b" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="bl" />
          <feOffset in="bl" dx={ca} dy={0} result="b2" />
          <feBlend in="r2" in2="g" mode="screen" result="rg" />
          <feBlend in="rg" in2="b2" mode="screen" />
        </filter>
      </svg>

      {/* light behind the active line, breathing with the bass */}
      <div
        style={{
          position: 'absolute', left: ax - W * 0.9, top: ay - H * 0.16, width: W * 1.8, height: H * 0.32,
          background: `radial-gradient(ellipse at center, ${hue}${Math.round((0.1 + 0.22 * bass + 0.08 * punch) * 255).toString(16).padStart(2, '0')} 0%, transparent 65%)`,
        }}
      />

      <div style={{ position: 'absolute', inset: 0, perspective: 1700, perspectiveOrigin: `${ax}px ${ay}px` }}>
        <div style={{ position: 'absolute', inset: 0, transformOrigin: `${ax}px ${ay}px`, transform: `rotateX(${rx}deg) rotateY(${ry}deg)`, transformStyle: 'preserve-3d' }}>
          <div
            style={{
              position: 'absolute', left: 0, top: 0, transformOrigin: '0 0',
              transform: `translate(${ax}px, ${ay}px) rotate(${rot}deg) scale(${s}) translate(${-camX}px, ${-camY}px)`,
            }}
          >
            {/* current line band */}
            <div style={{ position: 'absolute', left: -gutter - W * 2, top: a * lh, width: W * 6, height: lh, background: 'rgba(214,228,231,0.045)', borderTop: `${fs * 0.02}px solid rgba(214,228,231,0.07)`, borderBottom: `${fs * 0.02}px solid rgba(214,228,231,0.07)` }} />
            {lines.map((l, i) => {
              if (i > a) return null;
              const d = a - i;
              if (d > 6) return null;
              const blur = Math.min(d * 2.8, 12);
              const txt = i === a ? null : chars[i].map((c) => c.ch).join('');
              return (
                <div key={i} style={{ position: 'absolute', left: 0, top: i * lh, height: lh, lineHeight: `${lh}px`, fontSize: fs, whiteSpace: 'pre', opacity: i === a ? 1 : Math.max(0.12, 0.5 - d * 0.07), filter: blur ? `blur(${blur}px)` : undefined }}>
                  <span style={{ position: 'absolute', left: -gutter, width: gutter * 0.7, textAlign: 'right', color: C.dim, fontSize: fs * 0.5 }}>{i + 1}</span>
                  {i === a ? (
                    <span style={line.kind === 'err' ? { textDecoration: `underline wavy ${C.coral}`, textUnderlineOffset: '0.14em' } : undefined}>{activeLine}</span>
                  ) : (
                    <PastLine text={txt!} kind={l.kind} />
                  )}
                </div>
              );
            })}
            {/* reflection of the active line, like a lake surface */}
            <div
              style={{
                position: 'absolute', left: 0, top: (a + 1) * lh, height: lh, lineHeight: `${lh}px`, fontSize: fs, whiteSpace: 'pre',
                transformOrigin: '0 50%', transform: `scaleY(-1) translateY(${lh * 0.12}px) skewX(${Math.sin(t * 2.4) * 3}deg)`,
                opacity: 0.2, filter: 'blur(2px)', WebkitMaskImage: 'linear-gradient(to top, rgba(0,0,0,0.9), transparent 75%)',
              }}
            >
              <PastLine text={actText} kind={line.kind} />
            </div>
            <div
              style={{
                position: 'absolute', left: act.length * cw, top: a * lh + (lh - fs * 1.15) / 2, width: fs * 0.09, height: fs * 1.15,
                background: hue, boxShadow: `0 0 ${fs * (0.3 + 0.3 * bass)}px ${hue}`, opacity: cursorOn ? 1 : 0.12,
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
