import React from 'react';
import { View, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { ScreenWrapper, Card, PrimaryButton } from '../components/UI';

export default function MoreMenuScreen({ navigation }) {
  const { user, isAdmin, logout } = useAuth();

  const items = [
    { label: 'Customers', sub: 'Intake & history', icon: 'people-outline', screen: 'Customers', color: '#0A192F', bg: '#F7F1E3' },
    { label: 'Inspections', sub: 'Device check', icon: 'shield-checkmark-outline', screen: 'Inspections', color: '#059669', bg: '#ECFDF5' },
    { label: 'Shop Expenses', sub: 'Snacks & bills', icon: 'wallet-outline', screen: 'Expenses', color: '#E11D48', bg: '#FFF1F2' },
    { label: 'Notifications', sub: 'Alerts & logs', icon: 'notifications-outline', screen: 'Notifications', color: '#D97706', bg: '#FFFBEB' },
    ...(isAdmin
      ? [
          { label: 'Buy Mobile', sub: '2nd-hand intake', icon: 'phone-portrait-outline', screen: 'MobilePurchase', color: '#4F46E5', bg: '#EEF2FF' },
          { label: 'Vendors & Bills', sub: 'Suppliers & dues', icon: 'business-outline', screen: 'Vendors', color: '#0284C7', bg: '#F0F9FF' },
          { label: 'Stored Bills', sub: 'All invoices', icon: 'document-text-outline', screen: 'Invoices', color: '#059669', bg: '#ECFDF5' },
          { label: 'P&L Reports', sub: 'Finance & Excel', icon: 'bar-chart-outline', screen: 'Finance', color: '#7C3AED', bg: '#F5F3FF' },
          { label: 'Shop Settings', sub: 'GST & profile', icon: 'settings-outline', screen: 'Settings', color: '#475569', bg: '#F1F5F9' },
        ]
      : []),
  ];

  return (
    <ScreenWrapper scrollable>
      <View
        style={{
          backgroundColor: '#0F172A',
          borderRadius: 18,
          padding: 18,
          marginBottom: 14,
          borderWidth: 1,
          borderColor: '#1E293B',
          flexDirection: 'row',
          alignItems: 'center',
        }}
      >
        <View
          style={{
            width: 46,
            height: 46,
            borderRadius: 14,
            backgroundColor: '#0A192F',
            alignItems: 'center',
            justifyContent: 'center',
            marginRight: 12,
          }}
        >
          <Text style={{ fontSize: 18, fontWeight: '800', color: '#FFFFFF' }}>
            {(user?.name || 'A').slice(0, 1).toUpperCase()}
          </Text>
        </View>
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Text style={{ fontSize: 10, fontWeight: '700', color: '#60A5FA', textTransform: 'uppercase' }}>
              {isAdmin ? 'Admin Console' : 'Shop Common Login'}
            </Text>
          </View>
          <Text style={{ fontSize: 17, fontWeight: '700', color: '#FFFFFF', marginTop: 1 }} numberOfLines={1}>
            {user?.name}
          </Text>
          <Text style={{ fontSize: 11.5, color: '#94A3B8' }} numberOfLines={1}>
            {user?.email}
          </Text>
        </View>
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
        {items.map((item) => (
          <Card
            key={item.screen}
            onPress={() => navigation.navigate(item.screen)}
            style={{
              width: '48.6%',
              padding: 13,
              borderRadius: 15,
              marginBottom: 10,
            }}
          >
            <View
              style={{
                width: 36,
                height: 36,
                borderRadius: 10,
                backgroundColor: item.bg,
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 9,
              }}
            >
              <Ionicons name={item.icon} size={18} color={item.color} />
            </View>
            <Text style={{ fontSize: 13, fontWeight: '700', color: '#0F172A' }} numberOfLines={1}>
              {item.label}
            </Text>
            <Text style={{ fontSize: 10.5, color: '#64748B', marginTop: 2 }} numberOfLines={1}>
              {item.sub}
            </Text>
          </Card>
        ))}
      </View>

      <PrimaryButton
        title="Logout"
        variant="danger"
        icon="log-out-outline"
        onPress={logout}
        style={{ marginTop: 8 }}
      />
    </ScreenWrapper>
  );
}
