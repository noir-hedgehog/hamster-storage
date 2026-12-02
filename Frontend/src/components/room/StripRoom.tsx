import React, { useMemo } from 'react';
import { cozy } from '../../styles/cozyPalette';
import type { PlacedFurniture } from './roomScene';
import { SCALE, Vec, affine, furnitureFrame, points } from './iso';
import { isWallMounted } from './furnitureCatalog';
import { RoomDefs, Plant, TrailingPlant, WickerBasket } from './sprites';
import { Badges, FramedPiece, Pieces, Planks, RoomViewProps, Rug, WallWindow, viewBoxOf } from './roomShared';

const S = SCALE;
const U: Vec = [S, 0];
const Z: Vec = [0, -S];
/** Screen offset per decimetre towards the viewer: a gentle cabinet-oblique so tops and sides stay readable. */
const K: Vec = [-0.28 * S, 0.3 * S];
const CORNER = 1.4;

/**
 * "2D 横版": the left wall (front end → corner) and the back wall (corner → end) unrolled side by side
 * into one horizontal strip, with the floor as a band in front.
 */
export function StripRoom(props: RoomViewProps) {
  const { scene, counts, onClearSelection, className, style } = props;
  const { width: W, depth: D, height: H } = scene;
  const backStart = D + CORNER;
  const total = backStart + W;

  const { wallPieces, floorPieces, floorDepth } = useMemo(() => {
    const stripX = (p: PlacedFurniture) => (p.layout.wall === 'left' ? D - p.layout.offset - p.layout.width : backStart + p.layout.offset);
    const framed = (p: PlacedFurniture): FramedPiece => ({
      piece: p,
      frame: furnitureFrame(p.layout, { origin: [stripX(p) * S, -(p.layout.elevation ?? 0) * S], U, D: K, Z }),
    });
    const wall = scene.pieces.filter((p) => isWallMounted(p.layout)).sort((a, b) => stripX(a) - stripX(b));
    // Deeper pieces reach further towards the viewer, so they are painted last.
    const floor = scene.pieces.filter((p) => !isWallMounted(p.layout)).sort((a, b) => a.layout.depth - b.layout.depth || stripX(a) - stripX(b));
    const deepest = Math.max(6, ...floor.map((p) => p.layout.depth));
    return { wallPieces: wall.map(framed), floorPieces: floor.map(framed), floorDepth: deepest + 3 };
  }, [scene, D, backStart]);

  const at = (x: number, d: number, z = 0): Vec => [x * S + d * K[0], -z * S + d * K[1]];
  const floorPlane = affine([0, 0], U, K);
  const wallPlane = (x0: number) => affine([x0 * S, -H * S], U, [0, S]);
  const view = viewBoxOf([at(0, 0, H + 0.8), at(total + 0.6, 0, H + 0.8), at(0, floorDepth, -1.2), at(total, floorDepth, -1.2)]);

  const backEnd = Math.max(0, ...scene.pieces.filter((p) => p.layout.wall === 'back' && !isWallMounted(p.layout)).map((p) => p.layout.offset + p.layout.width));
  const rug = { cx: backStart + Math.min(W * 0.55, backEnd + 4), cy: floorDepth * 0.62, rx: Math.min(8, W * 0.2), ry: floorDepth * 0.28 };
  const [bx, by] = at(rug.cx + rug.rx * 0.45, rug.cy + 0.6);
  const plant = W - backEnd >= 3 ? at(backStart + backEnd + 1.8, 1.2) : null;

  const wallRect = (x0: number, w: number, fill: string) => (
    <rect x={x0 * S} y={-H * S} width={w * S} height={H * S} fill={fill} />
  );

  return (
    <svg className={className} style={style} viewBox={view.box} role="img" aria-label="房间横版预览" onClick={onClearSelection}>
      <RoomDefs />
      {wallRect(0, D, 'url(#cz-wall-left)')}
      {wallRect(backStart, W, 'url(#cz-wall-back)')}
      <rect x={0} y={-H * S} width={total * S} height={H * S} fill="url(#cz-glow)" />
      {[0, backStart].map((x0, i) => (
        <g key={i} transform={`translate(${x0 * S} 0)`}>
          <rect x="0" y={-0.9 * S} width={(i ? W : D) * S} height={0.9 * S} fill="#f6e3cf" />
          <rect x="0" y={-0.9 * S} width={(i ? W : D) * S} height={0.12 * S} fill="#e8c9a8" />
        </g>
      ))}
      <rect x={D * S} y={-H * S} width={CORNER * S} height={H * S} fill={cozy.wallTrim} opacity="0.55" />
      <rect x={D * S} y={-H * S} width={CORNER * S} height={H * S} fill="url(#cz-sheen)" />
      <rect x={-0.6 * S} y={(-H - 0.8) * S} width={(total + 1.2) * S} height={0.8 * S} rx="4" fill={cozy.woodLight} stroke="#b9834c" strokeOpacity="0.35" />
      <rect x={-0.6 * S} y={(-H - 0.8) * S} width={0.6 * S} height={(H + 0.8) * S} fill={cozy.wood} />
      <rect x={total * S} y={(-H - 0.8) * S} width={0.6 * S} height={(H + 0.8) * S} fill={cozy.woodMid} />

      {scene.window && (
        <WallWindow id="strip" plane={wallPlane(0)} win={scene.window}
          u={D - scene.window.offset - scene.window.width} v={H - scene.window.elevation - scene.window.height} />
      )}

      <polygon points={points([at(-0.6, 0), at(total + 0.6, 0), at(total + 0.6, floorDepth), at(-0.6, floorDepth)])} fill={cozy.floor} />
      <Planks plane={floorPlane} width={total} depth={floorDepth} />
      <polygon points={points([at(-0.6, floorDepth), at(total + 0.6, floorDepth), at(total + 0.6, floorDepth, -1.2), at(-0.6, floorDepth, -1.2)])} fill={cozy.woodMid} stroke="#8a5a32" strokeOpacity="0.3" />
      <polygon points={points([at(0, 0), at(total, 0), at(total, floorDepth * 0.5), at(0, floorDepth * 0.5)])} fill="url(#cz-glow)" opacity="0.6" pointerEvents="none" />
      <Rug plane={floorPlane} {...rug} />

      <Pieces items={wallPieces} props={props} />
      {plant && <Plant x={plant[0]} y={plant[1]} s={1.6} />}
      <Pieces items={floorPieces} props={props} />

      {scene.window && (() => {
        const [sx, sy] = at(D - scene.window.offset - scene.window.width * 0.7, 0, scene.window.elevation + 0.3);
        return <TrailingPlant x={sx} y={sy} s={1.4} />;
      })()}
      <WickerBasket x={bx} y={by} s={1.6} w={26} h={12} />

      <Badges items={[...wallPieces, ...floorPieces]} counts={counts} />
    </svg>
  );
}
