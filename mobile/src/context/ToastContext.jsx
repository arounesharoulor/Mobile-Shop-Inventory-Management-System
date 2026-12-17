import React, { createContext, useContext, useState, useCallback, useRef } from 'react';
import { View, Text, TouchableOpacity, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const ToastContext = createContext({ showToast: () => {} });

let globalToastFn = null;
export const triggerGlobalToast = (message, type = 'info', title = '') => {
  if (globalToastFn) {
    globalToastFn(message, type, title);
    return true;
  }
  return false;
};

export const useToast = () => useContext(ToastContext);

export const ToastProvider = ({ children }) => {
  const [toast, setToast] = useState(null);
  const timerRef = useRef(null);

  const showToast = useCallback((message, type = 'success', title = '') => {
    if (!message) return;
    if (timerRef.current) clearTimeout(timerRef.current);
    setToast({ message, type, title, id: Date.now() });
    timerRef.current = setTimeout(() => {
      setToast(null);
    }, 4000);
  }, []);

  React.useEffect(() => {
    globalToastFn = showToast;
    return () => {
      if (globalToastFn === showToast) globalToastFn = null;
    };
  }, [showToast]);

  const palette = {
    success: { bg: '#065F46', border: '#10B981', icon: 'checkmark-circle' },
    info: { bg: '#1E3A8A', border: '#3B82F6', icon: 'notifications' },
    warning: { bg: '#92400E', border: '#F59E0B', icon: 'alert-circle' },
    error: { bg: '#9F1239', border: '#FB7185', icon: 'close-circle' },
  };
  const p = palette[toast?.type] || palette.info;

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      {toast ? (
        <View
          pointerEvents="box-none"
          style={{
            position: Platform.OS === 'web' ? 'fixed' : 'absolute',
            top: Platform.OS === 'web' ? 18 : 48,
            left: 16,
            right: 16,
            alignItems: 'center',
            zIndex: 99999,
          }}
        >
          <TouchableOpacity
            activeOpacity={0.9}
            onPress={() => setToast(null)}
            style={{
              width: '100%',
              maxWidth: 460,
              backgroundColor: p.bg,
              borderLeftWidth: 4,
              borderLeftColor: p.border,
              borderRadius: 12,
              paddingHorizontal: 14,
              paddingVertical: 11,
              flexDirection: 'row',
              alignItems: 'center',
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 6 },
              shadowOpacity: 0.25,
              shadowRadius: 12,
              elevation: 8,
            }}
          >
            <Ionicons name={p.icon} size={20} color="#FFFFFF" style={{ marginRight: 10 }} />
            <View style={{ flex: 1 }}>
              {toast.title ? (
                <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '700', marginBottom: 1 }}>
                  {toast.title}
                </Text>
              ) : null}
              <Text style={{ color: '#F8FAFC', fontSize: 12, fontWeight: '500' }} numberOfLines={2}>
                {toast.message}
              </Text>
            </View>
            <Ionicons name="close" size={16} color="#CBD5E1" style={{ marginLeft: 8 }} />
          </TouchableOpacity>
        </View>
      ) : null}
    </ToastContext.Provider>
  );
};
