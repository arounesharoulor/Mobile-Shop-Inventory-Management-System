import React, { useCallback, useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import * as Print from 'expo-print';
import apiClient, { extractErrorMessage } from '../api/client';
import {
  ScreenWrapper,
  Card,
  SearchBar,
  StatusBadge,
  EmptyState,
  LoadingView,
} from '../components/UI';

export default function InvoicesScreen() {
  const [invoices, setInvoices] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const loadInvoices = async () => {
    try {
      const res = await apiClient.get('/invoices', { params: { search, limit: 50 } });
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
    const rowsHtml = (inv.items || [])
      .map(
        (i) =>
          `<tr><td>${i.name}</td><td>${i.skuOrImei || '-'}</td><td>${i.quantity}</td><td>₹${i.unitPrice}</td><td>₹${i.total}</td></tr>`
      )
      .join('');
    const html = `
      <html><body style="font-family: sans-serif; padding: 24px;">
        <h2>${inv.shopDetails?.shopName || 'Mobile Shop ERP'}</h2>
        <p>${inv.shopDetails?.address || ''} | ${inv.shopDetails?.phone || ''}</p>
        <hr/>
        <h3>Invoice: ${inv.invoiceNumber}</h3>
        <p>Customer: ${inv.customerDetails?.name || 'Walk-in'} | Date: ${new Date(
      inv.invoiceDate
    ).toLocaleDateString()}</p>
        <table border="1" cellspacing="0" cellpadding="6" width="100%">
          <tr><th>Item</th><th>SKU/IMEI</th><th>Qty</th><th>Price</th><th>Total</th></tr>
          ${rowsHtml}
        </table>
        <h3 style="text-align:right;">Total: ₹${inv.totalAmount}</h3>
        <p style="text-align:right;">Paid: ₹${inv.paidAmount} | Pending: ₹${inv.pendingAmount}</p>
      </body></html>
    `;
    await Print.printAsync({ html });
  };

  const handlePayDue = async (inv) => {
    if (!inv.sale || inv.pendingAmount <= 0) return;
    try {
      await apiClient.post('/payments/customer', {
        saleId: inv.sale,
        amount: inv.pendingAmount,
        paymentMethod: 'UPI',
      });
      Alert.alert('Paid', 'Pending customer balance cleared.');
      loadInvoices();
    } catch (err) {
      Alert.alert('Error', extractErrorMessage(err));
    }
  };

  return (
    <ScreenWrapper>
      <View className="px-4 pt-3 flex-1">
        <Text className="text-lg font-bold text-slate-900 mb-3">Invoices</Text>
        <SearchBar value={search} onChangeText={setSearch} placeholder="Search invoice # or customer..." />

        {loading ? (
          <LoadingView />
        ) : (
          <FlatList
            data={invoices}
            keyExtractor={(item) => item._id}
            ListEmptyComponent={<EmptyState title="No invoices found" />}
            renderItem={({ item }) => (
              <Card>
                <View className="flex-row justify-between items-start">
                  <View className="flex-1">
                    <Text className="text-sm font-bold text-blue-600">{item.invoiceNumber}</Text>
                    <Text className="text-xs font-semibold text-slate-900 mt-0.5">
                      {item.customerDetails?.name || 'Walk-in Customer'}
                    </Text>
                    <Text className="text-[11px] text-slate-400 mt-0.5">
                      {new Date(item.invoiceDate).toLocaleString()}
                    </Text>
                  </View>
                  <StatusBadge status={item.paymentStatus} />
                </View>

                <View className="mt-2 pt-2 border-t border-slate-100 flex-row justify-between items-center">
                  <View>
                    <Text className="text-xs font-bold text-slate-900">
                      Total: ₹{item.totalAmount}
                    </Text>
                    {item.pendingAmount > 0 ? (
                      <Text className="text-[11px] text-amber-700">
                        Pending: ₹{item.pendingAmount}
                      </Text>
                    ) : null}
                  </View>
                  <View className="flex-row gap-2">
                    {item.pendingAmount > 0 ? (
                      <TouchableOpacity
                        onPress={() => handlePayDue(item)}
                        className="bg-emerald-600 px-2.5 py-1.5 rounded-lg"
                      >
                        <Text className="text-[11px] font-semibold text-white">Collect Due</Text>
                      </TouchableOpacity>
                    ) : null}
                    <TouchableOpacity
                      onPress={() => printInvoice(item)}
                      className="bg-slate-900 px-2.5 py-1.5 rounded-lg flex-row items-center"
                    >
                      <Ionicons name="print-outline" size={14} color="#FFF" />
                      <Text className="text-[11px] font-semibold text-white ml-1">PDF</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </Card>
            )}
          />
        )}
      </View>
    </ScreenWrapper>
  );
}
