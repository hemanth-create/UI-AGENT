// =============================================================================
// Storage Utilities
// =============================================================================
//
// TODO: Abstract this to accept a StorageAdapter interface for custom storage
// (IndexedDB, API backend, etc.)
//

import type { Annotation, AnnotationStorageMode } from "../types";

const STORAGE_PREFIX = "feedback-annotations-";
const DEFAULT_RETENTION_DAYS = 7;
const DEFAULT_STORAGE_MODE: AnnotationStorageMode = "session";
const memoryStorage = new Map<string, string>();

function getStorage(mode: AnnotationStorageMode = DEFAULT_STORAGE_MODE): Storage | null {
  if (typeof window === "undefined" || mode === "memory") return null;
  return mode === "local" ? window.localStorage : window.sessionStorage;
}

function readItem(key: string, mode: AnnotationStorageMode = DEFAULT_STORAGE_MODE): string | null {
  if (mode === "memory") return memoryStorage.get(key) ?? null;
  try {
    return getStorage(mode)?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

function writeItem(key: string, value: string, mode: AnnotationStorageMode = DEFAULT_STORAGE_MODE): void {
  if (mode === "memory") {
    memoryStorage.set(key, value);
    return;
  }
  try {
    getStorage(mode)?.setItem(key, value);
  } catch {
    // Storage might be full or disabled
  }
}

function removeItem(key: string, mode: AnnotationStorageMode = DEFAULT_STORAGE_MODE): void {
  if (mode === "memory") {
    memoryStorage.delete(key);
    return;
  }
  try {
    getStorage(mode)?.removeItem(key);
  } catch {
    // ignore
  }
}

function listKeys(mode: AnnotationStorageMode = DEFAULT_STORAGE_MODE): string[] {
  if (mode === "memory") return Array.from(memoryStorage.keys());
  const storage = getStorage(mode);
  if (!storage) return [];
  const keys: string[] = [];
  try {
    for (let i = 0; i < storage.length; i++) {
      const key = storage.key(i);
      if (key) keys.push(key);
    }
  } catch {
    // ignore
  }
  return keys;
}

export function getStorageKey(pathname: string): string {
  return `${STORAGE_PREFIX}${pathname}`;
}

export function loadAnnotations<T = Annotation>(
  pathname: string,
  mode: AnnotationStorageMode = DEFAULT_STORAGE_MODE
): T[] {
  if (typeof window === "undefined") return [];
  try {
    const stored = readItem(getStorageKey(pathname), mode);
    if (!stored) return [];
    const data = JSON.parse(stored);
    const cutoff = Date.now() - DEFAULT_RETENTION_DAYS * 24 * 60 * 60 * 1000;
    return data.filter((a: { timestamp?: number }) => !a.timestamp || a.timestamp > cutoff);
  } catch {
    return [];
  }
}

export function saveAnnotations<T = Annotation>(
  pathname: string,
  annotations: T[],
  mode: AnnotationStorageMode = DEFAULT_STORAGE_MODE
): void {
  if (typeof window === "undefined") return;
  writeItem(getStorageKey(pathname), JSON.stringify(annotations), mode);
}

export function clearAnnotations(
  pathname: string,
  mode: AnnotationStorageMode = DEFAULT_STORAGE_MODE
): void {
  if (typeof window === "undefined") return;
  removeItem(getStorageKey(pathname), mode);
}

/**
 * Load all annotations from the selected browser storage mode across all pages.
 * Returns a map of pathname -> annotations.
 */
export function loadAllAnnotations<T = Annotation>(
  mode: AnnotationStorageMode = DEFAULT_STORAGE_MODE
): Map<string, T[]> {
  const result = new Map<string, T[]>();
  if (typeof window === "undefined") return result;

  try {
    const cutoff = Date.now() - DEFAULT_RETENTION_DAYS * 24 * 60 * 60 * 1000;
    for (const key of listKeys(mode)) {
      if (key?.startsWith(STORAGE_PREFIX)) {
        const pathname = key.slice(STORAGE_PREFIX.length);
        const stored = readItem(key, mode);
        if (stored) {
          const data = JSON.parse(stored);
          const filtered = data.filter(
            (a: { timestamp?: number }) => !a.timestamp || a.timestamp > cutoff
          );
          if (filtered.length > 0) {
            result.set(pathname, filtered);
          }
        }
      }
    }
  } catch {
    // ignore errors
  }

  return result;
}

// =============================================================================
// Sync Marker Utilities
// =============================================================================
//
// These helpers manage the `_syncedTo` field on annotations, which tracks
// whether an annotation has been synced to a particular session/destination.
// The underscore prefix indicates this is an internal field.
//

type AnnotationWithSyncMarker = Annotation & { _syncedTo?: string };

/**
 * Save annotations with a sync marker indicating they've been synced to a session.
 * Adds `_syncedTo: sessionId` to each annotation before saving.
 */
export function saveAnnotationsWithSyncMarker(
  pathname: string,
  annotations: Annotation[],
  sessionId: string,
  mode: AnnotationStorageMode = DEFAULT_STORAGE_MODE
): void {
  const marked = annotations.map((annotation) => ({
    ...annotation,
    _syncedTo: sessionId,
  }));
  saveAnnotations(pathname, marked, mode);
}

/**
 * Get annotations that haven't been synced to the given session.
 * Returns annotations without a `_syncedTo` marker, or with a different session ID.
 * If no sessionId provided, returns annotations without any sync marker.
 */
export function getUnsyncedAnnotations(
  pathname: string,
  sessionId?: string,
  mode: AnnotationStorageMode = DEFAULT_STORAGE_MODE
): Annotation[] {
  const annotations = loadAnnotations<AnnotationWithSyncMarker>(pathname, mode);
  return annotations.filter((annotation) => {
    if (!annotation._syncedTo) return true;
    if (sessionId && annotation._syncedTo !== sessionId) return true;
    return false;
  });
}

/**
 * Remove `_syncedTo` markers from all annotations for a pathname.
 * Useful when resetting sync state or changing sync destination.
 */
export function clearSyncMarkers(
  pathname: string,
  mode: AnnotationStorageMode = DEFAULT_STORAGE_MODE
): void {
  const annotations = loadAnnotations<AnnotationWithSyncMarker>(pathname, mode);
  const cleaned = annotations.map((annotation) => {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { _syncedTo, ...rest } = annotation;
    return rest as Annotation;
  });
  saveAnnotations(pathname, cleaned, mode);
}

// =============================================================================
// Layout Mode Storage
// =============================================================================

const DESIGN_PREFIX = "agentation-design-";

export function loadDesignPlacements<T = unknown>(
  pathname: string,
  mode: AnnotationStorageMode = DEFAULT_STORAGE_MODE
): T[] {
  if (typeof window === "undefined") return [];
  try {
    const stored = readItem(`${DESIGN_PREFIX}${pathname}`, mode);
    if (!stored) return [];
    return JSON.parse(stored);
  } catch {
    return [];
  }
}

export function saveDesignPlacements<T = unknown>(
  pathname: string,
  placements: T[],
  mode: AnnotationStorageMode = DEFAULT_STORAGE_MODE
): void {
  if (typeof window === "undefined") return;
  writeItem(`${DESIGN_PREFIX}${pathname}`, JSON.stringify(placements), mode);
}

export function clearDesignPlacements(
  pathname: string,
  mode: AnnotationStorageMode = DEFAULT_STORAGE_MODE
): void {
  if (typeof window === "undefined") return;
  removeItem(`${DESIGN_PREFIX}${pathname}`, mode);
}

// =============================================================================
// Rearrange Mode Storage
// =============================================================================

const REARRANGE_PREFIX = "agentation-rearrange-";

export function loadRearrangeState<T = unknown>(
  pathname: string,
  mode: AnnotationStorageMode = DEFAULT_STORAGE_MODE
): T | null {
  if (typeof window === "undefined") return null;
  try {
    const stored = readItem(`${REARRANGE_PREFIX}${pathname}`, mode);
    if (!stored) return null;
    return JSON.parse(stored);
  } catch {
    return null;
  }
}

export function saveRearrangeState<T = unknown>(
  pathname: string,
  state: T,
  mode: AnnotationStorageMode = DEFAULT_STORAGE_MODE
): void {
  if (typeof window === "undefined") return;
  writeItem(`${REARRANGE_PREFIX}${pathname}`, JSON.stringify(state), mode);
}

export function clearRearrangeState(
  pathname: string,
  mode: AnnotationStorageMode = DEFAULT_STORAGE_MODE
): void {
  if (typeof window === "undefined") return;
  removeItem(`${REARRANGE_PREFIX}${pathname}`, mode);
}

// =============================================================================
// Wireframe Storage (persists wireframe state across page refresh)
// =============================================================================

const WIREFRAME_PREFIX = "agentation-wireframe-";

export function loadWireframeState<T = unknown>(
  pathname: string,
  mode: AnnotationStorageMode = DEFAULT_STORAGE_MODE
): { rearrange: T | null; placements: unknown[]; purpose: string } | null {
  if (typeof window === "undefined") return null;
  try {
    const stored = readItem(`${WIREFRAME_PREFIX}${pathname}`, mode);
    if (!stored) return null;
    return JSON.parse(stored);
  } catch {
    return null;
  }
}

export function saveWireframeState(
  pathname: string,
  state: { rearrange: unknown; placements: unknown[]; purpose: string },
  mode: AnnotationStorageMode = DEFAULT_STORAGE_MODE
): void {
  if (typeof window === "undefined") return;
  writeItem(`${WIREFRAME_PREFIX}${pathname}`, JSON.stringify(state), mode);
}

export function clearWireframeState(
  pathname: string,
  mode: AnnotationStorageMode = DEFAULT_STORAGE_MODE
): void {
  if (typeof window === "undefined") return;
  removeItem(`${WIREFRAME_PREFIX}${pathname}`, mode);
}

// =============================================================================
// Session Storage
// =============================================================================

const SESSION_PREFIX = "agentation-session-";

export function getSessionStorageKey(pathname: string): string {
  return `${SESSION_PREFIX}${pathname}`;
}

export function loadSessionId(
  pathname: string,
  mode: AnnotationStorageMode = DEFAULT_STORAGE_MODE
): string | null {
  if (typeof window === "undefined") return null;
  return readItem(getSessionStorageKey(pathname), mode);
}

export function saveSessionId(
  pathname: string,
  sessionId: string,
  mode: AnnotationStorageMode = DEFAULT_STORAGE_MODE
): void {
  if (typeof window === "undefined") return;
  writeItem(getSessionStorageKey(pathname), sessionId, mode);
}

export function clearSessionId(
  pathname: string,
  mode: AnnotationStorageMode = DEFAULT_STORAGE_MODE
): void {
  if (typeof window === "undefined") return;
  removeItem(getSessionStorageKey(pathname), mode);
}

// =============================================================================
// Toolbar Visibility (per-tab session)
// =============================================================================

const TOOLBAR_HIDDEN_SESSION_KEY = `${SESSION_PREFIX}toolbar-hidden`;

export function loadToolbarHidden(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return sessionStorage.getItem(TOOLBAR_HIDDEN_SESSION_KEY) === "1";
  } catch {
    return false;
  }
}

export function saveToolbarHidden(hidden: boolean): void {
  if (typeof window === "undefined") return;
  try {
    if (hidden) {
      sessionStorage.setItem(TOOLBAR_HIDDEN_SESSION_KEY, "1");
    } else {
      sessionStorage.removeItem(TOOLBAR_HIDDEN_SESSION_KEY);
    }
  } catch {
    // ignore
  }
}
