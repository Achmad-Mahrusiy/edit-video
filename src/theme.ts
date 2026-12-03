import { loadFont as loadMono } from '@remotion/google-fonts/IBMPlexMono';
import { loadFont as loadSans } from '@remotion/google-fonts/IBMPlexSans';

// Plex: one family for both the code voice and the phone voice, so the scenes read as one piece.
export const mono = loadMono('normal', { weights: ['400', '600'], subsets: ['latin'] }).fontFamily;
export const sans = loadSans('normal', { weights: ['400', '500'], subsets: ['latin'] }).fontFamily;

// Deep-lake palette: near-black water, pale ink, two line hues (lake teal, lamp amber) that alternate per line.
// Coral is the single accent, kept for thrown errors and "drown".
export const C = {
  bg: '#030507',
  panel: '#0a1014',
  ink: '#d6e4e7',
  teal: '#57c7bd',
  amber: '#e9b35f',
  dim: '#6a818c',
  coral: '#ff5d4f',
};

export const W = 1080;
export const H = 1920;
export const FPS = 30;
