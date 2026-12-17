import type { Database } from '@/types/database';

type TaskRow = Database['public']['Tables']['tasks']['Row'];

export type TaskStatus = TaskRow['status'];
export type TaskPriority = TaskRow['priority'];

export type Task = Pick<
  TaskRow,
  'id' | 'title' | 'description' | 'status' | 'priority' | 'deadline'
>;

/** What the app sends when creating a task. The database fills in the rest. */
export type NewTask = Pick<TaskRow, 'title' | 'description' | 'priority' | 'deadline'>;

export type TaskChanges = Partial<Omit<Task, 'id'>>;
