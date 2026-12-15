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
import {
  Card,
  StatCard,
  LoadingView,
  SimpleBarChart,
  SectionHeader,
} from '../components/UI';

export default function AdminDashboardScreen({ navigation }) {
  const { user, logout } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchDashboard = async () => {
    try {
      const res = await apiClient.get('/dashboard/admin');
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

  if (loading && !data) return <LoadingView message="Loading Admin Analytics..." />;

  const kpis = data?.kpis || {};
  const charts = data?.charts || {};
  const lowStockProducts = data?.lowStockProducts || [];
  const fmt = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;
  const isWeb = Platform.OS === 'web';
  const goToModule = (screen) => {
    if (isWeb) {
      navigation.navigate(screen);
    } else {
      navigation.navigate('More', { screen });
    }
  };

  const todayLabel = new Date().toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  const profitStreams = charts.profitAnalysis || [];
  const maxStream = Math.max(1, ...profitStreams.map((p) => Math.abs(p.value || 0)));

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: '#F1F5F9', paddingHorizontal: isWeb ? 24 : 16, paddingTop: isWeb ? 14 : 12 }}
      showsVerticalScrollIndicator={false}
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
      {/* Executive Hero Card */}
      <View
        style={{
          backgroundColor: '#0F172A',
          borderRadius: isWeb ? 22 : 16,
          padding: isWeb ? 24 : 16,
          marginBottom: isWeb ? 18 : 16,
          borderWidth: 1,
          borderColor: '#1E293B',
          shadowColor: '#0F172A',
          shadowOffset: { width: 0, height: 8 },
          shadowOpacity: 0.2,
          shadowRadius: 16,
          elevation: 5,
        }}
      >
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <View style={{ flex: 1, marginRight: 10 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6, marginBottom: 6 }}>
              <View
                style={{
                  backgroundColor: 'rgba(37, 99, 235, 0.25)',
                  borderWidth: 1,
                  borderColor: 'rgba(96, 165, 250, 0.35)',
                  paddingHorizontal: 8,
                  paddingVertical: 3,
                  borderRadius: 999,
                }}
              >
                <Text maxFontSizeMultiplier={1.15} style={{ fontSize: 9, fontWeight: '700', color: '#93C5FD' }}>
                  ADMIN
                </Text>
              </View>
              <Text maxFontSizeMultiplier={1.15} style={{ fontSize: 10, color: '#94A3B8', fontWeight: '600' }} numberOfLines={1}>
                {todayLabel}
              </Text>
            </View>
            <Text style={{ fontSize: isWeb ? 23 : 16, fontWeight: isWeb ? '800' : '600', color: '#FFFFFF' }} numberOfLines={1}>
              Welcome, {user?.name}
            </Text>
            <Text style={{ fontSize: isWeb ? 12.5 : 11, color: '#94A3B8', marginTop: 2 }}>
              Live shop revenue, profit & staff activity
            </Text>
          </View>

          <View style={{ flexDirection: 'row', gap: 6 }}>
            <TouchableOpacity
              onPress={() => goToModule('Notifications')}
              style={{
                width: isWeb ? 38 : 32,
                height: isWeb ? 38 : 32,
                borderRadius: 10,
                backgroundColor: '#1E293B',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Ionicons name="notifications-outline" size={isWeb ? 18 : 16} color="#F8FAFC" />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={logout}
              style={{
                width: isWeb ? 38 : 32,
                height: isWeb ? 38 : 32,
                borderRadius: 10,
                backgroundColor: '#1E293B',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Ionicons name="log-out-outline" size={isWeb ? 18 : 16} color="#FDA4AF" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Recessed Financial Summary Strip */}
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            backgroundColor: '#1E293B',
            borderRadius: 12,
            paddingVertical: isWeb ? 14 : 10,
            paddingHorizontal: isWeb ? 18 : 12,
            marginTop: isWeb ? 18 : 12,
          }}
        >
          <View style={{ flex: 1 }}>
            <Text maxFontSizeMultiplier={1.15} style={{ fontSize: 10, color: '#94A3B8', fontWeight: isWeb ? '600' : '400' }}>
              SALES TODAY
            </Text>
            <Text maxFontSizeMultiplier={1.15} style={{ fontSize: isWeb ? 20 : 14.5, fontWeight: isWeb ? '800' : '600', color: '#FFFFFF', marginTop: 2 }}>
              {fmt(kpis.totalSalesToday)}
            </Text>
          </View>
          <View style={{ width: 1, backgroundColor: '#334155', marginHorizontal: 8 }} />
          <View style={{ flex: 1 }}>
            <Text maxFontSizeMultiplier={1.15} style={{ fontSize: 10, color: '#94A3B8', fontWeight: isWeb ? '600' : '400' }}>
              GROSS PROFIT
            </Text>
            <Text maxFontSizeMultiplier={1.15} style={{ fontSize: isWeb ? 20 : 14.5, fontWeight: isWeb ? '800' : '600', color: '#34D399', marginTop: 2 }}>
              {fmt(kpis.grossProfit)}
            </Text>
          </View>
          <View style={{ width: 1, backgroundColor: '#334155', marginHorizontal: 8 }} />
          <View style={{ flex: 1 }}>
            <Text maxFontSizeMultiplier={1.15} style={{ fontSize: 10, color: '#94A3B8', fontWeight: isWeb ? '600' : '400' }}>
              NET PROFIT
            </Text>
            <Text
              maxFontSizeMultiplier={1.15}
              style={{
                fontSize: isWeb ? 20 : 14.5,
                fontWeight: isWeb ? '800' : '600',
                color: kpis.netProfit >= 0 ? '#60A5FA' : '#FB7185',
                marginTop: 2,
              }}
            >
              {fmt(kpis.netProfit)}
            </Text>
          </View>
        </View>

        {/* Quick Action Pills — horizontal scroll on mobile so hero stays uncluttered */}
        {isWeb ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 }}>
            {[
              { label: 'POS Billing', icon: 'cart-outline', bg: '#2563EB', onPress: () => navigation.navigate('POS') },
              { label: 'Customers', icon: 'people-outline', bg: '#334155', onPress: () => goToModule('Customers') },
              { label: 'Vendors', icon: 'business-outline', bg: '#334155', onPress: () => goToModule('Vendors') },
              { label: 'P&L Reports', icon: 'bar-chart-outline', bg: '#334155', onPress: () => navigation.navigate('Finance') },
              { label: 'Staff Logins', icon: 'person-add-outline', bg: '#334155', onPress: () => goToModule('Employees') },
              { label: 'Settings', icon: 'settings-outline', bg: '#334155', onPress: () => goToModule('Settings') },
            ].map((btn) => (
              <TouchableOpacity
                key={btn.label}
                onPress={btn.onPress}
                style={{
                  backgroundColor: btn.bg,
                  paddingHorizontal: 13,
                  paddingVertical: 8,
                  borderRadius: 9,
                  flexDirection: 'row',
                  alignItems: 'center',
                }}
              >
                <Ionicons name={btn.icon} size={14} color="#FFFFFF" />
                <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '700', marginLeft: 5 }}>
                  {btn.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ marginTop: 12 }}
            contentContainerStyle={{ gap: 8 }}
          >
            {[
              { label: 'POS Billing', icon: 'cart-outline', bg: '#2563EB', onPress: () => navigation.navigate('POS') },
              { label: 'Customers', icon: 'people-outline', bg: '#334155', onPress: () => goToModule('Customers') },
              { label: 'Vendors', icon: 'business-outline', bg: '#334155', onPress: () => goToModule('Vendors') },
              { label: 'P&L Reports', icon: 'bar-chart-outline', bg: '#334155', onPress: () => navigation.navigate('Finance') },
              { label: 'Staff', icon: 'person-add-outline', bg: '#334155', onPress: () => goToModule('Employees') },
              { label: 'Settings', icon: 'settings-outline', bg: '#334155', onPress: () => goToModule('Settings') },
            ].map((btn) => (
              <TouchableOpacity
                key={btn.label}
                onPress={btn.onPress}
                style={{
                  backgroundColor: btn.bg,
                  paddingHorizontal: 11,
                  paddingVertical: 7,
                  borderRadius: 9,
                  flexDirection: 'row',
                  alignItems: 'center',
                }}
              >
                <Ionicons name={btn.icon} size={13} color="#FFFFFF" />
                <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '500', marginLeft: 5 }}>
                  {btn.label}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}
      </View>

      <SectionHeader title="Financial & Sales KPIs" />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginBottom: isWeb ? 6 : 4 }}>
        <StatCard
          title="Sales This Month"
          value={fmt(kpis.totalSalesThisMonth)}
          icon="trending-up-outline"
          color="indigo"
        />
        <StatCard
          title="Inventory Value"
          value={fmt(kpis.totalInventoryValue)}
          icon="cube-outline"
          color="slate"
          onPress={() => navigation.navigate('Inventory')}
        />
        <StatCard
          title="Business Expenses"
          value={fmt(kpis.totalBusinessExpenses)}
          icon="receipt-outline"
          color="rose"
          onPress={() => navigation.navigate('Finance')}
        />
        <StatCard
          title="Customer Dues"
          value={fmt(kpis.pendingCustomerPayments)}
          icon="time-outline"
          color="amber"
          onPress={() => goToModule('Invoices')}
        />
      </View>

      {isWeb ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginBottom: 8 }}>
          <StatCard
            title="Vendor Dues"
            value={fmt(kpis.vendorOutstandingPayments)}
            icon="business-outline"
            color="amber"
            onPress={() => goToModule('Vendors')}
          />
          <StatCard
            title="Accessories Sold"
            value={String(kpis.totalAccessoriesSold || 0)}
            icon="headset-outline"
            color="blue"
          />
          <StatCard
            title="Mobiles (Buy / Sell)"
            value={`${kpis.totalUsedMobilesPurchased || 0} / ${kpis.totalUsedMobilesSold || 0}`}
            icon="phone-portrait-outline"
            color="emerald"
          />
          <StatCard
            title="Repairs (Open / All)"
            value={`${kpis.pendingRepairOrders || 0} / ${kpis.totalRepairOrders || 0}`}
            icon="construct-outline"
            color="rose"
            onPress={() => navigation.navigate('Repairs')}
          />
        </View>
      ) : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ marginBottom: 14 }}
          contentContainerStyle={{ gap: 10 }}
        >
          {[
            { title: 'Vendor Dues', value: fmt(kpis.vendorOutstandingPayments), color: '#D97706', onPress: () => goToModule('Vendors') },
            { title: 'Accessories Sold', value: String(kpis.totalAccessoriesSold || 0), color: '#2563EB' },
            { title: 'Mobiles (Buy/Sell)', value: `${kpis.totalUsedMobilesPurchased || 0} / ${kpis.totalUsedMobilesSold || 0}`, color: '#059669' },
            { title: 'Repairs (Open/All)', value: `${kpis.pendingRepairOrders || 0} / ${kpis.totalRepairOrders || 0}`, color: '#E11D48', onPress: () => navigation.navigate('Repairs') },
          ].map((item) => (
            <TouchableOpacity
              key={item.title}
              activeOpacity={item.onPress ? 0.8 : 1}
              onPress={item.onPress}
              style={{
                backgroundColor: '#FFFFFF',
                borderWidth: 1,
                borderColor: '#E2E8F0',
                borderRadius: 12,
                paddingHorizontal: 14,
                paddingVertical: 10,
                minWidth: 132,
              }}
            >
              <Text style={{ fontSize: 10.5, color: '#64748B', fontWeight: '400' }}>{item.title}</Text>
              <Text style={{ fontSize: 13.5, fontWeight: '600', color: item.color, marginTop: 2 }}>{item.value}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}

      <SectionHeader title="Revenue & Profit Analytics" />
      <View style={isWeb ? { flexDirection: 'row', gap: 12 } : {}}>
        <View style={isWeb ? { flex: 1 } : {}}>
          <SimpleBarChart title="Daily Sales (Last 7 Days)" data={charts.dailySalesChart || []} barColor="#2563EB" />
        </View>
        <View style={isWeb ? { flex: 1 } : {}}>
          <SimpleBarChart title="Monthly Revenue (6 Months)" data={charts.monthlyRevenueChart || []} barColor="#4F46E5" />
        </View>
      </View>

      {/* Profit Breakdown Card with Visual Bars */}
      <Card>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <Text maxFontSizeMultiplier={1.15} style={{ fontSize: 13.5, fontWeight: '700', color: '#0F172A', flex: 1, marginRight: 8 }} numberOfLines={1}>
            Profit Breakdown by Stream
          </Text>
          <View style={{ backgroundColor: '#ECFDF5', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 }}>
            <Text style={{ fontSize: 10, fontWeight: '700', color: '#059669' }}>MARGIN</Text>
          </View>
        </View>
        {profitStreams.map((stream, idx) => {
          const pct = Math.max(4, Math.round((Math.abs(stream.value || 0) / maxStream) * 100));
          const colors = ['#2563EB', '#4F46E5', '#059669'];
          const barCol = stream.value < 0 ? '#E11D48' : colors[idx % colors.length];
          return (
            <View key={stream.label} style={{ marginBottom: 10 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                <Text maxFontSizeMultiplier={1.15} style={{ fontSize: 12, fontWeight: isWeb ? '600' : '400', color: '#334155' }}>
                  {stream.label}
                </Text>
                <Text maxFontSizeMultiplier={1.15} style={{ fontSize: 12.5, fontWeight: isWeb ? '800' : '500', color: stream.value < 0 ? '#E11D48' : '#0F172A' }}>
                  {fmt(stream.value)}
                </Text>
              </View>
              <View style={{ height: 7, backgroundColor: '#F1F5F9', borderRadius: 4, overflow: 'hidden' }}>
                <View style={{ width: `${pct}%`, height: '100%', backgroundColor: barCol, borderRadius: 4 }} />
              </View>
            </View>
          );
        })}
      </Card>

      {/* Live Staff Revenue & Activity Tracking */}
      {charts.employeePerformance?.length > 0 ? (
        <Card>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <Text maxFontSizeMultiplier={1.15} style={{ fontSize: 13.5, fontWeight: '700', color: '#0F172A', flex: 1, marginRight: 8 }} numberOfLines={1}>
              Live Staff Revenue & Activity
            </Text>
            <TouchableOpacity onPress={() => goToModule('Employees')}>
              <Text maxFontSizeMultiplier={1.15} style={{ fontSize: 11.5, fontWeight: '600', color: '#2563EB' }}>View Staff</Text>
            </TouchableOpacity>
          </View>
          {charts.employeePerformance.map((emp, idx) => (
            <View
              key={idx}
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                paddingVertical: 9,
                borderBottomWidth: idx === charts.employeePerformance.length - 1 ? 0 : 1,
                borderBottomColor: '#F1F5F9',
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1, paddingRight: 8 }}>
                <View
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 10,
                    backgroundColor: '#EFF6FF',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginRight: 10,
                  }}
                >
                  <Text style={{ fontSize: 12, fontWeight: '800', color: '#2563EB' }}>
                    {(emp.name || 'S').slice(0, 1).toUpperCase()}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text maxFontSizeMultiplier={1.15} style={{ fontSize: 13, fontWeight: isWeb ? '700' : '500', color: '#0F172A' }} numberOfLines={1}>
                    {emp.name}
                  </Text>
                  <Text maxFontSizeMultiplier={1.15} style={{ fontSize: 11, fontWeight: '400', color: '#64748B', marginTop: 1 }}>
                    {emp.salesCount} POS sales • {emp.repairsCount} customer repairs
                  </Text>
                </View>
              </View>
              <View style={{ backgroundColor: '#ECFDF5', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 }}>
                <Text maxFontSizeMultiplier={1.15} style={{ fontSize: 12.5, fontWeight: isWeb ? '800' : '500', color: '#059669' }}>
                  {fmt(emp.totalRevenue)}
                </Text>
              </View>
            </View>
          ))}
        </Card>
      ) : null}

      {/* Low Stock Alerts */}
      {lowStockProducts.length > 0 ? (
        <Card style={{ borderColor: '#FECDD3', backgroundColor: '#FFF1F2' }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <Text maxFontSizeMultiplier={1.15} style={{ fontSize: 13.5, fontWeight: '700', color: '#9F1239' }}>
              Low Stock Alerts ({lowStockProducts.length})
            </Text>
            <TouchableOpacity onPress={() => navigation.navigate('Inventory')}>
              <Text style={{ fontSize: 11.5, fontWeight: '700', color: '#E11D48' }}>Restock</Text>
            </TouchableOpacity>
          </View>
          {lowStockProducts.slice(0, 5).map((p) => (
            <View key={p._id} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 }}>
              <Text style={{ fontSize: 12, color: '#881337', flex: 1 }} numberOfLines={1}>
                {p.name} ({p.sku})
              </Text>
              <Text style={{ fontSize: 12, fontWeight: '700', color: '#E11D48' }}>
                {p.availableQuantity} left
              </Text>
            </View>
          ))}
        </Card>
      ) : null}

      <View style={{ height: 32 }} />
    </ScrollView>
  );
}
