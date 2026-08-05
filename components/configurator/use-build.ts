"use client";

import { useSyncExternalStore } from "react";

/**
 * Build state lives in localStorage so the builder table and the choose
 * screens (separate routes) share it without server round-trips. Read it
 * reactively with useBuildIds() (SSR-safe, updates on writes from any
 * component and on cross-tab storage events) and write through
 * writeBuildIds().
 */

const STORAGE_KEY = "trophysim-build-v1";
const CHANGE_EVENT = "trophysim-build-change";

const EMPTY: string[] = [];
let snapshotCache: { raw: string | null; ids: string[] } = {
  raw: null,
  ids: EMPTY,
};

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(CHANGE_EVENT, callback);
  };
}

function getSnapshot(): string[] {
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (raw !== snapshotCache.raw) {
    snapshotCache = { raw, ids: raw === null ? EMPTY : parseIds(raw) };
  }
  return snapshotCache.ids;
}

function getServerSnapshot(): string[] {
  return EMPTY;
}

function parseIds(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((x) => typeof x === "string")
      : EMPTY;
  } catch {
    return EMPTY;
  }
}

/** Reactive build ids — [] during SSR/first paint, then the stored build. */
export function useBuildIds(): string[] {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export function readBuildIds(): string[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

/**
 * Write the build AND log the change to the local parts-list history.
 * This is the single choke point every mutation flows through (choose
 * tables, builder, deep links), so the history sees everything. Plain
 * writes are auto-diffed into add/remove entries; pass `action` for
 * bulk operations that deserve a single labeled entry.
 */
export function writeBuildIds(ids: string[], action?: "restore" | "clear") {
  const prev = readBuildIds();
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
    window.dispatchEvent(new Event(CHANGE_EVENT));
  } catch {
    // Storage blocked/full — non-fatal.
  }
  if (action) {
    appendHistoryEntries([{ a: action, ids: [...ids] }]);
    return;
  }
  const prevSet = new Set(prev);
  const nextSet = new Set(ids);
  appendHistoryEntries([
    ...prev
      .filter((id) => !nextSet.has(id))
      .map((id) => ({ a: "remove" as const, p: id, ids: [...ids] })),
    ...ids
      .filter((id) => !prevSet.has(id))
      .map((id) => ({ a: "add" as const, p: id, ids: [...ids] })),
  ]);
}

/* ------------------------------------------------------------------ */
/* Parts-list history (local, best-effort)                            */
/* ------------------------------------------------------------------ */

export type BuildHistoryEntry = {
  t: number;
  a: "add" | "remove" | "restore" | "clear";
  /** Product involved (add/remove only) — label resolved at render time. */
  p?: string;
  /** Snapshot of the full list AFTER this action. */
  ids: string[];
};

const HISTORY_KEY = "trophysim-build-history-v2";
const HISTORY_CAP = 50;

export function readBuildHistory(): BuildHistoryEntry[] {
  try {
    const parsed = JSON.parse(
      window.localStorage.getItem(HISTORY_KEY) ?? "[]",
    );
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function appendHistoryEntries(entries: Omit<BuildHistoryEntry, "t">[]) {
  if (entries.length === 0) return;
  try {
    const t = Date.now();
    window.localStorage.setItem(
      HISTORY_KEY,
      JSON.stringify(
        [
          // Reverse so the chronologically-last entry renders first.
          ...entries.map((e) => ({ t, ...e })).reverse(),
          ...readBuildHistory(),
        ].slice(0, HISTORY_CAP),
      ),
    );
  } catch {
    // Best-effort.
  }
}

/**
 * Pure add logic: single-slot categories replace the existing selection,
 * multi categories append (deduped).
 */
export function withProductAdded(
  ids: string[],
  product: { id: string; categoryId: string },
  multi: boolean,
  categoryOf: (id: string) => string | undefined,
): string[] {
  if (ids.includes(product.id)) return ids;
  const kept = multi
    ? ids
    : ids.filter((id) => categoryOf(id) !== product.categoryId);
  return [...kept, product.id];
}
