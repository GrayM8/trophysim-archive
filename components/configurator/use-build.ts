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

export function writeBuildIds(ids: string[]) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
    window.dispatchEvent(new Event(CHANGE_EVENT));
  } catch {
    // Storage blocked/full — non-fatal.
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
