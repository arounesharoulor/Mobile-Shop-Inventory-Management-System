import { Alert, Platform } from 'react-native';
import { triggerGlobalToast } from '../context/ToastContext';

export const initWebAlertPolyfill = () => {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    Alert.alert = (title, message = '', buttons = []) => {
      if (Array.isArray(buttons) && buttons.length > 1) {
        const text = message ? `${title}\n\n${message}` : String(title);
        const confirmBtn = buttons.find((b) => b.style !== 'cancel') || buttons[buttons.length - 1];
        if (window.confirm(text)) {
          confirmBtn?.onPress?.();
        } else {
          const cancelBtn = buttons.find((b) => b.style === 'cancel');
          cancelBtn?.onPress?.();
        }
        return;
      }

      const t = String(title || '');
      const lower = t.toLowerCase();
      const type =
        lower.includes('error') || lower.includes('failed') || lower.includes('limit') || lower.includes('required')
          ? 'error'
          : lower.includes('validation') || lower.includes('warning')
          ? 'warning'
          : lower.includes('success') || lower.includes('created') || lower.includes('updated') || lower.includes('generated')
          ? 'success'
          : 'info';

      const shown = triggerGlobalToast(String(message || t), type, message ? t : '');
      if (!shown) {
        window.alert(message ? `${t}\n\n${message}` : t);
      }
      if (Array.isArray(buttons) && buttons[0]?.onPress) {
        buttons[0].onPress();
      }
    };
  }
};
