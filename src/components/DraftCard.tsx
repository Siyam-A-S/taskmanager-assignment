import { Pressable, StyleSheet, Text, View } from 'react-native';

import { TaskFields } from '@/components/TaskFields';
import type { DraftErrors, TaskDraft } from '@/lib/taskDraft';
import { colors } from '@/lib/theme';

type Props = {
  position: number;
  draft: TaskDraft;
  errors: DraftErrors;
  onChange: (draft: TaskDraft) => void;
  onRemove: () => void;
  disabled: boolean;
};

/** One extracted task that the user can correct or drop before saving. */
export function DraftCard({ position, draft, errors, onChange, onRemove, disabled }: Props) {
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.heading}>Task {position}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Remove task ${position}`}
          disabled={disabled}
          hitSlop={10}
          onPress={onRemove}>
          <Text style={styles.remove}>Remove</Text>
        </Pressable>
      </View>
      <TaskFields draft={draft} errors={errors} onChange={onChange} disabled={disabled} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 14,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  header: { flexDirection: 'row', justifyContent: 'space-between' },
  heading: { fontSize: 16, fontWeight: '700', color: colors.text },
  remove: { fontSize: 15, color: colors.danger },
});
