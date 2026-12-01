import type { StorageLayout } from './layoutTypes';

/** Screen pixels per decimetre. Sprites are authored at this scale. */
export const SCALE = 20;

const THETA = (20 * Math.PI) / 180;
const PHI = (31 * Math.PI) / 180;

export type Vec = readonly [number, number];
export type Affine = readonly [number, number, number, number, number, number];

export const EX: Vec = [Math.cos(THETA) * SCALE, Math.sin(THETA) * Math.sin(PHI) * SCALE];
export const EY: Vec = [-Math.sin(THETA) * SCALE, Math.cos(THETA) * Math.sin(PHI) * SCALE];
export const EZ: Vec = [0, -Math.cos(PHI) * SCALE];
const DOWN: Vec = [0, Math.cos(PHI) * SCALE];

/** Projects a 3D direction (no translation). */
export const projectVec = (x: number, y: number, z: number): Vec => project(x, y, z);

export function project(x: number, y: number, z: number): Vec {
  return [x * EX[0] + y * EY[0], x * EX[1] + y * EY[1] + z * EZ[1]];
}

export const neg = (v: Vec): Vec => [-v[0], -v[1]];

export function affine(origin: Vec, u: Vec, v: Vec): Affine {
  return [u[0], u[1], v[0], v[1], origin[0], origin[1]];
}

export const toSvg = (m: Affine) => `matrix(${m.map((n) => +n.toFixed(4)).join(' ')})`;

export function apply(m: Affine, u: number, v: number): Vec {
  return [m[0] * u + m[2] * v + m[4], m[1] * u + m[3] * v + m[5]];
}

export const points = (pts: Vec[]) => pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');

/** Plane frames on the room's own surfaces. */
export const roomPlanes = (width: number, depth: number, height: number) => ({
  floor: affine(project(0, 0, 0), EX, EY),
  backWall: affine(project(0, 0, height), EX, DOWN),
  /** Local u runs from the front edge of the left wall (y = depth) towards the corner. */
  leftWall: affine(project(0, depth, height), neg(EY), DOWN),
  width,
  depth,
  height,
});

/** Screen-space image of a piece's local axes; `origin` is local (0, 0, 0) including elevation. */
export interface ScreenBasis {
  origin: Vec;
  U: Vec;
  D: Vec;
  Z: Vec;
}

const cross = (a: Vec, b: Vec) => a[0] * b[1] - a[1] * b[0];

/** Basis of a piece standing in the isometric corner room. */
export function isoBasis(layout: StorageLayout): ScreenBasis {
  const base = layout.elevation ?? 0;
  if (layout.wall === 'back') {
    return { origin: project(layout.offset, 0, base), U: EX, D: EY, Z: EZ };
  }
  return { origin: project(0, layout.offset + layout.width, base), U: neg(EY), D: EX, Z: EZ };
}

/**
 * Local frame of a furniture piece: u runs along the wall (left to right as seen by the viewer),
 * d away from the wall, z up. Faces drawn through these frames use local units (dm).
 */
export function furnitureFrame(layout: StorageLayout, basis: ScreenBasis = isoBasis(layout)) {
  const { origin, U, D, Z } = basis;
  const down = neg(Z);
  const P = (u: number, d: number, z: number): Vec => [
    origin[0] + u * U[0] + d * D[0] + z * Z[0],
    origin[1] + u * U[1] + d * D[1] + z * Z[1],
  ];
  /** The end face the viewer can see: the one on the same side of the up axis as the depth axis' far end. */
  const visibleEnd: 'left' | 'right' = Math.sign(cross(Z, U)) === Math.sign(cross(Z, neg(D))) ? 'right' : 'left';

  return {
    P,
    visibleEnd,
    front: (d: number, zTop: number) => affine(P(0, d, zTop), U, down),
    side: (u: number, zTop: number) => affine(P(u, 0, zTop), D, down),
    top: (z: number) => affine(P(0, 0, z), U, D),
    /** Visible faces of an axis-aligned box in local coordinates. */
    box(u0: number, u1: number, d0: number, d1: number, z0: number, z1: number) {
      const su = visibleEnd === 'right' ? u1 : u0;
      return {
        top: [P(u0, d0, z1), P(u1, d0, z1), P(u1, d1, z1), P(u0, d1, z1)] as Vec[],
        front: [P(u0, d1, z1), P(u1, d1, z1), P(u1, d1, z0), P(u0, d1, z0)] as Vec[],
        side: [P(su, d0, z1), P(su, d1, z1), P(su, d1, z0), P(su, d0, z0)] as Vec[],
      };
    },
  };
}

export type FurnitureFrame = ReturnType<typeof furnitureFrame>;

/** World-space footprint, used for back-to-front sorting. */
export function footprint(layout: StorageLayout) {
  if (layout.wall === 'back') {
    return { x0: layout.offset, x1: layout.offset + layout.width, y0: 0, y1: layout.depth };
  }
  return { x0: 0, x1: layout.depth, y0: layout.offset, y1: layout.offset + layout.width };
}

export function paintOrder(a: StorageLayout, b: StorageLayout) {
  const fa = footprint(a);
  const fb = footprint(b);
  if (fa.x1 <= fb.x0 && !(fb.y1 <= fa.y0)) return -1;
  if (fb.x1 <= fa.x0 && !(fa.y1 <= fb.y0)) return 1;
  if (fa.y1 <= fb.y0) return -1;
  if (fb.y1 <= fa.y0) return 1;
  return fa.x0 + fa.y0 + fa.x1 + fa.y1 - (fb.x0 + fb.y0 + fb.x1 + fb.y1);
}
