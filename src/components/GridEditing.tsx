import React, { useEffect, useRef, useState } from 'react';
import { ClipboardPaste, Copy, Eraser, MousePointerSquareDashed, Paintbrush, RefreshCw, Undo2 } from 'lucide-react';

/**
 * Shared cell editing for Hızlı Liste and the team schedule: the same stamps,
 * selection, row copy / paste, undo and keyboard shortcuts on both screens.
 *
 * - drag: select a range (with a stamp chosen, the range is stamped on release)
 * - Shift+click: range from the last cell
 * - Ctrl/Cmd+click or "Çoklu Seç": pick cells one by one
 * - stamp button: applies to the selection, otherwise becomes the active stamp
 * - Ctrl+C / Ctrl+V: copy the selected row / paste it to the selected rows
 * - Ctrl+Z: undo (edits and "Çizelgeyi Yenile" alike), Esc: clear selection and stamp
 */

export type GridStamp = string; // a cell code, or 'CLEAR'
export interface GridPos {
  r: number;
  c: number;
}

export interface GridEditingOptions<V, S> {
  rows: number;
  cols: number;
  /** id of the element that must be on the page for the keyboard shortcuts */
  scopeId: string;
  rowName: (r: number) => string;
  stampLabel: (st: GridStamp) => string;
  /** Cell value a stamp writes (null clears) */
  stampValue: (st: GridStamp) => V | null;
  /** Current row, as copied */
  readRow: (r: number) => (V | null)[];
  /** Writes many cells at once (one undo step is recorded before) */
  write: (updates: { r: number; c: number; value: V | null }[]) => void;
  snapshot: () => S;
  restore: (s: S) => void;
  /** Plain click on a cell with no stamp and no selection mode */
  onOpen: (pos: GridPos, e: React.MouseEvent<HTMLElement>) => void;
  /** Is a cell editor open (Esc closes it first) */
  editorOpen?: boolean;
  onCloseEditor?: () => void;
  /** Changes when the grid shows another list: selection is dropped */
  resetKey?: string;
}

export function useGridEditing<V, S>(o: GridEditingOptions<V, S>) {
  const [stamp, setStamp] = useState<GridStamp | null>(null);
  const [multi, setMulti] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [anchor, setAnchor] = useState<GridPos | null>(null);
  const [rowClip, setRowClip] = useState<{ name: string; row: number; cells: (V | null)[] } | null>(null);
  const [undoStack, setUndoStack] = useState<{ label: string; snap: S }[]>([]);
  const [flash, setFlash] = useState('');
  const drag = useRef<{ r: number; c: number; moved: boolean } | null>(null);
  const suppressClick = useRef(false);

  const keyOf = (r: number, c: number) => `${r}:${c}`;
  const parseKey = (k: string): GridPos => {
    const [r, c] = k.split(':').map(Number);
    return { r, c };
  };
  const rectKeys = (a: GridPos, b: GridPos) => {
    const out: string[] = [];
    for (let r = Math.min(a.r, b.r); r <= Math.max(a.r, b.r); r++)
      for (let c = Math.min(a.c, b.c); c <= Math.max(a.c, b.c); c++) out.push(keyOf(r, c));
    return out;
  };
  const say = (msg: string) => {
    setFlash(msg);
    window.setTimeout(() => setFlash((m) => (m === msg ? '' : m)), 2800);
  };

  /** Runs a change as one undo step; fn returns false when nothing changed. */
  const commit = (label: string, fn: () => boolean | void) => {
    const snap = o.snapshot();
    if (fn() === false) return false;
    setUndoStack((st) => [...st.slice(-29), { label, snap }]);
    return true;
  };

  const undo = () => {
    const last = undoStack[undoStack.length - 1];
    if (!last) {
      say('Geri alınacak işlem yok.');
      return;
    }
    setUndoStack((st) => st.slice(0, -1));
    o.restore(last.snap);
    say(`Geri alındı: ${last.label}`);
  };

  const applyStamp = (keys: string[], st: GridStamp) => {
    const targets = keys.map(parseKey).filter(({ r, c }) => r >= 0 && r < o.rows && c >= 0 && c < o.cols);
    if (targets.length === 0) return;
    const label = `${o.stampLabel(st)} (${targets.length} hücre)`;
    commit(label, () => o.write(targets.map(({ r, c }) => ({ r, c, value: o.stampValue(st) }))));
    say(`${label} uygulandı.`);
  };

  const clearSelection = () => setSelected(new Set());

  const onStampButton = (st: GridStamp) => {
    if (selected.size > 0) {
      applyStamp([...selected], st);
      clearSelection();
      return;
    }
    setStamp((cur) => (cur === st ? null : st));
  };

  const sourceRow = (): number | null => {
    const rows = new Set([...selected].map((k) => parseKey(k).r));
    if (rows.size === 1) return [...rows][0];
    return anchor ? anchor.r : null;
  };

  const copyRow = () => {
    const r = sourceRow();
    if (r === null || r >= o.rows) {
      say('Kopyalamak için bir kişinin satırından hücre seçin.');
      return;
    }
    setRowClip({ name: o.rowName(r), row: r, cells: o.readRow(r) });
    say(`${o.rowName(r)} satırı kopyalandı.`);
  };

  const pasteRow = () => {
    if (!rowClip) {
      say('Önce bir satır kopyalayın.');
      return;
    }
    const rows = new Set([...selected].map((k) => parseKey(k).r));
    if (rows.size === 0 && anchor) rows.add(anchor.r);
    rows.delete(rowClip.row);
    if (rows.size === 0) {
      say('Yapıştırmak için başka bir kişinin satırından hücre seçin.');
      return;
    }
    const updates: { r: number; c: number; value: V | null }[] = [];
    rows.forEach((r) => {
      for (let c = 0; c < o.cols; c++) updates.push({ r, c, value: rowClip.cells[c] ?? null });
    });
    commit(`Satır yapıştırma (${rows.size} kişi)`, () => o.write(updates));
    say(`${rowClip.name} satırı ${rows.size} kişiye yapıştırıldı.`);
    clearSelection();
  };

  const toggle = (k: string) =>
    setSelected((cur) => {
      const next = new Set(cur);
      if (next.has(k)) next.delete(k);
      else next.add(k);
      return next;
    });

  const onCellClick = (e: React.MouseEvent<HTMLElement>, r: number, c: number) => {
    if (suppressClick.current) {
      suppressClick.current = false;
      return;
    }
    const k = keyOf(r, c);
    if (e.shiftKey && anchor) {
      const keys = rectKeys(anchor, { r, c });
      if (stamp) applyStamp(keys, stamp);
      else setSelected(new Set(keys));
      return;
    }
    setAnchor({ r, c });
    if (multi || e.ctrlKey || e.metaKey) {
      toggle(k);
      return;
    }
    if (stamp) {
      applyStamp([k], stamp);
      return;
    }
    clearSelection();
    o.onOpen({ r, c }, e);
  };

  const onCellPointerDown = (e: React.PointerEvent<HTMLElement>, r: number, c: number) => {
    if (e.pointerType !== 'mouse' || e.button !== 0 || e.shiftKey || e.ctrlKey || e.metaKey) return;
    drag.current = { r, c, moved: false };
  };

  const onCellPointerEnter = (r: number, c: number) => {
    const g = drag.current;
    if (!g) return;
    if (g.r !== r || g.c !== c) g.moved = true;
    if (g.moved) setSelected(new Set(rectKeys(g, { r, c })));
  };

  const cellProps = (r: number, c: number) => ({
    onClick: (e: React.MouseEvent<HTMLElement>) => onCellClick(e, r, c),
    onPointerDown: (e: React.PointerEvent<HTMLElement>) => onCellPointerDown(e, r, c),
    onPointerEnter: () => onCellPointerEnter(r, c),
    'data-selected': selected.has(keyOf(r, c)) ? 'true' : undefined,
  });
  const isSelected = (r: number, c: number) => selected.has(keyOf(r, c));

  // Latest handlers for window listeners (pointerup ends a drag, keyboard shortcuts).
  const live = useRef({ stamp, selected, applyStamp, undo, copyRow, pasteRow, clearSelection, o });
  live.current = { stamp, selected, applyStamp, undo, copyRow, pasteRow, clearSelection, o };

  useEffect(() => {
    const onUp = () => {
      const g = drag.current;
      drag.current = null;
      if (!g || !g.moved) return;
      suppressClick.current = true;
      setAnchor({ r: g.r, c: g.c });
      const { stamp: st, selected: sel, applyStamp: apply, clearSelection: clear } = live.current;
      if (st && sel.size > 0) {
        apply([...sel], st);
        clear();
      }
      // a click may not follow if the pointer left the table
      window.setTimeout(() => (suppressClick.current = false), 0);
    };
    const onKey = (e: KeyboardEvent) => {
      const L = live.current;
      if (e.key === 'Escape' && L.o.editorOpen) {
        L.o.onCloseEditor?.();
        return;
      }
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
      if (!document.getElementById(L.o.scopeId)) return;
      const mod = e.ctrlKey || e.metaKey;
      const k = e.key.toLowerCase();
      if (mod && k === 'z' && !e.shiftKey) {
        e.preventDefault();
        L.undo();
      } else if (mod && k === 'c' && L.selected.size > 0 && !window.getSelection()?.toString()) {
        L.copyRow();
      } else if (mod && k === 'v' && L.selected.size > 0) {
        e.preventDefault();
        L.pasteRow();
      } else if (e.key === 'Escape') {
        L.clearSelection();
        setStamp(null);
      }
    };
    window.addEventListener('pointerup', onUp);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  // Another list (names, dates, month) makes old selections meaningless.
  useEffect(() => {
    setSelected(new Set());
    setAnchor(null);
  }, [o.resetKey, o.rows, o.cols]);

  return {
    stamp,
    setStamp,
    multi,
    setMulti,
    selected,
    anchor,
    rowClip,
    undoStack,
    flash,
    say,
    commit,
    undo,
    onStampButton,
    copyRow,
    pasteRow,
    clearSelection,
    sourceRow,
    cellProps,
    isSelected,
  };
}

export type GridEditing = ReturnType<typeof useGridEditing<any, any>>;

export interface GridStampOption {
  st: GridStamp;
  text: string;
  bg?: string;
  fg?: string;
}

/** The same toolbar on both screens. testPrefix keeps each screen's test ids ("quick" / "team"). */
export const GridEditToolbar: React.FC<{
  ed: GridEditing;
  stamps: GridStampOption[];
  stampLabel: (st: GridStamp) => string;
  testPrefix: string;
  /** "Çizelgeyi Yenile": another valid version; undo goes back */
  onRefresh?: () => void;
  refreshing?: boolean;
  className?: string;
}> = ({ ed, stamps, stampLabel, testPrefix, onRefresh, refreshing, className }) => {
  const { stamp, multi, selected, anchor, rowClip, undoStack, flash } = ed;
  return (
    <div
      className={className ?? 'sticky top-16 z-30 bg-white/95 backdrop-blur border-b border-slate-200 px-3 sm:px-6 py-2 space-y-1.5'}
      data-testid={`${testPrefix}-stamp-bar`}
    >
      <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5" role="toolbar" aria-label="Damga çubuğu">
        <Paintbrush className="w-4 h-4 text-slate-500 shrink-0" aria-hidden />
        {stamps.map(({ st, text, bg, fg }) => {
          const on = stamp === st;
          return (
            <button
              key={st}
              type="button"
              aria-pressed={on}
              data-stamp={st}
              onClick={() => ed.onStampButton(st)}
              title={
                (st === 'CLEAR' ? 'Elle girilen hücreyi siler; otomatik hücreler yeniden oluşturmada dolar. ' : '') +
                (selected.size > 0 ? `Seçili ${selected.size} hücreye uygula` : on ? 'Damgayı bırak' : 'Damgayı seç, hücrelere dokunarak uygula')
              }
              className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-semibold whitespace-nowrap ${
                on ? 'ring-2 ring-offset-1 ring-teal-700 border-teal-700' : 'border-slate-200 hover:border-teal-400'
              }`}
              style={{ background: st === 'CLEAR' ? '#ffffff' : bg ?? '#ffffff', color: st === 'CLEAR' ? '#334155' : fg ?? '#334155' }}
            >
              {st === 'CLEAR' && <Eraser className="w-3.5 h-3.5" />}
              {text}
            </button>
          );
        })}
      </div>
      <div className="flex flex-wrap items-center gap-1.5 text-xs">
        {onRefresh && (
          <button
            type="button"
            onClick={onRefresh}
            disabled={refreshing}
            data-testid={`${testPrefix}-refresh`}
            title="Kilitli hücreleri ve kuralları koruyarak başka bir ihtimal üretir; Geri Al ile önceki çizelgeye dönülür."
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-teal-700 bg-teal-700 text-white font-semibold hover:bg-teal-800 disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} /> Çizelgeyi Yenile
          </button>
        )}
        <button
          type="button"
          aria-pressed={multi}
          onClick={() => {
            ed.setMulti((m) => !m);
            if (multi) ed.clearSelection();
          }}
          data-testid={`${testPrefix}-multi-toggle`}
          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border font-medium ${
            multi ? 'bg-indigo-700 border-indigo-700 text-white' : 'bg-white border-slate-200 text-slate-700 hover:border-indigo-400'
          }`}
        >
          <MousePointerSquareDashed className="w-3.5 h-3.5" /> Çoklu Seç{multi ? ': açık' : ''}
        </button>
        <button
          type="button"
          onClick={ed.copyRow}
          disabled={ed.sourceRow() === null}
          data-testid={`${testPrefix}-copy-row`}
          title="Seçili kişinin satırını kopyalar (Ctrl+C)"
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:border-teal-400 disabled:opacity-40"
        >
          <Copy className="w-3.5 h-3.5" /> Satırı Kopyala
        </button>
        <button
          type="button"
          onClick={ed.pasteRow}
          disabled={!rowClip || (selected.size === 0 && !anchor)}
          data-testid={`${testPrefix}-paste-row`}
          title={rowClip ? `${rowClip.name} satırını seçili kişilere yapıştır (Ctrl+V)` : 'Önce bir satır kopyalayın'}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:border-teal-400 disabled:opacity-40"
        >
          <ClipboardPaste className="w-3.5 h-3.5" /> Satıra Yapıştır
        </button>
        <button
          type="button"
          onClick={ed.undo}
          disabled={undoStack.length === 0}
          data-testid={`${testPrefix}-undo`}
          title={undoStack.length ? `Geri al: ${undoStack[undoStack.length - 1].label} (Ctrl+Z)` : 'Geri alınacak işlem yok'}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:border-teal-400 disabled:opacity-40"
        >
          <Undo2 className="w-3.5 h-3.5" /> Geri Al{undoStack.length ? ` (${undoStack.length})` : ''}
        </button>
        {selected.size > 0 && (
          <button type="button" onClick={ed.clearSelection} className="px-2 py-1.5 text-slate-600 hover:underline">
            Seçimi temizle ({selected.size})
          </button>
        )}
        <span className="text-slate-500 min-w-0" aria-live="polite" data-testid={`${testPrefix}-tool-msg`}>
          {flash ||
            (selected.size > 0
              ? `${selected.size} hücre seçili: bir damgaya dokunun.`
              : stamp
                ? `“${stampLabel(stamp)}” damgası seçili: hücreye dokunun ya da sürükleyin.`
                : multi
                  ? 'Hücrelere dokunarak seçin, sonra bir damgaya basın.'
                  : 'Damga seçin ya da sürükleyerek / Shift+Tık ile aralık seçin.')}
        </span>
      </div>
    </div>
  );
};

/** Inline style for a selected cell (same on both screens). */
export const SELECTED_CELL_STYLE: React.CSSProperties = { background: '#e0e7ff', color: '#1e1b4b', boxShadow: 'inset 0 0 0 2px #4f46e5' };
