import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  RefreshControl,
  ScrollView,
  TouchableOpacity,
  Alert,
  Platform,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import apiClient, { extractErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { Card, StatCard, StatusBadge, LoadingView, SectionHeader } from '../components/UI';

export default function EmployeeDashboardScreen({ navigation }) {
  const { user, logout } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchDashboard = async () => {
    try {
      const res = await apiClient.get('/dashboard/employee');
      setData(res.data.data);
    } catch (err) {
      Alert.alert('Error', extractErrorMessage(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchDashboard();
    }, [])
  );

  if (loading && !data) return <LoadingView message="Loading Shop Operations..." />;

  const stats = data?.stats || {};
  const activeRepairsList = data?.activeRepairsList || [];
  const lowStockList = data?.lowStockList || [];
  const goToModule = (screen) => {
    if (Platform.OS === 'web') {
      navigation.navigate(screen);
    } else {
      navigation.navigate('More', { screen });
    }
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: '#F1F5F9', paddingHorizontal: 16, paddingTop: 14 }}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true);
            fetchDashboard();
          }}
        />
      }
    >
      {/* Employee Operations Hero Banner */}
      <View
        style={{
          backgroundColor: '#0F172A',
          borderRadius: Platform.OS === 'web' ? 20 : 14,
          padding: Platform.OS === 'web' ? 20 : 12,
          marginBottom: Platform.OS === 'web' ? 16 : 10,
          shadowColor: '#0F172A',
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.15,
          shadowRadius: 10,
          elevation: 3,
        }}
      >
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <View style={{ flex: 1, marginRight: 8 }}>
            <View
              style={{
                backgroundColor: 'rgba(16,185,129,0.2)',
                paddingHorizontal: 8,
                paddingVertical: 3,
                borderRadius: 999,
                alignSelf: 'flex-start',
                marginBottom: 6,
              }}
            >
              <Text maxFontSizeMultiplier={1.15} style={{ fontSize: 9, fontWeight: '700', color: '#6EE7B7' }}>
                SHOP FLOOR OPERATIONS
              </Text>
            </View>
            <Text maxFontSizeMultiplier={1.15} style={{ fontSize: Platform.OS === 'web' ? 22 : 16, fontWeight: '800', color: '#FFFFFF' }} numberOfLines={1}>
              Hello, {user?.name}
            </Text>
            <Text maxFontSizeMultiplier={1.15} style={{ fontSize: Platform.OS === 'web' ? 12 : 10.5, color: '#94A3B8', marginTop: 1 }}>
              {user?.employeeId} • Daily Billing, Repairs & Stock
            </Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            <TouchableOpacity
              onPress={() => goToModule('Notifications')}
              style={{
                width: 32,
                height: 32,
                borderRadius: 9,
                backgroundColor: '#1E293B',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Ionicons name="notifications-outline" size={16} color="#F8FAFC" />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={logout}
              style={{
                width: 32,
                height: 32,
                borderRadius: 9,
                backgroundColor: '#1E293B',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Ionicons name="log-out-outline" size={16} color="#FDA4AF" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Quick Actions inside Hero */}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 16 }}>
          <TouchableOpacity
            onPress={() => navigation.navigate('Repairs')}
            style={{
              backgroundColor: '#2563EB',
              borderRadius: 10,
              paddingHorizontal: 14,
              paddingVertical: 9,
              flexDirection: 'row',
              alignItems: 'center',
            }}
          >
            <Ionicons name="construct-outline" size={16} color="#FFF" />
            <Text style={{ color: '#FFF', fontWeight: '700', fontSize: 12, marginLeft: 6 }}>
              Phone Repair Intake
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => navigation.navigate('POS')}
            style={{
              backgroundColor: '#059669',
              borderRadius: 10,
              paddingHorizontal: 14,
              paddingVertical: 9,
              flexDirection: 'row',
              alignItems: 'center',
            }}
          >
            <Ionicons name="receipt-outline" size={16} color="#FFF" />
            <Text style={{ color: '#FFF', fontWeight: '700', fontSize: 12, marginLeft: 6 }}>
              POS Billing
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => goToModule('Customers')}
            style={{
              backgroundColor: '#1E293B',
              borderRadius: 10,
              paddingHorizontal: 14,
              paddingVertical: 9,
              flexDirection: 'row',
              alignItems: 'center',
            }}
          >
            <Ionicons name="people-outline" size={16} color="#FFF" />
            <Text style={{ color: '#FFF', fontWeight: '600', fontSize: 12, marginLeft: 6 }}>
              Customers
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => goToModule('Vendors')}
            style={{
              backgroundColor: '#1E293B',
              borderRadius: 10,
              paddingHorizontal: 14,
              paddingVertical: 9,
              flexDirection: 'row',
              alignItems: 'center',
            }}
          >
            <Ionicons name="business-outline" size={16} color="#FFF" />
            <Text style={{ color: '#FFF', fontWeight: '600', fontSize: 12, marginLeft: 6 }}>
              Vendors
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => navigation.navigate('Inventory')}
            style={{
              backgroundColor: '#E11D48',
              borderRadius: 10,
              paddingHorizontal: 14,
              paddingVertical: 9,
              flexDirection: 'row',
              alignItems: 'center',
            }}
          >
            <Ionicons name="notifications-outline" size={16} color="#FFF" />
            <Text style={{ color: '#FFF', fontWeight: '700', fontSize: 12, marginLeft: 6 }}>
              Notify Restock
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <SectionHeader title="Quick Guide — What would you like to do?" />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginBottom: 6 }}>
        {[
          {
            title: '1. Add Customer & Repair',
            desc: 'Log phone model, issue & advance',
            icon: 'person-add-outline',
            color: '#2563EB',
            bg: '#EFF6FF',
            onPress: () => goToModule('Customers'),
          },
          {
            title: '2. Update Repair Status',
            desc: 'Mark fixed or returned to customer',
            icon: 'construct-outline',
            color: '#D97706',
            bg: '#FFFBEB',
            onPress: () => navigation.navigate('Repairs'),
          },
          {
            title: '3. Sell & POS Billing',
            desc: 'Bill accessories or ready phones',
            icon: 'cart-outline',
            color: '#059669',
            bg: '#ECFDF5',
            onPress: () => navigation.navigate('POS'),
          },
          {
            title: '4. Restock Alert',
            desc: 'Notify Admin if stock is low',
            icon: 'notifications-outline',
            color: '#E11D48',
            bg: '#FFF1F2',
            onPress: () => navigation.navigate('Inventory'),
          },
        ].map((item) => (
          <Card
            key={item.title}
            onPress={item.onPress}
            style={{ width: Platform.OS === 'web' ? '23.8%' : '48.8%', padding: 10 }}
          >
            <View style={{ width: 28, height: 28, borderRadius: 8, backgroundColor: item.bg, alignItems: 'center', justifyContent: 'center', marginBottom: 6 }}>
              <Ionicons name={item.icon} size={15} color={item.color} />
            </View>
            <Text maxFontSizeMultiplier={1.15} style={{ fontSize: 11.5, fontWeight: Platform.OS === 'web' ? '700' : '500', color: '#0F172A' }} numberOfLines={1}>
              {item.title}
            </Text>
            <Text maxFontSizeMultiplier={1.15} style={{ fontSize: 10, fontWeight: '400', color: '#64748B', marginTop: 2 }} numberOfLines={2}>
              {item.desc}
            </Text>
          </Card>
        ))}
      </View>

      <SectionHeader title="Today's Operations" />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
        <StatCard
          title="My Sales Today"
          value={String(stats.mySalesTodayCount || 0)}
          subtitle="Bills generated"
          icon="cart-outline"
          color="blue"
          onPress={() => navigation.navigate('POS')}
        />
        <StatCard
          title="My Purchases Today"
          value={String(stats.myPurchasesTodayCount || 0)}
          subtitle="Used mobiles bought"
          icon="phone-portrait-outline"
          color="indigo"
          onPress={() => goToModule('MobilePurchase')}
        />
        <StatCard
          title="Ready for Sale"
          value={String(stats.readyForSaleMobilesCount || 0)}
          subtitle="Used mobiles"
          icon="checkmark-circle-outline"
          color="emerald"
          onPress={() => navigation.navigate('Inventory')}
        />
        <StatCard
          title="Pending Repairs"
          value={String(stats.pendingRepairsCount || 0)}
          subtitle="Active jobs"
          icon="construct-outline"
          color="amber"
          onPress={() => navigation.navigate('Repairs')}
        />
        <StatCard
          title="Pending Inspection"
          value={String(stats.inspectionPendingCount || 0)}
          icon="search-outline"
          color="slate"
          onPress={() => goToModule('Inspections')}
        />
        <StatCard
          title="Low Stock Alerts"
          value={String(stats.lowStockCount || 0)}
          icon="alert-circle-outline"
          color="rose"
          onPress={() => navigation.navigate('Inventory')}
        />
      </View>

      <SectionHeader
        title={`Active Repair Queue (${activeRepairsList.length})`}
        actionLabel="View All"
        onAction={() => navigation.navigate('Repairs')}
      />
      {activeRepairsList.length === 0 ? (
        <Card>
          <Text style={{ fontSize: 12, color: '#64748B' }}>
            All caught up! No pending repair jobs right now.
          </Text>
        </Card>
      ) : (
        activeRepairsList.map((rep) => (
          <Card key={rep._id} onPress={() => navigation.navigate('Repairs')}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <View style={{ flex: 1, marginRight: 8 }}>
                <Text style={{ fontSize: 13.5, fontWeight: '600', color: '#0F172A' }} numberOfLines={1}>
                  {rep.mobileModel}
                </Text>
                <Text style={{ fontSize: 11.5, color: '#475569', marginTop: 2 }} numberOfLines={1}>
                  {rep.defectDescription}
                </Text>
                <Text style={{ fontSize: 10.5, color: '#64748B', marginTop: 2 }}>
                  {rep.isCustomerOwned
                    ? `Customer: ${rep.customer?.fullName || 'Walk-in'} (${rep.customer?.phone || '-'})`
                    : 'Shop Used Mobile (For Resale)'}
                </Text>
              </View>
              <StatusBadge status={rep.status} />
            </View>
          </Card>
        ))
      )}

      {lowStockList.length > 0 ? (
        <>
          <SectionHeader
            title={`Low Stock — Notify Admin (${lowStockList.length})`}
            actionLabel="Open Stock"
            onAction={() => navigation.navigate('Inventory')}
          />
          {lowStockList.map((p) => (
            <Card key={p._id} onPress={() => navigation.navigate('Inventory')}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <View style={{ flex: 1, marginRight: 8 }}>
                  <Text style={{ fontSize: 13, fontWeight: '600', color: '#0F172A' }} numberOfLines={1}>
                    {p.name}
                  </Text>
                  <Text style={{ fontSize: 11, color: '#64748B', marginTop: 1 }}>
                    SKU: {p.sku} • Price: ₹{p.sellingPrice}
                  </Text>
                </View>
                <View style={{ backgroundColor: '#FFE4E6', paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999 }}>
                  <Text style={{ fontSize: 11, fontWeight: '600', color: '#E11D48' }}>
                    {p.availableQuantity} left
                  </Text>
                </View>
              </View>
            </Card>
          ))}
        </>
      ) : null}

      <View style={{ height: 32 }} />
    </ScrollView>
  );
}
