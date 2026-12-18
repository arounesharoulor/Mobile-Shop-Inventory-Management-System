import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Alert,
  Platform,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import apiClient, { extractErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  ScreenWrapper,
  Card,
  SearchBar,
  PrimaryButton,
  InputField,
  EmptyState,
  LoadingView,
  AppModal,
} from '../components/UI';

const EXPENSE_CATEGORIES = [
  { key: 'tea_snacks', label: 'Tea & Snacks', bg: '#FEF3C7', fg: '#B45309' },
  { key: 'shop_operating', label: 'Shop Operating', bg: '#DBEAFE', fg: '#1D4ED8' },
  { key: 'courier_transport', label: 'Courier / Travel', bg: '#E0E7FF', fg: '#4338CA' },
  { key: 'stationery_packing', label: 'Packing & Supplies', bg: '#FCE7F3', fg: '#BE185D' },
  { key: 'spare_parts', label: 'Spare Parts', bg: '#FFEDD5', fg: '#C2410C' },
  { key: 'repair_labour', label: 'Repair Labour', bg: '#D1FAE5', fg: '#047857' },
  { key: 'utility_bill', label: 'Utility / EB', bg: '#CFFAFE', fg: '#0E7490' },
  { key: 'rent', label: 'Shop Rent', bg: '#F3E8FF', fg: '#7E22CE' },
  { key: 'cleaning_maintenance', label: 'Cleaning', bg: '#ECFDF5', fg: '#059669' },
  { key: 'employee_salary', label: 'Staff Salary', bg: '#EEF2FF', fg: '#4F46E5' },
  { key: 'other', label: 'Other', bg: '#F1F5F9', fg: '#334155' },
];

const CATEGORY_CONFIG = {
  tea_snacks: {
    presets: ['Tea / Coffee', 'Snacks / Biscuits', 'Water Bottle', 'Lunch / Tiffin', 'Cool Drinks'],
    titleLabel: 'Snack / Refreshment Item',
    titlePlaceholder: 'e.g. Evening Tea & Samosa, Water Bottle',
    qtyLabel: 'Quantity / Cups / Packs',
    qtyPlaceholder: 'e.g. 5 cups, 2 packs',
    paidToLabel: 'Tea Stall / Bakery (Optional)',
    paidToPlaceholder: 'e.g. Balaji Tea Stall',
    notesPlaceholder: 'e.g. Refreshments for shop staff & customer...',
  },
  shop_operating: {
    presets: ['Shop Maintenance', 'Display Stand', 'LED Light / Bulb', 'Tool Kit'],
    titleLabel: 'Operating Expense Title',
    titlePlaceholder: 'e.g. Shop Display Light, Tool Purchase',
    qtyLabel: 'Quantity / Units',
    qtyPlaceholder: 'e.g. 2 pcs, 1 set',
    paidToLabel: 'Vendor / Store (Optional)',
    paidToPlaceholder: 'e.g. Sri Hardware Store',
    notesPlaceholder: 'e.g. Purpose or receipt reference...',
  },
  courier_transport: {
    presets: ['DTDC Courier', 'India Post', 'Local Auto / Delivery', 'Petrol / Fuel'],
    titleLabel: 'Courier / Travel Expense',
    titlePlaceholder: 'e.g. Spare Parts Courier, Local Delivery',
    qtyLabel: 'Parcels / Distance',
    qtyPlaceholder: 'e.g. 1 parcel, 15 km',
    paidToLabel: 'Courier / Driver (Optional)',
    paidToPlaceholder: 'e.g. DTDC Express, Auto Driver',
    notesPlaceholder: 'e.g. Tracking number or delivery details...',
  },
  stationery_packing: {
    presets: ['Carry Bags', 'Thermal Paper Roll', 'Bubble Wrap', 'Packing Tape', 'Pens & Register'],
    titleLabel: 'Packing / Supply Item',
    titlePlaceholder: 'e.g. Carry Bags, Thermal Billing Roll',
    qtyLabel: 'Packs / Rolls / Boxes',
    qtyPlaceholder: 'e.g. 10 rolls, 2 bundles',
    paidToLabel: 'Stationery / Supplier (Optional)',
    paidToPlaceholder: 'e.g. Sri Murugan Stationery',
    notesPlaceholder: 'e.g. Billing rolls & packing supplies for counter...',
  },
  spare_parts: {
    presets: ['Display / Touch', 'Battery', 'Charging Strip', 'Back Panel', 'OCA / Glue'],
    titleLabel: 'Spare Part Name',
    titlePlaceholder: 'e.g. iPhone 15 Display, Type-C Charging Port',
    qtyLabel: 'Quantity (Pcs)',
    qtyPlaceholder: 'e.g. 2 pcs',
    paidToLabel: 'Parts Supplier (Optional)',
    paidToPlaceholder: 'e.g. Chennai Mobile Spares',
    notesPlaceholder: 'e.g. Model & part warranty details...',
  },
  repair_labour: {
    presets: ['Board / IC Work', 'Glass Replacement', 'Software / Flashing', 'External Technician'],
    titleLabel: 'Repair / Labour Work',
    titlePlaceholder: 'e.g. Motherboard IC Reballing, Glass Change',
    qtyLabel: 'Devices / Jobs',
    qtyPlaceholder: 'e.g. 1 mobile',
    paidToLabel: 'Technician / Lab (Optional)',
    paidToPlaceholder: 'e.g. Kumar Chip-Level Lab',
    notesPlaceholder: 'e.g. Repair job reference or IMEI...',
  },
  utility_bill: {
    presets: ['Electricity (EB) Bill', 'WiFi / Broadband', 'Mobile Recharge', 'Water Can'],
    titleLabel: 'Utility / Bill Name',
    titlePlaceholder: 'e.g. December EB Bill, Airtel Fiber',
    qtyLabel: 'Billing Month / Units',
    qtyPlaceholder: 'e.g. Dec 2026, 200 units',
    paidToLabel: 'Provider / Board (Optional)',
    paidToPlaceholder: 'e.g. TNEB / PED, Airtel',
    notesPlaceholder: 'e.g. Consumer number or transaction ref...',
  },
  rent: {
    presets: ['Monthly Shop Rent', 'Maintenance Charge', 'Advance / Deposit'],
    titleLabel: 'Rent / Property Payment',
    titlePlaceholder: 'e.g. December Shop Rent',
    qtyLabel: 'Period / Month',
    qtyPlaceholder: 'e.g. Dec 2026',
    paidToLabel: 'Landlord / Owner (Optional)',
    paidToPlaceholder: 'e.g. Building Owner Name',
    notesPlaceholder: 'e.g. Shop No 165 monthly rent...',
  },
  cleaning_maintenance: {
    presets: ['Floor Cleaner', 'IPA / Screen Cleaner', 'Microfiber Cloth', 'Dusting / Sweeping'],
    titleLabel: 'Cleaning / Maintenance Item',
    titlePlaceholder: 'e.g. IPA Cleaner, Glass Spray, Sweeping',
    qtyLabel: 'Bottles / Packs',
    qtyPlaceholder: 'e.g. 2 bottles',
    paidToLabel: 'Store / Helper (Optional)',
    paidToPlaceholder: 'e.g. Supermarket / Helper',
    notesPlaceholder: 'e.g. Shop & counter cleaning supplies...',
  },
  employee_salary: {
    presets: ['Monthly Salary', 'Weekly Advance', 'Bonus / Incentive', 'Overtime Pay'],
    titleLabel: 'Salary / Advance Description',
    titlePlaceholder: 'e.g. December Staff Salary, Advance',
    qtyLabel: 'Days / Month',
    qtyPlaceholder: 'e.g. Dec 2026, 15 days',
    paidToLabel: 'Staff Name (Optional)',
    paidToPlaceholder: 'e.g. Staff Member Name',
    notesPlaceholder: 'e.g. Salary period or advance deduction note...',
  },
  other: {
    presets: ['Misc Expense', 'Customer Hospitality', 'Emergency Purchase'],
    titleLabel: 'Expense Title',
    titlePlaceholder: 'e.g. Miscellaneous Shop Expense',
    qtyLabel: 'Quantity / Unit',
    qtyPlaceholder: 'e.g. 1 unit',
    paidToLabel: 'Paid To (Optional)',
    paidToPlaceholder: 'e.g. Shop / Person name',
    notesPlaceholder: 'e.g. Purpose & details of this expense...',
  },
};
const PAYMENT_METHODS = ['Cash', 'UPI', 'Card', 'Bank Transfer', 'Other'];

export default function ExpensesScreen() {
  const { isAdmin } = useAuth();
  const { showToast } = useToast();
  const [expenses, setExpenses] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    category: 'tea_snacks',
    title: '',
    quantityOrUnit: '',
    paidTo: '',
    amount: '',
    paymentMethod: 'Cash',
    description: '',
  });

  const loadExpenses = async () => {
    try {
      const res = await apiClient.get('/expenses', { params: { search, limit: 100 } });
      setExpenses(res.data.data || []);
    } catch (err) {
      Alert.alert('Error', extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadExpenses();
    }, [search])
  );

  const handleAddExpense = async () => {
    if (!form.title.trim() || !form.amount || Number(form.amount) <= 0) {
      Alert.alert('Validation', 'Please enter expense item/title and a valid amount.');
      return;
    }
    setSaving(true);
    try {
      await apiClient.post('/expenses', {
        category: form.category,
        title: form.title.trim(),
        quantityOrUnit: form.quantityOrUnit.trim(),
        paidTo: form.paidTo.trim(),
        amount: Number(form.amount),
        paymentMethod: form.paymentMethod,
        description: form.description.trim(),
      });
      setModalVisible(false);
      setForm({
        category: 'tea_snacks',
        title: '',
        quantityOrUnit: '',
        paidTo: '',
        amount: '',
        paymentMethod: 'Cash',
        description: '',
      });
      loadExpenses();
      showToast('Expense recorded successfully.', 'success', 'Expense Saved');
    } catch (err) {
      Alert.alert('Error', extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (exp) => {
    Alert.alert('Delete Expense', `Remove "${exp.title}" (₹${exp.amount})?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await apiClient.delete(`/expenses/${exp._id}`);
            loadExpenses();
            showToast('Expense deleted.', 'info', 'Deleted');
          } catch (err) {
            Alert.alert('Error', extractErrorMessage(err));
          }
        },
      },
    ]);
  };

  const activeCatCfg = CATEGORY_CONFIG[form.category] || CATEGORY_CONFIG.other;
  const totalAmount = expenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
  const todayStr = new Date().toDateString();
  const todayAmount = expenses
    .filter((e) => new Date(e.expenseDate || e.createdAt).toDateString() === todayStr)
    .reduce((sum, e) => sum + (Number(e.amount) || 0), 0);

  return (
    <ScreenWrapper>
      <View style={{ paddingHorizontal: 14, paddingTop: 10, flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
          {Platform.OS === 'web' ? (
            <Text style={{ fontSize: 17, fontWeight: '800', color: '#0F172A', flex: 1 }}>
              Shop Expenses
            </Text>
          ) : (
            <Text style={{ fontSize: 12, fontWeight: '600', color: '#64748B', flex: 1 }}>
              Detailed Expense Log
            </Text>
          )}
          <TouchableOpacity
            onPress={() => setModalVisible(true)}
            style={{
              backgroundColor: '#E11D48',
              paddingHorizontal: 12,
              paddingVertical: 7,
              borderRadius: 9,
              flexDirection: 'row',
              alignItems: 'center',
            }}
          >
            <Ionicons name="add" size={16} color="#FFF" />
            <Text style={{ color: '#FFF', fontWeight: '600', fontSize: 12, marginLeft: 4 }}>
              Add Expense
            </Text>
          </TouchableOpacity>
        </View>

        {/* Summary Strip */}
        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 10 }}>
          <View style={{ flex: 1, backgroundColor: '#FFFFFF', borderRadius: 12, padding: 10, borderWidth: 1, borderColor: '#DCE4F2', borderTopWidth: 3, borderTopColor: '#E11D48' }}>
            <Text style={{ fontSize: 10, color: '#64748B' }}>Total Recorded</Text>
            <Text style={{ fontSize: 14, fontWeight: '700', color: '#E11D48', marginTop: 2 }}>
              ₹{totalAmount.toLocaleString('en-IN')}
            </Text>
          </View>
          <View style={{ flex: 1, backgroundColor: '#FFFFFF', borderRadius: 12, padding: 10, borderWidth: 1, borderColor: '#DCE4F2', borderTopWidth: 3, borderTopColor: '#F59E0B' }}>
            <Text style={{ fontSize: 10, color: '#64748B' }}>Today's Spend</Text>
            <Text style={{ fontSize: 14, fontWeight: '700', color: '#0F172A', marginTop: 2 }}>
              ₹{todayAmount.toLocaleString('en-IN')}
            </Text>
          </View>
          <View style={{ flex: 0.75, backgroundColor: '#FFFFFF', borderRadius: 12, padding: 10, borderWidth: 1, borderColor: '#DCE4F2', borderTopWidth: 3, borderTopColor: '#4F46E5' }}>
            <Text style={{ fontSize: 10, color: '#64748B' }}>Entries</Text>
            <Text style={{ fontSize: 14, fontWeight: '700', color: '#4F46E5', marginTop: 2 }}>
              {expenses.length}
            </Text>
          </View>
        </View>

        <SearchBar value={search} onChangeText={setSearch} placeholder="Search item, shop/paid to, or notes..." />

        {loading ? (
          <LoadingView />
        ) : (
          <FlatList
            data={expenses}
            keyExtractor={(item) => item._id}
            ListEmptyComponent={
              <EmptyState title="No expenses recorded" subtitle="Tap + Add Expense to log snacks, tea, courier, or shop bills." />
            }
            renderItem={({ item }) => {
              const catObj = EXPENSE_CATEGORIES.find((c) => c.key === item.category) || {
                label: item.category,
                bg: '#F1F5F9',
                fg: '#334155',
              };
              return (
                <Card>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <View style={{ flex: 1, marginRight: 8 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6, marginBottom: 4 }}>
                        <View style={{ backgroundColor: catObj.bg, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 }}>
                          <Text style={{ fontSize: 10, fontWeight: '700', color: catObj.fg }}>{catObj.label}</Text>
                        </View>
                        {item.expenseId ? (
                          <Text style={{ fontSize: 10, color: '#94A3B8' }}>{item.expenseId}</Text>
                        ) : null}
                      </View>
                      <Text style={{ fontSize: 13.5, fontWeight: '700', color: '#0F172A' }}>{item.title}</Text>
                      {item.quantityOrUnit || item.paidTo ? (
                        <Text style={{ fontSize: 11, color: '#334155', marginTop: 2 }}>
                          {item.quantityOrUnit ? `Qty/Unit: ${item.quantityOrUnit}` : ''}
                          {item.quantityOrUnit && item.paidTo ? ' • ' : ''}
                          {item.paidTo ? `Paid to: ${item.paidTo}` : ''}
                        </Text>
                      ) : null}
                      <Text style={{ fontSize: 10.5, color: '#64748B', marginTop: 2 }}>
                        {item.paymentMethod || 'Cash'} • {new Date(item.expenseDate || item.createdAt).toLocaleString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </Text>
                      {item.description ? (
                        <Text style={{ fontSize: 11, color: '#475569', marginTop: 4, backgroundColor: '#F8FAFC', padding: 6, borderRadius: 6 }}>
                          {item.description}
                        </Text>
                      ) : null}
                    </View>
                    <View style={{ alignItems: 'flex-end', gap: 6 }}>
                      <Text style={{ fontSize: 14.5, fontWeight: '800', color: '#E11D48' }}>
                        ₹{Number(item.amount || 0).toLocaleString('en-IN')}
                      </Text>
                      {isAdmin ? (
                        <TouchableOpacity onPress={() => handleDelete(item)} style={{ padding: 4 }}>
                          <Ionicons name="trash-outline" size={16} color="#94A3B8" />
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
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        title="Record Detailed Expense"
        icon="receipt-outline"
      >
        <Text style={{ fontSize: 12, fontWeight: '600', color: '#334155', marginBottom: 6 }}>
          Category
        </Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
          {EXPENSE_CATEGORIES.map((c) => (
            <TouchableOpacity
              key={c.key}
              onPress={() => {
                const prevPresets = CATEGORY_CONFIG[form.category]?.presets || [];
                const shouldClearTitle = prevPresets.includes(form.title);
                setForm({
                  ...form,
                  category: c.key,
                  title: shouldClearTitle ? '' : form.title,
                });
              }}
              style={{
                paddingHorizontal: 10,
                paddingVertical: 6,
                borderRadius: 8,
                borderWidth: 1,
                backgroundColor: form.category === c.key ? '#0F172A' : '#FFFFFF',
                borderColor: form.category === c.key ? '#0F172A' : '#CBD5E1',
              }}
            >
              <Text style={{ fontSize: 11, fontWeight: '600', color: form.category === c.key ? '#FFFFFF' : '#475569' }}>
                {c.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {activeCatCfg.presets?.length > 0 ? (
          <View style={{ marginBottom: 10 }}>
            <Text style={{ fontSize: 11, color: '#64748B', marginBottom: 5 }}>Quick Select:</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {activeCatCfg.presets.map((preset) => (
                <TouchableOpacity
                  key={preset}
                  onPress={() => setForm({ ...form, title: preset })}
                  style={{
                    paddingHorizontal: 9,
                    paddingVertical: 4,
                    borderRadius: 999,
                    backgroundColor: form.title === preset ? '#EEF2FF' : '#F8FAFC',
                    borderWidth: 1,
                    borderColor: form.title === preset ? '#4F46E5' : '#E2E8F0',
                  }}
                >
                  <Text style={{ fontSize: 10.5, fontWeight: '600', color: form.title === preset ? '#4338CA' : '#475569' }}>
                    {preset}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ) : null}

        <InputField
          label={activeCatCfg.titleLabel}
          value={form.title}
          onChangeText={(v) => setForm({ ...form, title: v })}
          placeholder={activeCatCfg.titlePlaceholder}
          required
        />

        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}>
            <InputField
              label={activeCatCfg.qtyLabel}
              value={form.quantityOrUnit}
              onChangeText={(v) => setForm({ ...form, quantityOrUnit: v })}
              placeholder={activeCatCfg.qtyPlaceholder}
            />
          </View>
          <View style={{ flex: 1 }}>
            <InputField
              label="Amount (₹)"
              value={form.amount}
              onChangeText={(v) => setForm({ ...form, amount: v })}
              placeholder="e.g. 120"
              keyboardType="numeric"
              required
            />
          </View>
        </View>

        <InputField
          label={activeCatCfg.paidToLabel}
          value={form.paidTo}
          onChangeText={(v) => setForm({ ...form, paidTo: v })}
          placeholder={activeCatCfg.paidToPlaceholder}
        />

        <Text style={{ fontSize: 12, fontWeight: '600', color: '#334155', marginBottom: 6 }}>
          Payment Method
        </Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
          {PAYMENT_METHODS.map((pm) => (
            <TouchableOpacity
              key={pm}
              onPress={() => setForm({ ...form, paymentMethod: pm })}
              style={{
                paddingHorizontal: 10,
                paddingVertical: 5,
                borderRadius: 7,
                borderWidth: 1,
                backgroundColor: form.paymentMethod === pm ? '#4F46E5' : '#FFFFFF',
                borderColor: form.paymentMethod === pm ? '#4F46E5' : '#CBD5E1',
              }}
            >
              <Text style={{ fontSize: 11, fontWeight: '500', color: form.paymentMethod === pm ? '#FFFFFF' : '#334155' }}>
                {pm}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <InputField
          label="Detailed Notes / Purpose"
          value={form.description}
          onChangeText={(v) => setForm({ ...form, description: v })}
          placeholder={activeCatCfg.notesPlaceholder}
          multiline
        />

        <PrimaryButton title="Save Expense" onPress={handleAddExpense} loading={saving} />
      </AppModal>
    </ScreenWrapper>
  );
}
