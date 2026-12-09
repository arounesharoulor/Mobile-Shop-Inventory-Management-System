import React, { useCallback, useState } from 'react';
import { View, Text, Alert, TouchableOpacity } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import apiClient, { extractErrorMessage } from '../api/client';
import {
  ScreenWrapper,
  Card,
  StatusBadge,
  LoadingView,
  SectionHeader,
} from '../components/UI';

export default function CustomerDetailScreen({ route, navigation }) {
  const { id } = route.params;
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadDetail = async () => {
    try {
      const res = await apiClient.get(`/customers/${id}`);
      setData(res.data.data);
    } catch (err) {
      Alert.alert('Error', extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadDetail();
    }, [id])
  );

  const handleDeactivate = () => {
    Alert.alert('Deactivate Customer', 'Are you sure you want to deactivate this customer?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Deactivate',
        style: 'destructive',
        onPress: async () => {
          try {
            await apiClient.delete(`/customers/${id}`);
            navigation.goBack();
          } catch (err) {
            Alert.alert('Error', extractErrorMessage(err));
          }
        },
      },
    ]);
  };

  if (loading || !data) return <LoadingView />;

  const { customer, sales = [], repairs = [], invoices = [], pendingAmount = 0 } = data;

  return (
    <ScreenWrapper scrollable>
      <Card>
        <View className="flex-row justify-between items-start">
          <View className="flex-1">
            <Text className="text-lg font-bold text-slate-900">{customer.fullName}</Text>
            <Text className="text-xs text-slate-600 mt-0.5">
              {customer.customerId} • {customer.phone}
            </Text>
            {customer.address ? (
              <Text className="text-xs text-slate-500 mt-1">{customer.address}</Text>
            ) : null}
          </View>
          <TouchableOpacity onPress={handleDeactivate} className="bg-rose-50 px-3 py-1.5 rounded-lg">
            <Text className="text-xs font-semibold text-rose-600">Deactivate</Text>
          </TouchableOpacity>
        </View>
        {pendingAmount > 0 ? (
          <View className="mt-3 bg-amber-50 p-2.5 rounded-xl flex-row justify-between items-center">
            <Text className="text-xs font-semibold text-amber-800">Pending Dues</Text>
            <Text className="text-sm font-bold text-amber-900">₹{pendingAmount.toFixed(2)}</Text>
          </View>
        ) : null}
      </Card>

      <SectionHeader title={`Purchase History (${sales.length})`} />
      {sales.length === 0 ? (
        <Card><Text className="text-xs text-slate-400">No purchases yet.</Text></Card>
      ) : (
        sales.map((s) => (
          <Card key={s._id}>
            <View className="flex-row justify-between items-center">
              <Text className="text-xs font-bold text-slate-900">{s.saleId}</Text>
              <StatusBadge status={s.paymentStatus} />
            </View>
            <Text className="text-xs text-slate-600 mt-1">
              Total: ₹{s.totalAmount} | Pending: ₹{s.pendingAmount}
            </Text>
            <Text className="text-[11px] text-slate-400 mt-0.5">
              {new Date(s.saleDate).toLocaleDateString()}
            </Text>
          </Card>
        ))
      )}

      <SectionHeader title={`Repair History (${repairs.length})`} />
      {repairs.length === 0 ? (
        <Card><Text className="text-xs text-slate-400">No repair orders yet.</Text></Card>
      ) : (
        repairs.map((r) => (
          <Card key={r._id}>
            <View className="flex-row justify-between items-center">
              <Text className="text-xs font-bold text-slate-900">{r.mobileModel}</Text>
              <StatusBadge status={r.status} />
            </View>
            <Text className="text-xs text-slate-600 mt-1">{r.defectDescription}</Text>
            <Text className="text-[11px] text-slate-400 mt-0.5">
              {r.repairId} • IMEI: {r.imei}
            </Text>
          </Card>
        ))
      )}

      <SectionHeader title={`Invoices (${invoices.length})`} />
      {invoices.map((inv) => (
        <Card key={inv._id}>
          <View className="flex-row justify-between items-center">
            <Text className="text-xs font-bold text-blue-600">{inv.invoiceNumber}</Text>
            <StatusBadge status={inv.paymentStatus} />
          </View>
          <Text className="text-xs text-slate-700 mt-1">Amount: ₹{inv.totalAmount}</Text>
        </Card>
      ))}
    </ScreenWrapper>
  );
}
