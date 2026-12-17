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

const SNACK_PRESETS = ['Tea / Coffee', 'Snacks / Biscuits', 'Water Bottle', 'Lunch / Tiffin', 'Cool Drinks'];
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
              onPress={() => setForm({ ...form, category: c.key })}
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

        {form.category === 'tea_snacks' ? (
          <View style={{ marginBottom: 10 }}>
            <Text style={{ fontSize: 11, color: '#64748B', marginBottom: 5 }}>Quick Select:</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {SNACK_PRESETS.map((preset) => (
                <TouchableOpacity
                  key={preset}
                  onPress={() => setForm({ ...form, title: preset })}
                  style={{
                    paddingHorizontal: 9,
                    paddingVertical: 4,
                    borderRadius: 999,
                    backgroundColor: form.title === preset ? '#FEF3C7' : '#F8FAFC',
                    borderWidth: 1,
                    borderColor: form.title === preset ? '#F59E0B' : '#E2E8F0',
                  }}
                >
                  <Text style={{ fontSize: 10.5, fontWeight: '600', color: form.title === preset ? '#B45309' : '#475569' }}>
                    {preset}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ) : null}

        <InputField
          label="Item / Expense Title"
          value={form.title}
          onChangeText={(v) => setForm({ ...form, title: v })}
          placeholder="e.g. Evening Tea & Samosa, Courier Charge"
          required
        />

        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}>
            <InputField
              label="Quantity / Unit"
              value={form.quantityOrUnit}
              onChangeText={(v) => setForm({ ...form, quantityOrUnit: v })}
              placeholder="e.g. 5 cups, 2 packs"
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
          label="Paid To / Shop / Person (Optional)"
          value={form.paidTo}
          onChangeText={(v) => setForm({ ...form, paidTo: v })}
          placeholder="e.g. Balaji Tea Stall, DTDC Courier"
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
          placeholder="e.g. Bought snacks for shop staff & customer..."
          multiline
        />

        <PrimaryButton title="Save Expense" onPress={handleAddExpense} loading={saving} />
      </AppModal>
    </ScreenWrapper>
  );
}
