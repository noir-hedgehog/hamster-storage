import { describe, it, expect } from 'vitest';
import type { Storage } from '../../types';
import { bindChildren, inferKind, isValidLayout, templateLayout, countCells } from '../../components/room/furnitureCatalog';
import { buildRoomScene } from '../../components/room/roomScene';
import { footprint, furnitureFrame } from '../../components/room/iso';
import { OPENED_CORNER_DEG, openedBasis, projectOpened } from '../../components/room/OpenedRoom';

const storage = (id: string, name: string, parentStorageId?: string, created_at = '2026-01-01'): Storage => ({
  id,
  name,
  type: 'storage',
  roomId: 'room',
  parentStorageId,
  created_at,
});

describe('furniture catalog', () => {
  it('infers furniture kind from common Chinese names', () => {
    expect(inferKind('衣柜')).toBe('wardrobe');
    expect(inferKind('床头柜')).toBe('nightstand');
    expect(inferKind('儿童床')).toBe('bed');
    expect(inferKind('五斗柜')).toBe('dresser');
    expect(inferKind('洞洞板')).toBe('pegboard');
    expect(inferKind('鞋柜')).toBe('cabinet');
  });

  it('grows the template grid to fit all compartments', () => {
    const layout = templateLayout('dresser', 6);
    expect(countCells(layout)).toBe(6);
    expect(layout.columns[0].cells.every((c) => c.kind === 'drawer')).toBe(true);
  });

  it('binds compartments by name before falling back to order', () => {
    const layout = templateLayout('wardrobe');
    const bound = bindChildren(layout, [storage('a', '上层格子', 'w', '1'), storage('b', '挂衣区', 'w', '2')]);
    const cells = bound.columns.flatMap((c) => c.cells);
    expect(cells.find((c) => c.storageId === 'b')?.kind).toBe('rod');
    expect(cells.find((c) => c.storageId === 'a')?.kind).toBe('open');
  });

  it('validates persisted layouts', () => {
    expect(isValidLayout(templateLayout('bed'))).toBe(true);
    expect(isValidLayout({ kind: 'spaceship', wall: 'back', offset: 0, width: 1, depth: 1, height: 1, columns: [] })).toBe(false);
    expect(isValidLayout(null)).toBe(false);
  });
});

describe('buildRoomScene', () => {
  const furniture = [storage('w', '衣柜'), storage('b', '书架'), storage('d', '斗柜'), storage('bed', '床'), storage('n', '床头柜'), storage('p', '洞洞板')];

  it('places every piece without overlapping footprints', () => {
    const scene = buildRoomScene(furniture, () => []);
    expect(scene.pieces).toHaveLength(furniture.length);
    const floor = scene.pieces.filter((p) => p.layout.kind !== 'pegboard');
    for (let i = 0; i < floor.length; i += 1) {
      for (let j = i + 1; j < floor.length; j += 1) {
        const a = footprint(floor[i].layout);
        const b = footprint(floor[j].layout);
        const overlap = a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
        expect(overlap, `${floor[i].storage.name} / ${floor[j].storage.name}`).toBe(false);
      }
    }
    for (const { layout } of scene.pieces) {
      const extent = layout.offset + layout.width;
      expect(extent).toBeLessThanOrEqual(layout.wall === 'back' ? scene.width : scene.depth);
    }
  });

  it('puts the bed on the left wall and mounts the pegboard above low furniture', () => {
    const scene = buildRoomScene(furniture, () => []);
    const bed = scene.pieces.find((p) => p.storage.id === 'bed')!;
    const pegboard = scene.pieces.find((p) => p.storage.id === 'p')!;
    expect(bed.layout.wall).toBe('left');
    expect(pegboard.layout.elevation).toBeGreaterThan(0);
    const below = scene.pieces.filter(
      (p) => p !== pegboard && p.layout.wall === pegboard.layout.wall &&
        p.layout.offset < pegboard.layout.offset + pegboard.layout.width && pegboard.layout.offset < p.layout.offset + p.layout.width,
    );
    for (const p of below) expect(p.layout.height).toBeLessThanOrEqual(pegboard.layout.elevation!);
  });

  it('prefers saved layouts and draft overrides over generated ones', () => {
    const saved = { ...templateLayout('cabinet'), wall: 'left' as const, offset: 10 };
    const draft = { ...templateLayout('desk'), offset: 3 };
    const scene = buildRoomScene([{ ...storage('s', '衣柜'), layout: saved }, storage('x', '衣柜')], () => [], { x: draft });
    expect(scene.pieces.find((p) => p.storage.id === 's')!.layout).toEqual(saved);
    expect(scene.pieces.find((p) => p.storage.id === 'x')!.layout.kind).toBe('desk');
  });
});

describe('furnitureFrame', () => {
  it('shows the side face that faces the viewer for any screen basis', () => {
    const back = templateLayout('dresser');
    const left = { ...templateLayout('bed'), wall: 'left' as const };
    expect(furnitureFrame(back).visibleEnd).toBe('right');
    expect(furnitureFrame(left).visibleEnd).toBe('left');
    const strip = furnitureFrame(left, { origin: [0, 0], U: [20, 0], D: [-5, 6], Z: [0, -20] });
    expect(strip.visibleEnd).toBe('right');
    expect(strip.P(1, 0, 1)).toEqual([20, -20]);
  });
});

describe('opened corner view', () => {
  it('widens the corner and keeps furniture facing out from its own wall', () => {
    expect(OPENED_CORNER_DEG).toBeGreaterThanOrEqual(135);
    const scene = buildRoomScene([storage('w', '衣柜'), storage('bed', '床')], () => []);
    const wardrobe = scene.pieces.find((p) => p.storage.id === 'w')!;
    const bed = scene.pieces.find((p) => p.storage.id === 'bed')!;
    expect(furnitureFrame(wardrobe.layout, openedBasis(wardrobe)).visibleEnd).toBe('right');
    expect(furnitureFrame(bed.layout, openedBasis(bed)).visibleEnd).toBe('left');
    // The bed's back edge sits on the left wall, which runs at the opened angle from the corner.
    const rad = (OPENED_CORNER_DEG * Math.PI) / 180;
    const s = bed.layout.offset + bed.layout.width;
    expect(openedBasis(bed).origin).toEqual(projectOpened(Math.cos(rad) * s, Math.sin(rad) * s, 0));
  });
});
