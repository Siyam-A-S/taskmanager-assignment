import { withSupabase } from '@supabase/server';

import { extractionRequestSchema, type ExtractionErrorCode } from '../_shared/extraction.ts';
import { ExtractionError, extractTasks } from './openai.ts';

const DEFAULT_MODEL = 'gpt-6-luna';

const ERRORS: Record<ExtractionErrorCode, { status: number; message: string }> = {
  invalid_input: { status: 400, message: 'Send some text and a valid date.' },
  ai_refused: { status: 422, message: 'The AI declined to process this text.' },
  invalid_ai_response: { status: 502, message: 'The AI returned an unusable answer.' },
  ai_unavailable: { status: 502, message: 'The AI service is unavailable.' },
  ai_timeout: { status: 504, message: 'The AI took too long to answer.' },
  internal_error: { status: 500, message: 'Something went wrong.' },
};

function errorResponse(code: ExtractionErrorCode): Response {
  const { status, message } = ERRORS[code];
  return Response.json({ error: { code, message } }, { status });
}

export default {
  // Only signed-in users get past withSupabase. Everyone else receives a 401.
  fetch: withSupabase({ auth: 'user', errors: { detailed: false } }, async (request) => {
    const body = await request.json().catch(() => null);
    const input = extractionRequestSchema.safeParse(body);
    if (!input.success) return errorResponse('invalid_input');

    try {
      const apiKey = Deno.env.get('OPENAI_API_KEY');
      if (!apiKey) throw new ExtractionError('ai_unavailable', 'OPENAI_API_KEY is not set');

      const model = Deno.env.get('OPENAI_MODEL') || DEFAULT_MODEL;
      return Response.json(await extractTasks({ ...input.data, apiKey, model }));
    } catch (error) {
      const code = error instanceof ExtractionError ? error.code : 'internal_error';
      // Never log the user's text.
      console.error(`extract-tasks failed: ${code}`, error instanceof Error ? error.message : '');
      return errorResponse(code);
    }
  }),
};
