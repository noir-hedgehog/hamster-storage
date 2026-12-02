// Persisted in storages.layout (JSON). Units are decimetres (1 = 10cm).

export type FurnitureKind =
  | 'wardrobe'
  | 'bookshelf'
  | 'dresser'
  | 'nightstand'
  | 'cabinet'
  | 'tvStand'
  | 'bed'
  | 'desk'
  | 'pegboard'
  | 'wallShelf'
  | 'basket';

export type CellKind = 'open' | 'drawer' | 'door' | 'rod' | 'hooks';

export type FurnitureFinish = 'pine' | 'cream' | 'blush' | 'sage';

export type Wall = 'back' | 'left';

export interface FurnitureCell {
  id: string;
  kind: CellKind;
  /** Relative height within its column. */
  size: number;
  /** Child storage this compartment represents. */
  storageId?: string;
}

export interface FurnitureColumn {
  id: string;
  /** Relative width within the furniture. */
  size: number;
  /** Top to bottom. */
  cells: FurnitureCell[];
}

export interface StorageLayout {
  version: 1;
  kind: FurnitureKind;
  finish?: FurnitureFinish;
  wall: Wall;
  /** Distance from the room corner along the wall. */
  offset: number;
  width: number;
  depth: number;
  height: number;
  /** Height above the floor, for wall-mounted pieces. */
  elevation?: number;
  columns: FurnitureColumn[];
}
