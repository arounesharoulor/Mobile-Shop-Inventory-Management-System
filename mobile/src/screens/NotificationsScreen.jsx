import React, { useCallback, useState } from 'react';
import { View, Text, FlatList, Alert, Platform } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import apiClient, { extractErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { ScreenWrapper, Card, EmptyState, LoadingView } from '../components/UI';

export default function NotificationsScreen({ navigation }) {
  const { isAdmin } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadNotifications = async () => {
    try {
      const res = await apiClient.get('/notifications');
      setItems(res.data.data || []);
    } catch (err) {
      Alert.alert('Error', extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadNotifications();
    }, [])
  );

  const resolveTargetScreen = (item) => {
    const t = (item?.type || '').toLowerCase();
    const txt = `${item?.title || ''} ${item?.message || ''}`.toLowerCase();
    if (t.includes('repair') || txt.includes('repair')) {
      return t === 'repair_invoice_generated' && isAdmin ? 'Invoices' : 'Repairs';
    }
    if (t.includes('invoice') || txt.includes('invoice') || txt.includes('bill') || txt.includes('due')) {
      return isAdmin ? 'Invoices' : 'POS';
    }
    if (t.includes('stock') || t.includes('restock') || txt.includes('stock') || txt.includes('inventory')) {
      return 'Inventory';
    }
    if (t.includes('inspection') || txt.includes('inspection')) {
      return 'Inspections';
    }
    if (t.includes('expense') || txt.includes('expense')) {
      return 'Expenses';
    }
    if (t.includes('vendor') || txt.includes('vendor')) {
      return isAdmin ? 'Vendors' : 'Dashboard';
    }
    if (t.includes('customer') || txt.includes('customer')) {
      return 'Customers';
    }
    return 'Dashboard';
  };

  const handlePressNotification = async (item) => {
    try {
      await apiClient.put(`/notifications/${item._id}/read`);
    } catch {
      // ignore
    }
    const target = resolveTargetScreen(item);
    const tabScreens = new Set(
      isAdmin
        ? ['Dashboard', 'POS', 'Inventory', 'Repairs', 'Finance']
        : ['Dashboard', 'POS', 'Inventory', 'Repairs', 'Expenses']
    );
    if (Platform.OS === 'web') {
      navigation.navigate(target);
    } else if (tabScreens.has(target)) {
      navigation.getParent()?.navigate(target);
    } else {
      navigation.navigate(target);
    }
  };

  return (
    <ScreenWrapper>
      <View className="px-4 pt-3 flex-1">
        <Text className="text-lg font-bold text-slate-900 mb-3">Notifications & Alerts</Text>
        {loading ? (
          <LoadingView />
        ) : (
          <FlatList
            data={items}
            keyExtractor={(i) => i._id}
            ListEmptyComponent={<EmptyState title="All caught up!" subtitle="No new alerts." />}
            renderItem={({ item }) => {
              const isInvoiceAlert =
                item.type === 'sale_invoice_generated' || item.type === 'repair_invoice_generated';
              const accentBg = isInvoiceAlert ? '#ECFDF5' : '#F7F1E3';
              const accentBorder = isInvoiceAlert ? '#6EE7B7' : '#93C5FD';
              const titleColor = isInvoiceAlert ? '#047857' : '#172C48';
              return (
                <Card
                  onPress={() => handlePressNotification(item)}
                  style={
                    item.isRead
                      ? { opacity: 0.72 }
                      : { borderColor: accentBorder, backgroundColor: accentBg }
                  }
                >
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                    <Text style={{ fontSize: 12, fontWeight: '700', color: titleColor, flex: 1, marginRight: 8 }} numberOfLines={1}>
                      {item.title}
                    </Text>
                    <Text style={{ fontSize: 10, color: '#64748B' }}>
                      {new Date(item.createdAt).toLocaleString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </Text>
                  </View>
                  <Text style={{ fontSize: 12, color: '#1E293B', lineHeight: 17 }}>{item.message}</Text>
                </Card>
              );
            }}
          />
        )}
      </View>
    </ScreenWrapper>
  );
}
