import type { ParsedIdentifier } from "./types";

export interface FixHistoryEntry {
  id: string;
  lineNumber: number;
  previous: ParsedIdentifier;
  next: ParsedIdentifier;
}

export interface NormalizedBatchState {
  byId: Record<string, ParsedIdentifier>;
  order: string[];
  selectedId: string | null;
  undoStack: FixHistoryEntry[];
  redoStack: FixHistoryEntry[];
}

export function createNormalizedBatchState(
  items: ParsedIdentifier[],
  previousSelectedId: string | null = null
): NormalizedBatchState {
  const byId: Record<string, ParsedIdentifier> = {};
  const order: string[] = [];

  for (const item of items) {
    byId[item.id] = item;
    order.push(item.id);
  }

  const selectedId =
    previousSelectedId && byId[previousSelectedId]
      ? previousSelectedId
      : order[0] ?? null;

  return {
    byId,
    order,
    selectedId,
    undoStack: [],
    redoStack: [],
  };
}

export function selectBatchRow(
  state: NormalizedBatchState,
  id: string | null
): NormalizedBatchState {
  if (id !== null && !state.byId[id]) return state;
  return { ...state, selectedId: id };
}

export function stepSelectedRow(
  state: NormalizedBatchState,
  delta: 1 | -1
): NormalizedBatchState {
  if (state.order.length === 0) return state;
  const currentIdx = state.selectedId ? state.order.indexOf(state.selectedId) : -1;
  const nextIdx =
    currentIdx === -1
      ? 0
      : Math.min(state.order.length - 1, Math.max(0, currentIdx + delta));
  return { ...state, selectedId: state.order[nextIdx] };
}

export function applyFixInState(
  state: NormalizedBatchState,
  id: string,
  fixedItem: ParsedIdentifier
): NormalizedBatchState {
  const current = state.byId[id];
  if (!current) return state;

  const entry: FixHistoryEntry = {
    id,
    lineNumber: current.lineNumber,
    previous: current,
    next: fixedItem,
  };

  return {
    ...state,
    byId: { ...state.byId, [id]: fixedItem },
    undoStack: [...state.undoStack, entry],
    redoStack: [],
  };
}

export function undoLastFix(state: NormalizedBatchState): NormalizedBatchState {
  const last = state.undoStack[state.undoStack.length - 1];
  if (!last) return state;

  return {
    ...state,
    byId: { ...state.byId, [last.id]: last.previous },
    undoStack: state.undoStack.slice(0, -1),
    redoStack: [...state.redoStack, last],
  };
}

export function redoLastFix(state: NormalizedBatchState): NormalizedBatchState {
  const next = state.redoStack[state.redoStack.length - 1];
  if (!next) return state;

  return {
    ...state,
    byId: { ...state.byId, [next.id]: next.next },
    undoStack: [...state.undoStack, next],
    redoStack: state.redoStack.slice(0, -1),
  };
}