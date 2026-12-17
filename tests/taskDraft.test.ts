import assert from 'node:assert/strict';
import { test } from 'node:test';

import { emptyDraft, toNewTask, validateDraft } from '../src/lib/taskDraft.ts';

test('a title is enough', () => {
  assert.deepEqual(validateDraft({ ...emptyDraft, title: 'Call Peter' }), {});
});

test('reports each invalid field', () => {
  const errors = validateDraft({
    title: '   ',
    description: 'x'.repeat(2001),
    priority: 'low',
    deadline: '2026-02-30',
  });
  assert.deepEqual(Object.keys(errors).sort(), ['deadline', 'description', 'title']);
});

test('rejects a title over the database limit', () => {
  assert.deepEqual(validateDraft({ ...emptyDraft, title: 'x'.repeat(200) }), {});
  assert.ok(validateDraft({ ...emptyDraft, title: 'x'.repeat(201) }).title);
});

test('toNewTask trims text and stores a blank deadline as null', () => {
  assert.deepEqual(
    toNewTask({ title: '  Call Peter ', description: ' ', priority: 'high', deadline: ' ' }),
    { title: 'Call Peter', description: '', priority: 'high', deadline: null },
  );
});
