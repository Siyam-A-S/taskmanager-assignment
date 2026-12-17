import { FunctionsHttpError } from '@supabase/supabase-js';

import { toISODate } from '@/lib/dates';
import { ExtractionFailedError, NetworkError } from '@/lib/errors';
import { supabase } from '@/lib/supabase';

import {
  extractionErrorSchema,
  extractionSchema,
  type ExtractedTask,
} from '../../supabase/functions/_shared/extraction';

/** Longer than the function's own limit, so its error arrives before we give up. */
const TIMEOUT_MS = 40_000;

/** Asks the server to find tasks in free text. Saves nothing. */
export async function extractTasks(text: string): Promise<ExtractedTask[]> {
  const { data, error } = await supabase.functions.invoke('extract-tasks', {
    body: { text, today: toISODate(new Date()) },
    timeout: TIMEOUT_MS,
  });

  if (error instanceof FunctionsHttpError) throw await toExtractionError(error.context);
  if (error) throw new NetworkError(error.message);

  const extraction = extractionSchema.safeParse(data);
  if (!extraction.success) throw new ExtractionFailedError('invalid_ai_response');
  return extraction.data.tasks;
}

async function toExtractionError(response: Response): Promise<ExtractionFailedError> {
  // A 401 comes from the platform, before our function can add its own code.
  if (response.status === 401) return new ExtractionFailedError('unauthorized');

  const body = extractionErrorSchema.safeParse(await response.json().catch(() => null));
  return new ExtractionFailedError(body.success ? body.data.error.code : 'internal_error');
}
