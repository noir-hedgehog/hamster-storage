import React, { useMemo } from 'react';
import { cozy } from '../../styles/cozyPalette';
import type { RoomScene, RoomWindow } from './roomScene';
import { project, roomPlanes, toSvg, points, paintOrder, Vec, furnitureFrame } from './iso';
import { FurniturePiece, cellGeometry, cellBadgeAnchor } from './furnitureArt';
import { isWallMounted } from './furnitureCatalog';
import { RoomDefs, Plant, Hamster, WickerBasket, TrailingPlant } from './sprites';

const WALL_T = 0.8;
const SLAB = 1.3;

export interface IsoRoomProps {
  scene: RoomScene;
  /** Item count per storage id. */
  counts: Record<string, number>;
  selectedFurnitureId: string | null;
  selectedCellId: string | null;
  onSelectFurniture: (furnitureId: string) => void;
  onSelectCell: (furnitureId: string, cellId: string) => void;
  onClearSelection: () => void;
  mascot?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

function Window({ win, depth, height }: { win: RoomWindow; depth: number; height: number }) {
  const plane = roomPlanes(0, depth, height).leftWall;
  const u = depth - win.offset - win.width;
  const v = height - win.elevation - win.height;
  const { width: w, height: h } = win;
  const clipId = 'cz-window-clip';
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

export function IsoRoom({
  scene,
  counts,
  selectedFurnitureId,
  selectedCellId,
  onSelectFurniture,
  onSelectCell,
  onClearSelection,
  mascot = true,
  className,
  style,
}: IsoRoomProps) {
  const { width: W, depth: D, height: H } = scene;
  const planes = roomPlanes(W, D, H);

  const { wallPieces, floorPieces } = useMemo(() => {
    const wall = scene.pieces.filter((p) => isWallMounted(p.layout)).sort((a, b) => paintOrder(a.layout, b.layout));
    const floor = scene.pieces.filter((p) => !isWallMounted(p.layout)).sort((a, b) => paintOrder(a.layout, b.layout));
    return { wallPieces: wall, floorPieces: floor };
  }, [scene]);

  const viewBox = useMemo(() => {
    const pts = [project(-WALL_T, D, -SLAB), project(W, -WALL_T, H), project(-WALL_T, -WALL_T, H + 0.4), project(W, D, -SLAB), project(-WALL_T, D, H)];
    const xs = pts.map((p) => p[0]);
    const ys = pts.map((p) => p[1]);
    const pad = 24;
    const minX = Math.min(...xs) - pad;
    const minY = Math.min(...ys) - pad;
    return { minX, minY, w: Math.max(...xs) - minX + pad, h: Math.max(...ys) - minY + pad };
  }, [W, D, H]);

  const rug = useMemo(() => {
    const backDepth = Math.max(0, ...scene.pieces.filter((p) => p.layout.wall === 'back' && !isWallMounted(p.layout)).map((p) => p.layout.depth));
    const leftDepth = Math.max(0, ...scene.pieces.filter((p) => p.layout.wall === 'left').map((p) => p.layout.depth));
    const rx = Math.max(4, Math.min(8.5, (W - leftDepth) / 2 - 1.5));
    const ry = Math.max(3.5, Math.min(6.5, (D - backDepth) / 2 - 1.5));
    return { cx: leftDepth + (W - leftDepth) / 2, cy: backDepth + (D - backDepth) / 2 + 0.5, rx, ry };
  }, [scene, W, D]);

  const cornerPlant = useMemo(() => {
    const backEnd = Math.max(0, ...scene.pieces.filter((p) => p.layout.wall === 'back' && !isWallMounted(p.layout)).map((p) => p.layout.offset + p.layout.width));
    return W - backEnd >= 3.5 ? project(backEnd + 2, 2, 0) : null;
  }, [scene, W]);

  const badges = useMemo(() => {
    const out: { key: string; at: Vec; count: number }[] = [];
    for (const piece of scene.pieces) {
      const frame = furnitureFrame(piece.layout);
      const geo = cellGeometry(piece.layout, frame);
      let bound = 0;
      for (const g of geo) {
        if (!g.cell.storageId) continue;
        bound += 1;
        const count = counts[g.cell.storageId] ?? 0;
        if (count > 0) out.push({ key: `${piece.storage.id}-${g.cell.id}`, at: cellBadgeAnchor(g), count });
      }
      const own = counts[piece.storage.id] ?? 0;
      if (own > 0 && (bound === 0 || !geo.some((g) => g.cell.storageId === piece.storage.id))) {
        const { width: w, depth: d, height: h } = piece.layout;
        const [x, y] = frame.P(w / 2, d / 2, h);
        out.push({ key: `${piece.storage.id}-own`, at: [x, y - 30], count: own });
      }
    }
    return out;
  }, [scene, counts]);

  const floorPoly = [project(0, 0, 0), project(W, 0, 0), project(W, D, 0), project(0, D, 0)];
  const slabFront = [project(-WALL_T, D, 0), project(W, D, 0), project(W, D, -SLAB), project(-WALL_T, D, -SLAB)];
  const slabSide = [project(W, -WALL_T, 0), project(W, D, 0), project(W, D, -SLAB), project(W, -WALL_T, -SLAB)];
  const backWall = [project(0, 0, 0), project(W, 0, 0), project(W, 0, H), project(0, 0, H)];
  const leftWall = [project(0, 0, 0), project(0, D, 0), project(0, D, H), project(0, 0, H)];
  const rimBack = [project(-WALL_T, -WALL_T, H), project(W, -WALL_T, H), project(W, 0, H), project(0, 0, H)];
  const rimLeft = [project(-WALL_T, -WALL_T, H), project(0, 0, H), project(0, D, H), project(-WALL_T, D, H)];
  const capBack = [project(W, -WALL_T, H), project(W, 0, H), project(W, 0, 0), project(W, -WALL_T, 0)];
  const capLeft = [project(-WALL_T, D, H), project(0, D, H), project(0, D, 0), project(-WALL_T, D, 0)];
  const planks: React.ReactNode[] = [];
  const plankW = 2.2;
  const plankL = 9;
  for (let r = 0; r * plankW < D; r += 1) {
    const shift = ((r * 3.7) % plankL) - plankL;
    for (let x = shift; x < W; x += plankL) {
      const x0 = Math.max(0, x);
      const x1 = Math.min(W, x + plankL);
      if (x1 <= x0) continue;
      planks.push(
        <rect key={`${r}-${x}`} x={x0} y={r * plankW} width={x1 - x0} height={Math.min(plankW, D - r * plankW)}
          fill={(r + Math.round(x)) % 3 === 0 ? '#e7bd86' : (r + Math.round(x)) % 3 === 1 ? '#e1b37b' : '#ebc491'}
          stroke="#c9945c" strokeOpacity="0.45" strokeWidth="0.05" />,
      );
    }
  }

  return (
    <svg
      className={className}
      style={style}
      viewBox={`${viewBox.minX.toFixed(0)} ${viewBox.minY.toFixed(0)} ${viewBox.w.toFixed(0)} ${viewBox.h.toFixed(0)}`}
      role="img"
      aria-label="房间等距预览"
      onClick={onClearSelection}
    >
      <RoomDefs />
      <clipPath id="cz-floor-clip">
        <polygon points={points(floorPoly)} />
      </clipPath>

      <polygon
        points={points([project(-WALL_T, -WALL_T, -SLAB), project(W + 1.5, -WALL_T, -SLAB), project(W + 1.5, D + 1.5, -SLAB), project(-WALL_T, D + 1.5, -SLAB)])}
        fill="#8a5a32"
        opacity="0.18"
        filter="url(#cz-blur)"
        transform="translate(0 10)"
        pointerEvents="none"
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

      {scene.window && <Window win={scene.window} depth={D} height={H} />}

      <g transform={toSvg(planes.floor)}>{planks}</g>
      <polygon points={points(floorPoly)} fill="url(#cz-glow)" opacity="0.7" pointerEvents="none" />
      {scene.window && (
        <g clipPath="url(#cz-floor-clip)" pointerEvents="none">
          {sunPatches(scene.window).map((pts, i) => (
            <polygon key={i} points={points(pts)} fill="#fff4d2" opacity="0.5" filter="url(#cz-soft)" />
          ))}
        </g>
      )}
      <g transform={toSvg(planes.floor)} pointerEvents="none">
        <ellipse cx={rug.cx + 0.3} cy={rug.cy + 0.4} rx={rug.rx} ry={rug.ry} fill="#6e4523" opacity="0.1" />
        <ellipse cx={rug.cx} cy={rug.cy} rx={rug.rx} ry={rug.ry} fill={cozy.rug} stroke="#f1e2c9" strokeWidth="0.5" strokeDasharray="0.25 0.2" />
        <ellipse cx={rug.cx} cy={rug.cy} rx={rug.rx - 1.1} ry={rug.ry - 1.1} fill="none" stroke="#f0e1c8" strokeWidth="0.15" />
      </g>

      {wallPieces.map((p) => (
        <FurniturePiece
          key={p.storage.id}
          layout={p.layout}
          storageId={p.storage.id}
          counts={counts}
          selected={selectedFurnitureId === p.storage.id}
          selectedCellId={selectedFurnitureId === p.storage.id ? selectedCellId : null}
          onSelectFurniture={() => onSelectFurniture(p.storage.id)}
          onSelectCell={(cellId) => onSelectCell(p.storage.id, cellId)}
        />
      ))}

      {cornerPlant && <Plant x={cornerPlant[0]} y={cornerPlant[1]} s={1.6} />}

      {floorPieces.map((p) => (
        <FurniturePiece
          key={p.storage.id}
          layout={p.layout}
          storageId={p.storage.id}
          counts={counts}
          selected={selectedFurnitureId === p.storage.id}
          selectedCellId={selectedFurnitureId === p.storage.id ? selectedCellId : null}
          onSelectFurniture={() => onSelectFurniture(p.storage.id)}
          onSelectCell={(cellId) => onSelectCell(p.storage.id, cellId)}
        />
      ))}

      {scene.window && (() => {
        const [sx, sy] = project(0.6, scene.window.offset + scene.window.width * 0.3, scene.window.elevation + 0.3);
        return <TrailingPlant x={sx} y={sy} s={1.4} />;
      })()}

      {mascot && (() => {
        const [hx, hy] = project(rug.cx - 1.4, rug.cy - 0.3, 0);
        const [bx, by] = project(rug.cx + 2.6, rug.cy + 1.2, 0);
        return (
          <g>
            <Hamster x={hx} y={hy} s={2.1} />
            <WickerBasket x={bx} y={by} s={1.6} w={26} h={12} />
          </g>
        );
      })()}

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
    </svg>
  );
}
