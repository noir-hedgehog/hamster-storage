import React from 'react';
import { Minus, Plus, Trash2, Wand2, RotateCcw } from 'lucide-react';
import type { Storage } from '../../types';
import type { CellKind, FurnitureCell, FurnitureColumn, FurnitureFinish, FurnitureKind, StorageLayout } from './layoutTypes';
import {
  CELL_KIND_LABELS,
  FINISH_LABELS,
  FURNITURE_KINDS,
  FURNITURE_TEMPLATES,
  gridColumns,
  isWallMounted,
  newId,
  templateLayout,
} from './furnitureCatalog';
import { finishSwatch } from './furnitureArt';

export const NEW_STORAGE = '__new__';

interface FurnitureEditorProps {
  furniture: Storage;
  draft: StorageLayout;
  onChange: (layout: StorageLayout) => void;
  name: string;
  onNameChange: (name: string) => void;
  childStorages: Storage[];
  wallLength: { back: number; left: number };
  wallHeight: number;
  saving: boolean;
  onSave: () => void;
  onCancel: () => void;
  onReset: () => void;
}

const fmt = (dm: number) => `${Math.round(dm * 10)} cm`;

function Stepper({ value, onChange, min = 0.25, step = 0.25 }: { value: number; onChange: (v: number) => void; min?: number; step?: number }) {
  return (
    <div className="inline-flex items-center rounded-full border border-gray-200 bg-white">
      <button type="button" aria-label="减小" className="p-1 text-gray-500 hover:text-mint-700" onClick={() => onChange(Math.max(min, +(value - step).toFixed(2)))}>
        <Minus className="h-3 w-3" />
      </button>
      <span className="w-8 text-center text-xs tabular-nums text-gray-700">{value.toFixed(value % 1 ? 2 : 0)}</span>
      <button type="button" aria-label="增大" className="p-1 text-gray-500 hover:text-mint-700" onClick={() => onChange(+(value + step).toFixed(2))}>
        <Plus className="h-3 w-3" />
      </button>
    </div>
  );
}

function Range({ label, value, min, max, step = 0.5, onChange, display }: { label: string; value: number; min: number; max: number; step?: number; onChange: (v: number) => void; display?: string }) {
  return (
    <label className="block">
      <div className="mb-1 flex items-center justify-between text-xs text-gray-600">
        <span>{label}</span>
        <span className="tabular-nums text-gray-500">{display ?? fmt(value)}</span>
      </div>
      <input type="range" className="cozy-range w-full" min={min} max={Math.max(min, max)} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  );
}

function Section({ title, children, action }: { title: string; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-gray-200/80 bg-white/70 p-3">
      <div className="mb-2 flex items-center justify-between">
        <h4 className="text-xs font-semibold tracking-wide text-gray-500">{title}</h4>
        {action}
      </div>
      {children}
    </section>
  );
}

function collectBindings(columns: FurnitureColumn[]) {
  return columns.flatMap((c) => c.cells.map((cell) => cell.storageId)).filter((id): id is string => !!id && id !== NEW_STORAGE);
}

/** Keeps existing compartment bindings, in order, when the grid shape changes. */
function rebind(columns: FurnitureColumn[], previous: FurnitureColumn[]) {
  const queue = collectBindings(previous);
  return columns.map((col) => ({ ...col, cells: col.cells.map((cell) => ({ ...cell, storageId: cell.storageId ?? queue.shift() })) }));
}

export function FurnitureEditor({
  furniture,
  draft,
  onChange,
  name,
  onNameChange,
  childStorages,
  wallLength,
  wallHeight,
  saving,
  onSave,
  onCancel,
  onReset,
}: FurnitureEditorProps) {
  const [gridCols, setGridCols] = React.useState(Math.max(1, draft.columns.length));
  const [gridRows, setGridRows] = React.useState(Math.max(1, draft.columns[0]?.cells.length ?? 1));
  const [gridKind, setGridKind] = React.useState<CellKind>(draft.columns[0]?.cells[0]?.kind ?? 'open');

  const set = (patch: Partial<StorageLayout>) => onChange({ ...draft, ...patch });
  const setColumns = (columns: FurnitureColumn[]) => set({ columns });
  const updateColumn = (ci: number, patch: Partial<FurnitureColumn>) =>
    setColumns(draft.columns.map((c, i) => (i === ci ? { ...c, ...patch } : c)));
  const updateCell = (ci: number, ri: number, patch: Partial<FurnitureCell>) =>
    updateColumn(ci, { cells: draft.columns[ci].cells.map((cell, i) => (i === ri ? { ...cell, ...patch } : cell)) });

  const changeKind = (kind: FurnitureKind) => {
    const t = templateLayout(kind);
    onChange({
      ...t,
      finish: draft.finish,
      wall: isWallMounted(t) ? t.wall : draft.wall,
      offset: draft.offset,
      columns: rebind(t.columns, draft.columns),
    });
  };

  const wallMounted = isWallMounted(draft);
  const maxOffset = Math.max(0, wallLength[draft.wall] - draft.width);
  const bindingOptions = childStorages;

  return (
    <div className="flex h-full flex-col">
      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        <label className="block">
          <span className="mb-1 block text-xs text-gray-500">家具名称</span>
          <input
            value={name}
            onChange={(e) => onNameChange(e.target.value)}
            className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm ring-mint"
          />
        </label>

        <Section title="家具类型">
          <div className="grid grid-cols-4 gap-1.5">
            {FURNITURE_KINDS.map((kind) => (
              <button
                key={kind}
                type="button"
                onClick={() => changeKind(kind)}
                className={`rounded-xl border px-1 py-1.5 text-xs transition-colors ${
                  draft.kind === kind ? 'border-mint-400 bg-mint-100 text-mint-800' : 'border-gray-200 bg-white text-gray-600 hover:border-mint-300'
                }`}
              >
                {FURNITURE_TEMPLATES[kind].label}
              </button>
            ))}
          </div>
          <div className="mt-3 flex items-center gap-2">
            {(Object.keys(FINISH_LABELS) as FurnitureFinish[]).map((f) => (
              <button
                key={f}
                type="button"
                title={FINISH_LABELS[f]}
                onClick={() => set({ finish: f })}
                className={`flex items-center gap-1 rounded-full border px-2 py-1 text-xs ${
                  (draft.finish ?? 'pine') === f ? 'border-mint-400 bg-mint-50 text-mint-800' : 'border-gray-200 text-gray-600'
                }`}
              >
                <span className="h-3.5 w-3.5 rounded-full border border-black/10" style={{ background: finishSwatch(f) }} />
                {FINISH_LABELS[f]}
              </button>
            ))}
          </div>
        </Section>

        <Section title="摆放位置">
          <div className="mb-3 grid grid-cols-2 gap-1.5">
            {(['back', 'left'] as const).map((wall) => (
              <button
                key={wall}
                type="button"
                onClick={() => set({ wall, offset: Math.min(draft.offset, Math.max(0, wallLength[wall] - draft.width)) })}
                className={`rounded-xl border px-2 py-1.5 text-xs ${draft.wall === wall ? 'border-mint-400 bg-mint-100 text-mint-800' : 'border-gray-200 bg-white text-gray-600'}`}
              >
                {wall === 'back' ? '靠后墙' : '靠左墙'}
              </button>
            ))}
          </div>
          <div className="space-y-3">
            <Range label="离墙角距离" value={Math.min(draft.offset, maxOffset)} min={0} max={maxOffset} onChange={(offset) => set({ offset })} />
            {wallMounted && (
              <Range label="离地高度" value={draft.elevation ?? 0} min={0} max={wallHeight - draft.height} onChange={(elevation) => set({ elevation })} />
            )}
          </div>
        </Section>

        <Section title="尺寸">
          <div className="space-y-3">
            <Range label="宽" value={draft.width} min={2} max={Math.max(30, draft.width)} onChange={(width) => set({ width })} />
            <Range label="深" value={draft.depth} min={0.4} max={Math.max(24, draft.depth)} onChange={(depth) => set({ depth })} />
            <Range label="高" value={draft.height} min={1} max={wallHeight - (draft.elevation ?? 0)} onChange={(height) => set({ height })} />
          </div>
        </Section>

        <Section title="收纳格">
          <div className="mb-3 flex flex-wrap items-center gap-2 rounded-xl bg-mint-50 p-2 text-xs text-gray-600">
            <span>快速生成</span>
            <input aria-label="列数" type="number" min={1} max={8} value={gridCols} onChange={(e) => setGridCols(Number(e.target.value))} className="w-12 rounded-lg border border-gray-200 px-1.5 py-1" />
            <span>列 ×</span>
            <input aria-label="行数" type="number" min={1} max={10} value={gridRows} onChange={(e) => setGridRows(Number(e.target.value))} className="w-12 rounded-lg border border-gray-200 px-1.5 py-1" />
            <span>行</span>
            <select aria-label="格子类型" value={gridKind} onChange={(e) => setGridKind(e.target.value as CellKind)} className="rounded-lg border border-gray-200 px-1.5 py-1">
              {(Object.keys(CELL_KIND_LABELS) as CellKind[]).map((k) => (
                <option key={k} value={k}>{CELL_KIND_LABELS[k]}</option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setColumns(rebind(gridColumns(Math.min(8, gridCols), Math.min(10, gridRows), gridKind), draft.columns))}
              className="ml-auto inline-flex items-center gap-1 rounded-lg px-2 py-1 btn-mint"
            >
              <Wand2 className="h-3 w-3" />
              生成
            </button>
          </div>

          <div className="space-y-2">
            {draft.columns.map((col, ci) => (
              <div key={col.id} className="rounded-xl border border-gray-200 bg-gray-50/70 p-2">
                <div className="mb-1.5 flex items-center gap-2 text-xs text-gray-600">
                  <span className="font-medium text-gray-700">第 {ci + 1} 列</span>
                  <span className="ml-auto">宽度比例</span>
                  <Stepper value={col.size} onChange={(size) => updateColumn(ci, { size })} />
                  <button type="button" aria-label="删除这一列" className="p-1 text-gray-400 hover:text-red-500" onClick={() => setColumns(draft.columns.filter((_, i) => i !== ci))}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="space-y-1.5">
                  {col.cells.map((cell, ri) => (
                    <div key={cell.id} className="flex flex-wrap items-center gap-1.5 rounded-lg bg-white p-1.5">
                      <select
                        aria-label="格子类型"
                        value={cell.kind}
                        onChange={(e) => updateCell(ci, ri, { kind: e.target.value as CellKind })}
                        className="rounded-md border border-gray-200 px-1 py-0.5 text-xs"
                      >
                        {(Object.keys(CELL_KIND_LABELS) as CellKind[]).map((k) => (
                          <option key={k} value={k}>{CELL_KIND_LABELS[k]}</option>
                        ))}
                      </select>
                      <Stepper value={cell.size} onChange={(size) => updateCell(ci, ri, { size })} />
                      <select
                        aria-label="关联收纳位置"
                        value={cell.storageId ?? ''}
                        onChange={(e) => updateCell(ci, ri, { storageId: e.target.value || undefined })}
                        className="min-w-0 flex-1 rounded-md border border-gray-200 px-1 py-0.5 text-xs"
                      >
                        <option value="">未关联</option>
                        <option value={furniture.id}>{furniture.name}（整件）</option>
                        {bindingOptions.map((s) => (
                          <option key={s.id} value={s.id}>{s.name}</option>
                        ))}
                        <option value={NEW_STORAGE}>＋ 新建收纳位置</option>
                      </select>
                      <button type="button" aria-label="删除格子" className="p-0.5 text-gray-400 hover:text-red-500" onClick={() => updateColumn(ci, { cells: col.cells.filter((_, i) => i !== ri) })}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => updateColumn(ci, { cells: [...col.cells, { id: newId('cell'), kind: col.cells.at(-1)?.kind ?? 'open', size: 1 }] })}
                  className="mt-1.5 inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-mint-700 hover:bg-mint-100"
                >
                  <Plus className="h-3 w-3" /> 添加格子
                </button>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setColumns([...draft.columns, { id: newId('col'), size: 1, cells: [{ id: newId('cell'), kind: 'open', size: 1 }] }])}
            className="mt-2 inline-flex w-full items-center justify-center gap-1 rounded-xl border border-dashed border-mint-300 px-2 py-1.5 text-xs text-mint-700 hover:bg-mint-50"
          >
            <Plus className="h-3 w-3" /> 添加一列
          </button>
        </Section>
      </div>

      <div className="flex items-center gap-2 border-t border-gray-200/70 bg-white/60 p-3">
        <button type="button" onClick={onReset} className="inline-flex items-center gap-1 rounded-xl px-2.5 py-2 text-xs text-gray-500 hover:bg-gray-100" title="清除自定义，恢复自动布局">
          <RotateCcw className="h-3.5 w-3.5" /> 自动布局
        </button>
        <button type="button" onClick={onCancel} className="ml-auto rounded-xl border border-gray-200 px-3 py-2 text-sm text-gray-600 hover:bg-gray-50">
          取消
        </button>
        <button type="button" disabled={saving} onClick={onSave} className="rounded-xl px-4 py-2 text-sm btn-mint disabled:opacity-60">
          {saving ? '保存中…' : '保存'}
        </button>
      </div>
    </div>
  );
}
