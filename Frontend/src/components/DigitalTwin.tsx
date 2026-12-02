import React, { useMemo, useState } from 'react';
import { useStorage } from '../contexts/StorageContext';
import { X, Layers, Plus, ZoomIn, ZoomOut, Maximize2, Pencil, Home, List, Sparkles, ChevronRight, Box, GalleryHorizontal, BookOpen } from 'lucide-react';
import type { Storage } from '../types';
import { IsoRoom } from './room/IsoRoom';
import { StripRoom } from './room/StripRoom';
import { OpenedRoom } from './room/OpenedRoom';
import { buildRoomScene } from './room/roomScene';
import { FurnitureEditor, NEW_STORAGE } from './room/FurnitureEditor';
import { CELL_KIND_LABELS, FURNITURE_KINDS, FURNITURE_TEMPLATES } from './room/furnitureCatalog';
import type { FurnitureCell, StorageLayout } from './room/layoutTypes';
import { DigitalTwinListView } from './room/DigitalTwinListView';
import { ItemCard } from './room/ItemCard';

interface DigitalTwinProps {
  onClose: () => void;
}

type Selection = { furnitureId: string; cellId: string | null } | null;
type RoomMode = 'iso' | 'strip' | 'opened';

const ROOM_MODES: { key: RoomMode; label: string; Icon: typeof Box }[] = [
  { key: 'iso', label: '立体角落', Icon: Box },
  { key: 'strip', label: '2D 横版', Icon: GalleryHorizontal },
  { key: 'opened', label: '展开角落', Icon: BookOpen },
];
const ROOM_MODE_KEY = 'digitalTwin.roomMode';

function readRoomMode(): RoomMode {
  try {
    const saved = localStorage.getItem(ROOM_MODE_KEY);
    if (saved === 'box') return 'opened';
    return saved === 'strip' || saved === 'opened' ? saved : 'iso';
  } catch {
    return 'iso';
  }
}
type Editing = { furnitureId: string; draft: StorageLayout; name: string } | null;

export function DigitalTwin({ onClose }: DigitalTwinProps) {
  const { locations, rooms, storages, items, addStorage, updateStorage } = useStorage();
  const [view, setView] = useState<'room' | 'list'>('room');
  const [locationId, setLocationId] = useState<string | null>(() => locations.find((l) => rooms.some((r) => r.locationId === l.id))?.id ?? locations[0]?.id ?? null);
  const [pickedRoomId, setRoomId] = useState<string | null>(null);
  const [selection, setSelection] = useState<Selection>(null);
  const [editing, setEditing] = useState<Editing>(null);
  const [zoom, setZoom] = useState(1);
  const [roomMode, setRoomModeState] = useState<RoomMode>(readRoomMode);
  const setRoomMode = (mode: RoomMode) => {
    setRoomModeState(mode);
    setZoom(1);
    try {
      localStorage.setItem(ROOM_MODE_KEY, mode);
    } catch {
      // Storage can be unavailable (private mode); the choice then lasts for this session only.
    }
  };
  const [addOpen, setAddOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const locationRooms = useMemo(() => rooms.filter((r) => r.locationId === locationId), [rooms, locationId]);

  const roomId = useMemo(() => {
    if (pickedRoomId && locationRooms.some((r) => r.id === pickedRoomId)) return pickedRoomId;
    const withFurniture = locationRooms.find((r) => storages.some((s) => s.roomId === r.id));
    return withFurniture?.id ?? locationRooms[0]?.id ?? null;
  }, [locationRooms, pickedRoomId, storages]);

  const childrenOf = useMemo(() => {
    const map = new Map<string, Storage[]>();
    for (const s of storages) {
      if (!s.parentStorageId) continue;
      map.set(s.parentStorageId, [...(map.get(s.parentStorageId) ?? []), s]);
    }
    return (id: string) => map.get(id) ?? [];
  }, [storages]);

  const counts = useMemo(() => {
    const out: Record<string, number> = {};
    for (const item of items) out[item.storageId] = (out[item.storageId] ?? 0) + 1;
    return out;
  }, [items]);

  const totalCount = (id: string): number => (counts[id] ?? 0) + childrenOf(id).reduce((n, c) => n + totalCount(c.id), 0);

  const furniture = useMemo(() => storages.filter((s) => s.roomId === roomId && !s.parentStorageId), [storages, roomId]);
  const overrides = useMemo(() => (editing ? { [editing.furnitureId]: editing.draft } : {}), [editing]);
  const scene = useMemo(() => buildRoomScene(furniture, childrenOf, overrides), [furniture, childrenOf, overrides]);

  const stats = useMemo(
    () => [
      { label: '地点', value: locations.length },
      { label: '房间', value: rooms.length },
      { label: '收纳位', value: storages.length },
      { label: '物品种类', value: items.length },
      { label: '总数量', value: items.reduce((n, i) => n + i.quantity, 0) },
      { label: '总价值', value: `¥${items.reduce((n, i) => n + (i.price || 0) * i.quantity, 0).toFixed(0)}` },
    ],
    [locations, rooms, storages, items],
  );

  const selectedPiece = selection ? scene.pieces.find((p) => p.storage.id === selection.furnitureId) : undefined;
  const selectedCell = selectedPiece && selection?.cellId
    ? selectedPiece.layout.columns.flatMap((c, ci) => c.cells.map((cell, ri) => ({ cell, ci, ri }))).find((x) => x.cell.id === selection.cellId)
    : undefined;
  const storageById = (id?: string) => (id ? storages.find((s) => s.id === id) : undefined);
  const cellLabel = (cell: FurnitureCell, ci: number, ri: number) => storageById(cell.storageId)?.name ?? `${CELL_KIND_LABELS[cell.kind]} ${ci + 1}-${ri + 1}`;

  const startEditing = (furnitureId: string, draft?: StorageLayout, name?: string) => {
    const piece = scene.pieces.find((p) => p.storage.id === furnitureId);
    const layout = draft ?? piece?.layout;
    if (!layout) return;
    setEditing({ furnitureId, draft: structuredClone(layout), name: name ?? piece?.storage.name ?? '' });
    setSelection({ furnitureId, cellId: null });
  };

  const addFurniture = async (kind: keyof typeof FURNITURE_TEMPLATES) => {
    if (!roomId) return;
    setAddOpen(false);
    const created = await addStorage({ name: FURNITURE_TEMPLATES[kind].label, type: 'storage', roomId });
    const next = buildRoomScene([...furniture, created], childrenOf);
    const piece = next.pieces.find((p) => p.storage.id === created.id);
    if (piece) startEditing(created.id, piece.layout, created.name);
  };

  const saveEditing = async () => {
    if (!editing || !roomId) return;
    const target = storages.find((s) => s.id === editing.furnitureId);
    if (!target) return;
    setSaving(true);
    try {
      const name = editing.name.trim() || target.name;
      let index = childrenOf(target.id).length;
      const columns = [];
      for (const col of editing.draft.columns) {
        const cells = [];
        for (const cell of col.cells) {
          if (cell.storageId === NEW_STORAGE) {
            index += 1;
            const created = await addStorage({ name: `${name}·${CELL_KIND_LABELS[cell.kind]}${index}`, type: 'storage', roomId, parentStorageId: target.id });
            cells.push({ ...cell, storageId: created.id });
          } else {
            cells.push(cell);
          }
        }
        columns.push({ ...col, cells });
      }
      await updateStorage(target.id, { name: name !== target.name ? name : undefined, layout: { ...editing.draft, columns } });
      setEditing(null);
    } finally {
      setSaving(false);
    }
  };

  const resetLayout = async () => {
    if (!editing) return;
    setSaving(true);
    try {
      await updateStorage(editing.furnitureId, { layout: null });
      setEditing(null);
    } finally {
      setSaving(false);
    }
  };

  const editingStorage = editing ? storages.find((s) => s.id === editing.furnitureId) : undefined;

  const panel = (() => {
    if (editing && editingStorage) {
      return (
        <FurnitureEditor
          key={editing.furnitureId}
          furniture={editingStorage}
          draft={editing.draft}
          onChange={(draft) => setEditing({ ...editing, draft })}
          name={editing.name}
          onNameChange={(name) => setEditing({ ...editing, name })}
          childStorages={childrenOf(editingStorage.id)}
          wallLength={{ back: scene.width, left: scene.depth }}
          wallHeight={scene.height}
          saving={saving}
          onSave={saveEditing}
          onCancel={() => setEditing(null)}
          onReset={resetLayout}
        />
      );
    }

    if (selectedPiece && selectedCell) {
      const bound = storageById(selectedCell.cell.storageId);
      const cellItems = bound ? items.filter((i) => i.storageId === bound.id) : [];
      return (
        <div className="p-4">
          <div className="mb-1 flex items-center gap-1 text-xs text-gray-500">
            <button className="hover:text-mint-700" onClick={() => setSelection({ furnitureId: selectedPiece.storage.id, cellId: null })}>{selectedPiece.storage.name}</button>
            <ChevronRight className="h-3 w-3" />
            <span>{CELL_KIND_LABELS[selectedCell.cell.kind]}</span>
          </div>
          <h3 className="mb-3 text-lg font-semibold text-gray-900">{cellLabel(selectedCell.cell, selectedCell.ci, selectedCell.ri)}</h3>
          {bound ? (
            cellItems.length > 0 ? (
              <div className="space-y-2.5">{cellItems.map((item) => <ItemCard key={item.id} item={item} />)}</div>
            ) : (
              <EmptyNote text="这个收纳格还是空的" />
            )
          ) : (
            <div className="rounded-2xl border border-dashed border-mint-300 bg-mint-50/60 p-4 text-sm text-gray-600">
              这个收纳格还没有关联收纳位置。
              <button className="mt-3 flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs btn-mint" onClick={() => startEditing(selectedPiece.storage.id)}>
                <Pencil className="h-3.5 w-3.5" /> 去关联
              </button>
            </div>
          )}
        </div>
      );
    }

    if (selectedPiece) {
      const own = items.filter((i) => i.storageId === selectedPiece.storage.id);
      return (
        <div className="p-4">
          <div className="mb-3 flex items-start justify-between gap-2">
            <div>
              <p className="text-xs text-gray-500">{FURNITURE_TEMPLATES[selectedPiece.layout.kind].label}</p>
              <h3 className="text-lg font-semibold text-gray-900">{selectedPiece.storage.name}</h3>
            </div>
            <button className="flex shrink-0 items-center gap-1 rounded-xl px-3 py-1.5 text-xs btn-mint" onClick={() => startEditing(selectedPiece.storage.id)}>
              <Pencil className="h-3.5 w-3.5" /> 定制
            </button>
          </div>
          <h4 className="mb-2 text-xs font-semibold text-gray-500">收纳格</h4>
          <div className="mb-4 grid grid-cols-2 gap-2">
            {selectedPiece.layout.columns.flatMap((col, ci) =>
              col.cells.map((cell, ri) => (
                <button
                  key={cell.id}
                  onClick={() => setSelection({ furnitureId: selectedPiece.storage.id, cellId: cell.id })}
                  className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-left text-xs transition-colors hover:border-mint-300 hover:bg-mint-50"
                >
                  <span className="block truncate font-medium text-gray-800">{cellLabel(cell, ci, ri)}</span>
                  <span className="text-gray-500">{CELL_KIND_LABELS[cell.kind]} · {cell.storageId ? `${counts[cell.storageId] ?? 0} 件` : '未关联'}</span>
                </button>
              )),
            )}
          </div>
          {own.length > 0 && (
            <>
              <h4 className="mb-2 text-xs font-semibold text-gray-500">直接放在这里</h4>
              <div className="space-y-2.5">{own.map((item) => <ItemCard key={item.id} item={item} />)}</div>
            </>
          )}
        </div>
      );
    }

    return (
      <div className="p-4">
        <div className="mb-4 flex items-center gap-3 rounded-2xl bg-mint-50 p-3">
          <span className="cozy-gingham flex h-9 w-9 shrink-0 items-center justify-center rounded-xl">
            <Sparkles className="h-4 w-4 text-mint-700" />
          </span>
          <p className="text-xs leading-relaxed text-gray-600">点一点房间里的抽屉、格子和挂衣杆，就能看到里面放了什么。选中家具后可以定制它的收纳格。</p>
        </div>
        <h4 className="mb-2 text-xs font-semibold text-gray-500">房间里的家具</h4>
        {scene.pieces.length === 0 ? (
          <EmptyNote text="这个房间还没有家具，点右上角「添加家具」开始布置吧" />
        ) : (
          <div className="space-y-2">
            {scene.pieces.map((p) => (
              <button
                key={p.storage.id}
                onClick={() => setSelection({ furnitureId: p.storage.id, cellId: null })}
                className="flex w-full items-center justify-between rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-left transition-colors hover:border-mint-300 hover:bg-mint-50"
              >
                <span>
                  <span className="block text-sm font-medium text-gray-800">{p.storage.name}</span>
                  <span className="text-xs text-gray-500">{FURNITURE_TEMPLATES[p.layout.kind].label} · {p.layout.columns.reduce((n, c) => n + c.cells.length, 0)} 个收纳格</span>
                </span>
                <span className="rounded-full bg-mint-50 px-2 py-0.5 text-xs text-mint-700">{totalCount(p.storage.id)} 件</span>
              </button>
            ))}
          </div>
        )}
      </div>
    );
  })();

  return (
    <div className="fixed inset-0 z-50 flex items-stretch justify-center bg-black/40 sm:items-center sm:p-4">
      <div className="glass-modal flex h-full w-full max-w-7xl flex-col overflow-hidden rounded-none sm:h-[92vh] sm:rounded-3xl">
        <div className="border-b border-gray-200/70 px-4 pb-3 pt-4 sm:px-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <span className="cozy-gingham flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl shadow-sm">
                <Layers className="h-5 w-5 text-mint-700" />
              </span>
              <div className="min-w-0">
                <h2 className="truncate text-lg font-semibold text-gray-900 sm:text-xl">数字孪生视图</h2>
                <p className="hidden text-xs text-gray-500 sm:block">像看小房子一样，查看每个收纳格里的物品</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex rounded-2xl bg-gray-100 p-1 text-xs">
                {([
                  ['room', '房间', Home],
                  ['list', '列表', List],
                ] as const).map(([key, label, Icon]) => (
                  <button
                    key={key}
                    onClick={() => setView(key)}
                    className={`flex items-center gap-1 rounded-xl px-2.5 py-1.5 transition-colors ${view === key ? 'bg-white text-mint-800 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {label}
                  </button>
                ))}
              </div>
              <button onClick={onClose} aria-label="关闭" className="rounded-xl p-2 transition-colors hover:bg-gray-100">
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>
          <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
            {stats.map((s) => (
              <div key={s.label} className="shrink-0 rounded-2xl border border-gray-200/70 bg-white/80 px-3 py-1.5">
                <span className="text-sm font-semibold text-mint-700">{s.value}</span>
                <span className="ml-1.5 text-xs text-gray-500">{s.label}</span>
              </div>
            ))}
          </div>
        </div>

        {view === 'list' ? (
          <div className="min-h-0 flex-1">
            <DigitalTwinListView />
          </div>
        ) : (
          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto lg:flex-row lg:overflow-hidden">
            <div className="flex min-w-0 flex-col lg:flex-1">
              <div className="flex flex-wrap items-center gap-2 px-4 py-2.5 sm:px-6">
                <div className="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto">
                {locations.length > 1 && (
                  <select
                    aria-label="选择地点"
                    value={locationId ?? ''}
                    onChange={(e) => { setLocationId(e.target.value); setSelection(null); setEditing(null); }}
                    className="shrink-0 rounded-xl border border-gray-200 px-2 py-1.5 text-sm ring-mint"
                  >
                    {locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
                  </select>
                )}
                {locationRooms.map((room) => (
                  <button
                    key={room.id}
                    data-room-tab={room.id}
                    onClick={() => { setRoomId(room.id); setSelection(null); setEditing(null); }}
                    className={`shrink-0 rounded-full border px-3.5 py-1.5 text-sm transition-colors ${
                      roomId === room.id ? 'border-mint-400 bg-mint-100 text-mint-800 shadow-sm' : 'border-gray-200 bg-white/80 text-gray-600 hover:border-mint-300'
                    }`}
                  >
                    {room.name}
                  </button>
                ))}
                </div>
                <div className="order-last flex w-full shrink-0 justify-between rounded-2xl bg-gray-100 p-1 text-xs sm:order-none sm:w-auto" role="tablist" aria-label="房间视图">
                  {ROOM_MODES.map(({ key, label, Icon }) => (
                    <button
                      key={key}
                      role="tab"
                      aria-selected={roomMode === key}
                      data-room-mode-button={key}
                      onClick={() => setRoomMode(key)}
                      className={`flex flex-1 items-center justify-center gap-1 rounded-xl px-2.5 py-1.5 whitespace-nowrap transition-colors sm:flex-none ${roomMode === key ? 'bg-white text-mint-800 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      {label}
                    </button>
                  ))}
                </div>
                <div className="relative shrink-0">
                  <button
                    disabled={!roomId}
                    onClick={() => setAddOpen((o) => !o)}
                    className="flex items-center gap-1 rounded-xl px-3 py-1.5 text-sm btn-mint disabled:opacity-50"
                  >
                    <Plus className="h-4 w-4" /> 添加家具
                  </button>
                  {addOpen && (
                    <div className="absolute right-0 top-full z-20 mt-2 grid w-64 grid-cols-3 gap-1.5 rounded-2xl border border-gray-200 bg-white p-2 shadow-lg">
                      {FURNITURE_KINDS.map((kind) => (
                        <button key={kind} onClick={() => addFurniture(kind)} className="rounded-xl px-2 py-2 text-xs text-gray-700 hover:bg-mint-50 hover:text-mint-800">
                          {FURNITURE_TEMPLATES[kind].label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="relative mx-3 mb-3 aspect-[10/9] min-h-[280px] overflow-hidden rounded-3xl border border-gray-200/70 cozy-scene sm:mx-6 lg:mb-6 lg:aspect-auto lg:flex-1">
                {roomId ? (
                  <div className="h-full w-full overflow-auto" data-room-mode={roomMode}>
                    {(() => {
                      const viewProps = {
                        scene,
                        counts,
                        selectedFurnitureId: selection?.furnitureId ?? null,
                        selectedCellId: selection?.cellId ?? null,
                        onSelectFurniture: (id: string) => !editing && setSelection({ furnitureId: id, cellId: null }),
                        onSelectCell: (furnitureId: string, cellId: string) => !editing && setSelection({ furnitureId, cellId }),
                        onClearSelection: () => !editing && setSelection(null),
                        className: 'block',
                      };
                      if (roomMode === 'strip') {
                        // Height-driven so the strip keeps its proportions and scrolls sideways on narrow screens.
                        return <StripRoom {...viewProps} style={{ height: `${zoom * 100}%`, width: 'auto', maxWidth: 'none' }} />;
                      }
                      const size = { width: `${zoom * 100}%`, height: `${zoom * 100}%` };
                      return roomMode === 'opened' ? <OpenedRoom {...viewProps} style={size} /> : <IsoRoom {...viewProps} style={size} />;
                    })()}
                  </div>
                ) : (
                  <div className="flex h-full items-center justify-center p-6 text-center text-sm text-gray-500">还没有房间，先在「储物空间」里添加一个房间吧</div>
                )}
                <div className="absolute bottom-3 right-3 flex flex-col gap-1 rounded-2xl border border-gray-200/70 bg-white/85 p-1 shadow-sm backdrop-blur">
                  <button aria-label="放大" className="rounded-xl p-1.5 text-gray-600 hover:bg-mint-50" onClick={() => setZoom((z) => Math.min(2.5, +(z + 0.25).toFixed(2)))}><ZoomIn className="h-4 w-4" /></button>
                  <button aria-label="缩小" className="rounded-xl p-1.5 text-gray-600 hover:bg-mint-50" onClick={() => setZoom((z) => Math.max(1, +(z - 0.25).toFixed(2)))}><ZoomOut className="h-4 w-4" /></button>
                  <button aria-label="适应窗口" className="rounded-xl p-1.5 text-gray-600 hover:bg-mint-50" onClick={() => setZoom(1)}><Maximize2 className="h-4 w-4" /></button>
                </div>
              </div>
            </div>

            <aside className="border-t border-gray-200/70 bg-white/40 lg:w-[360px] lg:shrink-0 lg:overflow-y-auto lg:border-l lg:border-t-0">
              {panel}
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}

function EmptyNote({ text }: { text: string }) {
  return <p className="rounded-2xl bg-gray-50 px-4 py-6 text-center text-sm text-gray-400">{text}</p>;
}
