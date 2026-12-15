"use client";

import {
  createContext,
  useCallback,
  useContext,
  useSyncExternalStore,
  useState,
  type ReactNode,
} from "react";
import type { AkshatOsState } from "@/app/types/os";
import { normalizeTaskCategory, type Task } from "@/app/types/task";
import { toIsoDate } from "./date-utils";
import { createInitialOsState } from "./seed-data";

const STORAGE_KEY = "akshat-os-state-v1";
const LEGACY_TASKS_KEY = "akshat-os-tasks-v1";

const SERVER_SNAPSHOT: AkshatOsState = createInitialOsState("2026-12-15");
let clientSnapshot: AkshatOsState | null = null;
const listeners = new Set<() => void>();

function migrateLegacyTasks(): Task[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(LEGACY_TASKS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Array<
      Omit<Task, "category"> & { category: string }
    >;
    if (!Array.isArray(parsed)) return [];
    return parsed.map((t) => ({
      ...t,
      category: normalizeTaskCategory(t.category),
      description: t.description ?? "",
      completedAt: t.completed ? t.completedAt ?? t.createdAt : null,
    }));
  } catch {
    return [];
  }
}

function loadClientSnapshot(): AkshatOsState {
  if (clientSnapshot) return clientSnapshot;

  if (typeof window === "undefined") {
    return SERVER_SNAPSHOT;
  }

  const fallback = createInitialOsState(toIsoDate(new Date()));

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AkshatOsState>;
      clientSnapshot = {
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
      return clientSnapshot;
    }

    const legacyTasks = migrateLegacyTasks();
    clientSnapshot = {
      ...fallback,
      tasks: legacyTasks,
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(clientSnapshot));
    return clientSnapshot;
  } catch (error) {
    console.error("Failed to load AKSHAT OS state:", error);
    clientSnapshot = fallback;
    return clientSnapshot;
  }
}

function emitChange() {
  for (const listener of listeners) {
    listener();
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (typeof window !== "undefined") {
    const onStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY) {
        clientSnapshot = null;
        emitChange();
      }
    };
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(listener);
      window.removeEventListener("storage", onStorage);
    };
  }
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

export function updateOsState(
  updater: (prev: AkshatOsState) => AkshatOsState
) {
  const prev = loadClientSnapshot();
  const next = updater(prev);
  clientSnapshot = next;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      window.localStorage.setItem(LEGACY_TASKS_KEY, JSON.stringify(next.tasks));
    } catch (error) {
      console.error("Failed to persist AKSHAT OS state:", error);
    }
  }
  emitChange();
}

export function useOsStore() {
  const state = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    getServerSnapshot
  );

  const isClient = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );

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
    isLoaded: isClient,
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
