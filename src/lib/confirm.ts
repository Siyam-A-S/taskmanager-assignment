import { Alert, Platform } from 'react-native';

/** Asks before a destructive action. Alert does nothing on web, so use the browser's dialog there. */
export function confirmDelete(title: string, onConfirm: () => void) {
  const message = `"${title}" will be permanently deleted.`;

  if (Platform.OS === 'web') {
    if (window.confirm(`Delete task?\n${message}`)) onConfirm();
    return;
  }
  Alert.alert('Delete task?', message, [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Delete', style: 'destructive', onPress: onConfirm },
  ]);
}
