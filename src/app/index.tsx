import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Banner } from '@/components/Banner';
import { Button } from '@/components/Button';
import { useAuth } from '@/context/auth';
import { toUserMessage } from '@/lib/errors';
import { supabase } from '@/lib/supabase';
import { colors } from '@/lib/theme';

export default function HomeScreen() {
  const { session } = useAuth();
  const [error, setError] = useState<string | null>(null);

  async function signOut() {
    setError(null);
    // "local" ends the session on this device only.
    const { error } = await supabase.auth.signOut({ scope: 'local' });
    if (error) setError(toUserMessage(error));
  }

  return (
    <View style={styles.container}>
      <Text style={styles.email}>Signed in as {session?.user.email}</Text>
      {error && <Banner message={error} />}
      <Button title="Sign out" variant="secondary" onPress={signOut} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: 24, gap: 16 },
  email: { fontSize: 16, textAlign: 'center', color: colors.text },
});
