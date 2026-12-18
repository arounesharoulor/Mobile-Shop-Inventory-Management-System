import React, { useCallback, useState } from 'react';
import { View, Text, FlatList, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import apiClient, { extractErrorMessage } from '../api/client';
import { ScreenWrapper, Card, EmptyState, LoadingView } from '../components/UI';

export default function NotificationsScreen() {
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

  const markRead = async (id) => {
    try {
      await apiClient.put(`/notifications/${id}/read`);
      loadNotifications();
    } catch {
      // ignore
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
              const accentBg = isInvoiceAlert ? '#ECFDF5' : '#FEF3C7';
              const accentBorder = isInvoiceAlert ? '#6EE7B7' : '#93C5FD';
              const titleColor = isInvoiceAlert ? '#047857' : '#09090B';
              return (
                <Card
                  onPress={() => markRead(item._id)}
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
