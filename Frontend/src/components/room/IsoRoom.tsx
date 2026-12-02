import React, { useMemo } from 'react';
import { cozy } from '../../styles/cozyPalette';
import type { RoomWindow } from './roomScene';
import { project, roomPlanes, toSvg, points, paintOrder, Vec, furnitureFrame } from './iso';
import { isWallMounted } from './furnitureCatalog';
import { RoomDefs, Plant, WickerBasket, TrailingPlant } from './sprites';
import { Badges, FramedPiece, Pieces, Planks, RoomViewProps, Rug, WallWindow, rugSpot, viewBoxOf } from './roomShared';

const WALL_T = 0.8;
const SLAB = 1.3;

function sunPatches(win: RoomWindow): Vec[][] {
  const dir = { x: 1, y: 0.4, z: 0.95 };
  const hit = (y: number, z: number): Vec => project(z / dir.z, y + (z / dir.z) * dir.y, 0);
  const y0 = win.offset + 0.5;
  const y1 = win.offset + win.width - 0.5;
  const z0 = win.elevation + 0.5;
  const z1 = win.elevation + win.height - 0.5;
  const ym = (y0 + y1) / 2;
  const zm = (z0 + z1) / 2;
  const panes: [number, number, number, number][] = [
    [y0, ym - 0.25, z0, zm - 0.25],
    [ym + 0.25, y1, z0, zm - 0.25],
    [y0, ym - 0.25, zm + 0.25, z1],
    [ym + 0.25, y1, zm + 0.25, z1],
  ];
  return panes.map(([a, b, c, d]) => [hit(a, c), hit(b, c), hit(b, d), hit(a, d)]);
}

/** The original "unfolded corner" view: floor plus back and left walls. */
export function IsoRoom(props: RoomViewProps) {
  const { scene, counts, onClearSelection, className, style } = props;
  const { width: W, depth: D, height: H } = scene;
  const planes = roomPlanes(W, D, H);

  const { wallPieces, floorPieces } = useMemo(() => {
    const framed = (list: typeof scene.pieces): FramedPiece[] =>
      [...list].sort((a, b) => paintOrder(a.layout, b.layout)).map((piece) => ({ piece, frame: furnitureFrame(piece.layout) }));
    return {
      wallPieces: framed(scene.pieces.filter((p) => isWallMounted(p.layout))),
      floorPieces: framed(scene.pieces.filter((p) => !isWallMounted(p.layout))),
    };
  }, [scene]);

  const view = viewBoxOf([project(-WALL_T, D, -SLAB), project(W, -WALL_T, H), project(-WALL_T, -WALL_T, H + 0.4), project(W, D, -SLAB), project(-WALL_T, D, H)]);
  const rug = rugSpot(scene, (p) => isWallMounted(p.layout));
  const backEnd = Math.max(0, ...scene.pieces.filter((p) => p.layout.wall === 'back' && !isWallMounted(p.layout)).map((p) => p.layout.offset + p.layout.width));
  const cornerPlant = W - backEnd >= 3.5 ? project(backEnd + 2, 2, 0) : null;

  const floorPoly = [project(0, 0, 0), project(W, 0, 0), project(W, D, 0), project(0, D, 0)];
  const slabFront = [project(-WALL_T, D, 0), project(W, D, 0), project(W, D, -SLAB), project(-WALL_T, D, -SLAB)];
  const slabSide = [project(W, -WALL_T, 0), project(W, D, 0), project(W, D, -SLAB), project(W, -WALL_T, -SLAB)];
  const backWall = [project(0, 0, 0), project(W, 0, 0), project(W, 0, H), project(0, 0, H)];
  const leftWall = [project(0, 0, 0), project(0, D, 0), project(0, D, H), project(0, 0, H)];
  const rimBack = [project(-WALL_T, -WALL_T, H), project(W, -WALL_T, H), project(W, 0, H), project(0, 0, H)];
  const rimLeft = [project(-WALL_T, -WALL_T, H), project(0, 0, H), project(0, D, H), project(-WALL_T, D, H)];
  const capBack = [project(W, -WALL_T, H), project(W, 0, H), project(W, 0, 0), project(W, -WALL_T, 0)];
  const capLeft = [project(-WALL_T, D, H), project(0, D, H), project(0, D, 0), project(-WALL_T, D, 0)];
  const [bx, by] = project(rug.cx + 2.2, rug.cy + 0.8, 0);

  return (
    <svg className={className} style={style} viewBox={view.box} role="img" aria-label="房间等距预览" onClick={onClearSelection}>
      <RoomDefs />
      <clipPath id="cz-floor-clip">
        <polygon points={points(floorPoly)} />
      </clipPath>

      <polygon
        points={points([project(-WALL_T, -WALL_T, -SLAB), project(W + 1.5, -WALL_T, -SLAB), project(W + 1.5, D + 1.5, -SLAB), project(-WALL_T, D + 1.5, -SLAB)])}
        fill="#8a5a32" opacity="0.18" filter="url(#cz-blur)" transform="translate(0 10)" pointerEvents="none"
      />
      <polygon points={points(slabFront)} fill={cozy.woodMid} stroke="#8a5a32" strokeOpacity="0.3" />
      <polygon points={points(slabSide)} fill={cozy.woodDark} stroke="#8a5a32" strokeOpacity="0.3" />
      <polygon points={points(leftWall)} fill="url(#cz-wall-left)" />
      <polygon points={points(backWall)} fill="url(#cz-wall-back)" />
      <polygon points={points(backWall)} fill="url(#cz-glow)" />
      <g transform={toSvg(planes.backWall)}>
        <rect x="0" y={H - 0.9} width={W} height="0.9" fill="#f6e3cf" />
        <rect x="0" y={H - 0.9} width={W} height="0.12" fill="#e8c9a8" />
      </g>
      <g transform={toSvg(planes.leftWall)}>
        <rect x="0" y={H - 0.9} width={D} height="0.9" fill="#efd9c3" />
        <rect x="0" y={H - 0.9} width={D} height="0.12" fill="#e2c09c" />
      </g>
      <polygon points={points(rimLeft)} fill={cozy.woodLight} stroke="#b9834c" strokeOpacity="0.35" />
      <polygon points={points(rimBack)} fill={cozy.woodLight} stroke="#b9834c" strokeOpacity="0.35" />
      <polygon points={points(capBack)} fill={cozy.wood} stroke="#b9834c" strokeOpacity="0.35" />
      <polygon points={points(capLeft)} fill={cozy.woodMid} stroke="#b9834c" strokeOpacity="0.35" />

      {scene.window && (
        <WallWindow id="iso" plane={planes.leftWall} win={scene.window}
          u={D - scene.window.offset - scene.window.width} v={H - scene.window.elevation - scene.window.height} />
      )}

      <Planks plane={planes.floor} width={W} depth={D} />
      <polygon points={points(floorPoly)} fill="url(#cz-glow)" opacity="0.7" pointerEvents="none" />
      {scene.window && (
        <g clipPath="url(#cz-floor-clip)" pointerEvents="none">
          {sunPatches(scene.window).map((pts, i) => (
            <polygon key={i} points={points(pts)} fill="#fff4d2" opacity="0.5" filter="url(#cz-soft)" />
          ))}
        </g>
      )}
      <Rug plane={planes.floor} {...rug} />

      <Pieces items={wallPieces} props={props} />
      {cornerPlant && <Plant x={cornerPlant[0]} y={cornerPlant[1]} s={1.6} />}
      <Pieces items={floorPieces} props={props} />

      {scene.window && (() => {
        const [sx, sy] = project(0.6, scene.window.offset + scene.window.width * 0.3, scene.window.elevation + 0.3);
        return <TrailingPlant x={sx} y={sy} s={1.4} />;
      })()}
      <WickerBasket x={bx} y={by} s={1.6} w={26} h={12} />

      <Badges items={[...wallPieces, ...floorPieces]} counts={counts} />
    </svg>
  );
}
