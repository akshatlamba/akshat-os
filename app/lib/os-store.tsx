"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useSyncExternalStore,
  useState,
  type ReactNode,
} from "react";
import type { AkshatOsState } from "@/app/types/os";
import { normalizeTaskCategory, type Task } from "@/app/types/task";
import { toIsoDate } from "./date-utils";
import { createInitialOsState } from "./seed-data";
import { createSupabaseBrowserClient } from "./supabase/client";
import { pullStateFromSupabase, pushStateToSupabase } from "./supabase/sync";

const LEGACY_STORAGE_KEY = "akshat-os-state-v1";
const LEGACY_TASKS_KEY = "akshat-os-tasks-v1";

const SERVER_SNAPSHOT: AkshatOsState = createInitialOsState("2026-12-15");
let clientSnapshot: AkshatOsState | null = null;
let hydratedUserId: string | null = null;
let cloudLoaded = false;
let hydrateInFlight: Promise<void> | null = null;
let authListenerBound = false;
let syncTimer: ReturnType<typeof setTimeout> | null = null;
let pendingSyncState: AkshatOsState | null = null;
let syncChain: Promise<void> = Promise.resolve();
const listeners = new Set<() => void>();

export function clearLegacyLocalStorage() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(LEGACY_STORAGE_KEY);
    window.localStorage.removeItem(LEGACY_TASKS_KEY);
  } catch {
    // Ignore storage access errors
  }
}

function normalizeStateShape(
  parsed: Partial<AkshatOsState>,
  fallback: AkshatOsState
): AkshatOsState {
  return {
    ...fallback,
    ...parsed,
    tasks: Array.isArray(parsed.tasks)
      ? parsed.tasks.map((t) => ({
          ...t,
          category: normalizeTaskCategory(t.category),
        }))
      : fallback.tasks,
    fitnessProfile: {
      ...fallback.fitnessProfile,
      ...(parsed.fitnessProfile ?? {}),
    },
    financeConfig: {
      ...fallback.financeConfig,
      ...(parsed.financeConfig ?? {}),
      categoryLimits: {
        ...fallback.financeConfig.categoryLimits,
        ...(parsed.financeConfig?.categoryLimits ?? {}),
      },
    },
    settings: {
      ...fallback.settings,
      ...(parsed.settings ?? {}),
    },
  };
}

function readLegacyLocalStorage(fallback: AkshatOsState): AkshatOsState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(LEGACY_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AkshatOsState>;
      if (parsed && typeof parsed === "object") {
        return normalizeStateShape(parsed, fallback);
      }
    }

    const legacyRaw = window.localStorage.getItem(LEGACY_TASKS_KEY);
    if (!legacyRaw) return null;
    const parsedTasks = JSON.parse(legacyRaw) as Array<
      Omit<Task, "category"> & { category: string }
    >;
    if (!Array.isArray(parsedTasks)) return null;
    return {
      ...fallback,
      tasks: parsedTasks.map((t) => ({
        ...t,
        category: normalizeTaskCategory(t.category),
        description: t.description ?? "",
        completedAt: t.completed ? t.completedAt ?? t.createdAt : null,
      })),
    };
  } catch {
    return null;
  }
}

function loadClientSnapshot(): AkshatOsState {
  if (clientSnapshot) return clientSnapshot;
  if (typeof window === "undefined") {
    return SERVER_SNAPSHOT;
  }
  clientSnapshot = createInitialOsState(toIsoDate(new Date()));
  return clientSnapshot;
}

function emitChange() {
  for (const listener of listeners) {
    listener();
  }
}

function enqueueCloudPush(next: AkshatOsState) {
  syncChain = syncChain
    .then(async () => {
      if (!hydratedUserId) return;
      const res = await pushStateToSupabase(next);
      if (res.ok) {
        clearLegacyLocalStorage();
      } else {
        console.error("Cloud sync failed:", res.error);
      }
    })
    .catch((err) => {
      console.error(
        "Cloud sync error:",
        err instanceof Error ? err.message : "Unknown error"
      );
    });
}

function flushCloudSync() {
  if (syncTimer) {
    clearTimeout(syncTimer);
    syncTimer = null;
  }
  if (pendingSyncState && hydratedUserId) {
    const toFlush = pendingSyncState;
    pendingSyncState = null;
    enqueueCloudPush(toFlush);
  }
}

function scheduleCloudSync(next: AkshatOsState) {
  if (!hydratedUserId) return;
  pendingSyncState = next;
  if (syncTimer) {
    clearTimeout(syncTimer);
  }
  syncTimer = setTimeout(() => {
    flushCloudSync();
  }, 400);
}

export function resetOsStoreOnSignOut() {
  if (syncTimer) {
    clearTimeout(syncTimer);
    syncTimer = null;
  }
  pendingSyncState = null;
  hydratedUserId = null;
  cloudLoaded = false;
  clientSnapshot = SERVER_SNAPSHOT;
  clearLegacyLocalStorage();
  emitChange();
}

function bindAuthAndFlushListeners() {
  if (typeof window === "undefined" || authListenerBound) return;
  authListenerBound = true;

  window.addEventListener("pagehide", flushCloudSync);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") {
      flushCloudSync();
    }
  });

  const supabase = createSupabaseBrowserClient();
  if (!supabase) return;

  supabase.auth.onAuthStateChange((event, session) => {
    if (event === "SIGNED_OUT" || !session?.user) {
      resetOsStoreOnSignOut();
      return;
    }
    if (session.user.id !== hydratedUserId) {
      void ensureHydratedFromCloud();
    }
  });
}

export async function ensureHydratedFromCloud(): Promise<void> {
  if (typeof window === "undefined") return;
  bindAuthAndFlushListeners();

  if (hydrateInFlight) return hydrateInFlight;

  hydrateInFlight = (async () => {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      resetOsStoreOnSignOut();
      return;
    }

    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) {
      resetOsStoreOnSignOut();
      return;
    }

    if (hydratedUserId === user.id && cloudLoaded) {
      return;
    }

    if (hydratedUserId && hydratedUserId !== user.id) {
      if (syncTimer) {
        clearTimeout(syncTimer);
        syncTimer = null;
      }
      pendingSyncState = null;
      clientSnapshot = null;
    }

    hydratedUserId = user.id;
    const fallback = createInitialOsState(toIsoDate(new Date()));
    const pulled = await pullStateFromSupabase();

    if (pulled.ok && pulled.state) {
      clientSnapshot = normalizeStateShape(pulled.state, fallback);
      cloudLoaded = true;
      clearLegacyLocalStorage();
      emitChange();
      return;
    }

    if (pulled.error === "No cloud snapshot saved yet.") {
      const legacy = readLegacyLocalStorage(fallback);
      if (legacy) {
        clientSnapshot = legacy;
        const pushRes = await pushStateToSupabase(legacy);
        if (pushRes.ok) {
          clearLegacyLocalStorage();
        }
      } else {
        clientSnapshot = fallback;
      }
      cloudLoaded = true;
      emitChange();
      return;
    }

    clientSnapshot = fallback;
    cloudLoaded = true;
    emitChange();
  })().finally(() => {
    hydrateInFlight = null;
  });

  return hydrateInFlight;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getClientSnapshot(): AkshatOsState {
  return loadClientSnapshot();
}

function getServerSnapshot(): AkshatOsState {
  return SERVER_SNAPSHOT;
}

function getHydratedClientStatus(): boolean {
  return cloudLoaded;
}

function getHydratedServerStatus(): boolean {
  return false;
}

export function updateOsState(
  updater: (prev: AkshatOsState) => AkshatOsState
) {
  const prev = loadClientSnapshot();
  const next = updater(prev);
  clientSnapshot = next;
  scheduleCloudSync(next);
  emitChange();
}

export function useOsStore() {
  const state = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    getServerSnapshot
  );

  const isLoaded = useSyncExternalStore(
    subscribe,
    getHydratedClientStatus,
    getHydratedServerStatus
  );

  useEffect(() => {
    void ensureHydratedFromCloud();
  }, []);

  const addTask = useCallback(
    (taskData: Omit<Task, "id" | "createdAt" | "completed" | "completedAt">) => {
      const newTask: Task = {
        ...taskData,
        id: crypto.randomUUID(),
        completed: false,
        completedAt: null,
        createdAt: new Date().toISOString(),
      };
      updateOsState((prev) => ({
        ...prev,
        tasks: [newTask, ...prev.tasks],
      }));
      return newTask;
    },
    []
  );

  const updateTask = useCallback(
    (id: string, updates: Partial<Omit<Task, "id" | "createdAt">>) => {
      updateOsState((prev) => ({
        ...prev,
        tasks: prev.tasks.map((task) =>
          task.id === id ? { ...task, ...updates } : task
        ),
      }));
    },
    []
  );

  const toggleTask = useCallback((id: string) => {
    updateOsState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((task) => {
        if (task.id !== id) return task;
        const nextCompleted = !task.completed;
        return {
          ...task,
          completed: nextCompleted,
          completedAt: nextCompleted ? new Date().toISOString() : null,
        };
      }),
    }));
  }, []);

  const deleteTask = useCallback((id: string) => {
    updateOsState((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((task) => task.id !== id),
    }));
  }, []);

  const resetAllData = useCallback(() => {
    const fresh = createInitialOsState(toIsoDate(new Date()));
    updateOsState(() => fresh);
  }, []);

  const replaceAllData = useCallback((nextState: AkshatOsState) => {
    updateOsState(() => nextState);
  }, []);

  return {
    state,
    isLoaded,
    updateState: updateOsState,
    addTask,
    updateTask,
    toggleTask,
    deleteTask,
    resetAllData,
    replaceAllData,
  };
}

interface OsUiContextValue {
  quickAddOpen: boolean;
  openQuickAdd: () => void;
  closeQuickAdd: () => void;
}

const OsUiContext = createContext<OsUiContextValue | null>(null);

export function OsUiProvider({ children }: { children: ReactNode }) {
  const [quickAddOpen, setQuickAddOpen] = useState(false);

  const openQuickAdd = useCallback(() => setQuickAddOpen(true), []);
  const closeQuickAdd = useCallback(() => setQuickAddOpen(false), []);

  return (
    <OsUiContext.Provider
      value={{ quickAddOpen, openQuickAdd, closeQuickAdd }}
    >
      {children}
    </OsUiContext.Provider>
  );
}

export function useOsUi() {
  const ctx = useContext(OsUiContext);
  if (!ctx) {
    throw new Error("useOsUi must be used within OsUiProvider");
  }
  return ctx;
}
