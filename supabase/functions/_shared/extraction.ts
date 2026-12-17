// The contract between the app and the extract-tasks function. Both import this
// file, so they can't disagree about what a valid request or result looks like.
import { z } from 'zod';

export const MAX_INPUT_LENGTH = 4000;
export const MAX_TASKS = 20;

/** z.iso.date() only accepts real calendar days, so "2026-02-30" is rejected. */
const isoDate = z.iso.date();

export const extractionRequestSchema = z.object({
  text: z.string().trim().min(1).max(MAX_INPUT_LENGTH),
  /** The user's local date, so "tomorrow" means their tomorrow. */
  today: isoDate,
});

/** The limits match the check constraints on the tasks table. */
export const extractedTaskSchema = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().max(2000),
  priority: z.enum(['low', 'medium', 'high']),
  deadline: isoDate.nullable(),
});

export const extractionSchema = z.object({
  tasks: z.array(extractedTaskSchema).max(MAX_TASKS),
});

export type ExtractedTask = z.infer<typeof extractedTaskSchema>;
export type Extraction = z.infer<typeof extractionSchema>;

export const extractionErrorCodes = [
  'invalid_input',
  'ai_refused',
  'invalid_ai_response',
  'ai_unavailable',
  'ai_timeout',
  'internal_error',
] as const;

export type ExtractionErrorCode = (typeof extractionErrorCodes)[number];

/** The body of every error response the function sends. */
export const extractionErrorSchema = z.object({
  error: z.object({ code: z.enum(extractionErrorCodes), message: z.string() }),
});
