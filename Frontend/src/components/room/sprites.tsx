import React from 'react';
import { cozy } from '../../styles/cozyPalette';

/** Shared <defs>. Pattern sizes are in the local units of whatever references them. */
export function RoomDefs() {
  return (
    <defs>
      <linearGradient id="cz-wall-back" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#fdf1ec" />
        <stop offset="1" stopColor={cozy.wallBack} />
      </linearGradient>
      <linearGradient id="cz-wall-left" x1="1" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#f9e6de" />
        <stop offset="1" stopColor={cozy.wallLeft} />
      </linearGradient>
      <linearGradient id="cz-floor" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#ecc896" />
        <stop offset="1" stopColor="#dcaa72" />
      </linearGradient>
      <radialGradient id="cz-sun" cx="0.5" cy="0.5" r="0.6">
        <stop offset="0" stopColor="#fff4d4" stopOpacity="0.85" />
        <stop offset="1" stopColor="#fff4d4" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="cz-glow" cx="0.15" cy="0.25" r="0.75">
        <stop offset="0" stopColor="#fff3d0" stopOpacity="0.55" />
        <stop offset="1" stopColor="#fff3d0" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="cz-glass" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#cfe6e3" />
        <stop offset="0.55" stopColor="#e6f0d6" />
        <stop offset="1" stopColor="#fbf1d6" />
      </linearGradient>
      <linearGradient id="cz-inner" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#000" stopOpacity="0.16" />
        <stop offset="0.35" stopColor="#000" stopOpacity="0.05" />
        <stop offset="1" stopColor="#000" stopOpacity="0" />
      </linearGradient>
      <linearGradient id="cz-sheen" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#fff" stopOpacity="0.4" />
        <stop offset="0.5" stopColor="#fff" stopOpacity="0.06" />
        <stop offset="1" stopColor="#000" stopOpacity="0.04" />
      </linearGradient>
      <linearGradient id="cz-pot" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#fffaf2" />
        <stop offset="1" stopColor="#eadfce" />
      </linearGradient>
      <pattern id="cz-gingham" width="1.2" height="1.2" patternUnits="userSpaceOnUse">
        <rect width="1.2" height="1.2" fill="#fff6dc" />
        <rect width="0.6" height="1.2" fill="#f7d77e" opacity="0.55" />
        <rect width="1.2" height="0.6" fill="#f7d77e" opacity="0.55" />
      </pattern>
      <pattern id="cz-gingham-px" width="8" height="8" patternUnits="userSpaceOnUse">
        <rect width="8" height="8" fill="#fff6dc" />
        <rect width="4" height="8" fill="#f2c95e" opacity="0.5" />
        <rect width="8" height="4" fill="#f2c95e" opacity="0.5" />
      </pattern>
      <pattern id="cz-wicker" width="0.8" height="0.6" patternUnits="userSpaceOnUse">
        <rect width="0.8" height="0.6" fill={cozy.wicker} />
        <path d="M0 0.3 Q0.2 0.05 0.4 0.3 T0.8 0.3" stroke={cozy.wickerDark} strokeWidth="0.08" fill="none" />
        <path d="M0 0.6 Q0.2 0.35 0.4 0.6 T0.8 0.6" stroke="#e8c48e" strokeWidth="0.06" fill="none" />
      </pattern>
      <pattern id="cz-wicker-px" width="7" height="5" patternUnits="userSpaceOnUse">
        <rect width="7" height="5" fill={cozy.wicker} />
        <path d="M0 2.5 Q1.75 0.5 3.5 2.5 T7 2.5" stroke={cozy.wickerDark} strokeWidth="0.8" fill="none" />
      </pattern>
      <pattern id="cz-peg" width="0.9" height="0.9" patternUnits="userSpaceOnUse">
        <circle cx="0.45" cy="0.45" r="0.13" fill="#b98a55" opacity="0.55" />
      </pattern>
      <pattern id="cz-floral" width="3" height="3" patternUnits="userSpaceOnUse">
        <rect width="3" height="3" fill="#fffaf0" />
        <g fill="#f5cd5e">
          <circle cx="0.8" cy="0.8" r="0.22" />
          <circle cx="2.3" cy="2.2" r="0.22" />
        </g>
        <g fill="#a9c47f">
          <ellipse cx="1.15" cy="0.95" rx="0.18" ry="0.08" />
          <ellipse cx="2.0" cy="2.05" rx="0.18" ry="0.08" />
        </g>
      </pattern>
      <pattern id="cz-knit" width="0.7" height="0.7" patternUnits="userSpaceOnUse">
        <rect width="0.7" height="0.7" fill="#f6cf62" />
        <path d="M0 0 L0.35 0.35 L0.7 0" stroke="#eab84a" strokeWidth="0.1" fill="none" />
      </pattern>
      <pattern id="cz-dots" width="1" height="1" patternUnits="userSpaceOnUse">
        <rect width="1" height="1" fill="#fbf0dd" />
        <circle cx="0.5" cy="0.5" r="0.14" fill="#eecfa6" />
      </pattern>
      <filter id="cz-blur" x="-20%" y="-20%" width="140%" height="140%">
        <feGaussianBlur stdDeviation="6" />
      </filter>
      <filter id="cz-soft" x="-10%" y="-10%" width="120%" height="120%">
        <feGaussianBlur stdDeviation="2.5" />
      </filter>
    </defs>
  );
}

interface SpriteProps {
  x: number;
  y: number;
  s?: number;
}

const at = (x: number, y: number, s = 1) => `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${s})`;

export function Plant({ x, y, s = 1 }: SpriteProps) {
  return (
    <g transform={at(x, y, s)} pointerEvents="none">
      <ellipse cx="0" cy="0" rx="13" ry="3.5" fill="#6e4523" opacity="0.15" />
      <path d="M-10 -16 L10 -16 L8 0 Q0 2.5 -8 0 Z" fill="url(#cz-pot)" stroke="#d9c6ad" strokeWidth="0.8" />
      <rect x="-11" y="-18" width="22" height="3.5" rx="1.6" fill="#fffdf8" stroke="#e1cfb6" strokeWidth="0.6" />
      <g>
        <path d="M0 -17 C-4 -28 -16 -30 -19 -24 C-14 -22 -8 -21 0 -17 Z" fill={cozy.sageDark} />
        <path d="M0 -17 C4 -30 16 -33 19 -27 C13 -24 8 -22 0 -17 Z" fill={cozy.sage} />
        <path d="M0 -17 C-2 -32 4 -40 9 -38 C7 -32 4 -25 0 -17 Z" fill="#a9c47f" />
        <path d="M0 -17 C-6 -34 -12 -38 -14 -34 C-10 -30 -5 -24 0 -17 Z" fill="#88a85c" />
        <path d="M0 -17 C8 -24 20 -20 22 -15 C16 -14 9 -15 0 -17 Z" fill="#7d9c52" />
      </g>
    </g>
  );
}

export function TrailingPlant({ x, y, s = 1 }: SpriteProps) {
  return (
    <g transform={at(x, y, s)} pointerEvents="none">
      <path d="M-9 -14 L9 -14 L7 0 Q0 2 -7 0 Z" fill="url(#cz-pot)" stroke="#d9c6ad" strokeWidth="0.8" />
      <path d="M6 -10 C14 -4 16 8 13 22" stroke="#7d9c52" strokeWidth="1.2" fill="none" />
      <path d="M-6 -10 C-12 -2 -10 6 -13 14" stroke="#7d9c52" strokeWidth="1.2" fill="none" />
      {[
        [13, -4], [15, 4], [14, 12], [13, 20], [-10, -3], [-11, 5], [-12, 12],
      ].map(([lx, ly], i) => (
        <ellipse key={i} cx={lx} cy={ly} rx="3.4" ry="2.2" fill={i % 2 ? cozy.sage : '#a9c47f'} transform={`rotate(${i % 2 ? 30 : -30} ${lx} ${ly})`} />
      ))}
      <path d="M0 -14 C-6 -24 -14 -24 -15 -19 C-10 -18 -5 -17 0 -14 Z" fill={cozy.sage} />
      <path d="M0 -14 C5 -25 14 -26 15 -21 C10 -19 5 -17 0 -14 Z" fill="#a9c47f" />
      <path d="M0 -14 C-1 -24 3 -30 7 -29 C5 -24 3 -19 0 -14 Z" fill={cozy.sageDark} />
    </g>
  );
}

export function Lamp({ x, y, s = 1 }: SpriteProps) {
  return (
    <g transform={at(x, y, s)} pointerEvents="none">
      <ellipse cx="0" cy="-22" rx="22" ry="16" fill="#fff1c9" opacity="0.45" filter="url(#cz-soft)" />
      <ellipse cx="0" cy="0" rx="8" ry="2.6" fill="#c9915a" />
      <rect x="-1.2" y="-16" width="2.4" height="16" fill="#c9915a" />
      <path d="M-11 -16 Q-11 -31 0 -31 Q11 -31 11 -16 Z" fill="#fff3d6" stroke="#ecd3a6" strokeWidth="0.8" />
      <path d="M-11 -16 Q0 -13 11 -16" stroke="#ecd3a6" strokeWidth="0.8" fill="none" />
    </g>
  );
}

export function Flowers({ x, y, s = 1 }: SpriteProps) {
  return (
    <g transform={at(x, y, s)} pointerEvents="none">
      <path d="M-4 -10 Q-6 -4 -4 0 L4 0 Q6 -4 4 -10 Z" fill="#e8f1ef" stroke="#cfdcd9" strokeWidth="0.6" opacity="0.95" />
      <path d="M0 -10 L-3 -20 M0 -10 L3 -21 M0 -10 L0 -23" stroke="#7d9c52" strokeWidth="0.9" />
      {[
        [-3, -21], [3, -22], [0, -24],
      ].map(([fx, fy], i) => (
        <g key={i}>
          <circle cx={fx} cy={fy} r="2.6" fill="#fffdf8" />
          <circle cx={fx} cy={fy} r="1.1" fill="#f2c14e" />
        </g>
      ))}
    </g>
  );
}

export function WickerBasket({ x, y, s = 1, w = 26, h = 12 }: SpriteProps & { w?: number; h?: number }) {
  return (
    <g transform={at(x, y, s)} pointerEvents="none">
      <ellipse cx="0" cy="0" rx={w / 2 + 2} ry="3" fill="#6e4523" opacity="0.14" />
      <path d={`M${-w / 2} ${-h} L${w / 2} ${-h} L${w / 2 - 2} 0 L${-w / 2 + 2} 0 Z`} fill="url(#cz-wicker-px)" stroke={cozy.wickerDark} strokeWidth="0.8" />
      <rect x={-w / 2 - 1} y={-h - 2.5} width={w + 2} height="3" rx="1.5" fill="#c99a5e" />
    </g>
  );
}

export function GiftBox({ x, y, s = 1, w = 20, h = 11 }: SpriteProps & { w?: number; h?: number }) {
  return (
    <g transform={at(x, y, s)} pointerEvents="none">
      <rect x={-w / 2} y={-h} width={w} height={h} rx="1.2" fill="#fbf0dd" stroke="#e7cfa9" strokeWidth="0.7" />
      <rect x={-w / 2 - 1} y={-h - 3} width={w + 2} height="3.6" rx="1" fill="#fdf6ea" stroke="#e7cfa9" strokeWidth="0.7" />
      {[-5, 0, 5].map((dx) => (
        <circle key={dx} cx={dx} cy={-h / 2} r="1" fill="#eecfa6" />
      ))}
    </g>
  );
}

export function BookStack({ x, y, s = 1 }: SpriteProps) {
  const books = [
    { w: 22, c: '#cfe0b4' },
    { w: 20, c: '#f4cdc6' },
    { w: 23, c: '#fae29a' },
  ];
  return (
    <g transform={at(x, y, s)} pointerEvents="none">
      {books.map((b, i) => (
        <rect key={i} x={-b.w / 2 + (i % 2) * 1.5} y={-(i + 1) * 3.6} width={b.w} height="3.4" rx="0.8" fill={b.c} stroke="#00000014" strokeWidth="0.5" />
      ))}
    </g>
  );
}

export function Hamster({ x, y, s = 1 }: SpriteProps) {
  return (
    <g transform={at(x, y, s)} pointerEvents="none">
      <ellipse cx="0" cy="1" rx="17" ry="4" fill="#6e4523" opacity="0.15" />
      <ellipse cx="0" cy="-12" rx="15" ry="13" fill="#f2b56b" />
      <ellipse cx="2" cy="-8" rx="10" ry="8.5" fill="#fff6ea" />
      <circle cx="-9" cy="-24" r="4.2" fill="#f2b56b" />
      <circle cx="-9" cy="-24" r="2.4" fill="#f4c2b8" />
      <circle cx="8" cy="-25" r="4.2" fill="#f2b56b" />
      <circle cx="8" cy="-25" r="2.4" fill="#f4c2b8" />
      <circle cx="-4" cy="-15" r="1.7" fill="#3d2c22" />
      <circle cx="6" cy="-15" r="1.7" fill="#3d2c22" />
      <circle cx="-3.5" cy="-15.6" r="0.5" fill="#fff" />
      <circle cx="6.5" cy="-15.6" r="0.5" fill="#fff" />
      <ellipse cx="1" cy="-12" rx="1.3" ry="0.9" fill="#e48e85" />
      <ellipse cx="-8" cy="-11" rx="2.5" ry="1.5" fill="#f4a9a0" opacity="0.6" />
      <ellipse cx="10" cy="-11" rx="2.5" ry="1.5" fill="#f4a9a0" opacity="0.6" />
      <rect x="-6" y="-7" width="12" height="7" rx="1" fill="url(#cz-gingham-px)" stroke="#e5c37a" strokeWidth="0.5" />
    </g>
  );
}
