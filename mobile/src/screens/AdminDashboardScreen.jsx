import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  RefreshControl,
  ScrollView,
  TouchableOpacity,
  Alert,
  Platform,
  Animated,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import apiClient, { extractErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import {
  Card,
  StatCard,
  LoadingView,
  LineGraphChart,
  SectionHeader,
} from '../components/UI';

export default function AdminDashboardScreen({ navigation }) {
  const { user, logout } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [chartTab, setChartTab] = useState('daily');
  const [heroSlide, setHeroSlide] = useState(0);
  const [streamSlide, setStreamSlide] = useState(0);
  const slideFade = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const timer = setInterval(() => {
      setHeroSlide((prev) => (prev + 1) % 4);
    }, 4500);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    slideFade.setValue(0.35);
    Animated.timing(slideFade, {
      toValue: 1,
      duration: 280,
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  }, [heroSlide]);

  const fetchDashboard = async () => {
    try {
      const res = await apiClient.get('/dashboard/admin', {
        params: Platform.OS !== 'web' ? { includeMobileAdmin: 'true' } : {},
      });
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
  const totalPositiveProfit = Math.max(
    1,
    profitStreams.reduce((sum, p) => sum + Math.max(0, p.value || 0), 0)
  );

  const heroSlides = [
    {
      tag: '01 / 04 • FINANCIAL PULSE',
      items: [
        { label: 'SALES TODAY', value: fmt(kpis.totalSalesToday), color: '#FFFFFF' },
        {
          label: 'GROSS PROFIT',
          value: fmt(kpis.grossProfit),
          color: (kpis.grossProfit || 0) >= 0 ? '#34D399' : '#FB7185',
        },
        {
          label: 'NET PROFIT',
          value: fmt(kpis.netProfit),
          color: (kpis.netProfit || 0) >= 0 ? '#C6A96B' : '#FB7185',
        },
      ],
    },
    {
      tag: '02 / 04 • REVENUE & STOCK',
      items: [
        { label: 'SALES THIS MONTH', value: fmt(kpis.totalSalesThisMonth), color: '#FFFFFF' },
        { label: 'INVENTORY VALUE', value: fmt(kpis.inventoryValue), color: '#C6A96B' },
        { label: 'ACCESSORIES SOLD', value: String(kpis.totalAccessoriesSold || 0), color: '#34D399' },
      ],
    },
    {
      tag: '03 / 04 • OPERATIONS & LAB',
      items: [
        {
          label: 'REPAIRS (OPEN / ALL)',
          value: `${kpis.pendingRepairOrders || 0} / ${kpis.totalRepairOrders || 0}`,
          color: '#FFFFFF',
        },
        {
          label: 'MOBILES (BUY / SELL)',
          value: `${kpis.totalUsedMobilesPurchased || 0} / ${kpis.totalUsedMobilesSold || 0}`,
          color: '#34D399',
        },
        { label: 'LOW STOCK ALERTS', value: String(lowStockProducts.length), color: lowStockProducts.length > 0 ? '#FBBF24' : '#EAE7DF' },
      ],
    },
    {
      tag: '04 / 04 • DUES & EXPENSES',
      items: [
        { label: 'CUSTOMER DUES', value: fmt(kpis.pendingCustomerPayments), color: '#FBBF24' },
        { label: 'VENDOR DUES', value: fmt(kpis.vendorOutstandingPayments), color: '#FB7185' },
        { label: 'BUSINESS EXPENSES', value: fmt(kpis.totalBusinessExpenses), color: '#EAE7DF' },
      ],
    },
  ];
  const activeHeroSlide = heroSlides[heroSlide] || heroSlides[0];

  return (
    <ScrollView
      style={{
        flex: 1,
        backgroundColor: isWeb ? 'transparent' : '#EAE7DF',
        paddingHorizontal: isWeb ? 24 : 16,
        paddingTop: isWeb ? 14 : 12,
      }}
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
          backgroundColor: '#0A192F',
          ...(isWeb
            ? { backgroundImage: 'linear-gradient(135deg, #0A192F 0%, #172C48 100%)' }
            : {}),
          borderRadius: isWeb ? 20 : 16,
          padding: isWeb ? 24 : 16,
          marginBottom: isWeb ? 18 : 16,
          borderWidth: 1,
          borderColor: '#172C48',
          overflow: 'hidden',
          ...(isWeb
            ? {
                shadowColor: '#0A192F',
                shadowOffset: { width: 0, height: 8 },
                shadowOpacity: 0.16,
                shadowRadius: 16,
              }
            : {
                elevation: 0,
                shadowOpacity: 0,
              }),
        }}
      >
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: -40,
            right: -30,
            width: 170,
            height: 170,
            borderRadius: 85,
            backgroundColor: 'rgba(198, 169, 107, 0.15)',
          }}
        />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <View style={{ flex: 1, marginRight: 10 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6, marginBottom: 6 }}>
              <View
                style={{
                  backgroundColor: '#172C48',
                  borderWidth: 1,
                  borderColor: 'rgba(198, 169, 107, 0.45)',
                  paddingHorizontal: 8,
                  paddingVertical: 3,
                  borderRadius: 999,
                }}
              >
                <Text maxFontSizeMultiplier={1.15} style={{ fontSize: 9, fontWeight: '700', color: '#C6A96B' }}>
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
              Live shop revenue, profit & operations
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

        {/* Interactive Hero Screen Carousel */}
        <View
          style={{
            backgroundColor: 'rgba(255, 255, 255, 0.05)',
            borderWidth: 1,
            borderColor: 'rgba(198, 169, 107, 0.25)',
            borderRadius: 14,
            paddingVertical: isWeb ? 12 : 10,
            paddingHorizontal: isWeb ? 16 : 12,
            marginTop: isWeb ? 16 : 12,
          }}
        >
          {/* Carousel Header: Slide Tag + Dots + Prev/Next */}
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: isWeb ? 10 : 8,
            }}
          >
            <Text
              maxFontSizeMultiplier={1.15}
              style={{
                flex: 1,
                marginRight: 6,
                fontSize: isWeb ? 9.5 : 8.5,
                fontWeight: '700',
                color: '#C6A96B',
                letterSpacing: isWeb ? 0.7 : 0.4,
              }}
              numberOfLines={1}
            >
              {activeHeroSlide.tag}
            </Text>

            <View style={{ flexDirection: 'row', alignItems: 'center', gap: isWeb ? 6 : 4, flexShrink: 0 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: isWeb ? 4 : 3, marginRight: isWeb ? 4 : 2 }}>
                {heroSlides.map((_, idx) => {
                  const active = idx === heroSlide;
                  return (
                    <TouchableOpacity
                      key={idx}
                      onPress={() => setHeroSlide(idx)}
                      style={{
                        width: active ? (isWeb ? 18 : 12) : (isWeb ? 6 : 5),
                        height: isWeb ? 6 : 5,
                        borderRadius: 3,
                        backgroundColor: active ? '#C6A96B' : 'rgba(234, 231, 223, 0.28)',
                      }}
                    />
                  );
                })}
              </View>
              <TouchableOpacity
                onPress={() => setHeroSlide((prev) => (prev + heroSlides.length - 1) % heroSlides.length)}
                style={{
                  width: isWeb ? 22 : 20,
                  height: isWeb ? 22 : 20,
                  borderRadius: 6,
                  backgroundColor: '#172C48',
                  borderWidth: 1,
                  borderColor: 'rgba(198, 169, 107, 0.30)',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Ionicons name="chevron-back" size={11} color="#EAE7DF" />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setHeroSlide((prev) => (prev + 1) % heroSlides.length)}
                style={{
                  width: isWeb ? 22 : 20,
                  height: isWeb ? 22 : 20,
                  borderRadius: 6,
                  backgroundColor: '#172C48',
                  borderWidth: 1,
                  borderColor: 'rgba(198, 169, 107, 0.30)',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Ionicons name="chevron-forward" size={11} color="#EAE7DF" />
              </TouchableOpacity>
            </View>
          </View>

          {/* Animated Slide Content */}
          <Animated.View style={{ flexDirection: 'row', justifyContent: 'space-between', opacity: slideFade }}>
            {activeHeroSlide.items.map((item, idx) => (
              <React.Fragment key={item.label}>
                {idx > 0 ? <View style={{ width: 1, backgroundColor: 'rgba(234, 231, 223, 0.14)', marginHorizontal: isWeb ? 8 : 5 }} /> : null}
                <View style={{ flex: 1 }}>
                  <Text
                    maxFontSizeMultiplier={1.15}
                    adjustsFontSizeToFit
                    minimumFontScale={0.75}
                    style={{ fontSize: isWeb ? 10 : 8.5, color: '#EAE7DF', opacity: 0.72, fontWeight: isWeb ? '600' : '500' }}
                    numberOfLines={1}
                  >
                    {item.label}
                  </Text>
                  <Text
                    maxFontSizeMultiplier={1.15}
                    adjustsFontSizeToFit
                    numberOfLines={1}
                    style={{ fontSize: isWeb ? 20 : 14.5, fontWeight: isWeb ? '800' : '700', color: item.color, marginTop: 2 }}
                  >
                    {item.value}
                  </Text>
                </View>
              </React.Fragment>
            ))}
          </Animated.View>
        </View>

        {/* Quick Action Pills — horizontal scroll on mobile so hero stays uncluttered */}
        {isWeb ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 }}>
            {[
              { label: 'POS Billing', icon: 'cart-outline', bg: '#C6A96B', fg: '#0A192F', onPress: () => navigation.navigate('POS') },
              { label: 'Stored Bills', icon: 'receipt-outline', bg: '#172C48', fg: '#FFFFFF', onPress: () => goToModule('Invoices') },
              { label: 'Customers', icon: 'people-outline', bg: '#172C48', fg: '#FFFFFF', onPress: () => goToModule('Customers') },
              { label: 'Vendors', icon: 'business-outline', bg: '#172C48', fg: '#FFFFFF', onPress: () => goToModule('Vendors') },
              { label: 'P&L Reports', icon: 'bar-chart-outline', bg: '#172C48', fg: '#FFFFFF', onPress: () => navigation.navigate('Finance') },
              { label: 'Profile', icon: 'person-outline', bg: '#172C48', fg: '#FFFFFF', onPress: () => navigation.navigate(isWeb ? 'Profile' : 'More') },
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
                <Ionicons name={btn.icon} size={14} color={btn.fg} />
                <Text style={{ color: btn.fg, fontSize: 12, fontWeight: '700', marginLeft: 5 }}>
                  {btn.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        ) : (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
            {[
              { label: 'Stored Bills', icon: 'receipt-outline', bg: '#C6A96B', fg: '#0A192F', onPress: () => goToModule('Invoices') },
              { label: 'Customers', icon: 'people-outline', bg: '#172C48', fg: '#FFFFFF', onPress: () => goToModule('Customers') },
              { label: 'Vendors', icon: 'business-outline', bg: '#172C48', fg: '#FFFFFF', onPress: () => goToModule('Vendors') },
              { label: 'P&L Reports', icon: 'bar-chart-outline', bg: '#172C48', fg: '#FFFFFF', onPress: () => navigation.navigate('Finance') },
              { label: 'Profile', icon: 'person-outline', bg: '#172C48', fg: '#FFFFFF', onPress: () => navigation.navigate(isWeb ? 'Profile' : 'More') },
            ].map((btn) => (
              <TouchableOpacity
                key={btn.label}
                onPress={btn.onPress}
                style={{
                  backgroundColor: btn.bg,
                  paddingHorizontal: 10,
                  paddingVertical: 6,
                  borderRadius: 8,
                  flexDirection: 'row',
                  alignItems: 'center',
                }}
              >
                <Ionicons name={btn.icon} size={13} color={btn.fg} />
                <Text style={{ color: btn.fg, fontSize: 11, fontWeight: '700', marginLeft: 5 }}>
                  {btn.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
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
          onPress={() => goToModule('Expenses')}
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
            { title: 'Personal Expenses', value: fmt(kpis.personalExpensesTotal), color: '#7C3AED', bg: '#F3E8FF', icon: 'lock-closed-outline', onPress: () => goToModule('Expenses') },
            { title: 'Vendor Dues', value: fmt(kpis.vendorOutstandingPayments), color: '#D97706', bg: '#FFFBEB', icon: 'business-outline', onPress: () => goToModule('Vendors') },
            { title: 'Accessories Sold', value: String(kpis.totalAccessoriesSold || 0), color: '#0A192F', bg: '#F7F1E3', icon: 'headset-outline' },
            { title: 'Mobiles (Buy/Sell)', value: `${kpis.totalUsedMobilesPurchased || 0} / ${kpis.totalUsedMobilesSold || 0}`, color: '#059669', bg: '#ECFDF5', icon: 'phone-portrait-outline' },
            { title: 'Repairs (Open/All)', value: `${kpis.pendingRepairOrders || 0} / ${kpis.totalRepairOrders || 0}`, color: '#E11D48', bg: '#FFF1F2', icon: 'construct-outline', onPress: () => navigation.navigate('Repairs') },
          ].map((item) => (
            <TouchableOpacity
              key={item.title}
              activeOpacity={item.onPress ? 0.8 : 1}
              onPress={item.onPress}
              style={{
                backgroundColor: '#FFFFFF',
                borderWidth: 1,
                borderColor: '#E2E8F0',
                borderRadius: 15,
                paddingHorizontal: 13,
                paddingVertical: 11,
                minWidth: 146,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                <Text style={{ fontSize: 10.5, color: '#64748B', fontWeight: '500', marginRight: 8 }}>{item.title}</Text>
                <View style={{ width: 24, height: 24, borderRadius: 7, backgroundColor: item.bg, alignItems: 'center', justifyContent: 'center' }}>
                  <Ionicons name={item.icon} size={13} color={item.color} />
                </View>
              </View>
              <Text style={{ fontSize: 15.5, fontWeight: '800', color: '#0F172A' }}>{item.value}</Text>
              <View style={{ width: 22, height: 2.5, borderRadius: 2, backgroundColor: item.color, marginTop: 7 }} />
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}

      <SectionHeader title="Revenue & Profit Analytics" />
      {isWeb ? (
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <View style={{ flex: 1 }}>
            <LineGraphChart
              title="Daily Sales (Last 7 Days)"
              subtitle="Live POS & repair collections"
              data={charts.dailySalesChart || []}
              lineColor="#0A192F"
              fillColor="rgba(10, 25, 47, 0.12)"
            />
          </View>
          <View style={{ flex: 1 }}>
            <LineGraphChart
              title="Monthly Revenue (6 Months)"
              subtitle="6-month revenue trajectory"
              data={charts.monthlyRevenueChart || []}
              lineColor="#C6A96B"
              fillColor="rgba(198, 169, 107, 0.18)"
            />
          </View>
        </View>
      ) : (
        <View>
          <View
            style={{
              flexDirection: 'row',
              backgroundColor: '#E2E8F0',
              padding: 3,
              borderRadius: 10,
              marginBottom: 8,
            }}
          >
            {[
              ['daily', '7 Days Sales'],
              ['monthly', '6 Months Revenue'],
            ].map(([key, label]) => {
              const active = chartTab === key;
              return (
                <TouchableOpacity
                  key={key}
                  onPress={() => setChartTab(key)}
                  style={{
                    flex: 1,
                    paddingVertical: 6,
                    borderRadius: 8,
                    alignItems: 'center',
                    backgroundColor: active ? '#FFFFFF' : 'transparent',
                  }}
                >
                  <Text style={{ fontSize: 11, fontWeight: active ? '700' : '500', color: active ? '#0F172A' : '#64748B' }}>
                    {label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
          <LineGraphChart
            title={chartTab === 'daily' ? 'Daily Sales (Last 7 Days)' : 'Monthly Revenue (6 Months)'}
            subtitle={chartTab === 'daily' ? 'Live POS & repair collections' : '6-month revenue trajectory'}
            data={chartTab === 'daily' ? charts.dailySalesChart || [] : charts.monthlyRevenueChart || []}
            lineColor={chartTab === 'daily' ? '#0A192F' : '#C6A96B'}
            fillColor={chartTab === 'daily' ? 'rgba(10, 25, 47, 0.12)' : 'rgba(198, 169, 107, 0.18)'}
          />
        </View>
      )}

      {/* Profit Breakdown by Stream — Segmented Share + Stream Tiles */}
      <Card>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <View style={{ flex: 1, marginRight: 8 }}>
            <Text maxFontSizeMultiplier={1.15} style={{ fontSize: isWeb ? 14 : 13, fontWeight: isWeb ? '700' : '600', color: '#0F172A' }} numberOfLines={1}>
              Profit Breakdown by Stream
            </Text>
            <Text style={{ fontSize: 10.5, color: '#64748B', marginTop: 1 }}>
              Share of gross profit across shop verticals
            </Text>
          </View>
          <View style={{ backgroundColor: '#ECFDF5', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 }}>
            <Text style={{ fontSize: 10, fontWeight: isWeb ? '700' : '500', color: '#059669' }}>STREAMS</Text>
          </View>
        </View>

        {/* Segmented Composition Bar */}
        <View style={{ flexDirection: 'row', height: 10, borderRadius: 999, overflow: 'hidden', backgroundColor: '#F1F5F9', marginBottom: 14, gap: 2 }}>
          {profitStreams.map((stream, idx) => {
            const palette = ['#0A192F', '#7C3AED', '#059669'];
            const posVal = Math.max(0, stream.value || 0);
            const sharePct = (posVal / totalPositiveProfit) * 100;
            if (sharePct <= 0) return null;
            return (
              <View
                key={`seg-${stream.label}`}
                style={{
                  flex: Math.max(1, Math.round(sharePct)),
                  backgroundColor: palette[idx % palette.length],
                }}
              />
            );
          })}
        </View>

        {/* Stream Cards (3-col on Web, compact Carousel on Mobile) */}
        {!isWeb ? (() => {
          const activeIdx = streamSlide % profitStreams.length;
          const stream = profitStreams[activeIdx];
          const meta = [
            { color: '#0A192F', bg: '#F7F1E3', icon: 'headset-outline' },
            { color: '#4F46E5', bg: '#EEF2FF', icon: 'phone-portrait-outline' },
            { color: '#059669', bg: '#ECFDF5', icon: 'construct-outline' },
          ][activeIdx % 3];
          const val = Number(stream.value || 0);
          const share = val > 0 ? Math.round((val / totalPositiveProfit) * 100) : 0;
          const isLoss = val < 0;
          const maxAbs = Math.max(1, ...profitStreams.map((s) => Math.abs(s.value || 0)));
          const barWidthPct = Math.max(6, Math.round((Math.abs(val) / maxAbs) * 100));

          return (
            <View
              style={{
                backgroundColor: '#F8FAFC',
                borderWidth: 1,
                borderColor: '#E2E8F0',
                borderRadius: 12,
                padding: 12,
              }}
            >
              {/* Carousel Controls Row */}
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                <Text style={{ fontSize: 10, fontWeight: '700', color: '#64748B', letterSpacing: 0.5 }}>
                  {`0${activeIdx + 1} / 0${profitStreams.length} • STREAM`}
                </Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3, marginRight: 4 }}>
                    {profitStreams.map((s, idx) => {
                      const active = idx === activeIdx;
                      return (
                        <TouchableOpacity
                          key={s.label}
                          onPress={() => setStreamSlide(idx)}
                          style={{
                            width: active ? 14 : 5,
                            height: 5,
                            borderRadius: 3,
                            backgroundColor: active ? '#0A192F' : '#CBD5E1',
                          }}
                        />
                      );
                    })}
                  </View>
                  <TouchableOpacity
                    onPress={() => setStreamSlide((prev) => (prev + profitStreams.length - 1) % profitStreams.length)}
                    style={{
                      width: 22,
                      height: 22,
                      borderRadius: 6,
                      backgroundColor: '#FFFFFF',
                      borderWidth: 1,
                      borderColor: '#CBD5E1',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Ionicons name="chevron-back" size={12} color="#0F172A" />
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => setStreamSlide((prev) => (prev + 1) % profitStreams.length)}
                    style={{
                      width: 22,
                      height: 22,
                      borderRadius: 6,
                      backgroundColor: '#FFFFFF',
                      borderWidth: 1,
                      borderColor: '#CBD5E1',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Ionicons name="chevron-forward" size={12} color="#0F172A" />
                  </TouchableOpacity>
                </View>
              </View>

              {/* Active Stream Slide */}
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1, marginRight: 8 }}>
                  <View
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: 9,
                      backgroundColor: isLoss ? '#FFF1F2' : meta.bg,
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginRight: 10,
                    }}
                  >
                    <Ionicons name={meta.icon} size={16} color={isLoss ? '#E11D48' : meta.color} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 13, color: '#0F172A', fontWeight: '700' }} numberOfLines={1}>
                      {stream.label}
                    </Text>
                    <Text style={{ fontSize: 10, color: '#64748B', marginTop: 1 }}>
                      {isLoss ? 'Net loss in this vertical' : `${share}% of gross profit`}
                    </Text>
                  </View>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={{ fontSize: 16, fontWeight: '800', color: isLoss ? '#E11D48' : '#0F172A' }}>
                    {fmt(val)}
                  </Text>
                  <View style={{ backgroundColor: isLoss ? '#FFF1F2' : meta.bg, paddingHorizontal: 6, paddingVertical: 1.5, borderRadius: 999, marginTop: 2 }}>
                    <Text style={{ fontSize: 9, fontWeight: '700', color: isLoss ? '#E11D48' : meta.color }}>
                      {isLoss ? 'LOSS' : `${share}%`}
                    </Text>
                  </View>
                </View>
              </View>

              <View style={{ height: 5, backgroundColor: '#E2E8F0', borderRadius: 999, overflow: 'hidden' }}>
                <View
                  style={{
                    width: `${barWidthPct}%`,
                    height: '100%',
                    borderRadius: 999,
                    backgroundColor: isLoss ? '#FB7185' : meta.color,
                  }}
                />
              </View>
            </View>
          );
        })() : (
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {profitStreams.map((stream, idx) => {
              const meta = [
                { color: '#0A192F', bg: '#F7F1E3', icon: 'headset-outline' },
                { color: '#4F46E5', bg: '#EEF2FF', icon: 'phone-portrait-outline' },
                { color: '#059669', bg: '#ECFDF5', icon: 'construct-outline' },
              ][idx % 3];
              const val = Number(stream.value || 0);
              const share = val > 0 ? Math.round((val / totalPositiveProfit) * 100) : 0;
              const isLoss = val < 0;
              const maxAbs = Math.max(1, ...profitStreams.map((s) => Math.abs(s.value || 0)));
              const barWidthPct = Math.max(6, Math.round((Math.abs(val) / maxAbs) * 100));

              return (
                <View
                  key={stream.label}
                  style={{
                    flex: 1,
                    backgroundColor: '#FFFFFF',
                    borderWidth: 1,
                    borderColor: '#E2E8F0',
                    borderRadius: 14,
                    padding: 14,
                  }}
                >
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                    <View
                      style={{
                        width: 28,
                        height: 28,
                        borderRadius: 8,
                        backgroundColor: isLoss ? '#FFF1F2' : meta.bg,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Ionicons name={meta.icon} size={14} color={isLoss ? '#E11D48' : meta.color} />
                    </View>
                    <View style={{ backgroundColor: isLoss ? '#FFF1F2' : meta.bg, paddingHorizontal: 7, paddingVertical: 2, borderRadius: 999 }}>
                      <Text style={{ fontSize: 9.5, fontWeight: '700', color: isLoss ? '#E11D48' : meta.color }}>
                        {isLoss ? 'LOSS' : `${share}%`}
                      </Text>
                    </View>
                  </View>
                  <Text maxFontSizeMultiplier={1.1} style={{ fontSize: 11, color: '#64748B', fontWeight: '500' }} numberOfLines={1}>
                    {stream.label}
                  </Text>
                  <Text
                    maxFontSizeMultiplier={1.1}
                    style={{
                      fontSize: 16,
                      fontWeight: '800',
                      color: isLoss ? '#E11D48' : '#0F172A',
                      marginTop: 2,
                      marginBottom: 8,
                    }}
                    numberOfLines={1}
                  >
                    {fmt(val)}
                  </Text>
                  <View style={{ height: 4, backgroundColor: '#F1F5F9', borderRadius: 999, overflow: 'hidden' }}>
                    <View
                      style={{
                        width: `${barWidthPct}%`,
                        height: '100%',
                        borderRadius: 999,
                        backgroundColor: isLoss ? '#FB7185' : meta.color,
                      }}
                    />
                  </View>
                </View>
              );
            })}
          </View>
        )}

        {/* Gross vs Net Summary Footer */}
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 8,
            marginTop: 12,
            paddingHorizontal: 12,
            paddingVertical: 10,
            backgroundColor: '#F8FAFC',
            borderRadius: 10,
            borderWidth: 1,
            borderColor: '#E2E8F0',
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
            <Text style={{ fontSize: 11, color: '#64748B', fontWeight: '500' }}>Gross Profit:</Text>
            <Text style={{ fontSize: 12, fontWeight: isWeb ? '800' : '700', color: (kpis.grossProfit || 0) >= 0 ? '#059669' : '#E11D48' }}>
              {fmt(kpis.grossProfit)}
            </Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
            <Text style={{ fontSize: 11, color: '#64748B', fontWeight: '500' }}>Net Profit:</Text>
            <Text style={{ fontSize: 12, fontWeight: isWeb ? '800' : '700', color: (kpis.netProfit || 0) >= 0 ? '#0A192F' : '#E11D48' }}>
              {fmt(kpis.netProfit)}
            </Text>
          </View>
        </View>
      </Card>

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
