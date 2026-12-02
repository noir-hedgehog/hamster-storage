import type { Storage } from '../../types';
import type {
  CellKind,
  FurnitureCell,
  FurnitureColumn,
  FurnitureFinish,
  FurnitureKind,
  StorageLayout,
  Wall,
} from './layoutTypes';

export interface FurnitureTemplate {
  kind: FurnitureKind;
  label: string;
  width: number;
  depth: number;
  height: number;
  elevation?: number;
  wall: Wall;
  wallMounted?: boolean;
  /** Cell kind used when more compartments are needed than the template has. */
  growKind: CellKind;
  columns: { size: number; cells: { kind: CellKind; size: number }[] }[];
}

const cells = (kind: CellKind, count: number, size = 1) =>
  Array.from({ length: count }, () => ({ kind, size }));

export const FURNITURE_TEMPLATES: Record<FurnitureKind, FurnitureTemplate> = {
  wardrobe: {
    kind: 'wardrobe', label: '衣柜', width: 13, depth: 6, height: 20, wall: 'back', growKind: 'open',
    columns: [
      { size: 1, cells: cells('open', 4) },
      { size: 1.5, cells: [{ kind: 'rod', size: 2.6 }, { kind: 'open', size: 1 }, { kind: 'open', size: 1 }] },
      { size: 1.2, cells: [{ kind: 'rod', size: 2.6 }, { kind: 'drawer', size: 1 }] },
    ],
  },
  bookshelf: {
    kind: 'bookshelf', label: '书架', width: 6.5, depth: 3.5, height: 19, wall: 'back', growKind: 'open',
    columns: [{ size: 1, cells: cells('open', 5) }],
  },
  dresser: {
    kind: 'dresser', label: '斗柜', width: 9, depth: 4.5, height: 9.5, wall: 'back', growKind: 'drawer',
    columns: [{ size: 1, cells: cells('drawer', 4) }],
  },
  nightstand: {
    kind: 'nightstand', label: '床头柜', width: 4.5, depth: 4, height: 5.5, wall: 'left', growKind: 'drawer',
    columns: [{ size: 1, cells: [{ kind: 'open', size: 1 }, { kind: 'drawer', size: 1 }] }],
  },
  cabinet: {
    kind: 'cabinet', label: '储物柜', width: 8, depth: 4.5, height: 9, wall: 'back', growKind: 'door',
    columns: [
      { size: 1, cells: [{ kind: 'open', size: 1 }, { kind: 'door', size: 2 }] },
      { size: 1, cells: [{ kind: 'open', size: 1 }, { kind: 'door', size: 2 }] },
    ],
  },
  tvStand: {
    kind: 'tvStand', label: '电视柜', width: 14, depth: 4.5, height: 5, wall: 'back', growKind: 'drawer',
    columns: [
      { size: 1, cells: cells('drawer', 2) },
      { size: 1.4, cells: cells('open', 1) },
      { size: 1, cells: cells('drawer', 2) },
    ],
  },
  bed: {
    kind: 'bed', label: '床', width: 12, depth: 20, height: 4.5, wall: 'left', growKind: 'drawer',
    columns: [
      { size: 1, cells: cells('drawer', 1) },
      { size: 1, cells: cells('drawer', 1) },
    ],
  },
  desk: {
    kind: 'desk', label: '书桌', width: 12, depth: 6, height: 7.5, wall: 'back', growKind: 'drawer',
    columns: [{ size: 1, cells: cells('drawer', 3) }],
  },
  pegboard: {
    kind: 'pegboard', label: '洞洞板', width: 9, depth: 0.5, height: 7, elevation: 10.5, wall: 'back', wallMounted: true,
    growKind: 'hooks',
    columns: [
      { size: 1, cells: [{ kind: 'open', size: 1 }, { kind: 'hooks', size: 1 }] },
      { size: 1, cells: [{ kind: 'hooks', size: 1 }, { kind: 'open', size: 1 }] },
    ],
  },
  wallShelf: {
    kind: 'wallShelf', label: '墙面搁板', width: 8, depth: 2.5, height: 6, elevation: 12, wall: 'back', wallMounted: true,
    growKind: 'open',
    columns: [{ size: 1, cells: cells('open', 2) }],
  },
  basket: {
    kind: 'basket', label: '收纳篮', width: 4, depth: 3.5, height: 3, wall: 'back', growKind: 'open',
    columns: [{ size: 1, cells: cells('open', 1) }],
  },
};

export const FURNITURE_KINDS = Object.keys(FURNITURE_TEMPLATES) as FurnitureKind[];

export const CELL_KIND_LABELS: Record<CellKind, string> = {
  open: '开放格',
  drawer: '抽屉',
  door: '柜门',
  rod: '挂衣杆',
  hooks: '挂钩',
};

export const FINISH_LABELS: Record<FurnitureFinish, string> = {
  pine: '原木',
  cream: '奶油白',
  blush: '樱粉',
  sage: '抹茶绿',
};

const KIND_KEYWORDS: [RegExp, FurnitureKind][] = [
  [/床头柜/, 'nightstand'],
  [/衣柜|衣橱|wardrobe/i, 'wardrobe'],
  [/书架|书柜|置物架|shelf/i, 'bookshelf'],
  [/电视柜/, 'tvStand'],
  [/洞洞板|pegboard/i, 'pegboard'],
  [/搁板|壁架|墙架/, 'wallShelf'],
  [/书桌|桌|desk/i, 'desk'],
  [/床|bed/i, 'bed'],
  [/斗柜|抽屉|五斗|dresser|drawer/i, 'dresser'],
  [/篮|筐|收纳盒|箱|basket|box/i, 'basket'],
];

export function inferKind(name: string): FurnitureKind {
  for (const [pattern, kind] of KIND_KEYWORDS) {
    if (pattern.test(name)) return kind;
  }
  return 'cabinet';
}

let idCounter = 0;
export function newId(prefix: string) {
  idCounter += 1;
  return `${prefix}_${Date.now().toString(36)}${idCounter.toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

export function countCells(layout: Pick<StorageLayout, 'columns'>) {
  return layout.columns.reduce((n, col) => n + col.cells.length, 0);
}

export function columnsFromTemplate(template: FurnitureTemplate): FurnitureColumn[] {
  return template.columns.map((col) => ({
    id: newId('col'),
    size: col.size,
    cells: col.cells.map((c) => ({ id: newId('cell'), kind: c.kind, size: c.size })),
  }));
}

/** Evenly divided grid, used by the editor's quick generator. */
export function gridColumns(columns: number, rows: number, kind: CellKind): FurnitureColumn[] {
  return Array.from({ length: Math.max(1, columns) }, () => ({
    id: newId('col'),
    size: 1,
    cells: Array.from({ length: Math.max(1, rows) }, (): FurnitureCell => ({ id: newId('cell'), kind, size: 1 })),
  }));
}

export function templateLayout(kind: FurnitureKind, compartments = 0): StorageLayout {
  const t = FURNITURE_TEMPLATES[kind];
  const columns = columnsFromTemplate(t);
  let total = countCells({ columns });
  let i = 0;
  while (total < compartments) {
    // Grow the shortest column so the grid stays balanced.
    const target = columns.reduce((best, col) => (col.cells.length < best.cells.length ? col : best), columns[i % columns.length]);
    target.cells.push({ id: newId('cell'), kind: t.growKind, size: 1 });
    total += 1;
    i += 1;
  }
  return {
    version: 1,
    kind,
    finish: 'pine',
    wall: t.wall,
    offset: 0,
    width: t.width,
    depth: t.depth,
    height: t.height,
    elevation: t.elevation,
    columns,
  };
}

const CELL_KEYWORDS: [RegExp, CellKind][] = [
  [/挂|衣杆|hanging/i, 'rod'],
  [/抽屉|drawer/i, 'drawer'],
  [/门|door/i, 'door'],
  [/钩|hook/i, 'hooks'],
  [/格|层板|搁|shelf/i, 'open'],
];

const preferredCellKind = (name: string) => CELL_KEYWORDS.find(([pattern]) => pattern.test(name))?.[1];

/** Assigns child storages to free cells, matching names like「挂衣区」to a hanging rod first. */
export function bindChildren(layout: StorageLayout, children: Storage[]): StorageLayout {
  const columns = layout.columns.map((col) => ({ ...col, cells: col.cells.map((cell) => ({ ...cell })) }));
  const free = columns.flatMap((col) => col.cells).filter((cell) => !cell.storageId);
  const rest: Storage[] = [];
  const ordered = [...children].sort((a, b) => (a.created_at ?? '').localeCompare(b.created_at ?? '') || a.id.localeCompare(b.id));
  for (const child of ordered) {
    const kind = preferredCellKind(child.name);
    const match = kind && free.find((cell) => cell.kind === kind && !cell.storageId);
    if (match) match.storageId = child.id;
    else rest.push(child);
  }
  for (const child of rest) {
    const cell = free.find((c) => !c.storageId);
    if (!cell) break;
    cell.storageId = child.id;
  }
  return { ...layout, columns };
}

export function isWallMounted(layout: Pick<StorageLayout, 'kind'>) {
  return !!FURNITURE_TEMPLATES[layout.kind]?.wallMounted;
}

export function isValidLayout(value: unknown): value is StorageLayout {
  if (!value || typeof value !== 'object') return false;
  const v = value as Partial<StorageLayout>;
  return (
    typeof v.kind === 'string' &&
    v.kind in FURNITURE_TEMPLATES &&
    (v.wall === 'back' || v.wall === 'left') &&
    [v.offset, v.width, v.depth, v.height].every((n) => typeof n === 'number' && Number.isFinite(n)) &&
    Array.isArray(v.columns)
  );
}
