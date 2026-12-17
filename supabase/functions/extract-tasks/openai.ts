import { z } from 'zod';

import {
  extractionSchema,
  type Extraction,
  type ExtractionErrorCode,
} from '../_shared/extraction.ts';
import { buildInstructions, extractionJsonSchema } from './prompt.ts';

const OPENAI_URL = 'https://api.openai.com/v1/responses';
const TIMEOUT_MS = 30_000;
/** Includes the model's reasoning. Enough for the maximum number of tasks. */
const MAX_OUTPUT_TOKENS = 6000;

/** An expected failure. `detail` is for our logs and never reaches the client. */
export class ExtractionError extends Error {
  code: ExtractionErrorCode;

  constructor(code: ExtractionErrorCode, detail: string) {
    super(detail);
    this.code = code;
  }
}

/** Only the parts of OpenAI's reply that we read. */
const modelReplySchema = z.object({
  status: z.string(),
  output: z.array(
    z.object({
      type: z.string(),
      content: z
        .array(z.object({ type: z.string(), text: z.string().optional() }))
        .nullish(),
    }),
  ),
});

type Options = { text: string; today: string; apiKey: string; model: string };

export async function extractTasks({ text, today, apiKey, model }: Options): Promise<Extraction> {
  let reply: unknown;
  try {
    const response = await fetch(OPENAI_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
      // Also covers reading the body, not just waiting for the first byte.
      signal: AbortSignal.timeout(TIMEOUT_MS),
      body: JSON.stringify({
        model,
        instructions: buildInstructions(today),
        input: [{ role: 'user', content: text }],
        reasoning: { effort: 'low' },
        max_output_tokens: MAX_OUTPUT_TOKENS,
        store: false,
        text: {
          format: {
            type: 'json_schema',
            name: 'task_extraction',
            strict: true,
            schema: extractionJsonSchema,
          },
        },
      }),
    });
    if (!response.ok) {
      throw new ExtractionError('ai_unavailable', `OpenAI answered with HTTP ${response.status}`);
    }
    reply = await response.json();
  } catch (error) {
    if (error instanceof ExtractionError) throw error;
    if (error instanceof SyntaxError) {
      throw new ExtractionError('invalid_ai_response', 'OpenAI reply was not JSON');
    }
    if (error instanceof Error && error.name === 'TimeoutError') {
      throw new ExtractionError('ai_timeout', `No answer within ${TIMEOUT_MS} ms`);
    }
    throw new ExtractionError('ai_unavailable', 'Could not reach OpenAI');
  }
  return parseReply(reply);
}

/** Trusts nothing: the reply, the JSON inside it and every task are checked. */
export function parseReply(reply: unknown): Extraction {
  const envelope = modelReplySchema.safeParse(reply);
  if (!envelope.success) {
    throw new ExtractionError('invalid_ai_response', 'Unexpected reply structure');
  }

  const content = envelope.data.output.flatMap((item) => item.content ?? []);
  if (content.some((part) => part.type === 'refusal')) {
    throw new ExtractionError('ai_refused', 'The model refused');
  }
  // "incomplete" means the output was cut off, for example by the token limit.
  if (envelope.data.status !== 'completed') {
    throw new ExtractionError('invalid_ai_response', `Reply status: ${envelope.data.status}`);
  }

  const outputText = content.find((part) => part.type === 'output_text')?.text;
  if (!outputText) throw new ExtractionError('invalid_ai_response', 'Reply had no text');

  let json: unknown;
  try {
    json = JSON.parse(outputText);
  } catch {
    throw new ExtractionError('invalid_ai_response', 'Output was not valid JSON');
  }

  const extraction = extractionSchema.safeParse(json);
  if (!extraction.success) {
    // Paths only: the values could contain the user's text.
    const paths = extraction.error.issues.map((issue) => issue.path.join('.')).join(', ');
    throw new ExtractionError('invalid_ai_response', `Output failed validation at: ${paths}`);
  }
  return extraction.data;
}
