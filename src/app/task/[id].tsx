import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Banner } from '@/components/Banner';
import { Button } from '@/components/Button';
import { Segmented } from '@/components/Segmented';
import { TaskFields } from '@/components/TaskFields';
import { toUserMessage } from '@/lib/errors';
import {
  emptyDraft,
  toDraft,
  toNewTask,
  validateDraft,
  type DraftErrors,
  type TaskDraft,
} from '@/lib/taskDraft';
import { colors } from '@/lib/theme';
import { createTasks, getTask, updateTask } from '@/services/tasks';
import type { TaskStatus } from '@/types/task';

const STATUSES = [
  { value: 'todo', label: 'To do' },
  { value: 'completed', label: 'Completed' },
] as const;

/** Creates a task at /task/new and edits one at /task/<id>. */
export default function TaskScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const isNew = id === 'new';

  /** null while an existing task is loading. */
  const [draft, setDraft] = useState<TaskDraft | null>(isNew ? emptyDraft : null);
  const [status, setStatus] = useState<TaskStatus>('todo');
  const [fieldErrors, setFieldErrors] = useState<DraftErrors>({});
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      const task = await getTask(id);
      setDraft(toDraft(task));
      setStatus(task.status);
    } catch (error) {
      setLoadError(toUserMessage(error));
    }
  }, [id]);

  useEffect(() => {
    if (!isNew) load();
  }, [isNew, load]);

  async function save() {
    if (!draft || saving) return;

    const errors = validateDraft(draft);
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSaving(true);
    setSaveError(null);
    try {
      const task = toNewTask(draft);
      if (isNew) await createTasks([task]);
      else await updateTask(id, { ...task, status });

      if (router.canGoBack()) router.back();
      else router.replace('/');
    } catch (error) {
      setSaveError(toUserMessage(error));
      setSaving(false);
    }
  }

  return (
    <>
      <Stack.Screen options={{ title: isNew ? 'New task' : 'Edit task' }} />
      <ScrollView
        contentContainerStyle={styles.content}
        // The iOS header is translucent, so start the content below it.
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets>
        {loadError && <Banner message={loadError} onRetry={load} />}
        {!draft && !loadError && <ActivityIndicator size="large" color={colors.primary} />}
        {draft && (
          <>
            <TaskFields draft={draft} errors={fieldErrors} onChange={setDraft} disabled={saving} />
            {!isNew && (
              <View style={styles.status}>
                <Text style={styles.label}>Status</Text>
                <Segmented
                  label="Status"
                  options={STATUSES}
                  value={status}
                  onChange={setStatus}
                  disabled={saving}
                />
              </View>
            )}
            {saveError && <Banner message={saveError} />}
            <Button title={isNew ? 'Create task' : 'Save changes'} onPress={save} loading={saving} />
          </>
        )}
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  content: { width: '100%', maxWidth: 640, alignSelf: 'center', padding: 20, gap: 20 },
  status: { gap: 8 },
  label: { fontSize: 14, fontWeight: '600', color: colors.text },
});
