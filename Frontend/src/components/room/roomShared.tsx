import React from 'react';
import type { RoomScene, RoomWindow, PlacedFurniture } from './roomScene';
import { Affine, FurnitureFrame, Vec, toSvg } from './iso';
import { FurniturePiece, cellGeometry, cellBadgeAnchor } from './furnitureArt';

export interface RoomViewProps {
  scene: RoomScene;
  /** Item count per storage id. */
  counts: Record<string, number>;
  selectedFurnitureId: string | null;
  selectedCellId: string | null;
  onSelectFurniture: (furnitureId: string) => void;
  onSelectCell: (furnitureId: string, cellId: string) => void;
  onClearSelection: () => void;
  className?: string;
  style?: React.CSSProperties;
}

export interface FramedPiece {
  piece: PlacedFurniture;
  frame: FurnitureFrame;
}

/** A window drawn on a wall plane whose local u runs along the wall and v down from the wall top. */
export function WallWindow({ plane, u, v, win, id }: { plane: Affine; u: number; v: number; win: RoomWindow; id: string }) {
  const { width: w, height: h } = win;
  const clipId = `cz-window-clip-${id}`;
  return (
    <g transform={toSvg(plane)} pointerEvents="none">
      <clipPath id={clipId}>
        <rect x={u + 0.5} y={v + 0.5} width={w - 1} height={h - 1} rx="0.2" />
      </clipPath>
      <rect x={u - 0.15} y={v - 0.15} width={w + 0.3} height={h + 0.3} rx="0.45" fill="#6e4523" opacity="0.12" transform="translate(0.25 0.35)" />
      <rect x={u} y={v} width={w} height={h} rx="0.4" fill="#e9c592" stroke="#b9834c" strokeOpacity="0.4" strokeWidth="0.06" />
      <g clipPath={`url(#${clipId})`}>
        <rect x={u} y={v} width={w} height={h} fill="url(#cz-glass)" />
        <circle cx={u + w * 0.25} cy={v + h * 0.75} r={w * 0.28} fill="#b9d39a" />
        <circle cx={u + w * 0.7} cy={v + h * 0.85} r={w * 0.32} fill="#a6c585" />
        <circle cx={u + w * 0.5} cy={v + h * 0.6} r={w * 0.22} fill="#c7dda9" />
        <path d={`M${u + w * 0.15} ${v} L${u + w * 0.45} ${v} L${u + w * 0.05} ${v + h} L${u - w * 0.25} ${v + h} Z`} fill="#fff" opacity="0.25" />
      </g>
      <rect x={u + w / 2 - 0.2} y={v + 0.3} width="0.4" height={h - 0.6} fill="#e3b985" />
      <rect x={u + 0.3} y={v + h / 2 - 0.2} width={w - 0.6} height="0.4" fill="#e3b985" />
      <rect x={u - 0.6} y={v + h - 0.1} width={w + 1.2} height="0.7" rx="0.25" fill="#f0d3a6" stroke="#b9834c" strokeOpacity="0.35" strokeWidth="0.05" />
      <line x1={u - 1.8} y1={v - 0.8} x2={u + w + 1.8} y2={v - 0.8} stroke="#c9915a" strokeWidth="0.22" strokeLinecap="round" />
      <circle cx={u - 1.9} cy={v - 0.8} r="0.32" fill="#c9915a" />
      <circle cx={u + w + 1.9} cy={v - 0.8} r="0.32" fill="#c9915a" />
      {[
        `M${u - 1.6} ${v - 0.7} L${u + 1.4} ${v - 0.7} Q${u + 0.4} ${v + h * 0.45} ${u + 0.9} ${v + h * 0.62} Q${u + 0.3} ${v + h * 0.8} ${u + 0.5} ${v + h + 1.2} L${u - 1.9} ${v + h + 1.2} Q${u - 1.3} ${v + h * 0.6} ${u - 1.6} ${v - 0.7} Z`,
        `M${u + w + 1.6} ${v - 0.7} L${u + w - 1.4} ${v - 0.7} Q${u + w - 0.4} ${v + h * 0.45} ${u + w - 0.9} ${v + h * 0.62} Q${u + w - 0.3} ${v + h * 0.8} ${u + w - 0.5} ${v + h + 1.2} L${u + w + 1.9} ${v + h + 1.2} Q${u + w + 1.3} ${v + h * 0.6} ${u + w + 1.6} ${v - 0.7} Z`,
      ].map((d, i) => (
        <g key={i}>
          <path d={d} fill="url(#cz-gingham)" stroke="#e5c37a" strokeWidth="0.06" />
          <path d={d} fill="#fff" opacity="0.12" />
        </g>
      ))}
      <rect x={u + 0.2} y={v + h * 0.58} width="1.1" height="0.45" rx="0.2" fill="#f2c14e" />
      <rect x={u + w - 1.3} y={v + h * 0.58} width="1.1" height="0.45" rx="0.2" fill="#f2c14e" />
    </g>
  );
}

/** Staggered wood planks over a width × depth area in a plane's local units. */
export function Planks({ plane, width, depth, plank = 2.2, length = 9 }: { plane: Affine; width: number; depth: number; plank?: number; length?: number }) {
  const out: React.ReactNode[] = [];
  for (let r = 0; r * plank < depth; r += 1) {
    const shift = ((r * 3.7) % length) - length;
    for (let x = shift; x < width; x += length) {
      const x0 = Math.max(0, x);
      const x1 = Math.min(width, x + length);
      if (x1 <= x0) continue;
      const tone = (r + Math.round(x)) % 3;
      out.push(
        <rect key={`${r}-${x}`} x={x0} y={r * plank} width={x1 - x0} height={Math.min(plank, depth - r * plank)}
          fill={tone === 0 ? '#e7bd86' : tone === 1 ? '#e1b37b' : '#ebc491'} stroke="#c9945c" strokeOpacity="0.45" strokeWidth="0.05" />,
      );
    }
  }
  return <g transform={toSvg(plane)}>{out}</g>;
}

export function Rug({ plane, cx, cy, rx, ry }: { plane: Affine; cx: number; cy: number; rx: number; ry: number }) {
  return (
    <g transform={toSvg(plane)} pointerEvents="none">
      <ellipse cx={cx + 0.3} cy={cy + 0.4} rx={rx} ry={ry} fill="#6e4523" opacity="0.1" />
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="#fbf3e6" stroke="#f1e2c9" strokeWidth="0.5" strokeDasharray="0.25 0.2" />
      <ellipse cx={cx} cy={cy} rx={Math.max(rx - 1.1, 0.5)} ry={Math.max(ry - 1.1, 0.5)} fill="none" stroke="#f0e1c8" strokeWidth="0.15" />
    </g>
  );
}

export function Pieces({ items, props }: { items: FramedPiece[]; props: RoomViewProps }) {
  const { counts, selectedFurnitureId, selectedCellId, onSelectFurniture, onSelectCell } = props;
  return (
    <>
      {items.map(({ piece, frame }) => (
        <FurniturePiece
          key={piece.storage.id}
          layout={piece.layout}
          frame={frame}
          storageId={piece.storage.id}
          counts={counts}
          selected={selectedFurnitureId === piece.storage.id}
          selectedCellId={selectedFurnitureId === piece.storage.id ? selectedCellId : null}
          onSelectFurniture={() => onSelectFurniture(piece.storage.id)}
          onSelectCell={(cellId) => onSelectCell(piece.storage.id, cellId)}
        />
      ))}
    </>
  );
}

/** Item-count badges, drawn last so furniture never covers them. */
export function Badges({ items, counts }: { items: FramedPiece[]; counts: Record<string, number> }) {
  const badges: { key: string; at: Vec; count: number }[] = [];
  for (const { piece, frame } of items) {
    const geo = cellGeometry(piece.layout, frame);
    for (const g of geo) {
      const count = g.cell.storageId ? counts[g.cell.storageId] ?? 0 : 0;
      if (count > 0) badges.push({ key: `${piece.storage.id}-${g.cell.id}`, at: cellBadgeAnchor(g), count });
    }
    const own = counts[piece.storage.id] ?? 0;
    if (own > 0 && !geo.some((g) => g.cell.storageId === piece.storage.id)) {
      const { width: w, depth: d, height: h } = piece.layout;
      const [x, y] = frame.P(w / 2, d / 2, h);
      badges.push({ key: `${piece.storage.id}-own`, at: [x, y - 30], count: own });
    }
  }
  return (
    <g pointerEvents="none">
      {badges.map((b) => {
        const label = b.count > 99 ? '99+' : String(b.count);
        const w = 16 + label.length * 8;
        return (
          <g key={b.key} transform={`translate(${b.at[0].toFixed(1)} ${b.at[1].toFixed(1)})`}>
            <rect x={-w / 2} y="-10" width={w} height="20" rx="10" fill="#fffaf2" stroke="#e0aa62" strokeWidth="1.4" opacity="0.96" />
            <text x="0" y="5" textAnchor="middle" fontSize="13" fontWeight="700" fill="#8f5830">{label}</text>
          </g>
        );
      })}
    </g>
  );
}

export function viewBoxOf(pts: Vec[], pad = 24) {
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const minX = Math.min(...xs) - pad;
  const minY = Math.min(...ys) - pad;
  const w = Math.max(...xs) - minX + pad;
  const h = Math.max(...ys) - minY + pad;
  return { box: `${minX.toFixed(0)} ${minY.toFixed(0)} ${w.toFixed(0)} ${h.toFixed(0)}`, w, h };
}

/** Rug placement in the open floor area, in room (x, y) units. */
export function rugSpot(scene: RoomScene, isWallMounted: (p: PlacedFurniture) => boolean) {
  const { width: W, depth: D } = scene;
  const backDepth = Math.max(0, ...scene.pieces.filter((p) => p.layout.wall === 'back' && !isWallMounted(p)).map((p) => p.layout.depth));
  const leftDepth = Math.max(0, ...scene.pieces.filter((p) => p.layout.wall === 'left').map((p) => p.layout.depth));
  const rx = Math.max(4, Math.min(8.5, (W - leftDepth) / 2 - 1.5));
  const ry = Math.max(3.5, Math.min(6.5, (D - backDepth) / 2 - 1.5));
  return { cx: leftDepth + (W - leftDepth) / 2, cy: backDepth + (D - backDepth) / 2 + 0.5, rx, ry };
}
