
"use client";

import { useCallback, useEffect, useState } from "react";
import type { Task } from "@/app/types/task";

const STORAGE_KEY = "akshat-os-tasks-v1";

export function useTasks() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  // Load saved tasks from browser storage
  useEffect(() => {
    try {
      const savedTasks = localStorage.getItem(STORAGE_KEY);

      if (savedTasks) {
        setTasks(JSON.parse(savedTasks) as Task[]);
      }
    } catch (error) {
      console.error("Failed to load tasks:", error);
    } finally {
      setIsLoaded(true);
    }
  }, []);

  // Save tasks whenever they change
  useEffect(() => {
    if (!isLoaded) return;

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    } catch (error) {
      console.error("Failed to save tasks:", error);
    }
  }, [tasks, isLoaded]);

  // Add a new task
  const addTask = useCallback(
    (taskData: Omit<Task, "id" | "createdAt" | "completed">) => {
      const newTask: Task = {
        ...taskData,
        id: crypto.randomUUID(),
        createdAt: new Date().toISOString(),
        completed: false,
      };

      setTasks((previous) => [newTask, ...previous]);
    },
    []
  );

  // Update an existing task
  const updateTask = useCallback(
    (id: string, updates: Partial<Omit<Task, "id" | "createdAt">>) => {
      setTasks((previous) =>
        previous.map((task) =>
          task.id === id ? { ...task, ...updates } : task
        )
      );
    },
    []
  );

  // Toggle task completion
  const toggleTask = useCallback((id: string) => {
    setTasks((previous) =>
      previous.map((task) =>
        task.id === id
          ? { ...task, completed: !task.completed }
          : task
      )
    );
  }, []);

  // Delete a task
  const deleteTask = useCallback((id: string) => {
    setTasks((previous) =>
      previous.filter((task) => task.id !== id)
    );
  }, []);

  return {
    tasks,
    isLoaded,
    addTask,
    updateTask,
    toggleTask,
    deleteTask,
  };
}
