import assert from 'node:assert/strict';
import { afterEach, mock, test } from 'node:test';

import { extractionRequestSchema } from '../supabase/functions/_shared/extraction.ts';
import {
  ExtractionError,
  extractTasks,
  parseReply,
} from '../supabase/functions/extract-tasks/openai.ts';
import { buildCalendar } from '../supabase/functions/extract-tasks/prompt.ts';

const task = { title: 'Fix the bug', description: '', priority: 'high', deadline: '2026-12-18' };

/** A reply in the shape of OpenAI's Responses API. */
const replyWith = (text: string, status = 'completed') => ({
  status,
  output: [
    { type: 'reasoning', summary: [] },
    { type: 'message', content: [{ type: 'output_text', text }] },
  ],
});
const replyWithTasks = (...tasks: unknown[]) => replyWith(JSON.stringify({ tasks }));

const failsWith = (code: string) => (error: unknown) =>
  error instanceof ExtractionError && error.code === code;

const options = { text: 'Fix the bug', today: '2026-12-17', apiKey: 'test-key', model: 'test' };

afterEach(() => mock.restoreAll());

test('returns valid tasks', () => {
  assert.deepEqual(parseReply(replyWithTasks(task)), { tasks: [task] });
});

test('an empty list is a valid answer', () => {
  assert.deepEqual(parseReply(replyWithTasks()), { tasks: [] });
});

test('rejects output that breaks the contract', () => {
  const invalid = {
    'malformed JSON': replyWith('{"tasks": ['),
    'wrong shape': replyWith('{"items": []}'),
    'blank title': replyWithTasks({ ...task, title: '  ' }),
    'unknown priority': replyWithTasks({ ...task, priority: 'urgent' }),
    'impossible date': replyWithTasks({ ...task, deadline: '2026-02-30' }),
    'date in words': replyWithTasks({ ...task, deadline: 'Friday' }),
    'too many tasks': replyWithTasks(...Array(21).fill(task)),
    'truncated output': replyWith(JSON.stringify({ tasks: [task] }), 'incomplete'),
    'no output': { status: 'completed', output: [] },
    'unexpected reply': { hello: 'world' },
    'empty reply': null,
  };
  for (const [name, reply] of Object.entries(invalid)) {
    assert.throws(() => parseReply(reply), failsWith('invalid_ai_response'), name);
  }
});

test('reports a refusal separately', () => {
  const reply = {
    status: 'completed',
    output: [{ type: 'message', content: [{ type: 'refusal', refusal: 'No.' }] }],
  };
  assert.throws(() => parseReply(reply), failsWith('ai_refused'));
});

test('maps provider failures to error codes', async () => {
  const cases: [string, () => Promise<Response>][] = [
    ['ai_unavailable', async () => new Response('rate limited', { status: 429 })],
    ['ai_unavailable', async () => Promise.reject(new TypeError('fetch failed'))],
    ['ai_timeout', async () => Promise.reject(new DOMException('timed out', 'TimeoutError'))],
    ['invalid_ai_response', async () => new Response('<html>')],
  ];
  for (const [code, answer] of cases) {
    const fetchMock = mock.method(globalThis, 'fetch', answer);
    await assert.rejects(extractTasks(options), failsWith(code), code);
    fetchMock.mock.restore();
  }
});

test('sends the user text as data, separate from the instructions', async () => {
  const fetchMock = mock.method(globalThis, 'fetch', async () =>
    Response.json(replyWithTasks(task)),
  );
  assert.deepEqual(await extractTasks(options), { tasks: [task] });

  const init = fetchMock.mock.calls[0].arguments[1] as RequestInit;
  const body = JSON.parse(String(init.body));
  assert.deepEqual(body.input, [{ role: 'user', content: options.text }]);
  assert.ok(!body.instructions.includes(options.text));
  assert.equal(body.text.format.strict, true);
  assert.equal(body.store, false);
});

test('the calendar gives the right weekdays across a year end', () => {
  const lines = buildCalendar('2026-12-30').split('\n');
  assert.equal(lines.length, 14);
  assert.deepEqual(lines.slice(0, 3), [
    'Wednesday 2026-12-30 (today)',
    'Thursday 2026-12-31 (tomorrow)',
    'Friday 2027-01-01',
  ]);
});

test('validates the request', () => {
  const valid = { text: 'Call Peter', today: '2026-12-17' };
  assert.ok(extractionRequestSchema.safeParse(valid).success);
  for (const bad of [
    null,
    { ...valid, text: '   ' },
    { ...valid, text: 'x'.repeat(4001) },
    { ...valid, today: 'today' },
    { text: 'Call Peter' },
  ]) {
    assert.ok(!extractionRequestSchema.safeParse(bad).success, JSON.stringify(bad)?.slice(0, 60));
  }
});
