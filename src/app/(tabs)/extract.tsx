import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';

import { Banner } from '@/components/Banner';
import { Button } from '@/components/Button';
import { DraftCard } from '@/components/DraftCard';
import { TextField } from '@/components/TextField';
import { toUserMessage } from '@/lib/errors';
import {
  toDraft,
  toNewTask,
  validateDraft,
  type DraftErrors,
  type TaskDraft,
} from '@/lib/taskDraft';
import { colors } from '@/lib/theme';
import { extractTasks } from '@/services/ai';
import { createTasks } from '@/services/tasks';

import { MAX_INPUT_LENGTH } from '../../../supabase/functions/_shared/extraction';

const EXAMPLE =
  'Tomorrow I need to review the marketing report, schedule a meeting with Peter, and fix the authentication bug by Friday. The bug is the highest priority.';

type ReviewItem = { id: number; draft: TaskDraft; errors: DraftErrors };
type Notice = { kind: 'error' | 'info'; message: string; canRetry?: boolean };

/** Two stages: write text, then review what the AI found. Nothing is saved before "Save". */
export default function ExtractScreen() {
  const [text, setText] = useState('');
  /** null while writing, a list while reviewing. */
  const [items, setItems] = useState<ReviewItem[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);

  async function extract() {
    if (busy) return;
    const input = text.trim();
    if (!input) {
      setNotice({ kind: 'error', message: 'Write or paste some text first.' });
      return;
    }

    setBusy(true);
    setNotice(null);
    try {
      const tasks = await extractTasks(input);
      if (tasks.length === 0) {
        setNotice({
          kind: 'info',
          message: 'No tasks found in this text. Try describing what you need to do.',
        });
      } else {
        setItems(tasks.map((task, id) => ({ id, draft: toDraft(task), errors: {} })));
      }
    } catch (error) {
      setNotice({ kind: 'error', message: toUserMessage(error), canRetry: true });
    } finally {
      setBusy(false);
    }
  }

  async function saveAll() {
    if (busy || !items) return;

    const checked = items.map((item) => ({ ...item, errors: validateDraft(item.draft) }));
    setItems(checked);
    if (checked.some((item) => Object.keys(item.errors).length > 0)) {
      setNotice({ kind: 'error', message: 'Fix the highlighted fields before saving.' });
      return;
    }

    setBusy(true);
    setNotice(null);
    try {
      await createTasks(items.map((item) => toNewTask(item.draft)));
      setItems(null);
      setText('');
      router.navigate('/');
    } catch (error) {
      setNotice({ kind: 'error', message: toUserMessage(error) });
    } finally {
      setBusy(false);
    }
  }

  function backToText() {
    setItems(null);
    setNotice(null);
  }

  function updateDraft(id: number, draft: TaskDraft) {
    setItems(
      (current) => current?.map((item) => (item.id === id ? { ...item, draft } : item)) ?? null,
    );
  }

  function remove(id: number) {
    const remaining = items?.filter((item) => item.id !== id) ?? [];
    if (remaining.length === 0) backToText();
    else setItems(remaining);
  }

  const banner = notice && (
    <Banner
      kind={notice.kind}
      message={notice.message}
      onRetry={notice.canRetry ? extract : undefined}
    />
  );

  if (!items) {
    return (
      <ScrollView
        key="write"
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets>
        <TextField
          label="What do you need to do?"
          value={text}
          onChangeText={setText}
          placeholder="Paste notes, a message or an email"
          maxLength={MAX_INPUT_LENGTH}
          editable={!busy}
          multiline
          style={styles.input}
        />
        <Text style={styles.hint}>
          {text.length} / {MAX_INPUT_LENGTH}
        </Text>
        {banner}
        <Button title="Extract tasks" onPress={extract} loading={busy} />
        <Button
          title="Try example"
          variant="secondary"
          onPress={() => setText(EXAMPLE)}
          disabled={busy}
        />
      </ScrollView>
    );
  }

  return (
    <ScrollView
      key="review"
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets>
      <Text style={styles.hint}>Check the tasks below. Nothing is saved until you press Save.</Text>
      {items.map((item, index) => (
        <DraftCard
          key={item.id}
          position={index + 1}
          draft={item.draft}
          errors={item.errors}
          onChange={(draft) => updateDraft(item.id, draft)}
          onRemove={() => remove(item.id)}
          disabled={busy}
        />
      ))}
      {banner}
      <Button
        title={items.length === 1 ? 'Save 1 task' : `Save all ${items.length} tasks`}
        onPress={saveAll}
        loading={busy}
      />
      <Button
        title="Discard and edit text"
        variant="secondary"
        onPress={backToText}
        disabled={busy}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { width: '100%', maxWidth: 640, alignSelf: 'center', padding: 20, gap: 14 },
  input: { minHeight: 180 },
  hint: { fontSize: 14, color: colors.muted },
});
