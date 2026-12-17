import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput } from 'react-native';

import { Banner } from '@/components/Banner';
import { Button } from '@/components/Button';
import { toUserMessage } from '@/lib/errors';
import { supabase } from '@/lib/supabase';
import { colors } from '@/lib/theme';

const MIN_PASSWORD_LENGTH = 6;

type Notice = { kind: 'error' | 'info'; message: string };

export default function AuthScreen() {
  const [mode, setMode] = useState<'signIn' | 'signUp'>('signIn');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);

  const isSignUp = mode === 'signUp';

  function switchMode() {
    setMode(isSignUp ? 'signIn' : 'signUp');
    setNotice(null);
  }

  async function submit() {
    if (submitting) return;

    const credentials = { email: email.trim(), password };
    if (!/^\S+@\S+\.\S+$/.test(credentials.email)) {
      setNotice({ kind: 'error', message: 'Enter a valid email address.' });
      return;
    }
    if (password.length < MIN_PASSWORD_LENGTH) {
      setNotice({
        kind: 'error',
        message: `Your password needs at least ${MIN_PASSWORD_LENGTH} characters.`,
      });
      return;
    }

    setSubmitting(true);
    setNotice(null);
    try {
      const { data, error } = isSignUp
        ? await supabase.auth.signUp(credentials)
        : await supabase.auth.signInWithPassword(credentials);
      if (error) throw error;

      // With a session, the root layout switches to the app by itself. Without
      // one, the project requires the email to be confirmed first.
      if (!data.session) {
        setMode('signIn');
        setNotice({ kind: 'info', message: 'Check your email to confirm your account, then sign in.' });
      }
    } catch (error) {
      setNotice({ kind: 'error', message: toUserMessage(error) });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>AI Task Manager</Text>
        <Text style={styles.subtitle}>{isSignUp ? 'Create your account' : 'Sign in to your tasks'}</Text>

        {notice && <Banner kind={notice.kind} message={notice.message} />}

        <TextInput
          style={styles.input}
          value={email}
          onChangeText={setEmail}
          placeholder="Email"
          accessibilityLabel="Email"
          placeholderTextColor={colors.muted}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          keyboardType="email-address"
          editable={!submitting}
        />
        <TextInput
          style={styles.input}
          value={password}
          onChangeText={setPassword}
          placeholder="Password"
          accessibilityLabel="Password"
          placeholderTextColor={colors.muted}
          secureTextEntry
          autoCapitalize="none"
          autoComplete={isSignUp ? 'new-password' : 'current-password'}
          onSubmitEditing={submit}
          editable={!submitting}
        />

        <Button title={isSignUp ? 'Sign up' : 'Sign in'} onPress={submit} loading={submitting} />
        <Button
          title={isSignUp ? 'I already have an account' : 'Create an account'}
          variant="secondary"
          onPress={switchMode}
          disabled={submitting}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    padding: 24,
    gap: 14,
  },
  title: { fontSize: 28, fontWeight: '700', color: colors.text },
  subtitle: { fontSize: 16, color: colors.muted, marginBottom: 8 },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    backgroundColor: colors.surface,
    paddingHorizontal: 14,
    fontSize: 16,
    color: colors.text,
  },
});
