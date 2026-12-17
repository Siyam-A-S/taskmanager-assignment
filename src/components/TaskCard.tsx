import { Pressable, StyleSheet, Text, View } from 'react-native';

import { formatISODate, toISODate } from '@/lib/dates';
import { colors } from '@/lib/theme';
import type { Task } from '@/types/task';

const PRIORITY = {
  low: { label: 'Low', color: colors.muted },
  medium: { label: 'Medium', color: colors.primary },
  high: { label: 'High', color: colors.danger },
};

type Props = {
  task: Task;
  busy: boolean;
  onToggle: () => void;
  onEdit: () => void;
  onDelete: () => void;
};

export function TaskCard({ task, busy, onToggle, onEdit, onDelete }: Props) {
  const completed = task.status === 'completed';
  const priority = PRIORITY[task.priority];
  const overdue = !completed && task.deadline !== null && task.deadline < toISODate(new Date());

  return (
    <View style={[styles.card, busy && styles.busy]}>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityLabel={`Complete ${task.title}`}
        aria-checked={completed}
        aria-disabled={busy}
        disabled={busy}
        hitSlop={10}
        onPress={onToggle}
        style={[styles.checkbox, completed && styles.checked]}>
        {completed && <Text style={styles.checkmark}>✓</Text>}
      </Pressable>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Edit ${task.title}`}
        disabled={busy}
        onPress={onEdit}
        style={styles.body}>
        <Text style={[styles.title, completed && styles.completedTitle]}>{task.title}</Text>
        {task.description !== '' && (
          <Text style={styles.description} numberOfLines={2}>
            {task.description}
          </Text>
        )}
        <View style={styles.details}>
          <Text style={[styles.detail, { color: priority.color }]}>{priority.label} priority</Text>
          {task.deadline && (
            <Text style={[styles.detail, overdue && styles.overdue]}>
              {overdue ? 'Overdue: ' : 'Due '}
              {formatISODate(task.deadline)}
            </Text>
          )}
        </View>
      </Pressable>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Delete ${task.title}`}
        disabled={busy}
        hitSlop={10}
        onPress={onDelete}>
        <Text style={styles.delete}>Delete</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  busy: { opacity: 0.5 },
  checkbox: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checked: { backgroundColor: colors.primary },
  checkmark: { color: colors.surface, fontSize: 15, fontWeight: '700' },
  body: { flex: 1, gap: 4 },
  title: { fontSize: 17, fontWeight: '600', color: colors.text },
  completedTitle: { textDecorationLine: 'line-through', color: colors.muted },
  description: { fontSize: 15, color: colors.muted },
  details: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 16, rowGap: 4, marginTop: 4 },
  detail: { fontSize: 14, fontWeight: '500', color: colors.muted },
  overdue: { color: colors.danger },
  delete: { fontSize: 15, color: colors.danger },
});
