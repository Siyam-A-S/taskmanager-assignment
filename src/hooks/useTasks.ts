import { useIsFocused } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';

import { toUserMessage } from '@/lib/errors';
import { deleteTask, listTasks, updateTask } from '@/services/tasks';
import type { Task } from '@/types/task';

/** The task list and the actions on it. Reloads whenever the screen gets focus. */
export function useTasks() {
  /** null until the first successful load. */
  const [tasks, setTasks] = useState<Task[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  /** Tasks with a change on its way to the server. */
  const [busyIds, setBusyIds] = useState<ReadonlySet<string>>(new Set());

  const reload = useCallback(async () => {
    setLoadError(null);
    setActionError(null);
    try {
      setTasks(await listTasks());
    } catch (error) {
      setLoadError(toUserMessage(error));
    }
  }, []);

  // Not useFocusEffect: right after sign-in on iOS the focus event fires before
  // this screen is listening, so the first load would never start.
  const isFocused = useIsFocused();
  useEffect(() => {
    if (isFocused) reload();
  }, [isFocused, reload]);

  async function runAction(id: string, action: () => Promise<void>) {
    setActionError(null);
    setBusyIds((ids) => new Set(ids).add(id));
    try {
      await action();
    } catch (error) {
      setActionError(toUserMessage(error));
    } finally {
      setBusyIds((ids) => {
        const next = new Set(ids);
        next.delete(id);
        return next;
      });
    }
  }

  const replaceTask = (updated: Task) =>
    setTasks((current) => current?.map((t) => (t.id === updated.id ? updated : t)) ?? null);

  const toggleComplete = (task: Task) =>
    runAction(task.id, async () => {
      const status = task.status === 'completed' ? 'todo' : 'completed';
      // Show the change immediately and undo it if the server refuses.
      replaceTask({ ...task, status });
      try {
        replaceTask(await updateTask(task.id, { status }));
      } catch (error) {
        replaceTask(task);
        throw error;
      }
    });

  const remove = (task: Task) =>
    runAction(task.id, async () => {
      await deleteTask(task.id);
      setTasks((current) => current?.filter((t) => t.id !== task.id) ?? null);
    });

  return { tasks, loadError, actionError, busyIds, reload, toggleComplete, remove };
}
