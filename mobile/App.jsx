import React from 'react';
import { Platform, View, Text, TextInput } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NativeWindStyleSheet } from 'nativewind';
import { AuthProvider } from './src/context/AuthContext';
import { ToastProvider } from './src/context/ToastContext';
import AppNavigator from './src/navigation/AppNavigator';
import { initWebAlertPolyfill } from './src/utils/platformAlert';

NativeWindStyleSheet.setOutput({
  default: 'native',
});

initWebAlertPolyfill();

if (Platform.OS !== 'web') {
  Text.defaultProps = { ...(Text.defaultProps || {}), allowFontScaling: false };
  TextInput.defaultProps = { ...(TextInput.defaultProps || {}), allowFontScaling: false };
}

export default function App() {
  const isWeb = Platform.OS === 'web';

  return (
    <SafeAreaProvider>
      <AuthProvider>
        <ToastProvider>
          <StatusBar style="dark" />
          <View style={{ flex: 1, minHeight: isWeb ? '100vh' : undefined, backgroundColor: '#F1F5F9' }}>
            <AppNavigator />
          </View>
        </ToastProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
