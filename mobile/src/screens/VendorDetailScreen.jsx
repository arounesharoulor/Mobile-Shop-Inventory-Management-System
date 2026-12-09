import React, { useCallback, useState } from 'react';
import { View, Text, Alert, TouchableOpacity } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import apiClient, { extractErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import {
  ScreenWrapper,
  Card,
  StatusBadge,
  LoadingView,
  SectionHeader,
} from '../components/UI';

export default function VendorDetailScreen({ route }) {
  const { id } = route.params;
  const { isAdmin } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadVendor = async () => {
    try {
      const res = await apiClient.get(`/vendors/${id}`);
      setData(res.data.data);
    } catch (err) {
      Alert.alert('Error', extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadVendor();
    }, [id])
  );

  const handleSettlePurchase = async (purchaseId, pendingAmount) => {
    try {
      await apiClient.post('/payments/vendor', {
        purchaseId,
        amount: pendingAmount,
        paymentMethod: 'UPI',
      });
      Alert.alert('Success', 'Vendor payment recorded.');
      loadVendor();
    } catch (err) {
      Alert.alert('Error', extractErrorMessage(err));
    }
  };

  if (loading || !data) return <LoadingView />;

  const { vendor, purchases = [], mobiles = [], financials } = data;

  return (
    <ScreenWrapper scrollable>
      <Card>
        <View className="flex-row justify-between items-start">
          <View>
            <Text className="text-lg font-bold text-slate-900">{vendor.fullName}</Text>
            <Text className="text-xs text-slate-600 mt-0.5">
              {vendor.vendorId} • {vendor.phone}
            </Text>
          </View>
          <StatusBadge status={vendor.verificationStatus} />
        </View>
        {vendor.address ? (
          <Text className="text-xs text-slate-500 mt-1">{vendor.address}</Text>
        ) : null}
      </Card>

      {isAdmin && financials ? (
        <Card className="bg-slate-900">
          <Text className="text-xs font-semibold text-slate-400 uppercase mb-2">
            Admin Vendor Financials
          </Text>
          <View className="flex-row justify-between">
            <View>
              <Text className="text-[11px] text-slate-400">Total Purchased</Text>
              <Text className="text-base font-bold text-white">
                ₹{financials.totalPurchaseAmount}
              </Text>
            </View>
            <View>
              <Text className="text-[11px] text-slate-400">Paid</Text>
              <Text className="text-base font-bold text-emerald-400">
                ₹{financials.totalPaidAmount}
              </Text>
            </View>
            <View>
              <Text className="text-[11px] text-slate-400">Pending</Text>
              <Text className="text-base font-bold text-amber-400">
                ₹{financials.totalPendingAmount}
              </Text>
            </View>
          </View>
        </Card>
      ) : null}

      <SectionHeader title={`Purchased Mobiles (${mobiles.length})`} />
      {mobiles.map((m) => (
        <Card key={m._id}>
          <View className="flex-row justify-between items-center">
            <Text className="text-sm font-bold text-slate-900">
              {m.brand} {m.model}
            </Text>
            <StatusBadge status={m.status} />
          </View>
          <Text className="text-xs text-slate-500 mt-1">IMEI: {m.imei}</Text>
          {isAdmin && m.purchaseCost !== undefined ? (
            <Text className="text-xs font-semibold text-slate-800 mt-1">
              Purchase Cost: ₹{m.purchaseCost}
            </Text>
          ) : null}
        </Card>
      ))}

      {isAdmin && purchases.some((p) => p.pendingAmount > 0) ? (
        <>
          <SectionHeader title="Pending Vendor Balances" />
          {purchases
            .filter((p) => p.pendingAmount > 0)
            .map((p) => (
              <Card key={p._id}>
                <View className="flex-row justify-between items-center">
                  <View>
                    <Text className="text-xs font-bold text-slate-900">
                      {p.brand} {p.model} ({p.purchaseId})
                    </Text>
                    <Text className="text-xs text-amber-700 mt-0.5">
                      Pending: ₹{p.pendingAmount}
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => handleSettlePurchase(p._id, p.pendingAmount)}
                    className="bg-emerald-600 px-3 py-1.5 rounded-lg"
                  >
                    <Text className="text-xs font-semibold text-white">Pay Full</Text>
                  </TouchableOpacity>
                </View>
              </Card>
            ))}
        </>
      ) : null}
    </ScreenWrapper>
  );
}
