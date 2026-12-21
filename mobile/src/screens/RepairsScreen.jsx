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
  Platform,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import apiClient, { extractErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { MOBILE_MODELS, MOBILE_PROBLEMS, loadCustomCatalog, saveCustomCatalogItem } from '../constants/mobileCatalog';
import { printFormattedInvoice } from '../utils/invoicePrinter';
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
  DropdownSelect,
} from '../components/UI';

const REPAIR_STATUSES = [
  'Pending',
  'Under Inspection',
  'Waiting for Spare Parts',
  'Repair In Progress',
  'Testing',
  'Completed',
  'Delivered',
  'Cancelled',
];

export default function RepairsScreen() {
  const { isAdmin } = useAuth();
  const { showToast } = useToast();
  const [repairTab, setRepairTab] = useState('customer'); // 'customer' | 'used_mobile'
  const [repairs, setRepairs] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [usedMobiles, setUsedMobiles] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [statusModal, setStatusModal] = useState(null);
  const [selectedStatus, setSelectedStatus] = useState('Pending');
  const [resalePriceInput, setResalePriceInput] = useState('');
  const [serviceChargeInput, setServiceChargeInput] = useState('');
  const [paidAmountInput, setPaidAmountInput] = useState('');
  const [paymentMethodInput, setPaymentMethodInput] = useState('Cash');
  const [saving, setSaving] = useState(false);
  const [customModels, setCustomModels] = useState([]);
  const [customProblems, setCustomProblems] = useState([]);

  const modelOptions = React.useMemo(
    () => [
      'Other (Custom Model)',
      ...customModels,
      ...MOBILE_MODELS.filter((m) => m !== 'Other (Custom Model)' && !customModels.includes(m)),
    ],
    [customModels]
  );
  const problemOptions = React.useMemo(
    () => [
      'Other Problem',
      ...customProblems,
      ...MOBILE_PROBLEMS.filter((p) => p !== 'Other Problem' && !customProblems.includes(p)),
    ],
    [customProblems]
  );

  React.useEffect(() => {
    loadCustomCatalog().then(({ models, problems }) => {
      setCustomModels(models);
      setCustomProblems(problems);
    });
  }, []);

  const COMMON_ISSUES = [
    'Display Broken',
    'Phone Not Working',
    'Battery Issue',
    'Charging Port',
    'Speaker / Mic',
    'Water Damage',
    'Software Issue',
  ];

  const [form, setForm] = useState({
    isCustomerOwned: true,
    usedMobile: '',
    customer: '',
    customerName: '',
    customerPhone: '',
    imei: '',
    mobileModel: '',
    defectDescription: '',
    devicePassword: '',
    labourCharges: '0',
    customerServiceCharge: '0',
    notes: '',
  });

  const loadData = async () => {
    try {
      const [rRes, cRes, mRes] = await Promise.all([
        apiClient.get('/repairs', {
          params: {
            search,
            isCustomerOwned: repairTab === 'customer' ? 'true' : 'false',
            limit: 50,
          },
        }),
        apiClient.get('/customers', { params: { limit: 100 } }),
        apiClient.get('/used-mobiles', { params: { limit: 100 } }),
      ]);
      setRepairs(rRes.data.data || []);
      setCustomers(cRes.data.data || []);
      setUsedMobiles((mRes.data.data || []).filter((m) => m.status !== 'Sold'));
    } catch (err) {
      Alert.alert('Error', extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadData();
      const timer = setInterval(loadData, 10000);
      return () => clearInterval(timer);
    }, [search, repairTab])
  );

  const handleCreate = async () => {
    if (!form.imei || !form.mobileModel || !form.defectDescription) {
      Alert.alert('Validation', 'IMEI, mobile model, and defect description are required.');
      return;
    }
    setSaving(true);
    try {
      await apiClient.post('/repairs', {
        ...form,
        labourCharges: Number(form.labourCharges) || 0,
        customerServiceCharge: Number(form.customerServiceCharge) || 0,
      });
      setModalVisible(false);
      loadData();
    } catch (err) {
      Alert.alert('Error', extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleStatusUpdate = async () => {
    if (!statusModal?._id) return;
    setSaving(true);
    try {
      const payload = {
        status: selectedStatus,
      };
      if (isAdmin && !statusModal.isCustomerOwned && resalePriceInput) {
        payload.expectedSellingPrice = Number(resalePriceInput);
      }
      if (isAdmin && statusModal.isCustomerOwned && ['Completed', 'Delivered'].includes(selectedStatus)) {
        if (serviceChargeInput !== '') {
          payload.customerServiceCharge = Number(serviceChargeInput) || 0;
        }
        if (paidAmountInput !== '') {
          payload.paidAmount = Number(paidAmountInput) || 0;
          payload.paymentMethod = paymentMethodInput;
        }
      }
      const res = await apiClient.put(`/repairs/${statusModal._id}`, payload);
      const generatedInvoice = res.data?.invoice;
      setStatusModal(null);
      setResalePriceInput('');
      setServiceChargeInput('');
      setPaidAmountInput('');
      loadData();
      showToast(`Repair status updated to ${selectedStatus}`, 'success', 'Repair Updated');
      if (generatedInvoice && selectedStatus === 'Delivered') {
        showToast(
          `Invoice ${generatedInvoice.invoiceNumber} generated (₹${Number(
            generatedInvoice.totalAmount || 0
          ).toLocaleString('en-IN')})`,
          'success',
          'Repair Delivered'
        );
        if (Platform.OS === 'web') {
          printFormattedInvoice(generatedInvoice);
        }
      }
    } catch (err) {
      Alert.alert('Error', extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScreenWrapper>
      <View style={{ paddingHorizontal: 14, paddingTop: 10, flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
          {Platform.OS === 'web' ? (
            <Text style={{ fontSize: 17, fontWeight: '800', color: '#0F172A', flex: 1, marginRight: 8 }} numberOfLines={1}>
              Repair Management
            </Text>
          ) : (
            <Text style={{ fontSize: 12, fontWeight: '500', color: '#64748B', flex: 1, marginRight: 8 }} numberOfLines={1}>
              Tap a job to update status
            </Text>
          )}
          <TouchableOpacity
            onPress={() => setModalVisible(true)}
            style={{
              backgroundColor: '#0A192F',
              paddingHorizontal: 12,
              paddingVertical: 7,
              borderRadius: 9,
              flexDirection: 'row',
              alignItems: 'center',
            }}
          >
            <Ionicons name="add" size={15} color="#FFF" />
            <Text style={{ color: '#FFF', fontWeight: '600', fontSize: 12, marginLeft: 4 }}>
              New Repair
            </Text>
          </TouchableOpacity>
        </View>

        <View style={{ flexDirection: 'row', backgroundColor: '#E2E8F0', padding: 4, borderRadius: 12, marginBottom: 10 }}>
          <TouchableOpacity
            onPress={() => setRepairTab('customer')}
            style={{
              flex: 1,
              paddingVertical: 8,
              borderRadius: 9,
              alignItems: 'center',
              backgroundColor: repairTab === 'customer' ? '#FFFFFF' : 'transparent',
            }}
          >
            <Text style={{ fontSize: 12, fontWeight: '700', color: repairTab === 'customer' ? '#0F172A' : '#64748B' }}>
              Customer Repairs
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setRepairTab('used_mobile')}
            style={{
              flex: 1,
              paddingVertical: 8,
              borderRadius: 9,
              alignItems: 'center',
              backgroundColor: repairTab === 'used_mobile' ? '#FFFFFF' : 'transparent',
            }}
          >
            <Text style={{ fontSize: 12, fontWeight: '700', color: repairTab === 'used_mobile' ? '#0F172A' : '#64748B' }}>
              Used Mobile Repairs (Resale)
            </Text>
          </TouchableOpacity>
        </View>

        {repairTab === 'used_mobile' ? (
          <View style={{ backgroundColor: '#F7F1E3', borderWidth: 1, borderColor: '#BFDBFE', borderRadius: 10, padding: 10, marginBottom: 10 }}>
            <Text style={{ fontSize: 11.5, color: '#1E40AF', fontWeight: '600' }}>
              Vendor phones under repair: Tap any order and set status to Completed when fixed — it automatically moves to Ready for Sale in Inventory & POS.
            </Text>
          </View>
        ) : null}

        <SearchBar value={search} onChangeText={setSearch} placeholder="Search repair ID, IMEI, model..." />

        {loading ? (
          <LoadingView />
        ) : (
          <FlatList
            data={repairs}
            keyExtractor={(item) => item._id}
            ListEmptyComponent={
              <EmptyState title="No repair orders" subtitle="Create a repair order for shop or customer phones." />
            }
            renderItem={({ item }) => (
              <Card
                onPress={() => {
                  setResalePriceInput('');
                  setSelectedStatus(item.status || 'Pending');
                  setServiceChargeInput(
                    item.customerServiceCharge !== undefined ? String(item.customerServiceCharge) : ''
                  );
                  setPaidAmountInput(
                    item.paidAmount !== undefined ? String(item.paidAmount) : ''
                  );
                  setPaymentMethodInput('Cash');
                  setStatusModal(item);
                }}
              >
                <View className="flex-row justify-between items-start">
                  <View className="flex-1">
                    <Text className="text-sm font-bold text-slate-900">{item.mobileModel}</Text>
                    <Text className="text-xs text-slate-500 mt-0.5">
                      {item.repairId} • IMEI: {item.imei}
                    </Text>
                    <Text className="text-xs text-slate-700 mt-1">{item.defectDescription}</Text>
                    <Text className="text-[11px] text-slate-400 mt-1">
                      {item.isCustomerOwned
                        ? `Customer: ${item.customer?.fullName || '-'}`
                        : 'Shop Inventory Mobile'}
                    </Text>
                  </View>
                  <StatusBadge status={item.status} />
                </View>

                {isAdmin && item.totalRepairExpense !== undefined ? (
                  <View style={{ marginTop: 8, paddingTop: 8, borderTopWidth: 1, borderTopColor: '#F1F5F9', flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                    <Text maxFontSizeMultiplier={1.15} style={{ fontSize: 11.5, fontWeight: '600', color: '#334155' }}>
                      Repair Expense: ₹{item.totalRepairExpense}
                    </Text>
                    {item.isCustomerOwned ? (
                      <Text maxFontSizeMultiplier={1.15} style={{ fontSize: 11.5, fontWeight: '700', color: '#059669' }}>
                        Service Charge: ₹{item.customerServiceCharge}
                      </Text>
                    ) : null}
                  </View>
                ) : null}
              </Card>
            )}
          />
        )}
      </View>

      {/* Create Repair Modal */}
      <AppModal visible={modalVisible} onClose={() => setModalVisible(false)} title="New Repair Order">
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#F8FAFC', padding: 12, borderRadius: 12, marginBottom: 12 }}>
          <Text style={{ fontSize: 12, fontWeight: '600', color: '#1E293B' }}>
            Customer-Owned Phone?
          </Text>
          <Switch
            value={form.isCustomerOwned}
            onValueChange={(v) => setForm({ ...form, isCustomerOwned: v })}
          />
        </View>

              {form.isCustomerOwned ? (
                <>
                  <Text className="text-xs font-semibold text-slate-700 mb-1.5">
                    Select Existing Customer (or enter new below)
                  </Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-3">
                    <TouchableOpacity
                      onPress={() => setForm({ ...form, customer: '' })}
                      className={`mr-2 px-3 py-2 rounded-xl border ${
                        !form.customer ? 'bg-slate-900 border-slate-900' : 'bg-white border-slate-200'
                      }`}
                    >
                      <Text className={`text-xs ${!form.customer ? 'text-white font-semibold' : 'text-slate-700'}`}>
                        + New Customer
                      </Text>
                    </TouchableOpacity>
                    {customers.map((c) => (
                      <TouchableOpacity
                        key={c._id}
                        onPress={() => setForm({ ...form, customer: c._id, customerName: '', customerPhone: '' })}
                        className={`mr-2 px-3 py-2 rounded-xl border ${
                          form.customer === c._id
                            ? 'bg-blue-600 border-blue-600'
                            : 'bg-white border-slate-200'
                        }`}
                      >
                        <Text className={`text-xs ${form.customer === c._id ? 'text-white font-semibold' : 'text-slate-700'}`}>
                          {c.fullName} ({c.phone})
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                  {!form.customer ? (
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
                          label="Customer Phone"
                          value={form.customerPhone}
                          onChangeText={(v) => setForm({ ...form, customerPhone: v })}
                          placeholder="10-digit phone"
                          keyboardType="phone-pad"
                          required
                        />
                      </View>
                    </View>
                  ) : null}
                </>
              ) : (
                <>
                  <Text className="text-xs font-semibold text-slate-700 mb-1.5">Select Shop Mobile *</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-3">
                    {usedMobiles.map((m) => (
                      <TouchableOpacity
                        key={m._id}
                        onPress={() =>
                          setForm({
                            ...form,
                            usedMobile: m._id,
                            imei: m.imei,
                            mobileModel: `${m.brand} ${m.model}`,
                          })
                        }
                        className={`mr-2 px-3 py-2 rounded-xl border ${
                          form.usedMobile === m._id
                            ? 'bg-blue-600 border-blue-600'
                            : 'bg-white border-slate-200'
                        }`}
                      >
                        <Text className={`text-xs ${form.usedMobile === m._id ? 'text-white font-semibold' : 'text-slate-700'}`}>
                          {m.brand} {m.model}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </>
              )}

              <DropdownSelect
                label="Mobile Model"
                value={form.mobileModel}
                options={modelOptions}
                onSelect={(val) => setForm({ ...form, mobileModel: val === 'Other (Custom Model)' ? '' : val })}
                placeholder="Search & select mobile model"
                required
              />
              <InputField
                label="Or Type Custom Model"
                value={form.mobileModel}
                onChangeText={(v) => setForm({ ...form, mobileModel: v })}
                onBlur={async () => {
                  if (form.mobileModel.trim() && !modelOptions.includes(form.mobileModel.trim())) {
                    const updated = await saveCustomCatalogItem('model', form.mobileModel.trim());
                    if (updated.length) setCustomModels(updated);
                  }
                }}
                placeholder="e.g. iPhone 15 Pro / Galaxy S24"
                required
              />
              <InputField
                label="IMEI Number"
                value={form.imei}
                onChangeText={(v) => setForm({ ...form, imei: v })}
                keyboardType="numeric"
                required
              />
              <DropdownSelect
                label="Select Phone Problem"
                value=""
                options={problemOptions}
                onSelect={(issue) =>
                  setForm((prev) => ({
                    ...prev,
                    defectDescription:
                      issue === 'Other Problem'
                        ? prev.defectDescription
                        : prev.defectDescription
                        ? `${prev.defectDescription}, ${issue}`
                        : issue,
                  }))
                }
                placeholder="Choose problem from dropdown"
              />
              <InputField
                label="Phone Issue / Defect Description"
                value={form.defectDescription}
                onChangeText={(v) => setForm({ ...form, defectDescription: v })}
                placeholder="e.g. Display broken, phone not turning on"
                multiline
                required
              />
              <InputField
                label="Phone Password / PIN (Optional)"
                value={form.devicePassword}
                onChangeText={(v) => setForm({ ...form, devicePassword: v })}
                placeholder="Customer phone PIN / pattern (not mandatory)"
              />
              {isAdmin ? (
                <InputField
                  label="Labour Charges (₹)"
                  value={form.labourCharges}
                  onChangeText={(v) => setForm({ ...form, labourCharges: v })}
                  keyboardType="numeric"
                />
              ) : null}
              {form.isCustomerOwned ? (
                <InputField
                  label="Estimated Charge (₹)"
                  value={form.customerServiceCharge}
                  onChangeText={(v) => setForm({ ...form, customerServiceCharge: v })}
                  placeholder="Initial estimate before repair"
                  keyboardType="numeric"
                />
              ) : null}

              <PrimaryButton title="Create Repair Order" onPress={handleCreate} loading={saving} style={{ marginTop: 4 }} />
      </AppModal>

      {/* Update Status Modal */}
      <AppModal
        visible={Boolean(statusModal)}
        onClose={() => setStatusModal(null)}
        title="Update Repair Status"
        icon="construct-outline"
      >
        <View style={{ backgroundColor: '#F8FAFC', padding: 12, borderRadius: 12, marginBottom: 12, borderWidth: 1, borderColor: '#E2E8F0' }}>
          <Text style={{ fontSize: 14, fontWeight: '700', color: '#0F172A' }}>
            {statusModal?.mobileModel}
          </Text>
          <Text style={{ fontSize: 11.5, color: '#64748B', marginTop: 2 }}>
            {statusModal?.repairId} • {statusModal?.isCustomerOwned ? 'Customer Phone' : 'Used Mobile for Resale'}
          </Text>
          <Text style={{ fontSize: 11.5, color: '#0A192F', fontWeight: '600', marginTop: 6 }}>
            {statusModal?.isCustomerOwned
              ? 'Tip: Tap Completed when fixed, then Delivered when returned to the customer.'
              : isAdmin
              ? 'Tip: Set the Selling Price below and tap Completed — it will move to Ready for Sale in Inventory.'
              : 'Tip: Tap Completed when fixed — it moves to Ready for Sale so Admin can fix the resale price.'}
          </Text>
        </View>
        {isAdmin && !statusModal?.isCustomerOwned ? (
          <InputField
            label="Set Resale Selling Price (₹)"
            value={resalePriceInput}
            onChangeText={setResalePriceInput}
            placeholder="e.g. 18500 (fixed price after repair)"
            keyboardType="numeric"
          />
        ) : null}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
          {REPAIR_STATUSES.map((st) => {
            const disabled = st === 'Delivered' && !isAdmin;
            return (
              <TouchableOpacity
                key={st}
                disabled={disabled}
                onPress={() => setSelectedStatus(st)}
                style={{
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                  borderRadius: 9,
                  borderWidth: 1,
                  opacity: disabled ? 0.45 : 1,
                  backgroundColor: selectedStatus === st ? '#0A192F' : '#F8FAFC',
                  borderColor: selectedStatus === st ? '#0A192F' : '#CBD5E1',
                }}
              >
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: '600',
                    color: selectedStatus === st ? '#FFFFFF' : '#334155',
                  }}
                >
                  {st}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
        {!isAdmin ? (
          <Text style={{ fontSize: 11, color: '#D97706', marginBottom: 10 }}>
            Staff can update status up to Completed. Only Admin can mark Delivered & record final payment.
          </Text>
        ) : null}

        {isAdmin && statusModal?.isCustomerOwned ? (
          ['Completed', 'Delivered'].includes(selectedStatus) ? (
            <View
              style={{
                backgroundColor: '#ECFDF5',
                borderWidth: 1,
                borderColor: '#A7F3D0',
                borderRadius: 12,
                padding: 10,
                marginBottom: 14,
              }}
            >
              <Text style={{ fontSize: 12, fontWeight: '600', color: '#065F46', marginBottom: 8 }}>
                Record Repair Payment
              </Text>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <View style={{ flex: 1 }}>
                  <InputField
                    label="Service Charge (₹)"
                    value={serviceChargeInput}
                    onChangeText={setServiceChargeInput}
                    placeholder="e.g. 2500"
                    keyboardType="numeric"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <InputField
                    label="Money Paid (₹)"
                    value={paidAmountInput}
                    onChangeText={setPaidAmountInput}
                    placeholder="e.g. 2500"
                    keyboardType="numeric"
                  />
                </View>
              </View>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                {['Cash', 'GPay', 'UPI', 'Card', 'Bank Transfer'].map((m) => (
                  <TouchableOpacity
                    key={m}
                    onPress={() => setPaymentMethodInput(m)}
                    style={{
                      paddingHorizontal: 10,
                      paddingVertical: 5,
                      borderRadius: 7,
                      borderWidth: 1,
                      backgroundColor: paymentMethodInput === m ? '#059669' : '#FFFFFF',
                      borderColor: paymentMethodInput === m ? '#059669' : '#CBD5E1',
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 11,
                        fontWeight: '500',
                        color: paymentMethodInput === m ? '#FFFFFF' : '#334155',
                      }}
                    >
                      {m}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          ) : (
            <Text style={{ fontSize: 11.5, color: '#64748B', marginBottom: 14 }}>
              Note: Customer payment can be updated once status is Completed or Delivered.
            </Text>
          )
        ) : null}

        <PrimaryButton title="Save Status" onPress={handleStatusUpdate} loading={saving} />
      </AppModal>
    </ScreenWrapper>
  );
}
