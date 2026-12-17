import React, { useCallback, useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, Alert, ScrollView } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import apiClient, { extractErrorMessage } from '../api/client';
import { printFormattedInvoice } from '../utils/invoicePrinter';
import {
  ScreenWrapper,
  Card,
  SearchBar,
  StatusBadge,
  EmptyState,
  LoadingView,
} from '../components/UI';

const DATE_FILTERS = [
  ['today', 'Today'],
  ['this_week', 'This Week'],
  ['this_month', 'This Month'],
  ['all', 'All Dates'],
];

const ORDER_FILTERS = [
  ['all', 'All Orders'],
  ['accessories', 'Accessories'],
  ['used_mobile', 'Used Mobiles'],
  ['repair', 'Repairs'],
];

const getInvoiceOrderMeta = (inv) => {
  if (inv.repairOrder) {
    return {
      key: 'repair',
      label: 'Repair Bill',
      orderId: inv.repairOrder.repairId || '',
      bg: '#ECFDF5',
      fg: '#047857',
    };
  }
  const st = inv.sale?.saleType;
  if (st === 'used_mobile') {
    return {
      key: 'used_mobile',
      label: 'Used Mobile Sale',
      orderId: inv.sale?.saleId || '',
      bg: '#EEF2FF',
      fg: '#4338CA',
    };
  }
  if (st === 'mixed') {
    return {
      key: 'accessories',
      label: 'Mobile & Accessories',
      orderId: inv.sale?.saleId || '',
      bg: '#EFF6FF',
      fg: '#1D4ED8',
    };
  }
  return {
    key: 'accessories',
    label: 'Accessories / POS',
    orderId: inv.sale?.saleId || '',
    bg: '#EFF6FF',
    fg: '#1D4ED8',
  };
};

const matchesDateFilter = (dateStr, filterKey) => {
  if (filterKey === 'all' || !dateStr) return true;
  const d = new Date(dateStr);
  const now = new Date();
  if (filterKey === 'today') {
    return d.toDateString() === now.toDateString();
  }
  if (filterKey === 'this_week') {
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - now.getDay());
    startOfWeek.setHours(0, 0, 0, 0);
    return d >= startOfWeek;
  }
  if (filterKey === 'this_month') {
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  }
  return true;
};

export default function InvoicesScreen() {
  const [invoices, setInvoices] = useState([]);
  const [search, setSearch] = useState('');
  const [dateFilter, setDateFilter] = useState('all');
  const [orderFilter, setOrderFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  const loadInvoices = async () => {
    try {
      const res = await apiClient.get('/invoices', { params: { search, limit: 100 } });
      setInvoices(res.data.data || []);
    } catch (err) {
      Alert.alert('Error', extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadInvoices();
    }, [search])
  );

  const printInvoice = async (inv) => {
    await printFormattedInvoice(inv);
  };

  const handlePayDue = async (inv) => {
    if (!inv.sale || inv.pendingAmount <= 0) return;
    try {
      await apiClient.post('/payments/customer', {
        saleId: inv.sale,
        amount: inv.pendingAmount,
        paymentMethod: 'Cash',
      });
      Alert.alert('Success', 'Pending balance collected.');
      loadInvoices();
    } catch (err) {
      Alert.alert('Error', extractErrorMessage(err));
    }
  };

  const filtered = invoices.filter((inv) => {
    if (!matchesDateFilter(inv.invoiceDate, dateFilter)) return false;
    if (orderFilter !== 'all') {
      const meta = getInvoiceOrderMeta(inv);
      if (meta.key !== orderFilter) return false;
    }
    return true;
  });

  return (
    <ScreenWrapper>
      <View style={{ paddingHorizontal: 12, paddingTop: 8, flex: 1 }}>
        <Text style={{ fontSize: 16, fontWeight: '700', color: '#0F172A', marginBottom: 8 }}>
          Invoices & Dues
        </Text>
        <SearchBar value={search} onChangeText={setSearch} placeholder="Search invoice # or customer..." />

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 8, flexGrow: 0 }}>
          {DATE_FILTERS.map(([key, label]) => (
            <TouchableOpacity
              key={key}
              onPress={() => setDateFilter(key)}
              style={{
                marginRight: 8,
                paddingHorizontal: 11,
                paddingVertical: 6,
                borderRadius: 8,
                borderWidth: 1,
                backgroundColor: dateFilter === key ? '#0F172A' : '#FFFFFF',
                borderColor: dateFilter === key ? '#0F172A' : '#E2E8F0',
              }}
            >
              <Text style={{ fontSize: 11.5, fontWeight: '600', color: dateFilter === key ? '#FFFFFF' : '#475569' }}>
                {label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10, flexGrow: 0 }}>
          {ORDER_FILTERS.map(([key, label]) => (
            <TouchableOpacity
              key={key}
              onPress={() => setOrderFilter(key)}
              style={{
                marginRight: 8,
                paddingHorizontal: 11,
                paddingVertical: 5.5,
                borderRadius: 999,
                borderWidth: 1,
                backgroundColor: orderFilter === key ? '#4F46E5' : '#FFFFFF',
                borderColor: orderFilter === key ? '#4F46E5' : '#DCE4F2',
              }}
            >
              <Text style={{ fontSize: 11, fontWeight: '600', color: orderFilter === key ? '#FFFFFF' : '#475569' }}>
                {label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {loading ? (
          <LoadingView />
        ) : (
          <FlatList
            data={filtered}
            keyExtractor={(item) => item._id}
            ListEmptyComponent={
              <EmptyState title="No invoices found" subtitle="No invoices match the selected date or search." />
            }
            renderItem={({ item }) => {
              const meta = getInvoiceOrderMeta(item);
              const itemsPreview = (item.items || [])
                .map((i) => `${i.quantity || 1}x ${i.name}`)
                .join(', ');
              return (
              <Card>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <View style={{ flex: 1, marginRight: 8 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
                      <Text style={{ fontSize: 13, fontWeight: '700', color: '#2563EB' }}>{item.invoiceNumber}</Text>
                      <View style={{ backgroundColor: meta.bg, paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6 }}>
                        <Text style={{ fontSize: 9.5, fontWeight: '700', color: meta.fg }}>
                          {meta.label}{meta.orderId ? ` • ${meta.orderId}` : ''}
                        </Text>
                      </View>
                    </View>
                    <Text style={{ fontSize: 12, fontWeight: '600', color: '#0F172A', marginTop: 3 }}>
                      {item.customerDetails?.name || 'Walk-in Customer'}
                      {item.customerDetails?.phone ? ` (${item.customerDetails.phone})` : ''}
                    </Text>
                    <Text style={{ fontSize: 10.5, color: '#64748B', marginTop: 2 }}>
                      {new Date(item.invoiceDate).toLocaleString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}{item.createdBy?.name ? ` • By ${item.createdBy.name}` : ''}
                    </Text>
                    {itemsPreview ? (
                      <Text style={{ fontSize: 11, color: '#334155', marginTop: 3 }} numberOfLines={2}>
                        For: {itemsPreview}
                      </Text>
                    ) : null}
                  </View>
                  <StatusBadge status={item.paymentStatus} />
                </View>

                <View
                  style={{
                    marginTop: 8,
                    paddingTop: 8,
                    borderTopWidth: 1,
                    borderTopColor: '#F1F5F9',
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <View>
                    <Text style={{ fontSize: 12.5, fontWeight: '700', color: '#0F172A' }}>
                      Total: ₹{item.totalAmount}
                    </Text>
                    {item.pendingAmount > 0 ? (
                      <Text style={{ fontSize: 11, color: '#E11D48', fontWeight: '600' }}>
                        Pending: ₹{item.pendingAmount}
                      </Text>
                    ) : null}
                  </View>
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    {item.pendingAmount > 0 ? (
                      <TouchableOpacity
                        onPress={() => handlePayDue(item)}
                        style={{ backgroundColor: '#059669', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 }}
                      >
                        <Text style={{ fontSize: 11, fontWeight: '600', color: '#FFFFFF' }}>Collect Due</Text>
                      </TouchableOpacity>
                    ) : null}
                    <TouchableOpacity
                      onPress={() => printInvoice(item)}
                      style={{
                        backgroundColor: '#0F172A',
                        paddingHorizontal: 10,
                        paddingVertical: 6,
                        borderRadius: 8,
                        flexDirection: 'row',
                        alignItems: 'center',
                      }}
                    >
                      <Ionicons name="print-outline" size={14} color="#FFF" />
                      <Text style={{ fontSize: 11, fontWeight: '600', color: '#FFFFFF', marginLeft: 4 }}>PDF</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </Card>
              );
            }}
          />
        )}
      </View>
    </ScreenWrapper>
  );
}
