import React, { useCallback, useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, Alert, ScrollView, Platform } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import apiClient, { extractErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { printFormattedInvoice } from '../utils/invoicePrinter';
import {
  ScreenWrapper,
  Card,
  SearchBar,
  StatusBadge,
  EmptyState,
  LoadingView,
  AppModal,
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
      bg: '#F7F1E3',
      fg: '#172C48',
    };
  }
  return {
    key: 'accessories',
    label: 'Accessories / POS',
    orderId: inv.sale?.saleId || '',
    bg: '#F7F1E3',
    fg: '#172C48',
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
  const { isAdmin, commonDivisions } = useAuth();
  const showAcc = isAdmin || commonDivisions?.accessories !== false;
  const showService = isAdmin || commonDivisions?.service !== false;
  const [invoices, setInvoices] = useState([]);
  const [search, setSearch] = useState('');
  const [dateFilter, setDateFilter] = useState('all');
  const [orderFilter, setOrderFilter] = useState('all');
  const [selectedInvoice, setSelectedInvoice] = useState(null);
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

  const visibleOrderFilters = ORDER_FILTERS.filter(([key]) => {
    if (key === 'all') return true;
    if (key === 'accessories') return showAcc;
    if (key === 'used_mobile' || key === 'repair') return showService;
    return true;
  });

  const filtered = invoices.filter((inv) => {
    if (!matchesDateFilter(inv.invoiceDate, dateFilter)) return false;
    const meta = getInvoiceOrderMeta(inv);
    if (!showAcc && meta.key === 'accessories') return false;
    if (!showService && (meta.key === 'repair' || meta.key === 'used_mobile')) return false;
    if (orderFilter !== 'all' && meta.key !== orderFilter) return false;
    return true;
  });

  return (
    <ScreenWrapper>
      <View style={{ paddingHorizontal: 12, paddingTop: 8, flex: 1 }}>
        {Platform.OS === 'web' ? (
          <Text style={{ fontSize: 16, fontWeight: '700', color: '#0F172A', marginBottom: 8 }}>
            Invoices & Dues
          </Text>
        ) : null}
        <SearchBar value={search} onChangeText={setSearch} placeholder="Search invoice # or customer..." />

        <View style={{ marginBottom: 8 }}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ alignItems: 'center', paddingVertical: 2 }}
          >
            {DATE_FILTERS.map(([key, label]) => (
              <TouchableOpacity
                key={key}
                onPress={() => setDateFilter(key)}
                style={{
                  marginRight: 8,
                  paddingHorizontal: 12,
                  paddingVertical: 7,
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
        </View>

        <View style={{ marginBottom: 10 }}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ alignItems: 'center', paddingVertical: 2 }}
          >
            {visibleOrderFilters.map(([key, label]) => (
              <TouchableOpacity
                key={key}
                onPress={() => setOrderFilter(key)}
                style={{
                  marginRight: 8,
                  paddingHorizontal: 12,
                  paddingVertical: 6.5,
                  borderRadius: 999,
                  borderWidth: 1,
                  backgroundColor: orderFilter === key ? '#0A192F' : '#FFFFFF',
                  borderColor: orderFilter === key ? '#0A192F' : '#DCD7CD',
                }}
              >
                <Text style={{ fontSize: 11, fontWeight: '600', color: orderFilter === key ? '#C6A96B' : '#172C48' }}>
                  {label}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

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
              <Card onPress={() => setSelectedInvoice(item)}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <View style={{ flex: 1, marginRight: 8 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
                      <Text style={{ fontSize: 13, fontWeight: '700', color: '#0A192F' }}>{item.invoiceNumber}</Text>
                      <View style={{ backgroundColor: meta.bg, paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6 }}>
                        <Text style={{ fontSize: 9.5, fontWeight: '700', color: meta.fg }}>
                          {meta.label}{meta.orderId ? ` • ${meta.orderId}` : ''}
                        </Text>
                      </View>
                      <View
                        style={{
                          backgroundColor: item.billType === 'gst' || item.taxRate > 0 ? '#FEF3C7' : '#F1F5F9',
                          paddingHorizontal: 7,
                          paddingVertical: 2,
                          borderRadius: 6,
                        }}
                      >
                        <Text
                          style={{
                            fontSize: 9.5,
                            fontWeight: '700',
                            color: item.billType === 'gst' || item.taxRate > 0 ? '#92400E' : '#334155',
                          }}
                        >
                          {item.billType === 'gst' || item.taxRate > 0 ? `GST ${item.taxRate || 18}%` : 'Non-GST'}
                        </Text>
                      </View>
                      {item.warranty ? (
                        <View style={{ backgroundColor: '#E0F2FE', paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6 }}>
                          <Text style={{ fontSize: 9.5, fontWeight: '700', color: '#0369A1' }}>
                            Warranty: {item.warranty}
                          </Text>
                        </View>
                      ) : null}
                    </View>
                    <Text style={{ fontSize: 12, fontWeight: '600', color: '#0F172A', marginTop: 3 }}>
                      {item.customerDetails?.name || 'Walk-in Customer'}
                      {item.customerDetails?.phone ? ` (${item.customerDetails.phone})` : ''}
                    </Text>
                    <Text style={{ fontSize: 10.5, fontWeight: '500', color: '#334155', marginTop: 2 }}>
                      {new Date(item.invoiceDate).toLocaleString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </Text>
                    {itemsPreview ? (
                      <Text style={{ fontSize: 11.5, fontWeight: '500', color: '#1E293B', marginTop: 3 }} numberOfLines={2}>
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
                      onPress={() => setSelectedInvoice(item)}
                      style={{
                        backgroundColor: '#4F46E5',
                        paddingHorizontal: 10,
                        paddingVertical: 6,
                        borderRadius: 8,
                        flexDirection: 'row',
                        alignItems: 'center',
                      }}
                    >
                      <Ionicons name="eye-outline" size={14} color="#FFF" />
                      <Text style={{ fontSize: 11, fontWeight: '600', color: '#FFFFFF', marginLeft: 4 }}>View</Text>
                    </TouchableOpacity>
                    {Platform.OS === 'web' ? (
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
                    ) : null}
                  </View>
                </View>
              </Card>
              );
            }}
          />
        )}
      </View>

      <AppModal
        visible={Boolean(selectedInvoice)}
        onClose={() => setSelectedInvoice(null)}
        title={`Bill • ${selectedInvoice?.invoiceNumber || ''}`}
        icon="receipt-outline"
      >
        {selectedInvoice ? (
          <View>
            <View style={{ backgroundColor: '#F8FAFC', borderRadius: 12, padding: 12, borderWidth: 1, borderColor: '#E2E8F0', marginBottom: 12 }}>
              <Text style={{ fontSize: 13, fontWeight: '700', color: '#0F172A' }}>
                {selectedInvoice.customerDetails?.name || 'Cash A/c'}
                {selectedInvoice.customerDetails?.phone ? ` (${selectedInvoice.customerDetails.phone})` : ''}
              </Text>
              <Text style={{ fontSize: 11, fontWeight: '500', color: '#334155', marginTop: 2 }}>
                Date: {new Date(selectedInvoice.invoiceDate).toLocaleString('en-IN', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </Text>
              <Text style={{ fontSize: 11, fontWeight: '600', color: '#1E293B', marginTop: 2 }}>
                Type: {getInvoiceOrderMeta(selectedInvoice).label} •{' '}
                {selectedInvoice.billType === 'gst' || selectedInvoice.taxRate > 0
                  ? `GST Bill (${selectedInvoice.taxRate || 18}%)`
                  : 'Non-GST Bill'}
                {selectedInvoice.warranty ? ` • Warranty: ${selectedInvoice.warranty}` : ''}
                {selectedInvoice.createdBy?.name ? ` • By ${selectedInvoice.createdBy.name}` : ''}
              </Text>
            </View>

            <Text style={{ fontSize: 12, fontWeight: '700', color: '#0F172A', marginBottom: 6 }}>Items</Text>
            {(selectedInvoice.items || []).map((line, i) => (
              <View
                key={i}
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  paddingVertical: 7,
                  borderBottomWidth: 1,
                  borderBottomColor: '#F1F5F9',
                }}
              >
                <View style={{ flex: 1, paddingRight: 8 }}>
                  <Text style={{ fontSize: 12, fontWeight: '600', color: '#0F172A' }}>{line.name}</Text>
                  <Text style={{ fontSize: 11, fontWeight: '500', color: '#334155' }}>
                    Qty: {line.quantity || 1} × ₹{line.unitPrice || 0}
                    {line.hsnSac ? ` • HSN: ${line.hsnSac}` : ''}
                  </Text>
                </View>
                <Text style={{ fontSize: 12, fontWeight: '700', color: '#0F172A' }}>
                  ₹{line.total || (line.quantity || 1) * (line.unitPrice || 0)}
                </Text>
              </View>
            ))}

            <View style={{ marginTop: 12, backgroundColor: '#0F172A', borderRadius: 12, padding: 12 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                <Text style={{ fontSize: 11.5, fontWeight: '600', color: '#E2E8F0' }}>Subtotal</Text>
                <Text style={{ fontSize: 11.5, fontWeight: '600', color: '#FFFFFF' }}>₹{selectedInvoice.subtotal || 0}</Text>
              </View>
              {(selectedInvoice.discount || 0) > 0 ? (
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                  <Text style={{ fontSize: 11.5, fontWeight: '600', color: '#E2E8F0' }}>Discount</Text>
                  <Text style={{ fontSize: 11.5, fontWeight: '600', color: '#FDA4AF' }}>-₹{selectedInvoice.discount}</Text>
                </View>
              ) : null}
              {(selectedInvoice.taxAmount || 0) > 0 ? (
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                  <Text style={{ fontSize: 11.5, fontWeight: '600', color: '#E2E8F0' }}>Tax ({selectedInvoice.taxRate || 0}%)</Text>
                  <Text style={{ fontSize: 11.5, fontWeight: '600', color: '#FFFFFF' }}>₹{selectedInvoice.taxAmount}</Text>
                </View>
              ) : null}
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: '#334155', paddingTop: 6, marginTop: 4 }}>
                <Text style={{ fontSize: 13, fontWeight: '700', color: '#FFFFFF' }}>Net Amount</Text>
                <Text style={{ fontSize: 14, fontWeight: '800', color: '#34D399' }}>₹{selectedInvoice.totalAmount || 0}</Text>
              </View>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 }}>
                <Text style={{ fontSize: 11, fontWeight: '600', color: '#E2E8F0' }}>Paid ({selectedInvoice.paymentMethod || 'Cash'})</Text>
                <Text style={{ fontSize: 11, fontWeight: '600', color: '#FFFFFF' }}>₹{selectedInvoice.paidAmount || 0}</Text>
              </View>
              {(selectedInvoice.pendingAmount || 0) > 0 ? (
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 2 }}>
                  <Text style={{ fontSize: 11, color: '#FB7185' }}>Pending Due</Text>
                  <Text style={{ fontSize: 11, fontWeight: '700', color: '#FB7185' }}>₹{selectedInvoice.pendingAmount}</Text>
                </View>
              ) : null}
            </View>
          </View>
        ) : null}
      </AppModal>
    </ScreenWrapper>
  );
}
