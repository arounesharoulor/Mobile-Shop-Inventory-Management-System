import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { ScreenWrapper, Card, PrimaryButton } from '../components/UI';

export default function MoreMenuScreen({ navigation }) {
  const { user, isAdmin, logout } = useAuth();

  const items = [
    { label: 'Customers', icon: 'people-outline', screen: 'Customers' },
    { label: 'Mobile Inspections', icon: 'shield-checkmark-outline', screen: 'Inspections' },
    { label: 'Notifications', icon: 'notifications-outline', screen: 'Notifications' },
    ...(isAdmin
      ? [
          { label: 'Used Mobile Purchase', icon: 'phone-portrait-outline', screen: 'MobilePurchase' },
          { label: 'Vendors & Bills', icon: 'business-outline', screen: 'Vendors' },
          { label: 'Invoices & Dues', icon: 'document-text-outline', screen: 'Invoices' },
          { label: 'Employee Management', icon: 'person-add-outline', screen: 'Employees' },
          { label: 'Finance & Reports', icon: 'bar-chart-outline', screen: 'Finance' },
          { label: 'Shop Settings', icon: 'settings-outline', screen: 'Settings' },
        ]
      : []),
  ];

  return (
    <ScreenWrapper scrollable>
      <Card className="bg-slate-900">
        <Text className="text-xs font-semibold text-blue-400 uppercase">{user?.role}</Text>
        <Text className="text-lg font-bold text-white mt-0.5">{user?.name}</Text>
        <Text className="text-xs text-slate-400">{user?.email}</Text>
      </Card>

      <View className="mt-2">
        {items.map((item) => (
          <Card key={item.screen} onPress={() => navigation.navigate(item.screen)}>
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center">
                <View className="w-9 h-9 rounded-xl bg-blue-50 items-center justify-center mr-3">
                  <Ionicons name={item.icon} size={18} color="#2563EB" />
                </View>
                <Text className="text-sm font-semibold text-slate-900">{item.label}</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color="#94A3B8" />
            </View>
          </Card>
        ))}
      </View>

      <PrimaryButton
        title="Logout"
        variant="danger"
        icon="log-out-outline"
        onPress={logout}
        className="mt-4"
      />
    </ScreenWrapper>
  );
}
