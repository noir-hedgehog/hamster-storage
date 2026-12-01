import React from 'react';
import type { CellKind, FurnitureCell, FurnitureFinish, FurnitureKind, StorageLayout } from './layoutTypes';
import { Affine, FurnitureFrame, apply, furnitureFrame, points, toSvg } from './iso';
import { Flowers, GiftBox, Lamp, Plant, TrailingPlant, WickerBasket, BookStack } from './sprites';

interface Finish {
  front: string;
  top: string;
  side: string;
  inner: string;
  gap: string;
  edge: string;
  knob: string;
}

const FINISHES: Record<FurnitureFinish, Finish> = {
  pine: { front: '#efcf9f', top: '#f7e2bf', side: '#dcae76', inner: '#dcb385', gap: '#c99560', edge: '#b9834c', knob: '#c3884c' },
  cream: { front: '#fbf1e1', top: '#fffaf0', side: '#eadbc4', inner: '#efdfc6', gap: '#d9c3a2', edge: '#cdb491', knob: '#d4a062' },
  blush: { front: '#f7d9cf', top: '#fde9e2', side: '#e9bfb2', inner: '#efc8bc', gap: '#d9a597', edge: '#cf9a8b', knob: '#d4a062' },
  sage: { front: '#dbe6c8', top: '#ebf1df', side: '#bccca2', inner: '#c9d7b1', gap: '#a9bb8c', edge: '#9aae7b', knob: '#c3884c' },
};

export const finishSwatch = (f: FurnitureFinish) => FINISHES[f].front;

const BOOK_COLORS = ['#f2c9a0', '#cfe0b4', '#f4cdc6', '#fae29a', '#c6d3e0', '#e8d2b0', '#d9c3e0', '#f6b9a6'];
const CLOTH_COLORS = ['#f4cdc6', '#fbefd9', '#cfe0b4', '#c6d3e0', '#fae29a', '#f3d8c7'];

const FRAME = 0.45;
const DECOR_SCALE = 1.5;
const OUTLINE = { stroke: '#8a5a32', strokeOpacity: 0.28, strokeWidth: 1, vectorEffect: 'non-scaling-stroke' as const, strokeLinejoin: 'round' as const };

export interface CellGeometry {
  cell: FurnitureCell;
  plane: Affine;
  u: number;
  v: number;
  w: number;
  h: number;
  column: number;
  row: number;
}

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i += 1) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

const PLINTH: Partial<Record<FurnitureKind, number>> = {
  wardrobe: 0.8, bookshelf: 0.7, dresser: 0.8, cabinet: 0.8, tvStand: 0.6, nightstand: 0.6,
};

function gridIn(
  layout: StorageLayout,
  plane: Affine,
  region: { u: number; v: number; w: number; h: number },
  divider: number,
): CellGeometry[] {
  const out: CellGeometry[] = [];
  const cols = layout.columns.filter((c) => c.cells.length > 0);
  const totalW = cols.reduce((n, c) => n + Math.max(c.size, 0.1), 0);
  const usableW = region.w - divider * (cols.length - 1);
  let u = region.u;
  cols.forEach((col, ci) => {
    const w = (usableW * Math.max(col.size, 0.1)) / totalW;
    const totalH = col.cells.reduce((n, c) => n + Math.max(c.size, 0.1), 0);
    const usableH = region.h - divider * (col.cells.length - 1);
    let v = region.v;
    col.cells.forEach((cell, ri) => {
      const h = (usableH * Math.max(cell.size, 0.1)) / totalH;
      out.push({ cell, plane, u, v, w, h, column: ci, row: ri });
      v += h + divider;
    });
    u += w + divider;
  });
  return out;
}

export function deskPedestalWidth(layout: StorageLayout) {
  return Math.min(4.5, layout.width * 0.4);
}

/** Where every compartment sits, in the local coordinates of the plane it is drawn on. */
export function cellGeometry(layout: StorageLayout, frame: FurnitureFrame = furnitureFrame(layout)): CellGeometry[] {
  const { width: W, depth: D, height: H } = layout;
  switch (layout.kind) {
    case 'bed': {
      const plane = frame.side(frame.visibleEnd === 'right' ? W : 0, 2.8);
      return gridIn(layout, plane, { u: 1.6, v: 0.3, w: D - 3.2, h: 1.9 }, 0.3);
    }
    case 'desk': {
      const pw = deskPedestalWidth(layout);
      const plane = frame.front(D - 0.3, H - 0.6);
      return gridIn(layout, plane, { u: W - pw + 0.2, v: 0.3, w: pw - 0.6, h: H - 0.6 - 0.6 }, 0.25);
    }
    case 'pegboard':
      return gridIn(layout, frame.front(D, H), { u: 0.6, v: 0.6, w: W - 1.2, h: H - 1.2 }, 0.4);
    case 'wallShelf':
      return gridIn(layout, frame.front(D, H), { u: 0, v: 0, w: W, h: H }, 0.3);
    case 'basket':
      return gridIn(layout, frame.front(D, H), { u: 0, v: 0, w: W, h: H }, 0);
    default: {
      const plinth = PLINTH[layout.kind] ?? 0.6;
      return gridIn(layout, frame.front(D, H), { u: FRAME, v: FRAME, w: W - FRAME * 2, h: H - FRAME - plinth }, FRAME);
    }
  }
}

interface CellArtContext {
  finish: Finish;
  kind: FurnitureKind;
  count: number;
  seed: number;
}

function Books({ u, v, w, h, count, seed }: { u: number; v: number; w: number; h: number; count: number; seed: number }) {
  const n = Math.min(Math.max(count * 2, 0), Math.floor((w - 0.3) / 0.55));
  const books: React.ReactNode[] = [];
  let x = u + 0.2;
  for (let i = 0; i < n; i += 1) {
    const r = (seed >> (i % 16)) & 7;
    const bw = 0.42 + (r % 3) * 0.08;
    const bh = Math.min(h - 0.3, 2.2 + (r % 4) * 0.35);
    books.push(
      <rect key={i} x={x} y={v + h - bh} width={bw} height={bh} rx="0.08" fill={BOOK_COLORS[(seed + i * 3) % BOOK_COLORS.length]} stroke="#00000018" strokeWidth="0.05" />,
    );
    x += bw + 0.06;
  }
  if (n > 0 && x + 1.4 < u + w) {
    books.push(
      <rect key="lean" x={x + 0.2} y={v + h - Math.min(h - 0.3, 2.4)} width="0.45" height={Math.min(h - 0.3, 2.4)} rx="0.08"
        fill={BOOK_COLORS[(seed + 5) % BOOK_COLORS.length]} transform={`rotate(12 ${x + 0.4} ${v + h})`} />,
    );
  }
  return <g>{books}</g>;
}

function FoldedStacks({ u, v, w, h, count, seed }: { u: number; v: number; w: number; h: number; count: number; seed: number }) {
  const stacks = Math.min(Math.ceil(count / 2), Math.max(1, Math.floor(w / 2.3)));
  if (count <= 0) return null;
  const sw = Math.min(2.1, (w - 0.4) / stacks - 0.2);
  return (
    <g>
      {Array.from({ length: stacks }, (_, s) => {
        const layers = Math.min(3, Math.max(1, count - s * 2), Math.floor((h - 0.3) / 0.55));
        const x = u + 0.3 + s * (sw + 0.25);
        return Array.from({ length: layers }, (_, l) => (
          <rect key={`${s}-${l}`} x={x + (l % 2) * 0.08} y={v + h - (l + 1) * 0.55} width={sw} height="0.52" rx="0.22"
            fill={CLOTH_COLORS[(seed + s * 2 + l) % CLOTH_COLORS.length]} stroke="#00000014" strokeWidth="0.04" />
        ));
      })}
    </g>
  );
}

function BasketFront({ u, v, w, h, full }: { u: number; v: number; w: number; h: number; full: boolean }) {
  const bh = Math.min(h * 0.7, 2.6);
  const bw = Math.min(w - 0.5, 4.2);
  const x = u + (w - bw) / 2;
  const y = v + h - bh;
  return (
    <g>
      {full && <rect x={x + 0.3} y={y - 0.4} width={bw - 0.6} height="0.8" rx="0.3" fill="url(#cz-gingham)" />}
      <rect x={x} y={y} width={bw} height={bh} rx="0.25" fill="url(#cz-wicker)" stroke="#a87a43" strokeWidth="0.05" />
      <rect x={x - 0.1} y={y - 0.12} width={bw + 0.2} height="0.32" rx="0.15" fill="#c99a5e" />
    </g>
  );
}

function Garment({ x, top, height, color, seed }: { x: number; top: number; height: number; color: string; seed: number }) {
  const w = 1.7;
  return (
    <g>
      <path d={`M${x} ${top - 0.5} q0 -0.35 0.25 -0.35`} stroke="#b07a45" strokeWidth="0.09" fill="none" />
      <path d={`M${x - w / 2} ${top + 0.15} L${x} ${top - 0.2} L${x + w / 2} ${top + 0.15}`} stroke="#c99a5e" strokeWidth="0.12" fill="none" strokeLinecap="round" />
      <path
        d={`M${x - 0.45} ${top} L${x - w / 2 - 0.15} ${top + 0.5} L${x - w / 2} ${top + height} L${x + w / 2} ${top + height} L${x + w / 2 + 0.15} ${top + 0.5} L${x + 0.45} ${top} Q${x} ${top + 0.35} ${x - 0.45} ${top} Z`}
        fill={color} stroke="#00000018" strokeWidth="0.05"
      />
      {seed % 2 === 0 && <line x1={x} y1={top + 0.3} x2={x} y2={top + height} stroke="#00000014" strokeWidth="0.06" />}
      {seed % 2 === 0 && [0.9, 1.6, 2.3].filter((dy) => dy < height).map((dy) => <circle key={dy} cx={x + 0.12} cy={top + dy} r="0.07" fill="#fffaf0" />)}
    </g>
  );
}

function OpenContents({ g, ctx }: { g: CellGeometry; ctx: CellArtContext }) {
  const { u, v, w, h } = g;
  const { kind, count, seed } = ctx;
  if (count <= 0) return null;
  if (kind === 'bookshelf' || kind === 'desk') return <Books {...{ u, v, w, h, count, seed }} />;
  if (kind === 'wallShelf' || kind === 'pegboard') {
    return seed % 2 ? <Books {...{ u, v, w: Math.min(w, 3), h, count, seed }} /> : <BasketFront u={u} v={v} w={Math.min(w, 3.6)} h={h} full />;
  }
  if (kind === 'wardrobe') {
    return (g.row + g.column) % 3 === 2 && h > 2.4 ? <BasketFront u={u} v={v} w={w} h={h} full /> : <FoldedStacks {...{ u, v, w, h, count, seed }} />;
  }
  return (g.row + seed) % 2 ? <BasketFront u={u} v={v} w={w} h={h} full /> : <FoldedStacks {...{ u, v, w, h, count, seed }} />;
}

function Knob({ x, y, finish }: { x: number; y: number; finish: Finish }) {
  return (
    <g>
      <circle cx={x} cy={y + 0.05} r="0.3" fill="#00000022" />
      <circle cx={x} cy={y} r="0.28" fill={finish.knob} />
      <circle cx={x - 0.08} cy={y - 0.08} r="0.09" fill="#fff" opacity="0.5" />
    </g>
  );
}

function CellArt({ g, ctx, kindOverride }: { g: CellGeometry; ctx: CellArtContext; kindOverride?: CellKind }) {
  const { u, v, w, h } = g;
  const { finish } = ctx;
  const kind = kindOverride ?? g.cell.kind;
  switch (kind) {
    case 'drawer':
      return (
        <g>
          <rect x={u} y={v} width={w} height={h} fill={finish.gap} />
          <rect x={u + 0.08} y={v + 0.08} width={w - 0.16} height={h - 0.16} rx="0.3" fill={finish.front} />
          <rect x={u + 0.08} y={v + 0.08} width={w - 0.16} height={h - 0.16} rx="0.3" fill="url(#cz-sheen)" />
          {w > 5.5 ? (
            <>
              <Knob x={u + w * 0.28} y={v + h / 2} finish={finish} />
              <Knob x={u + w * 0.72} y={v + h / 2} finish={finish} />
            </>
          ) : (
            <Knob x={u + w / 2} y={v + h / 2} finish={finish} />
          )}
        </g>
      );
    case 'door': {
      const knobLeft = g.column % 2 === 1;
      return (
        <g>
          <rect x={u} y={v} width={w} height={h} fill={finish.gap} />
          <rect x={u + 0.08} y={v + 0.08} width={w - 0.16} height={h - 0.16} rx="0.3" fill={finish.front} />
          <rect x={u + 0.55} y={v + 0.55} width={Math.max(w - 1.1, 0.2)} height={Math.max(h - 1.1, 0.2)} rx="0.3" fill="none" stroke={finish.edge} strokeOpacity="0.35" strokeWidth="0.08" />
          <rect x={u + 0.08} y={v + 0.08} width={w - 0.16} height={h - 0.16} rx="0.3" fill="url(#cz-sheen)" />
          <Knob x={knobLeft ? u + 0.45 : u + w - 0.45} y={v + h / 2} finish={finish} />
        </g>
      );
    }
    case 'rod': {
      const n = Math.min(ctx.count, Math.max(1, Math.floor((w - 0.6) / 1.15)));
      const garmentH = Math.min(h - 1.6, 4.6);
      return (
        <g>
          <rect x={u} y={v} width={w} height={h} fill={finish.inner} />
          <rect x={u} y={v} width={w} height={h} fill="url(#cz-inner)" />
          <line x1={u + 0.15} y1={v + 0.9} x2={u + w - 0.15} y2={v + 0.9} stroke="#c99a5e" strokeWidth="0.2" strokeLinecap="round" />
          {Array.from({ length: n }, (_, i) => (
            <Garment key={i} x={u + 1.1 + i * 1.15} top={v + 1.2} height={garmentH * (i % 2 ? 0.85 : 1)} color={CLOTH_COLORS[(ctx.seed + i) % CLOTH_COLORS.length]} seed={ctx.seed + i} />
          ))}
        </g>
      );
    }
    case 'hooks': {
      const hooks = Math.max(2, Math.floor(w / 1.2));
      return (
        <g>
          {Array.from({ length: hooks }, (_, i) => {
            const x = u + 0.5 + i * ((w - 1) / Math.max(hooks - 1, 1));
            return <path key={i} d={`M${x} ${v + 0.4} v0.5 q0 0.35 0.3 0.35 q0.25 0 0.25 -0.3`} stroke="#d9cbb8" strokeWidth="0.14" fill="none" strokeLinecap="round" />;
          })}
          {ctx.count > 0 && (
            <g>
              <path d={`M${u + 0.3} ${v + 1.6} q0.5 -1.1 1 0`} stroke="#c99a5e" strokeWidth="0.1" fill="none" />
              <rect x={u + 0.05} y={v + 1.55} width="1.6" height={Math.min(h - 1.8, 2.2)} rx="0.2" fill="url(#cz-gingham)" stroke="#e2bd6a" strokeWidth="0.05" />
            </g>
          )}
          {ctx.count > 1 && w > 2.6 && (
            <g>
              <rect x={u + w - 2} y={v + 1.3} width="1.7" height="1.2" rx="0.15" fill="none" stroke="#f3efe8" strokeWidth="0.1" />
              <path d={`M${u + w - 2} ${v + 1.7} h1.7 M${u + w - 2} ${v + 2.1} h1.7`} stroke="#f3efe8" strokeWidth="0.06" />
            </g>
          )}
        </g>
      );
    }
    case 'open':
    default:
      if (ctx.kind === 'pegboard' || ctx.kind === 'wallShelf' || ctx.kind === 'basket') return <OpenContents g={g} ctx={ctx} />;
      return (
        <g>
          <rect x={u} y={v} width={w} height={h} fill={finish.inner} />
          <rect x={u} y={v} width={w} height={h} fill="url(#cz-inner)" />
          <rect x={u} y={v} width="0.25" height={h} fill="#000" opacity="0.05" />
          <OpenContents g={g} ctx={ctx} />
        </g>
      );
  }
}

export interface PieceProps {
  layout: StorageLayout;
  /** Defaults to the isometric corner-room frame. */
  frame?: FurnitureFrame;
  storageId: string;
  counts: Record<string, number>;
  selected: boolean;
  selectedCellId: string | null;
  onSelectCell: (cellId: string) => void;
  onSelectFurniture: () => void;
}

function Face({ pts, fill, opacity }: { pts: ReturnType<FurnitureFrame['box']>['top']; fill: string; opacity?: number }) {
  return <polygon points={points(pts)} fill={fill} opacity={opacity} {...OUTLINE} />;
}

function Shadow({ frame, layout, grow = 0.6 }: { frame: FurnitureFrame; layout: StorageLayout; grow?: number }) {
  if ((layout.elevation ?? 0) > 0) return null;
  const { width: W, depth: D } = layout;
  const pts = [frame.P(-grow * 0.3, -0.2, 0), frame.P(W + grow, -0.2, 0), frame.P(W + grow, D + grow * 1.2, 0), frame.P(-grow * 0.3, D + grow * 1.2, 0)];
  return <polygon points={points(pts)} fill="#6e4523" opacity="0.16" filter="url(#cz-soft)" pointerEvents="none" />;
}

function CellHits({ cells, selectedCellId, onSelectCell }: { cells: CellGeometry[]; selectedCellId: string | null; onSelectCell: (id: string) => void }) {
  return (
    <>
      {cells.map((g) => {
        const selected = g.cell.id === selectedCellId;
        return (
          <g key={g.cell.id} transform={toSvg(g.plane)}>
            <rect
              data-compartment={g.cell.storageId ?? g.cell.id}
              className={`iso-cell${selected ? ' is-selected' : ''}`}
              fill="transparent"
              x={g.u} y={g.v} width={g.w} height={g.h} rx="0.3"
              onClick={(e) => {
                e.stopPropagation();
                onSelectCell(g.cell.id);
              }}
            />
          </g>
        );
      })}
    </>
  );
}

function cellCtx(layout: StorageLayout, finish: Finish, counts: Record<string, number>, cell: FurnitureCell): CellArtContext {
  const seed = hash(cell.id);
  // Unlinked cells are pure decoration; linked ones show their real fill level.
  const count = cell.storageId ? counts[cell.storageId] ?? 0 : seed % 3;
  return { finish, kind: layout.kind, count, seed };
}

function PulledDrawer({ frame, layout, g, finish, count }: { frame: FurnitureFrame; layout: StorageLayout; g: CellGeometry; finish: Finish; count: number }) {
  const pull = 2.4;
  const D = layout.depth;
  const u0 = g.u + 0.1;
  const u1 = g.u + g.w - 0.1;
  const z1 = layout.height - g.v - 0.15;
  const z0 = layout.height - g.v - g.h + 0.1;
  const box = frame.box(u0, u1, D - 0.2, D + pull, z0, z1);
  const tray = frame.top(z1 - 0.05);
  const stacks = Math.min(Math.max(count, 1), Math.floor((u1 - u0) / 1.8));
  return (
    <g pointerEvents="none">
      <Face pts={box.side} fill={finish.side} />
      <Face pts={box.top} fill={finish.inner} />
      <g transform={toSvg(tray)}>
        {count > 0 && Array.from({ length: stacks }, (_, i) => (
          <rect key={i} x={u0 + 0.3 + i * 1.8} y={D + 0.1} width="1.5" height={pull - 0.5} rx="0.3" fill={CLOTH_COLORS[(hash(g.cell.id) + i) % CLOTH_COLORS.length]} stroke="#00000014" strokeWidth="0.05" />
        ))}
      </g>
      <Face pts={box.front} fill={finish.front} />
      <g transform={toSvg(frame.front(D + pull, z1))}>
        <rect x={u0 + 0.05} y="0.05" width={u1 - u0 - 0.1} height={z1 - z0 - 0.1} rx="0.3" fill="url(#cz-sheen)" />
        <Knob x={(u0 + u1) / 2} y={(z1 - z0) / 2} finish={finish} />
      </g>
    </g>
  );
}

function TopDecor({ layout, frame, storageId }: { layout: StorageLayout; frame: FurnitureFrame; storageId: string }) {
  const { width: W, depth: D, height: H, kind } = layout;
  const seed = hash(storageId);
  const at = (u: number) => frame.P(u, D * 0.5, H);
  const k = DECOR_SCALE;
  const items: React.ReactNode[] = [];
  const push = (node: React.ReactNode) => items.push(node);
  switch (kind) {
    case 'wardrobe': {
      const [ax, ay] = at(W * 0.18);
      const [bx, by] = at(W * 0.5);
      const [cx, cy] = at(W * 0.82);
      push(<WickerBasket key="a" x={ax} y={ay} s={k} w={Math.min(48, W * 4)} h={13} />);
      push(<GiftBox key="b" x={bx} y={by} s={k} w={26} h={11} />);
      push(<TrailingPlant key="c" x={cx} y={cy} s={k * 1.1} />);
      break;
    }
    case 'bookshelf': {
      const [ax, ay] = at(W * 0.5);
      push(seed % 2 ? <WickerBasket key="a" x={ax} y={ay} s={k} w={W * 6} h={10} /> : <BookStack key="a" x={ax} y={ay} s={k} />);
      break;
    }
    case 'dresser':
    case 'cabinet': {
      const [ax, ay] = at(W * 0.3);
      const [bx, by] = at(W * 0.75);
      push(<WickerBasket key="a" x={ax} y={ay} s={k} w={26} h={10} />);
      push(seed % 2 ? <Plant key="b" x={bx} y={by} s={k} /> : <GiftBox key="b" x={bx} y={by} s={k} w={18} h={9} />);
      break;
    }
    case 'nightstand': {
      const [ax, ay] = at(W * 0.35);
      const [bx, by] = at(W * 0.78);
      push(<Lamp key="a" x={ax} y={ay} s={k} />);
      push(<Flowers key="b" x={bx} y={by} s={k} />);
      break;
    }
    case 'tvStand': {
      const [ax, ay] = at(W * 0.15);
      const [bx, by] = at(W * 0.85);
      push(<Plant key="a" x={ax} y={ay} s={k} />);
      push(<BookStack key="b" x={bx} y={by} s={k} />);
      break;
    }
    case 'desk': {
      const [ax, ay] = at(W * 0.15);
      const [bx, by] = at(W * 0.55);
      const [cx, cy] = at(W * 0.85);
      push(<Lamp key="a" x={ax} y={ay} s={k} />);
      push(<BookStack key="b" x={bx} y={by} s={k} />);
      push(<Plant key="c" x={cx} y={cy} s={k * 0.9} />);
      break;
    }
    default:
      break;
  }
  return <g pointerEvents="none">{items}</g>;
}

function Carcass(props: PieceProps & { frame: FurnitureFrame; finish: Finish; cells: CellGeometry[] }) {
  const { layout, frame, finish, cells, counts, selectedCellId } = props;
  const { width: W, depth: D, height: H, kind } = layout;
  const box = frame.box(0, W, 0, D, 0, H);
  const plinth = PLINTH[kind] ?? 0.6;
  const front = frame.front(D, H);
  const selectedDrawer = cells.find((g) => g.cell.id === selectedCellId && g.cell.kind === 'drawer');
  return (
    <g>
      <Shadow frame={frame} layout={layout} />
      <Face pts={box.side} fill={finish.side} />
      <Face pts={box.top} fill={finish.top} />
      <Face pts={box.front} fill={finish.front} />
      <g transform={toSvg(front)}>
        <rect x="0" y="0" width={W} height={H} rx="0.25" fill="url(#cz-sheen)" opacity="0.6" />
        <rect x="0.15" y={H - plinth + 0.05} width={W - 0.3} height={plinth - 0.1} rx="0.15" fill={finish.side} opacity="0.55" />
        {cells.map((g) => (
          <CellArt key={g.cell.id} g={g} ctx={cellCtx(layout, finish, counts, g.cell)} kindOverride={g === selectedDrawer ? 'open' : undefined} />
        ))}
      </g>
      {selectedDrawer && (
        <PulledDrawer frame={frame} layout={layout} g={selectedDrawer} finish={finish} count={selectedDrawer.cell.storageId ? counts[selectedDrawer.cell.storageId] ?? 0 : 0} />
      )}
      <TopDecor layout={layout} frame={frame} storageId={props.storageId} />
    </g>
  );
}

function Bed(props: PieceProps & { frame: FurnitureFrame; finish: Finish; cells: CellGeometry[] }) {
  const { layout, frame, finish, cells, counts } = props;
  const { width: W, depth: D } = layout;
  const head = frame.box(0, W, 0, 0.7, 0, 8);
  const headPlane = frame.front(0.7, 8);
  const base = frame.box(0, W, 0.7, D - 0.6, 0.4, 2.8);
  const mattress = frame.box(0.3, W - 0.3, 0.8, D - 0.7, 2.8, 4.4);
  const top = frame.top(4.4);
  const sideU = frame.visibleEnd === 'right' ? W - 0.3 : 0.3;
  const sidePlane = frame.side(sideU, 4.4);
  const foot = frame.box(0, W, D - 0.6, D, 0, 5.4);
  const footPlane = frame.front(D, 5.4);
  const blanketStart = D * 0.52;
  const posts = (d: number, z: number) => [0.45, W - 0.45].map((u) => frame.P(u, d, z));
  return (
    <g>
      <Shadow frame={frame} layout={layout} grow={1} />
      <Face pts={head.side} fill={finish.side} />
      <Face pts={head.front} fill={finish.front} />
      <g transform={toSvg(headPlane)}>
        <path d={`M0 8 V2.2 Q${W / 2} -0.9 ${W} 2.2 V8 Z`} fill={finish.front} stroke={finish.edge} strokeOpacity="0.3" strokeWidth="0.06" />
        <path d={`M0 8 V2.2 Q${W / 2} -0.9 ${W} 2.2 V8 Z`} fill="url(#cz-sheen)" />
        {Array.from({ length: Math.floor(W / 1.6) }, (_, i) => (
          <line key={i} x1={0.9 + i * 1.6} y1="2.6" x2={0.9 + i * 1.6} y2="5.2" stroke={finish.edge} strokeOpacity="0.22" strokeWidth="0.08" />
        ))}
      </g>
      {posts(0.35, 8.6).map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="7" fill={finish.knob} stroke="#8a5a32" strokeOpacity="0.25" />
      ))}
      <Face pts={base.side} fill={finish.side} />
      <Face pts={base.front} fill={finish.front} />
      <g transform={toSvg(cells[0]?.plane ?? sidePlane)}>
        {cells.map((g) => (
          <CellArt key={g.cell.id} g={g} ctx={cellCtx(layout, finish, counts, g.cell)} />
        ))}
      </g>
      <Face pts={mattress.side} fill="#fbf3e3" />
      <Face pts={mattress.front} fill="#fbf3e3" />
      <g transform={toSvg(top)}>
        <rect x="0.3" y="0.8" width={W - 0.6} height={D - 1.5} rx="0.7" fill="url(#cz-floral)" stroke="#e9dcc6" strokeWidth="0.06" />
        <rect x="0.2" y={blanketStart} width={W - 0.4} height={D * 0.3} rx="0.4" fill="url(#cz-knit)" />
        <rect x="0.2" y={blanketStart} width={W - 0.4} height="0.35" fill="#e3a93c" opacity="0.5" />
        {[
          { x: 0.7, fill: '#fffaf0', stroke: '#eadcc4' },
          { x: W / 2 + 0.1, fill: 'url(#cz-gingham)', stroke: '#e5c37a' },
        ].map((pillow, i) => (
          <g key={i}>
            <rect x={pillow.x + 0.2} y="1.5" width={W / 2 - 0.8} height="3.4" rx="1.4" fill="#6e4523" opacity="0.12" />
            <rect x={pillow.x} y="1.1" width={W / 2 - 0.8} height="3.4" rx="1.4" fill={pillow.fill} stroke={pillow.stroke} strokeWidth="0.08" />
            <rect x={pillow.x + 0.4} y="1.4" width={W / 2 - 1.6} height="1.2" rx="0.6" fill="#fff" opacity="0.35" />
          </g>
        ))}
      </g>
      <g transform={toSvg(sidePlane)}>
        <rect x={blanketStart} y="-0.05" width={D * 0.3} height="2.4" rx="0.3" fill="url(#cz-knit)" />
        {Array.from({ length: Math.floor((D * 0.3) / 0.8) }, (_, i) => (
          <line key={i} x1={blanketStart + 0.4 + i * 0.8} y1="2.35" x2={blanketStart + 0.4 + i * 0.8} y2="3" stroke="#eab84a" strokeWidth="0.14" strokeLinecap="round" />
        ))}
      </g>
      <Face pts={foot.side} fill={finish.side} />
      <Face pts={foot.top} fill={finish.top} />
      <Face pts={foot.front} fill={finish.front} />
      <g transform={toSvg(footPlane)}>
        <rect x="0.8" y="1" width={W - 1.6} height="3" rx="0.5" fill="none" stroke={finish.edge} strokeOpacity="0.3" strokeWidth="0.08" />
      </g>
      {posts(D - 0.3, 5.9).map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="6" fill={finish.knob} stroke="#8a5a32" strokeOpacity="0.25" />
      ))}
    </g>
  );
}

function Desk(props: PieceProps & { frame: FurnitureFrame; finish: Finish; cells: CellGeometry[] }) {
  const { layout, frame, finish, cells, counts } = props;
  const { width: W, depth: D, height: H } = layout;
  const pw = deskPedestalWidth(layout);
  const legs = [
    frame.box(0.3, 0.9, 0.4, 1.0, 0, H - 0.6),
    frame.box(0.3, 0.9, D - 1.0, D - 0.4, 0, H - 0.6),
  ];
  const ped = frame.box(W - pw, W - 0.2, 0.3, D - 0.3, 0, H - 0.6);
  const slab = frame.box(0, W, 0, D, H - 0.6, H);
  return (
    <g>
      <Shadow frame={frame} layout={layout} />
      {legs.map((leg, i) => (
        <g key={i}>
          <Face pts={leg.side} fill={finish.side} />
          <Face pts={leg.front} fill={finish.front} />
        </g>
      ))}
      <Face pts={ped.side} fill={finish.side} />
      <Face pts={ped.front} fill={finish.front} />
      <g transform={toSvg(cells[0]?.plane ?? frame.front(D - 0.3, H - 0.6))}>
        {cells.map((g) => (
          <CellArt key={g.cell.id} g={g} ctx={cellCtx(layout, finish, counts, g.cell)} />
        ))}
      </g>
      <Face pts={slab.side} fill={finish.side} />
      <Face pts={slab.front} fill={finish.front} />
      <Face pts={slab.top} fill={finish.top} />
      <TopDecor layout={layout} frame={frame} storageId={props.storageId} />
    </g>
  );
}

function Pegboard(props: PieceProps & { frame: FurnitureFrame; finish: Finish; cells: CellGeometry[] }) {
  const { layout, frame, finish, cells, counts } = props;
  const { width: W, depth: D, height: H } = layout;
  const board = frame.box(0, W, 0, D, 0, H);
  return (
    <g>
      <polygon points={points(board.front)} fill="#6e4523" opacity="0.12" filter="url(#cz-soft)" transform="translate(6 6)" />
      <Face pts={board.side} fill={finish.side} />
      <Face pts={board.top} fill={finish.top} />
      <g transform={toSvg(frame.front(D, H))}>
        <rect x="0" y="0" width={W} height={H} rx="0.9" fill={finish.front} stroke="#8a5a32" strokeOpacity="0.25" strokeWidth="0.05" />
        <rect x="0.3" y="0.3" width={W - 0.6} height={H - 0.6} rx="0.7" fill="url(#cz-peg)" />
        {cells.map((g) => {
          const ctx = cellCtx(layout, finish, counts, g.cell);
          if (g.cell.kind !== 'open') return <CellArt key={g.cell.id} g={g} ctx={ctx} />;
          const shelfY = g.v + g.h - 0.3;
          return (
            <g key={g.cell.id}>
              <CellArt g={{ ...g, h: g.h - 0.35 }} ctx={ctx} />
              <rect x={g.u} y={shelfY} width={g.w} height="0.4" rx="0.15" fill={finish.top} stroke={finish.edge} strokeOpacity="0.4" strokeWidth="0.05" />
              <path d={`M${g.u + 0.4} ${shelfY + 0.4} l0.4 0.6 M${g.u + g.w - 0.4} ${shelfY + 0.4} l-0.4 0.6`} stroke={finish.edge} strokeWidth="0.12" />
            </g>
          );
        })}
      </g>
    </g>
  );
}

function WallShelf(props: PieceProps & { frame: FurnitureFrame; finish: Finish; cells: CellGeometry[] }) {
  const { layout, frame, finish, cells, counts } = props;
  const { depth: D, height: H } = layout;
  const contentPlane = frame.front(D * 0.55, H);
  return (
    <g>
      {cells.map((g) => {
        const zb = H - (g.v + g.h);
        const plank = frame.box(g.u, g.u + g.w, 0, D, zb - 0.35, zb);
        const ctx = cellCtx(layout, finish, counts, g.cell);
        return (
          <g key={g.cell.id}>
            <g transform={toSvg(contentPlane)}>
              <CellArt g={{ ...g, plane: contentPlane, v: g.v + 0.35, h: g.h - 0.35 }} ctx={ctx} />
            </g>
            <polygon points={points(plank.front.map(([x, y]) => [x + 4, y + 8] as const))} fill="#6e4523" opacity="0.1" filter="url(#cz-soft)" />
            <Face pts={plank.side} fill={finish.side} />
            <Face pts={plank.top} fill={finish.top} />
            <Face pts={plank.front} fill={finish.front} />
          </g>
        );
      })}
    </g>
  );
}

function Basket(props: PieceProps & { frame: FurnitureFrame; finish: Finish; cells: CellGeometry[] }) {
  const { layout, frame, counts } = props;
  const { width: W, depth: D, height: H } = layout;
  const box = frame.box(0, W, 0, D, 0, H);
  const full = layout.columns.some((c) => c.cells.some((cell) => cell.storageId && (counts[cell.storageId] ?? 0) > 0));
  return (
    <g>
      <Shadow frame={frame} layout={layout} />
      <Face pts={box.side} fill="#c4955a" />
      <Face pts={box.top} fill="#8f6a3e" />
      {full && (
        <g transform={toSvg(frame.top(H))}>
          <rect x="0.4" y="0.4" width={W - 0.8} height={D - 0.8} rx="0.4" fill="url(#cz-gingham)" />
        </g>
      )}
      <g transform={toSvg(frame.front(D, H))}>
        <rect x="0" y="0" width={W} height={H} rx="0.2" fill="url(#cz-wicker)" stroke="#a87a43" strokeWidth="0.05" />
        <rect x="-0.05" y="-0.1" width={W + 0.1} height="0.35" rx="0.15" fill="#c99a5e" />
      </g>
    </g>
  );
}

export function FurniturePiece(props: PieceProps) {
  const { layout, selected, onSelectFurniture, selectedCellId, onSelectCell } = props;
  const frame = props.frame ?? furnitureFrame(layout);
  const finish = FINISHES[layout.finish ?? 'pine'] ?? FINISHES.pine;
  const cells = cellGeometry(layout, frame);
  const inner = { ...props, frame, finish, cells };
  let body: React.ReactNode;
  switch (layout.kind) {
    case 'bed':
      body = <Bed {...inner} />;
      break;
    case 'desk':
      body = <Desk {...inner} />;
      break;
    case 'pegboard':
      body = <Pegboard {...inner} />;
      break;
    case 'wallShelf':
      body = <WallShelf {...inner} />;
      break;
    case 'basket':
      body = <Basket {...inner} />;
      break;
    default:
      body = <Carcass {...inner} />;
  }
  return (
    <g
      className={`iso-piece${selected ? ' is-selected' : ''}`}
      data-furniture={props.storageId}
      onClick={(e) => {
        e.stopPropagation();
        onSelectFurniture();
      }}
    >
      {body}
      <CellHits cells={cells} selectedCellId={selectedCellId} onSelectCell={onSelectCell} />
    </g>
  );
}

export function cellBadgeAnchor(g: CellGeometry) {
  return apply(g.plane, g.u + g.w / 2, g.v + Math.min(g.h / 2, 1.4));
}
