import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { colors } from '@/lib/theme';

type Props = {
  message: string;
  kind?: 'error' | 'info';
  onRetry?: () => void;
};

export function Banner({ message, kind = 'error', onRetry }: Props) {
  const isError = kind === 'error';

  return (
    <View
      accessibilityRole="alert"
      style={[
        styles.banner,
        { backgroundColor: isError ? colors.dangerBackground : colors.infoBackground },
      ]}>
      <Text style={[styles.message, { color: isError ? colors.danger : colors.text }]}>
        {message}
      </Text>
      {onRetry && <Button title="Retry" variant="secondary" onPress={onRetry} />}
    </View>
  );
}

const styles = StyleSheet.create({
  banner: { borderRadius: 10, padding: 12, gap: 12 },
  message: { fontSize: 15, lineHeight: 21 },
});
