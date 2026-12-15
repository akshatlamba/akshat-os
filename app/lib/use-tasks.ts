"use client";

import { useOsStore } from "./os-store";

export function useTasks() {
  const { state, isLoaded, addTask, updateTask, toggleTask, deleteTask } =
    useOsStore();

  return {
    tasks: state.tasks,
    isLoaded,
    addTask,
    updateTask,
    toggleTask,
    deleteTask,
  };
}
