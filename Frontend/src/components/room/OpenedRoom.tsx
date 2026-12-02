import React, { useMemo } from 'react';
import { cozy } from '../../styles/cozyPalette';
import type { PlacedFurniture } from './roomScene';
import { SCALE, Vec, affine, furnitureFrame, points, toSvg } from './iso';
import { isWallMounted } from './furnitureCatalog';
import { RoomDefs, Plant, TrailingPlant, WickerBasket } from './sprites';
import { Badges, FramedPiece, Pieces, Planks, RoomViewProps, Rug, WallWindow, viewBoxOf } from './roomShared';

type P2 = readonly [number, number];

/** Floor-plan angle between the back wall and the left wall (90° would be the normal corner). */
export const OPENED_CORNER_DEG = 140;
const ALPHA = (OPENED_CORNER_DEG * Math.PI) / 180;
/** Camera yaw: a little off the opening's bisector so the back wall reads almost head-on, like the reference. */
const YAW = (-12 * Math.PI) / 180;
const PITCH = (30 * Math.PI) / 180;
const WALL_T = 0.8;
const SLAB = 1.3;

/** Unit direction of the left wall, running from the corner towards its front end. */
const L: P2 = [Math.cos(ALPHA), Math.sin(ALPHA)];
/** Inward normal of the left wall. */
const N: P2 = [Math.sin(ALPHA), -Math.cos(ALPHA)];
const A: P2 = [Math.cos(YAW), Math.sin(YAW)];
const B: P2 = [-Math.sin(YAW), Math.cos(YAW)];

const dot = (p: P2, q: P2) => p[0] * q[0] + p[1] * q[1];
const along = (p: P2, dir: P2, k: number): P2 => [p[0] + dir[0] * k, p[1] + dir[1] * k];

/** Plan point (x right along the back wall, y towards the viewer) plus height → screen. */
export function projectOpened(x: number, y: number, z: number): Vec {
  const p: P2 = [x, y];
  return [dot(p, A) * SCALE, dot(p, B) * SCALE * Math.sin(PITCH) - z * SCALE * Math.cos(PITCH)];
}
const pr = (p: P2, z = 0) => projectOpened(p[0], p[1], z);
const vec = (d: P2, z = 0): Vec => projectOpened(d[0], d[1], z);
const UP = vec([0, 0], 1);
const DOWN: Vec = [-UP[0], -UP[1]];

export function openedBasis(p: PlacedFurniture) {
  const { layout } = p;
  const base = layout.elevation ?? 0;
  if (layout.wall === 'back') {
    return { origin: pr([layout.offset, 0], base), U: vec([1, 0]), D: vec([0, 1]), Z: UP };
  }
  return { origin: pr(along([0, 0], L, layout.offset + layout.width), base), U: vec([-L[0], -L[1]]), D: vec(N), Z: UP };
}

/** Distance of a plan point in front of the viewer plane; larger is closer. */
const nearness = (p: P2) => dot(p, B);

function footprintCenter(p: PlacedFurniture): P2 {
  const { layout } = p;
  if (layout.wall === 'back') return [layout.offset + layout.width / 2, layout.depth / 2];
  return along(along([0, 0], L, layout.offset + layout.width / 2), N, layout.depth / 2);
}

/**
 * "展开角落": the corner opened from 90° to an obtuse angle. Both walls stay upright, and each wall's
 * furniture follows its wall, so more of the room is visible while keeping depth.
 */
export function OpenedRoom(props: RoomViewProps) {
  const { scene, counts, onClearSelection, className, style } = props;
  const { width: W, depth: D, height: H } = scene;

  const { wallPieces, floorPieces, reach } = useMemo(() => {
    const framed = (p: PlacedFurniture): FramedPiece => ({ piece: p, frame: furnitureFrame(p.layout, openedBasis(p)) });
    const byNearness = (a: PlacedFurniture, b: PlacedFurniture) => nearness(footprintCenter(a)) - nearness(footprintCenter(b));
    const floor = scene.pieces.filter((p) => !isWallMounted(p.layout));
    const deepest = (wall: 'back' | 'left') => Math.max(0, ...floor.filter((p) => p.layout.wall === wall).map((p) => p.layout.depth));
    return {
      wallPieces: scene.pieces.filter((p) => isWallMounted(p.layout)).sort(byNearness).map(framed),
      floorPieces: [...floor].sort(byNearness).map(framed),
      reach: Math.max(18, deepest('left') + 4, deepest('back') + 12),
    };
  }, [scene]);

  const corner: P2 = [0, 0];
  const backEnd: P2 = [W, 0];
  const leftEnd = along(corner, L, D);
  // Front edges: the floor reaches `reach` in front of each wall; the two edges meet on the opening's bisector.
  const meetX = (reach - reach * N[1]) / N[0];
  const floor: P2[] = [corner, backEnd, [W, reach], [meetX, reach], along(leftEnd, N, reach), leftEnd];

  const outerCorner: P2 = [(-WALL_T + WALL_T * N[1]) / N[0], -WALL_T];
  const rimBack = [pr(outerCorner, H), pr([W, -WALL_T], H), pr(backEnd, H), pr(corner, H)];
  const rimLeft = [pr(outerCorner, H), pr(corner, H), pr(leftEnd, H), pr(along(leftEnd, N, -WALL_T), H)];
  const capBack = [pr([W, -WALL_T], H), pr(backEnd, H), pr(backEnd, -SLAB), pr([W, -WALL_T], -SLAB)];
  const capLeft = [pr(along(leftEnd, N, -WALL_T), H), pr(leftEnd, H), pr(leftEnd, -SLAB), pr(along(leftEnd, N, -WALL_T), -SLAB)];
  const backWall = [pr(corner), pr(backEnd), pr(backEnd, H), pr(corner, H)];
  const leftWall = [pr(corner), pr(leftEnd), pr(leftEnd, H), pr(corner, H)];

  const backPlane = affine(pr(corner, H), vec([1, 0]), DOWN);
  const leftPlane = affine(pr(leftEnd, H), vec([-L[0], -L[1]]), DOWN);
  const minX = Math.min(...floor.map((p) => p[0]));
  const floorPlane = affine(pr([minX, 0]), vec([1, 0]), vec([0, 1]));

  // Every floor edge except the two along the walls gets a visible slab face.
  const edges = floor.slice(1, -1).map((p, i) => [p, floor[i + 2]] as const);
  const view = viewBoxOf([...floor.map((p) => pr(p, -SLAB)), pr(outerCorner, H), pr([W, -WALL_T], H), pr(along(leftEnd, N, -WALL_T), H)]);

  const backDepth = Math.max(0, ...floorPieces.filter((f) => f.piece.layout.wall === 'back').map((f) => f.piece.layout.depth));
  const rug = { cx: W * 0.55 - minX, cy: backDepth + (reach - backDepth) / 2, rx: Math.min(8.5, W * 0.2), ry: Math.min(6.5, (reach - backDepth) / 2 - 1) };
  const [bx, by] = pr([rug.cx + minX + 2.4, rug.cy + 1]);
  const backEndUsed = Math.max(0, ...floorPieces.filter((f) => f.piece.layout.wall === 'back').map((f) => f.piece.layout.offset + f.piece.layout.width));
  const plant = W - backEndUsed >= 3.5 ? pr([backEndUsed + 2, 2]) : null;

  return (
    <svg className={className} style={style} viewBox={view.box} role="img" aria-label="房间展开角落预览" onClick={onClearSelection}>
      <RoomDefs />
      <clipPath id="cz-opened-floor">
        <polygon points={points(floor.map((p) => pr(p)))} />
      </clipPath>

      <polygon points={points(floor.map((p) => pr(p, -SLAB)))} fill="#8a5a32" opacity="0.18" filter="url(#cz-blur)" transform="translate(0 10)" pointerEvents="none" />
      {edges.map(([p, q], i) => (
        <polygon key={i} points={points([pr(p), pr(q), pr(q, -SLAB), pr(p, -SLAB)])} fill={i === 0 ? cozy.woodDark : cozy.woodMid} stroke="#8a5a32" strokeOpacity="0.3" />
      ))}

      <polygon points={points(leftWall)} fill="url(#cz-wall-left)" />
      <polygon points={points(backWall)} fill="url(#cz-wall-back)" />
      <polygon points={points(backWall)} fill="url(#cz-glow)" />
      <g transform={toSvg(backPlane)}>
        <rect x="0" y={H - 0.9} width={W} height="0.9" fill="#f6e3cf" />
        <rect x="0" y={H - 0.9} width={W} height="0.12" fill="#e8c9a8" />
      </g>
      <g transform={toSvg(leftPlane)}>
        <rect x="0" y={H - 0.9} width={D} height="0.9" fill="#efd9c3" />
        <rect x="0" y={H - 0.9} width={D} height="0.12" fill="#e2c09c" />
      </g>
      <polygon points={points(rimLeft)} fill={cozy.woodLight} stroke="#b9834c" strokeOpacity="0.35" />
      <polygon points={points(rimBack)} fill={cozy.woodLight} stroke="#b9834c" strokeOpacity="0.35" />
      <polygon points={points(capBack)} fill={cozy.wood} stroke="#b9834c" strokeOpacity="0.35" />
      <polygon points={points(capLeft)} fill={cozy.woodMid} stroke="#b9834c" strokeOpacity="0.35" />
      {scene.window && (
        <WallWindow id="opened" plane={leftPlane} win={scene.window}
          u={D - scene.window.offset - scene.window.width} v={H - scene.window.elevation - scene.window.height} />
      )}

      <g clipPath="url(#cz-opened-floor)">
        <polygon points={points(floor.map((p) => pr(p)))} fill={cozy.floor} />
        <Planks plane={floorPlane} width={W - minX} depth={Math.max(...floor.map((p) => p[1])) + 1} />
        <polygon points={points(floor.map((p) => pr(p)))} fill="url(#cz-glow)" opacity="0.7" pointerEvents="none" />
      </g>
      <Rug plane={floorPlane} {...rug} />

      <Pieces items={wallPieces} props={props} />
      {plant && <Plant x={plant[0]} y={plant[1]} s={1.6} />}
      <Pieces items={floorPieces} props={props} />

      {scene.window && (() => {
        const sill = along(along([0, 0], L, scene.window.offset + scene.window.width * 0.3), N, 0.6);
        const [sx, sy] = pr(sill, scene.window.elevation + 0.3);
        return <TrailingPlant x={sx} y={sy} s={1.4} />;
      })()}
      <WickerBasket x={bx} y={by} s={1.6} w={26} h={12} />

      <Badges items={[...wallPieces, ...floorPieces]} counts={counts} />
    </svg>
  );
}
