import { useSyncExternalStore } from "react";

export type Status = "known" | "unknown";

interface State {
  /** keyed by the Korean headword (unique across all days) */
  status: Record<string, Status>;
  showMeaning: boolean;
}

const KEY = "kor-study:v1";
const initial: State = { status: {}, showMeaning: true };

function read(): State {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return initial;
    const p = JSON.parse(raw) as Partial<State>;
    return {
      status: typeof p.status === "object" && p.status ? p.status : {},
      showMeaning: p.showMeaning !== false,
    };
  } catch {
    return initial;
  }
}

let state: State = read();
const listeners = new Set<() => void>();

function set(next: State) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* storage full or blocked: keep in-memory state */
  }
  listeners.forEach((l) => l());
}

export function useStore(): State {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => state,
  );
}

export function mark(korean: string, status: Status) {
  if (state.status[korean] === status) return;
  set({ ...state, status: { ...state.status, [korean]: status } });
}

export function setShowMeaning(showMeaning: boolean) {
  set({ ...state, showMeaning });
}

export function resetProgress() {
  set({ ...state, status: {} });
}
