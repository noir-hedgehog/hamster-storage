import type { Storage } from '../../types';
import type { FurnitureKind, StorageLayout, Wall } from './layoutTypes';
import { bindChildren, inferKind, isValidLayout, isWallMounted, templateLayout } from './furnitureCatalog';

export interface PlacedFurniture {
  storage: Storage;
  layout: StorageLayout;
  /** True when the layout was generated rather than saved by the user. */
  auto: boolean;
}

export interface RoomWindow {
  offset: number;
  width: number;
  elevation: number;
  height: number;
}

export interface RoomScene {
  width: number;
  depth: number;
  height: number;
  pieces: PlacedFurniture[];
  window: RoomWindow | null;
}

const MIN_WIDTH = 30;
const MIN_DEPTH = 24;
const WALL_HEIGHT = 23;
const MAX_WIDTH = 46;
const MAX_DEPTH = 34;
const GAP = 1;
const PLACEMENT_ORDER: FurnitureKind[] = [
  'bookshelf', 'wardrobe', 'cabinet', 'desk', 'dresser', 'tvStand', 'nightstand', 'bed', 'basket', 'pegboard', 'wallShelf',
];
/** Left-wall pieces start past the back-wall furniture so the corner stays clear. */
const LEFT_WALL_START = 7;

interface Span {
  start: number;
  end: number;
  top: number;
  bottom: number;
}

function spanOf(layout: StorageLayout): Span {
  const bottom = layout.elevation ?? 0;
  return { start: layout.offset, end: layout.offset + layout.width, bottom, top: bottom + layout.height };
}

function overlaps(a: Span, b: Span) {
  return a.start < b.end + GAP && b.start < a.end + GAP && a.bottom < b.top && b.bottom < a.top;
}

function findOffset(spans: Span[], layout: StorageLayout, from: number, limit: number): number | null {
  const bottom = layout.elevation ?? 0;
  for (let offset = from; offset + layout.width <= limit; offset += 0.5) {
    const candidate = { start: offset, end: offset + layout.width, bottom, top: bottom + layout.height };
    if (!spans.some((s) => overlaps(s, candidate))) return offset;
  }
  return null;
}

export function buildRoomScene(
  furniture: Storage[],
  childrenOf: (storageId: string) => Storage[],
  overrides: Record<string, StorageLayout> = {},
): RoomScene {
  const saved: PlacedFurniture[] = [];
  const pending: PlacedFurniture[] = [];

  for (const storage of furniture) {
    const override = overrides[storage.id];
    const persisted = isValidLayout(storage.layout) ? storage.layout : undefined;
    const layout = override ?? persisted;
    if (layout) {
      saved.push({ storage, layout, auto: false });
    } else {
      const children = childrenOf(storage.id);
      const generated = bindChildren(templateLayout(inferKind(storage.name), children.length), children);
      pending.push({ storage, layout: generated, auto: true });
    }
  }

  const spans: Record<Wall, Span[]> = { back: [], left: [] };
  for (const piece of saved) spans[piece.layout.wall].push(spanOf(piece.layout));

  const limits: Record<Wall, number> = { back: MAX_WIDTH, left: MAX_DEPTH };
  const starts: Record<Wall, number> = { back: 0, left: LEFT_WALL_START };

  // Floor pieces in a natural reading order, wall-mounted ones last so they can sit above low furniture.
  const rank = (p: PlacedFurniture) => (isWallMounted(p.layout) ? 100 : 0) + PLACEMENT_ORDER.indexOf(p.layout.kind);
  pending.sort((a, b) => rank(a) - rank(b));

  for (const piece of pending) {
    const preferred = piece.layout.wall;
    const order: Wall[] = isWallMounted(piece.layout) ? ['back', 'left'] : [preferred, preferred === 'back' ? 'left' : 'back'];
    let placed = false;
    for (const wall of order) {
      const candidate = { ...piece.layout, wall };
      const offset = findOffset(spans[wall], candidate, starts[wall], limits[wall]);
      if (offset !== null) {
        piece.layout = { ...candidate, offset };
        placed = true;
        break;
      }
    }
    if (!placed) {
      const wall = preferred;
      const end = Math.max(starts[wall], ...spans[wall].map((s) => s.end + GAP));
      piece.layout = { ...piece.layout, wall, offset: end };
    }
    spans[piece.layout.wall].push(spanOf(piece.layout));
  }

  const pieces = [...saved, ...pending];
  let width = MIN_WIDTH;
  let depth = MIN_DEPTH;
  for (const { layout } of pieces) {
    if (layout.wall === 'back') {
      width = Math.max(width, layout.offset + layout.width + 2);
      depth = Math.max(depth, layout.depth + 12);
    } else {
      depth = Math.max(depth, layout.offset + layout.width + 2);
      width = Math.max(width, layout.depth + 12);
    }
  }

  return { width, depth, height: WALL_HEIGHT, pieces, window: placeWindow(spans.left, depth) };
}

function placeWindow(leftSpans: Span[], depth: number): RoomWindow | null {
  const win = { width: 9, elevation: 9, height: 10 };
  for (let offset = LEFT_WALL_START + 1; offset + win.width <= depth - 2; offset += 0.5) {
    const candidate = { start: offset, end: offset + win.width, bottom: win.elevation, top: win.elevation + win.height };
    if (!leftSpans.some((s) => overlaps(s, candidate))) return { offset, ...win };
  }
  return null;
}
