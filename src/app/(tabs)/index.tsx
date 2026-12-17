import { router, Tabs } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { Banner } from '@/components/Banner';
import { Button } from '@/components/Button';
import { Segmented } from '@/components/Segmented';
import { TaskCard } from '@/components/TaskCard';
import { useTasks } from '@/hooks/useTasks';
import { confirmDelete } from '@/lib/confirm';
import { toUserMessage } from '@/lib/errors';
import { supabase } from '@/lib/supabase';
import { colors } from '@/lib/theme';

const FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'todo', label: 'To do' },
  { value: 'completed', label: 'Completed' },
] as const;

type Filter = (typeof FILTERS)[number]['value'];

const EMPTY_MESSAGES: Record<Filter, string> = {
  all: 'No tasks yet. Create a task to get started.',
  todo: 'Nothing left to do.',
  completed: 'No completed tasks yet.',
};

export default function TasksScreen() {
  const { tasks, loadError, actionError, busyIds, reload, toggleComplete, remove } = useTasks();
  const [filter, setFilter] = useState<Filter>('all');
  const [refreshing, setRefreshing] = useState(false);
  const [signOutError, setSignOutError] = useState<string | null>(null);

  async function refresh() {
    setRefreshing(true);
    await reload();
    setRefreshing(false);
  }

  async function signOut() {
    setSignOutError(null);
    // "local" ends the session on this device only.
    const { error } = await supabase.auth.signOut({ scope: 'local' });
    if (error) setSignOutError(toUserMessage(error));
  }

  const error = actionError ?? signOutError;
  const visibleTasks = tasks?.filter((task) => filter === 'all' || task.status === filter) ?? [];

  return (
    <>
      <Tabs.Screen
        options={{
          headerRight: () => (
            <Pressable accessibilityRole="button" hitSlop={12} onPress={signOut}>
              <Text style={styles.signOut}>Sign out</Text>
            </Pressable>
          ),
        }}
      />
      <FlatList
        data={visibleTasks}
        keyExtractor={(task) => task.id}
        contentContainerStyle={styles.content}
        refreshing={refreshing}
        onRefresh={refresh}
        ListHeaderComponent={
          <View style={styles.header}>
            <Button title="New task" onPress={() => router.push('/task/new')} />
            <Segmented label="Filter tasks" options={FILTERS} value={filter} onChange={setFilter} />
            {loadError && <Banner message={loadError} onRetry={reload} />}
            {error && <Banner message={error} />}
          </View>
        }
        ListEmptyComponent={
          <>
            {tasks && <Text style={styles.empty}>{EMPTY_MESSAGES[filter]}</Text>}
            {!tasks && !loadError && (
              <ActivityIndicator size="large" color={colors.primary} style={styles.loading} />
            )}
          </>
        }
        renderItem={({ item }) => (
          <TaskCard
            task={item}
            busy={busyIds.has(item.id)}
            onToggle={() => toggleComplete(item)}
            onEdit={() => router.push({ pathname: '/task/[id]', params: { id: item.id } })}
            onDelete={() => confirmDelete(item.title, () => remove(item))}
          />
        )}
      />
    </>
  );
}

const styles = StyleSheet.create({
  content: { width: '100%', maxWidth: 760, alignSelf: 'center', padding: 16, gap: 12 },
  header: { gap: 12 },
  empty: { textAlign: 'center', color: colors.muted, fontSize: 16, marginTop: 40 },
  loading: { marginTop: 40 },
  signOut: { color: colors.primary, fontSize: 16, paddingHorizontal: 16 },
});
