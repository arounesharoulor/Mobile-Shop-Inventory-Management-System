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
            renderItem={({ item }) => (
              <Card
                onPress={() => markRead(item._id)}
                style={
                  item.isRead
                    ? { opacity: 0.7 }
                    : { borderColor: '#93C5FD', backgroundColor: '#EFF6FF' }
                }
              >
                <View className="flex-row justify-between items-center mb-1">
                  <Text className="text-xs font-bold text-blue-700">{item.title}</Text>
                  <Text className="text-[10px] text-slate-400">
                    {new Date(item.createdAt).toLocaleDateString()}
                  </Text>
                </View>
                <Text className="text-xs text-slate-800">{item.message}</Text>
              </Card>
            )}
          />
        )}
      </View>
    </ScreenWrapper>
  );
}
