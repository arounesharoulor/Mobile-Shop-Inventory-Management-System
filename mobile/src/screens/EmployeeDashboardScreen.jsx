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
  const { user, logout, commonDivisions, toggleCommonDivision } = useAuth();
  const showAcc = commonDivisions?.accessories !== false;
  const showService = commonDivisions?.service !== false;
  const handleToggleDivision = async (key) => {
    const ok = await toggleCommonDivision(key);
    if (!ok) {
      Alert.alert('Division Required', 'At least one division must remain enabled.');
    }
  };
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
  const isWeb = Platform.OS === 'web';
  const goToModule = (screen) => {
    if (isWeb) {
      navigation.navigate(screen);
    } else {
      navigation.navigate('More', { screen });
    }
  };

  return (
    <ScrollView
      style={{
        flex: 1,
        backgroundColor: isWeb ? 'transparent' : '#EAE7DF',
        paddingHorizontal: isWeb ? 24 : 16,
        paddingTop: 14,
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
      {/* Shop Common Operations Hero Banner */}
      <View
        style={{
          backgroundColor: '#0A192F',
          ...(isWeb
            ? { backgroundImage: 'linear-gradient(135deg, #0A192F 0%, #172C48 100%)' }
            : {}),
          borderRadius: isWeb ? 20 : 16,
          padding: isWeb ? 22 : 14,
          marginBottom: isWeb ? 16 : 12,
          borderWidth: 1,
          borderColor: '#172C48',
          ...(isWeb
            ? {
                shadowColor: '#0A192F',
                shadowOffset: { width: 0, height: 6 },
                shadowOpacity: 0.14,
                shadowRadius: 14,
              }
            : { elevation: 0, shadowOpacity: 0 }),
        }}
      >
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <View style={{ flex: 1, marginRight: 8 }}>
            <View
              style={{
                backgroundColor: '#172C48',
                borderWidth: 1,
                borderColor: 'rgba(198, 169, 107, 0.45)',
                paddingHorizontal: 9,
                paddingVertical: 3,
                borderRadius: 999,
                alignSelf: 'flex-start',
                marginBottom: 6,
              }}
            >
              <Text maxFontSizeMultiplier={1.15} style={{ fontSize: 9, fontWeight: '700', color: '#C6A96B' }}>
                SHOP COMMON PORTAL
              </Text>
            </View>
            <Text maxFontSizeMultiplier={1.15} style={{ fontSize: isWeb ? 22 : 17, fontWeight: '800', color: '#FFFFFF' }} numberOfLines={1}>
              Hello, {user?.name}
            </Text>
            <Text maxFontSizeMultiplier={1.15} style={{ fontSize: isWeb ? 12 : 11, color: '#EAE7DF', opacity: 0.8, marginTop: 2 }}>
              Accessories Desk • Repairs & Used Mobiles • Common Expenses
            </Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            <TouchableOpacity
              onPress={() => goToModule('Notifications')}
              style={{
                width: 34,
                height: 34,
                borderRadius: 10,
                backgroundColor: '#172C48',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Ionicons name="notifications-outline" size={16} color="#EAE7DF" />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={logout}
              style={{
                width: 34,
                height: 34,
                borderRadius: 10,
                backgroundColor: '#172C48',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Ionicons name="log-out-outline" size={16} color="#FDA4AF" />
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Split Workspace: 2 Halves + Common Expenses */}
      <SectionHeader title="Shop Workspace — Enable / Disable Divisions" />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
        {[
          { key: 'accessories', label: 'Accessories Desk', active: showAcc, icon: 'headset-outline' },
          { key: 'service', label: 'Repairs & 2nd-Hand', active: showService, icon: 'construct-outline' },
        ].map((d) => (
          <TouchableOpacity
            key={d.key}
            onPress={() => handleToggleDivision(d.key)}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              backgroundColor: d.active ? '#0A192F' : '#FFFFFF',
              borderWidth: 1,
              borderColor: d.active ? '#C6A96B' : '#DCD7CD',
              paddingHorizontal: 12,
              paddingVertical: 7,
              borderRadius: 999,
              gap: 6,
            }}
          >
            <Ionicons name={d.icon} size={14} color={d.active ? '#C6A96B' : '#64748B'} />
            <Text style={{ fontSize: 11.5, fontWeight: '700', color: d.active ? '#FFFFFF' : '#475569' }}>
              {d.label}
            </Text>
            <View
              style={{
                backgroundColor: d.active ? '#C6A96B' : '#E2E8F0',
                paddingHorizontal: 7,
                paddingVertical: 2,
                borderRadius: 999,
              }}
            >
              <Text style={{ fontSize: 9.5, fontWeight: '800', color: d.active ? '#0A192F' : '#64748B' }}>
                {d.active ? 'ON' : 'OFF'}
              </Text>
            </View>
          </TouchableOpacity>
        ))}
      </View>

      <View
        style={{
          flexDirection: isWeb ? 'row' : 'column',
          gap: 12,
          marginBottom: 12,
        }}
      >
        {/* HALF 1: ACCESSORIES ONLY */}
        {showAcc ? (
        <Card
          style={{
            flex: isWeb ? 1 : undefined,
            marginBottom: 0,
            padding: isWeb ? 18 : 14,
            borderColor: '#C6A96B',
            borderWidth: 1.2,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
              <View
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 11,
                  backgroundColor: '#0A192F',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginRight: 10,
                }}
              >
                <Ionicons name="headset-outline" size={19} color="#C6A96B" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 10, fontWeight: '700', color: '#9A7B3E', letterSpacing: 0.6 }}>
                  HALF 1 • ACCESSORIES
                </Text>
                <Text style={{ fontSize: 15, fontWeight: '800', color: '#0A192F' }} numberOfLines={1}>
                  Accessories Desk
                </Text>
              </View>
            </View>
            <View style={{ backgroundColor: '#F7F1E3', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, borderWidth: 1, borderColor: '#E5D5B0' }}>
              <Text style={{ fontSize: 10, fontWeight: '700', color: '#9A7B3E' }}>
                {stats.lowStockCount || 0} Low Stock
              </Text>
            </View>
          </View>

          <Text style={{ fontSize: 11.5, color: '#475569', marginBottom: 12, lineHeight: 16 }}>
            Cases, tempered glass, chargers, earphones & daily accessories billing and stock.
          </Text>

          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            <TouchableOpacity
              onPress={() => navigation.navigate('POS')}
              style={{
                flex: 1,
                minWidth: 125,
                backgroundColor: '#0A192F',
                paddingVertical: 10,
                paddingHorizontal: 12,
                borderRadius: 10,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Ionicons name="cart-outline" size={15} color="#C6A96B" />
              <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '700', marginLeft: 6 }}>
                Sell Accessories
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => navigation.navigate('Inventory')}
              style={{
                flex: 1,
                minWidth: 115,
                backgroundColor: '#F7F1E3',
                borderWidth: 1,
                borderColor: '#E5D5B0',
                paddingVertical: 10,
                paddingHorizontal: 10,
                borderRadius: 10,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Ionicons name="cube-outline" size={15} color="#0A192F" />
              <Text style={{ color: '#0A192F', fontSize: 12, fontWeight: '700', marginLeft: 5 }}>
                Accessories Stock
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => navigation.navigate('Inventory', { openAddModal: true })}
              style={{
                flex: 1,
                minWidth: 115,
                backgroundColor: '#FFFFFF',
                borderWidth: 1,
                borderColor: '#0A192F',
                paddingVertical: 10,
                paddingHorizontal: 10,
                borderRadius: 10,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Ionicons name="add-circle-outline" size={15} color="#0A192F" />
              <Text style={{ color: '#0A192F', fontSize: 12, fontWeight: '700', marginLeft: 5 }}>
                Add Accessories
              </Text>
            </TouchableOpacity>
          </View>
        </Card>
        ) : null}

        {/* HALF 2: REPAIRS & SECOND-HAND MOBILE SALE */}
        {showService ? (
        <Card
          style={{
            flex: isWeb ? 1 : undefined,
            marginBottom: 0,
            padding: isWeb ? 18 : 14,
            borderColor: '#172C48',
            borderWidth: 1.2,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
              <View
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 11,
                  backgroundColor: '#172C48',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginRight: 10,
                }}
              >
                <Ionicons name="construct-outline" size={19} color="#C6A96B" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 10, fontWeight: '700', color: '#172C48', letterSpacing: 0.6 }}>
                  HALF 2 • SERVICE & RESALE
                </Text>
                <Text style={{ fontSize: 15, fontWeight: '800', color: '#0A192F' }} numberOfLines={1}>
                  Repairs & 2nd-Hand Mobiles
                </Text>
              </View>
            </View>
            <View style={{ backgroundColor: '#E6ECF5', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, borderWidth: 1, borderColor: '#C7D3E3' }}>
              <Text style={{ fontSize: 10, fontWeight: '700', color: '#0A192F' }}>
                {stats.activeRepairs || 0} Active
              </Text>
            </View>
          </View>

          <Text style={{ fontSize: 11.5, color: '#475569', marginBottom: 12, lineHeight: 16 }}>
            Phone repair intake, status updates, inspections, customer records & used mobile sales.
          </Text>

          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            <TouchableOpacity
              onPress={() => navigation.navigate('Repairs')}
              style={{
                flex: 1,
                minWidth: 115,
                backgroundColor: '#0A192F',
                paddingVertical: 10,
                paddingHorizontal: 10,
                borderRadius: 10,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Ionicons name="construct-outline" size={15} color="#C6A96B" />
              <Text style={{ color: '#FFFFFF', fontSize: 11.5, fontWeight: '700', marginLeft: 5 }}>
                Repair Orders
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => navigation.navigate('Inventory')}
              style={{
                flex: 1,
                minWidth: 115,
                backgroundColor: '#E6ECF5',
                borderWidth: 1,
                borderColor: '#C7D3E3',
                paddingVertical: 10,
                paddingHorizontal: 10,
                borderRadius: 10,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Ionicons name="phone-portrait-outline" size={15} color="#0A192F" />
              <Text style={{ color: '#0A192F', fontSize: 11.5, fontWeight: '700', marginLeft: 5 }}>
                Used Mobile Sale
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => goToModule('Inspections')}
              style={{
                flex: 1,
                minWidth: 105,
                backgroundColor: '#FFFFFF',
                borderWidth: 1,
                borderColor: '#DCD7CD',
                paddingVertical: 9,
                paddingHorizontal: 10,
                borderRadius: 10,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Ionicons name="shield-checkmark-outline" size={14} color="#0A192F" />
              <Text style={{ color: '#0A192F', fontSize: 11, fontWeight: '600', marginLeft: 4 }}>
                Inspections
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => goToModule('Customers')}
              style={{
                flex: 1,
                minWidth: 105,
                backgroundColor: '#FFFFFF',
                borderWidth: 1,
                borderColor: '#DCD7CD',
                paddingVertical: 9,
                paddingHorizontal: 10,
                borderRadius: 10,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Ionicons name="people-outline" size={14} color="#0A192F" />
              <Text style={{ color: '#0A192F', fontSize: 11, fontWeight: '600', marginLeft: 4 }}>
                Customers
              </Text>
            </TouchableOpacity>
          </View>
        </Card>
        ) : null}
      </View>

      {/* COMMON TO BOTH HALVES: SHOP EXPENSES */}
      <Card
        onPress={() => navigation.navigate('Expenses')}
        style={{
          backgroundColor: '#0A192F',
          borderColor: '#C6A96B',
          borderWidth: 1,
          padding: isWeb ? 16 : 13,
          marginBottom: 14,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1, marginRight: 10 }}>
            <View
              style={{
                width: 40,
                height: 40,
                borderRadius: 11,
                backgroundColor: '#172C48',
                borderWidth: 1,
                borderColor: 'rgba(198, 169, 107, 0.45)',
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: 12,
              }}
            >
              <Ionicons name="wallet-outline" size={19} color="#C6A96B" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 9.5, fontWeight: '700', color: '#C6A96B', letterSpacing: 0.6 }}>
                COMMON TO BOTH DIVISIONS
              </Text>
              <Text style={{ fontSize: 14.5, fontWeight: '800', color: '#FFFFFF', marginTop: 1 }}>
                Shop Expenses
              </Text>
              <Text style={{ fontSize: 11, color: '#EAE7DF', opacity: 0.78, marginTop: 1 }} numberOfLines={1}>
                Tea, snacks, courier, packing & daily bills shared across both desks
              </Text>
            </View>
          </View>
          <View
            style={{
              backgroundColor: '#C6A96B',
              paddingHorizontal: 12,
              paddingVertical: 7,
              borderRadius: 9,
              flexDirection: 'row',
              alignItems: 'center',
            }}
          >
            <Text style={{ color: '#0A192F', fontSize: 11.5, fontWeight: '800', marginRight: 4 }}>
              Open
            </Text>
            <Ionicons name="arrow-forward" size={13} color="#0A192F" />
          </View>
        </View>
      </Card>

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
          title="Stored Bills"
          value="View"
          subtitle="All generated bills"
          icon="document-text-outline"
          color="emerald"
          onPress={() => goToModule('Invoices')}
        />
        <StatCard
          title="Shop Expenses"
          value="Log"
          subtitle="Tea, snacks & bills"
          icon="wallet-outline"
          color="indigo"
          onPress={() => navigation.navigate('Expenses')}
        />
        {showService ? (
          <>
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
          </>
        ) : null}
        {showAcc ? (
          <StatCard
            title="Low Stock Alerts"
            value={String(stats.lowStockCount || 0)}
            icon="alert-circle-outline"
            color="rose"
            onPress={() => navigation.navigate('Inventory')}
          />
        ) : null}
      </View>

      {showService ? (
        <>
          <SectionHeader
            title={`Active Repair Queue (${activeRepairsList.length})`}
            actionLabel="View All"
            onAction={() => navigation.navigate('Repairs')}
          />
          {activeRepairsList.length === 0 ? (
            <Card>
              <Text style={{ fontSize: 12, fontWeight: '500', color: '#334155' }}>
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
                    <Text style={{ fontSize: 11.5, fontWeight: '500', color: '#334155', marginTop: 2 }} numberOfLines={1}>
                      {rep.defectDescription}
                    </Text>
                    <Text style={{ fontSize: 10.5, fontWeight: '500', color: '#334155', marginTop: 2 }}>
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
        </>
      ) : null}

      {showAcc && lowStockList.length > 0 ? (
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
                  <Text style={{ fontSize: 11, fontWeight: '500', color: '#334155', marginTop: 1 }}>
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
