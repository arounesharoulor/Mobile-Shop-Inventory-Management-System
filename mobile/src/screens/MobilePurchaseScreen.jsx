import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  Modal,
  TouchableOpacity,
  ScrollView,
  Switch,
  Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import apiClient, { extractErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import {
  ScreenWrapper,
  Card,
  SearchBar,
  StatusBadge,
  PrimaryButton,
  InputField,
  EmptyState,
  LoadingView,
  AppModal,
} from '../components/UI';

export default function MobilePurchaseScreen() {
  const { isAdmin } = useAuth();
  const [purchases, setPurchases] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [sellerType, setSellerType] = useState('customer');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [saving, setSaving] = useState(false);
  const [imeiStatus, setImeiStatus] = useState(null);

  const [form, setForm] = useState({
    vendor: '',
    sellerCustomer: '',
    customerName: '',
    customerPhone: '',
    brand: '',
    model: '',
    imei: '',
    aadharNumber: '',
    devicePassword: '',
    serialNumber: '',
    ram: '',
    storage: '',
    colour: '',
    physicalCondition: 'Good',
    batteryCondition: 'Good',
    displayCondition: 'Good',
    purchaseAmount: '',
    expectedSellingPrice: '',
    paymentMethod: 'Cash',
    paymentStatus: 'Paid',
    needsRepair: true,
    defectDescription: '',
    notes: '',
    ownershipChecklist: {
      idProofVerified: false,
      imeiMatchesBoxOrDevice: false,
      noFindMyOrFrpLock: false,
      notStolenOrBlacklisted: false,
      sellerDeclarationSigned: false,
    },
  });

  const loadData = async () => {
    try {
      const [pRes, vRes, cRes] = await Promise.all([
        apiClient.get('/mobile-purchases', { params: { search, limit: 50 } }),
        apiClient.get('/vendors', { params: { limit: 100 } }),
        apiClient.get('/customers', { params: { limit: 100 } }),
      ]);
      setPurchases(pRes.data.data || []);
      setVendors(vRes.data.data || []);
      setCustomers(cRes.data.data || []);
    } catch (err) {
      Alert.alert('Error', extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [search])
  );

  const verifyImei = async () => {
    if (!form.imei.trim()) return;
    try {
      const res = await apiClient.get(`/mobile-purchases/check-imei/${form.imei.trim()}`);
      setImeiStatus(res.data.isUnique ? 'unique' : 'duplicate');
    } catch (err) {
      Alert.alert('Error', extractErrorMessage(err));
    }
  };

  const toggleCheck = (key) => {
    setForm((prev) => ({
      ...prev,
      ownershipChecklist: {
        ...prev.ownershipChecklist,
        [key]: !prev.ownershipChecklist[key],
      },
    }));
  };

  const handleSave = async () => {
    const hasSeller =
      sellerType === 'vendor'
        ? Boolean(form.vendor)
        : Boolean(form.sellerCustomer || (form.customerName.trim() && form.customerPhone.trim()));
    if (!hasSeller || !form.brand || !form.model || !form.aadharNumber.trim()) {
      Alert.alert(
        'Validation',
        sellerType === 'vendor'
          ? 'Vendor, brand, model, and Aadhar Card Number are required.'
          : 'Customer (existing or name & phone), brand, model, and Aadhar Card Number are required.'
      );
      return;
    }
    setSaving(true);
    try {
      let resolvedCustomerId = form.sellerCustomer;
      if (sellerType === 'customer' && !resolvedCustomerId) {
        const custRes = await apiClient.post('/customers', {
          fullName: form.customerName.trim(),
          phone: form.customerPhone.trim(),
        });
        resolvedCustomerId = custRes.data.data._id;
      }

      const payload = {
        ...form,
        vendor: sellerType === 'vendor' ? form.vendor : undefined,
        sellerCustomer: sellerType === 'customer' ? resolvedCustomerId : undefined,
        purchaseAmount: Number(form.purchaseAmount) || 0,
        expectedSellingPrice: Number(form.expectedSellingPrice) || 0,
      };
      await apiClient.post('/mobile-purchases', payload);
      setModalVisible(false);
      setImeiStatus(null);
      loadData();
      Alert.alert(
        'Success',
        form.needsRepair
          ? 'Used mobile registered and sent to Repair Orders (Used Mobile Repairs).'
          : 'Used mobile registered and sent to Inspection Pending.'
      );
    } catch (err) {
      Alert.alert('Error', extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScreenWrapper>
      <View className="px-4 pt-3 flex-1">
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <Text maxFontSizeMultiplier={1.15} style={{ fontSize: 17, fontWeight: '800', color: '#0F172A', flex: 1, marginRight: 8 }} numberOfLines={1}>
            Used Mobile Purchases
          </Text>
          <TouchableOpacity
            onPress={() => setModalVisible(true)}
            style={{
              backgroundColor: '#0A192F',
              paddingHorizontal: 12,
              paddingVertical: 8,
              borderRadius: 10,
              flexDirection: 'row',
              alignItems: 'center',
            }}
          >
            <Ionicons name="add" size={16} color="#FFF" />
            <Text maxFontSizeMultiplier={1.15} style={{ color: '#FFF', fontWeight: '700', fontSize: 12, marginLeft: 4 }}>
              Buy Mobile
            </Text>
          </TouchableOpacity>
        </View>

        <SearchBar value={search} onChangeText={setSearch} placeholder="Search brand, model, IMEI..." />

        {loading ? (
          <LoadingView />
        ) : (
          <FlatList
            data={purchases}
            keyExtractor={(item) => item._id}
            ListEmptyComponent={
              <EmptyState title="No mobile purchases" subtitle="Tap New Purchase to register a second-hand phone." />
            }
            renderItem={({ item }) => (
              <Card>
                <View className="flex-row justify-between items-start">
                  <View className="flex-1">
                    <Text className="text-sm font-bold text-slate-900">
                      {item.brand} {item.model}
                    </Text>
                    <Text className="text-xs text-slate-500 mt-0.5">
                      IMEI: {item.imei} • {item.storage || '-'}
                    </Text>
                    <Text className="text-[11px] text-slate-400 mt-0.5">
                      Seller: {item.vendor?.fullName || item.sellerCustomer?.fullName || '-'} • By: {item.registeredBy?.name || '-'}
                    </Text>
                  </View>
                  <StatusBadge status={item.usedMobile?.status || item.paymentStatus} />
                </View>
                {isAdmin && item.purchaseAmount !== undefined ? (
                  <View className="mt-2 pt-2 border-t border-slate-100 flex-row justify-between">
                    <Text className="text-xs font-semibold text-slate-700">
                      Cost: ₹{item.purchaseAmount}
                    </Text>
                    <Text className="text-xs text-slate-500">
                      {item.paymentMethod} ({item.paymentStatus})
                    </Text>
                  </View>
                ) : null}
              </Card>
            )}
          />
        )}
      </View>

      <AppModal visible={modalVisible} onClose={() => setModalVisible(false)} title="Register Used Mobile Purchase">
              <Text className="text-xs font-semibold text-slate-700 mb-1.5">Seller Type</Text>
              <View className="flex-row gap-2 mb-3">
                {[
                  ['customer', 'Customer (Walk-in / Saved)'],
                  ['vendor', 'Vendor'],
                ].map(([key, label]) => (
                  <TouchableOpacity
                    key={key}
                    onPress={() => setSellerType(key)}
                    className={`flex-1 py-2 rounded-xl border items-center ${
                      sellerType === key ? 'bg-slate-900 border-slate-900' : 'bg-white border-slate-200'
                    }`}
                  >
                    <Text className={`text-xs font-semibold ${sellerType === key ? 'text-white' : 'text-slate-700'}`}>
                      {label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {sellerType === 'vendor' ? (
                <>
                  <Text className="text-xs font-semibold text-slate-700 mb-1.5">Select Vendor *</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-3">
                    {vendors.map((v) => (
                      <TouchableOpacity
                        key={v._id}
                        onPress={() => setForm({ ...form, vendor: v._id })}
                        className={`mr-2 px-3 py-2 rounded-xl border ${
                          form.vendor === v._id
                            ? 'bg-blue-600 border-blue-600'
                            : 'bg-white border-slate-200'
                        }`}
                      >
                        <Text
                          className={`text-xs font-semibold ${
                            form.vendor === v._id ? 'text-white' : 'text-slate-700'
                          }`}
                        >
                          {v.fullName}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </>
              ) : (
                <>
                  {customers.length > 0 ? (
                    <>
                      <Text className="text-xs font-semibold text-slate-700 mb-1.5">Select Saved Customer (or enter new below)</Text>
                      <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-2">
                        <TouchableOpacity
                          onPress={() => setForm({ ...form, sellerCustomer: '' })}
                          className={`mr-2 px-3 py-2 rounded-xl border ${
                            !form.sellerCustomer ? 'bg-slate-900 border-slate-900' : 'bg-white border-slate-200'
                          }`}
                        >
                          <Text className={`text-xs font-semibold ${!form.sellerCustomer ? 'text-white' : 'text-slate-700'}`}>
                            + New Customer
                          </Text>
                        </TouchableOpacity>
                        {customers.map((c) => (
                          <TouchableOpacity
                            key={c._id}
                            onPress={() => setForm({ ...form, sellerCustomer: c._id })}
                            className={`mr-2 px-3 py-2 rounded-xl border ${
                              form.sellerCustomer === c._id
                                ? 'bg-blue-600 border-blue-600'
                                : 'bg-white border-slate-200'
                            }`}
                          >
                            <Text
                              className={`text-xs font-semibold ${
                                form.sellerCustomer === c._id ? 'text-white' : 'text-slate-700'
                              }`}
                            >
                              {c.fullName}
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </ScrollView>
                    </>
                  ) : null}
                  {!form.sellerCustomer ? (
                    <View className="flex-row gap-2">
                      <View className="flex-1">
                        <InputField
                          label="Customer Name"
                          value={form.customerName}
                          onChangeText={(v) => setForm({ ...form, customerName: v })}
                          placeholder="Full name"
                          required
                        />
                      </View>
                      <View className="flex-1">
                        <InputField
                          label="Phone Number"
                          value={form.customerPhone}
                          onChangeText={(v) => setForm({ ...form, customerPhone: v })}
                          placeholder="10-digit mobile"
                          keyboardType="phone-pad"
                          required
                        />
                      </View>
                    </View>
                  ) : null}
                </>
              )}

              <View className="flex-row gap-2">
                <View className="flex-1">
                  <InputField
                    label="Brand"
                    value={form.brand}
                    onChangeText={(v) => setForm({ ...form, brand: v })}
                    placeholder="Apple / Samsung"
                    required
                  />
                </View>
                <View className="flex-1">
                  <InputField
                    label="Model"
                    value={form.model}
                    onChangeText={(v) => setForm({ ...form, model: v })}
                    placeholder="iPhone 13"
                    required
                  />
                </View>
              </View>

              <View className="flex-row items-end gap-2">
                <View className="flex-1">
                  <InputField
                    label="IMEI Number (Optional)"
                    value={form.imei}
                    onChangeText={(v) => {
                      setForm({ ...form, imei: v });
                      setImeiStatus(null);
                    }}
                    placeholder="15-digit IMEI"
                    keyboardType="numeric"
                  />
                </View>
                <TouchableOpacity
                  onPress={verifyImei}
                  className="bg-slate-900 px-3 py-3 rounded-xl mb-3"
                >
                  <Text className="text-white text-xs font-semibold">Check IMEI</Text>
                </TouchableOpacity>
              </View>
              {imeiStatus === 'unique' ? (
                <Text className="text-xs text-emerald-600 mb-2">IMEI is unique and available.</Text>
              ) : imeiStatus === 'duplicate' ? (
                <Text className="text-xs text-rose-600 mb-2">Duplicate IMEI! Already registered.</Text>
              ) : null}

              <View className="flex-row gap-2">
                <View className="flex-1">
                  <InputField
                    label="RAM"
                    value={form.ram}
                    onChangeText={(v) => setForm({ ...form, ram: v })}
                    placeholder="8GB"
                  />
                </View>
                <View className="flex-1">
                  <InputField
                    label="Storage"
                    value={form.storage}
                    onChangeText={(v) => setForm({ ...form, storage: v })}
                    placeholder="128GB"
                  />
                </View>
                <View className="flex-1">
                  <InputField
                    label="Colour"
                    value={form.colour}
                    onChangeText={(v) => setForm({ ...form, colour: v })}
                    placeholder="Black"
                  />
                </View>
              </View>

              <View className="flex-row gap-2">
                <View className="flex-1">
                  <InputField
                    label="Purchase Cost (₹) (Optional)"
                    value={form.purchaseAmount}
                    onChangeText={(v) => setForm({ ...form, purchaseAmount: v })}
                    keyboardType="numeric"
                    placeholder="Optional"
                  />
                </View>
                <View className="flex-1">
                  <InputField
                    label="Expected Resale (₹)"
                    value={form.expectedSellingPrice}
                    onChangeText={(v) => setForm({ ...form, expectedSellingPrice: v })}
                    keyboardType="numeric"
                  />
                </View>
              </View>

              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#F8FAFC', padding: 10, borderRadius: 10, marginBottom: 10 }}>
                <View style={{ flex: 1, marginRight: 8 }}>
                  <Text style={{ fontSize: 12, fontWeight: '700', color: '#0F172A' }}>
                    Needs Repair Before Resale?
                  </Text>
                  <Text style={{ fontSize: 10.5, color: '#64748B' }}>
                    Auto-creates a Repair Order for second-hand resale
                  </Text>
                </View>
                <Switch
                  value={form.needsRepair}
                  onValueChange={(v) => setForm({ ...form, needsRepair: v })}
                />
              </View>
              {form.needsRepair ? (
                <InputField
                  label="Defect / Repair Needed"
                  value={form.defectDescription}
                  onChangeText={(v) => setForm({ ...form, defectDescription: v })}
                  placeholder="e.g. Display replacement, battery change"
                />
              ) : null}

              <InputField
                label="Seller Aadhar Card Number"
                value={form.aadharNumber}
                onChangeText={(v) => setForm({ ...form, aadharNumber: v })}
                placeholder="12-digit Aadhar number"
                keyboardType="numeric"
                required
              />
              <InputField
                label="Phone Password / PIN (Optional)"
                value={form.devicePassword}
                onChangeText={(v) => setForm({ ...form, devicePassword: v })}
                placeholder="Unlock PIN / Pattern to check phone (not mandatory)"
              />

              <Text className="text-xs font-bold text-slate-800 mt-1 mb-2">
                Optional Verification Checklist
              </Text>
              {[
                ['idProofVerified', 'Seller ID Proof Verified'],
                ['imeiMatchesBoxOrDevice', 'IMEI Matches Device/Box'],
                ['notStolenOrBlacklisted', 'Not Stolen / Blacklisted'],
                ['noFindMyOrFrpLock', 'No FindMy / FRP Lock'],
                ['sellerDeclarationSigned', 'Seller Declaration Signed'],
              ].map(([key, label]) => (
                <View key={key} className="flex-row items-center justify-between py-1.5">
                  <Text className="text-xs text-slate-700">{label}</Text>
                  <Switch
                    value={form.ownershipChecklist[key]}
                    onValueChange={() => toggleCheck(key)}
                  />
                </View>
              ))}

              <PrimaryButton
                title="Register Mobile Purchase"
                onPress={handleSave}
                loading={saving}
                style={{ marginTop: 12 }}
              />
      </AppModal>
    </ScreenWrapper>
  );
}
