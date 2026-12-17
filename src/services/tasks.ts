import type { PostgrestError } from '@supabase/supabase-js';

import { NetworkError, NotFoundError } from '@/lib/errors';
import { supabase } from '@/lib/supabase';
import type { NewTask, Task, TaskChanges } from '@/types/task';

// Queries don't filter by user: Row Level Security only ever returns the
// signed-in user's rows.

const COLUMNS = 'id, title, description, status, priority, deadline';
const NO_ROWS = 'PGRST116';

function toError(error: PostgrestError, status: number): Error {
  if (status === 0) return new NetworkError(error.message);
  if (error.code === NO_ROWS) return new NotFoundError(error.message);
  return error;
}

export async function listTasks(): Promise<Task[]> {
  const { data, error, status } = await supabase
    .from('tasks')
    .select(COLUMNS)
    .order('created_at', { ascending: false })
    // Tasks saved together share a timestamp, so add a stable tie-breaker.
    .order('id');
  if (error) throw toError(error, status);
  return data;
}

export async function getTask(id: string): Promise<Task> {
  const { data, error, status } = await supabase
    .from('tasks')
    .select(COLUMNS)
    .eq('id', id)
    .single();
  if (error) throw toError(error, status);
  return data;
}

/** Saves every task or none of them: one insert is one transaction. */
export async function createTasks(tasks: NewTask[]): Promise<void> {
  const { error, status } = await supabase.from('tasks').insert(tasks);
  if (error) throw toError(error, status);
}

export async function updateTask(id: string, changes: TaskChanges): Promise<Task> {
  const { data, error, status } = await supabase
    .from('tasks')
    .update(changes)
    .eq('id', id)
    .select(COLUMNS)
    .single();
  if (error) throw toError(error, status);
  return data;
}

export async function deleteTask(id: string): Promise<void> {
  const { error, status } = await supabase.from('tasks').delete().eq('id', id);
  if (error) throw toError(error, status);
}
