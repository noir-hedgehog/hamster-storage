import React, { useMemo } from 'react';
import { cozy } from '../../styles/cozyPalette';
import type { PlacedFurniture } from './roomScene';
import { Vec, affine, furnitureFrame, paintOrder, points, project, projectVec, roomPlanes, toSvg } from './iso';
import { isWallMounted } from './furnitureCatalog';
import { RoomDefs, WickerBasket } from './sprites';
import { Badges, FramedPiece, Pieces, Planks, RoomViewProps, Rug, WallWindow, viewBoxOf } from './roomShared';

type V3 = [number, number, number];

/** Gap between the floor and each opened wall, like the fold of a cardboard box. */
const GAP = 2.4;
const FOLD = (50 * Math.PI) / 180;
const SLAB = 1.3;
const T = 0.7;
/** Pieces deeper than this (e.g. a bed) stay on the floor instead of folding out with their wall. */
const MAX_FOLD_DEPTH = 8;

const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const P3 = (p: V3) => project(p[0], p[1], p[2]);
const V = (v: V3) => projectVec(v[0], v[1], v[2]);

const s = Math.sin(FOLD);
const c = Math.cos(FOLD);
const back = { hinge: (x: number): V3 => [x, -GAP, 0], up: [0, -s, c] as V3, out: [0, c, s] as V3, along: [1, 0, 0] as V3 };
const left = { hinge: (y: number): V3 => [-GAP, y, 0], up: [-s, 0, c] as V3, out: [c, 0, s] as V3, along: [0, -1, 0] as V3 };

const folds = (p: PlacedFurniture) => isWallMounted(p.layout) || p.layout.depth <= MAX_FOLD_DEPTH;

/** "拆开的盒子": the room box taken apart, with the back and left walls folded open around the floor. */
export function BoxRoom(props: RoomViewProps) {
  const { scene, counts, onClearSelection, className, style } = props;
  const { width: W, depth: D, height: H } = scene;

  const { backPieces, leftPieces, floorPieces } = useMemo(() => {
    const onWall = (p: PlacedFurniture): FramedPiece => {
      const w = p.layout.wall === 'back' ? back : left;
      const start = p.layout.wall === 'back' ? p.layout.offset : p.layout.offset + p.layout.width;
      const origin = add(w.hinge(start), w.up, p.layout.elevation ?? 0);
      return { piece: p, frame: furnitureFrame(p.layout, { origin: P3(origin), U: V(w.along), D: V(w.out), Z: V(w.up) }) };
    };
    const byOffset = (a: PlacedFurniture, b: PlacedFurniture) =>
      Number(isWallMounted(b.layout)) - Number(isWallMounted(a.layout)) || a.layout.offset - b.layout.offset;
    const folded = scene.pieces.filter(folds);
    return {
      backPieces: folded.filter((p) => p.layout.wall === 'back').sort(byOffset).map(onWall),
      leftPieces: folded.filter((p) => p.layout.wall === 'left').sort(byOffset).map(onWall),
      floorPieces: scene.pieces
        .filter((p) => !folds(p))
        .sort((a, b) => paintOrder(a.layout, b.layout))
        .map((p) => ({ piece: p, frame: furnitureFrame(p.layout) })),
    };
  }, [scene]);

  const backPanel = [back.hinge(0), back.hinge(W), add(back.hinge(W), back.up, H), add(back.hinge(0), back.up, H)];
  const leftPanel = [left.hinge(0), left.hinge(D), add(left.hinge(D), left.up, H), add(left.hinge(0), left.up, H)];
  const rim = (a: V3, b: V3, out: V3): Vec[] => [P3(a), P3(b), P3(add(b, out, -T)), P3(add(a, out, -T))];
  const backPlane = affine(P3(add(back.hinge(0), back.up, H)), V(back.along), V(back.up.map((n) => -n) as V3));
  const leftPlane = affine(P3(add(left.hinge(D), left.up, H)), V(left.along), V(left.up.map((n) => -n) as V3));
  const floor = roomPlanes(W, D, H).floor;


  const view = viewBoxOf([
    ...backPanel.map(P3), ...leftPanel.map(P3), project(W, D, -SLAB), project(0, D, -SLAB), project(W, 0, -SLAB),
  ]);

  const deep = floorPieces.map((f) => f.piece.layout);
  const leftDepth = Math.max(0, ...deep.filter((l) => l.wall === 'left').map((l) => l.depth));
  const rug = { cx: leftDepth + (W - leftDepth) / 2, cy: D * 0.5, rx: Math.min(9, (W - leftDepth) / 2 - 1.5), ry: Math.min(7, D / 2 - 2) };
  const [bx, by] = project(rug.cx + 2.4, rug.cy + 1, 0);

  return (
    <svg className={className} style={style} viewBox={view.box} role="img" aria-label="房间拆盒预览" onClick={onClearSelection}>
      <RoomDefs />

      <polygon points={points(backPanel.map(P3))} fill="url(#cz-wall-back)" stroke="#d9b48a" strokeOpacity="0.5" />
      <polygon points={points(backPanel.map(P3))} fill="url(#cz-glow)" />
      <g transform={toSvg(backPlane)}>
        <rect x="0" y={H - 0.9} width={W} height="0.9" fill="#f6e3cf" />
      </g>
      <polygon points={points(rim(backPanel[3], backPanel[2], back.out))} fill={cozy.woodLight} stroke="#b9834c" strokeOpacity="0.35" />
      <polygon points={points(rim(backPanel[1], backPanel[2], back.out))} fill={cozy.wood} stroke="#b9834c" strokeOpacity="0.35" />
      <Pieces items={backPieces} props={props} />

      <polygon points={points(leftPanel.map(P3))} fill="url(#cz-wall-left)" stroke="#d9b48a" strokeOpacity="0.5" />
      <g transform={toSvg(leftPlane)}>
        <rect x="0" y={H - 0.9} width={D} height="0.9" fill="#efd9c3" />
      </g>
      {scene.window && (
        <WallWindow id="box" plane={leftPlane} win={scene.window}
          u={D - scene.window.offset - scene.window.width} v={H - scene.window.elevation - scene.window.height} />
      )}
      <polygon points={points(rim(leftPanel[3], leftPanel[2], left.out))} fill={cozy.woodLight} stroke="#b9834c" strokeOpacity="0.35" />
      <polygon points={points(rim(leftPanel[1], leftPanel[2], left.out))} fill={cozy.woodMid} stroke="#b9834c" strokeOpacity="0.35" />
      <Pieces items={leftPieces} props={props} />

      {[
        [[0, 0, 0], [W, 0, 0], [W, -GAP, 0], [0, -GAP, 0]],
        [[0, 0, 0], [0, D, 0], [-GAP, D, 0], [-GAP, 0, 0]],
      ].map((band, i) => (
        <g key={i} pointerEvents="none">
          <polygon points={points((band as V3[]).map(P3))} fill="#f3dcb8" stroke="#c99560" strokeOpacity="0.4" />
          <line
            x1={P3(i ? [-GAP / 2, 0, 0] : [0, -GAP / 2, 0])[0]} y1={P3(i ? [-GAP / 2, 0, 0] : [0, -GAP / 2, 0])[1]}
            x2={P3(i ? [-GAP / 2, D, 0] : [W, -GAP / 2, 0])[0]} y2={P3(i ? [-GAP / 2, D, 0] : [W, -GAP / 2, 0])[1]}
            stroke="#c99560" strokeOpacity="0.55" strokeDasharray="6 5"
          />
        </g>
      ))}

      <polygon points={points([project(0, D, 0), project(W, D, 0), project(W, D, -SLAB), project(0, D, -SLAB)])} fill={cozy.woodMid} stroke="#8a5a32" strokeOpacity="0.3" />
      <polygon points={points([project(W, 0, 0), project(W, D, 0), project(W, D, -SLAB), project(W, 0, -SLAB)])} fill={cozy.woodDark} stroke="#8a5a32" strokeOpacity="0.3" />
      <Planks plane={floor} width={W} depth={D} />
      <polygon points={points([project(0, 0, 0), project(W, 0, 0), project(W, D, 0), project(0, D, 0)])} fill="url(#cz-glow)" opacity="0.7" pointerEvents="none" />
      <Rug plane={floor} {...rug} />
      <WickerBasket x={bx} y={by} s={1.6} w={26} h={12} />

      <Pieces items={floorPieces} props={props} />
      <Badges items={[...backPieces, ...leftPieces, ...floorPieces]} counts={counts} />
    </svg>
  );
}
