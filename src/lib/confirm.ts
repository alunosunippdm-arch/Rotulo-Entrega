import { Alert } from 'react-native';
import { Presets } from 'react-native-pulsar';

type ConfirmDeleteOptions = {
  title?: string;
  message?: string;
  confirmLabel?: string;
  onConfirm: () => void;
};

export function confirmDelete({ title = 'Delete?', message, confirmLabel = 'Delete', onConfirm }: ConfirmDeleteOptions): void {
  Presets.System.notificationWarning();
  Alert.alert(title, message, [
    { text: 'Cancel', style: 'cancel' },
    { text: confirmLabel, style: 'destructive', onPress: onConfirm },
  ]);
}
