import { Alert, Platform } from 'react-native';

export const initWebAlertPolyfill = () => {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    Alert.alert = (title, message = '', buttons = []) => {
      const text = message ? `${title}\n\n${message}` : String(title);
      if (Array.isArray(buttons) && buttons.length > 1) {
        const confirmBtn = buttons.find((b) => b.style !== 'cancel') || buttons[buttons.length - 1];
        if (window.confirm(text)) {
          confirmBtn?.onPress?.();
        } else {
          const cancelBtn = buttons.find((b) => b.style === 'cancel');
          cancelBtn?.onPress?.();
        }
      } else {
        window.alert(text);
        if (Array.isArray(buttons) && buttons[0]?.onPress) {
          buttons[0].onPress();
        }
      }
    };
  }
};
