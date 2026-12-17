import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Segmented } from '@/components/Segmented';
import { TextField } from '@/components/TextField';
import { addDays, toISODate } from '@/lib/dates';
import {
  MAX_DESCRIPTION_LENGTH,
  MAX_TITLE_LENGTH,
  type DraftErrors,
  type TaskDraft,
} from '@/lib/taskDraft';
import { colors } from '@/lib/theme';

const PRIORITIES = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
] as const;

type Props = {
  draft: TaskDraft;
  errors: DraftErrors;
  onChange: (draft: TaskDraft) => void;
  disabled?: boolean;
};

/** The editable fields of a task. */
export function TaskFields({ draft, errors, onChange, disabled }: Props) {
  const set = (changes: Partial<TaskDraft>) => onChange({ ...draft, ...changes });
  const deadlineShortcuts = [
    { label: 'Today', value: () => toISODate(new Date()) },
    { label: 'Tomorrow', value: () => toISODate(addDays(new Date(), 1)) },
    { label: 'Clear', value: () => '' },
  ];

  return (
    <View style={styles.fields}>
      <TextField
        label="Title"
        value={draft.title}
        onChangeText={(title) => set({ title })}
        error={errors.title}
        maxLength={MAX_TITLE_LENGTH}
        editable={!disabled}
      />
      <TextField
        label="Description"
        value={draft.description}
        onChangeText={(description) => set({ description })}
        error={errors.description}
        maxLength={MAX_DESCRIPTION_LENGTH}
        editable={!disabled}
        multiline
      />
      <View style={styles.group}>
        <Text style={styles.label}>Priority</Text>
        <Segmented
          label="Priority"
          options={PRIORITIES}
          value={draft.priority}
          onChange={(priority) => set({ priority })}
          disabled={disabled}
        />
      </View>
      <View style={styles.group}>
        <TextField
          label="Deadline (optional)"
          value={draft.deadline}
          onChangeText={(deadline) => set({ deadline })}
          error={errors.deadline}
          placeholder="YYYY-MM-DD"
          keyboardType="numbers-and-punctuation"
          autoCorrect={false}
          maxLength={10}
          editable={!disabled}
        />
        <View style={styles.shortcuts}>
          {deadlineShortcuts.map(({ label, value }) => (
            <Pressable
              key={label}
              accessibilityRole="button"
              accessibilityLabel={`Deadline: ${label}`}
              disabled={disabled}
              hitSlop={8}
              onPress={() => set({ deadline: value() })}>
              <Text style={styles.shortcut}>{label}</Text>
            </Pressable>
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fields: { gap: 16 },
  group: { gap: 8 },
  label: { fontSize: 14, fontWeight: '600', color: colors.text },
  shortcuts: { flexDirection: 'row', gap: 24, paddingVertical: 4 },
  shortcut: { fontSize: 15, fontWeight: '600', color: colors.primary },
});
