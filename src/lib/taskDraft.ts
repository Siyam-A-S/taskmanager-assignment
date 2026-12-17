import type { NewTask, Task, TaskPriority } from '@/types/task';

import { isValidISODate } from './dates.ts';

// Same limits as the check constraints in the database migration.
export const MAX_TITLE_LENGTH = 200;
export const MAX_DESCRIPTION_LENGTH = 2000;

/** A task while it is being edited. The deadline is raw text, '' meaning none. */
export type TaskDraft = {
  title: string;
  description: string;
  priority: TaskPriority;
  deadline: string;
};

export type DraftErrors = Partial<Record<keyof TaskDraft, string>>;

export const emptyDraft: TaskDraft = {
  title: '',
  description: '',
  priority: 'medium',
  deadline: '',
};

export function toDraft(task: Pick<Task, keyof TaskDraft>): TaskDraft {
  return {
    title: task.title,
    description: task.description,
    priority: task.priority,
    deadline: task.deadline ?? '',
  };
}

/** Returns one message per invalid field, so an empty object means valid. */
export function validateDraft(draft: TaskDraft): DraftErrors {
  const errors: DraftErrors = {};
  const title = draft.title.trim();
  const deadline = draft.deadline.trim();

  if (!title) errors.title = 'Enter a title.';
  else if (title.length > MAX_TITLE_LENGTH) {
    errors.title = `Keep the title under ${MAX_TITLE_LENGTH} characters.`;
  }
  if (draft.description.trim().length > MAX_DESCRIPTION_LENGTH) {
    errors.description = `Keep the description under ${MAX_DESCRIPTION_LENGTH} characters.`;
  }
  if (deadline && !isValidISODate(deadline)) {
    errors.deadline = 'Use a real date, like 2026-12-31.';
  }
  return errors;
}

export function toNewTask(draft: TaskDraft): NewTask {
  return {
    title: draft.title.trim(),
    description: draft.description.trim(),
    priority: draft.priority,
    deadline: draft.deadline.trim() || null,
  };
}
