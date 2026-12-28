import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  ScrollView,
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
  EXPENSE_CATEGORIES,
  CATEGORY_CONFIG,
  EXPENSE_PAYMENT_METHODS,
} from '../constants/expenseCatalog';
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

export default function ExpensesScreen() {
  const { isAdmin } = useAuth();
  const { showToast } = useToast();
  const [expenses, setExpenses] = useState([]);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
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
      const res = await apiClient.get('/expenses', {
        params: {
          search,
          limit: 100,
          includeMobileAdmin: Platform.OS !== 'web' && isAdmin ? 'true' : 'false',
        },
      });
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
        isMobileAdminPrivate:
          Platform.OS !== 'web' && isAdmin && (form.category === 'personal' || form.category === 'other'),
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
  const filteredExpenses =
    categoryFilter === 'all'
      ? expenses
      : expenses.filter((e) => (e.category || 'other') === categoryFilter);
  const totalAmount = filteredExpenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
  const todayStr = new Date().toDateString();
  const todayAmount = filteredExpenses
    .filter((e) => new Date(e.expenseDate || e.createdAt).toDateString() === todayStr)
    .reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
  const isWeb = Platform.OS === 'web';

  return (
    <ScreenWrapper>
      <View style={{ paddingHorizontal: isWeb ? 24 : 14, paddingTop: isWeb ? 16 : 10, flex: 1 }}>
        {/* Header */}
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <View style={{ flex: 1, marginRight: 10 }}>
            {isWeb ? (
              <Text style={{ fontSize: 20, fontWeight: '800', color: '#0A192F' }}>
                Shop Expenses
              </Text>
            ) : null}
            <Text style={{ fontSize: 11.5, color: '#475569', marginTop: isWeb ? 2 : 0 }}>
              Tea, snacks, courier, spare parts & daily bills
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => setModalVisible(true)}
            style={{
              backgroundColor: '#0A192F',
              paddingHorizontal: 14,
              paddingVertical: 9,
              borderRadius: 10,
              flexDirection: 'row',
              alignItems: 'center',
              borderWidth: 1,
              borderColor: 'rgba(198, 169, 107, 0.45)',
            }}
          >
            <Ionicons name="add-circle-outline" size={16} color="#C6A96B" />
            <Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 12, marginLeft: 5 }}>
              Add Expense
            </Text>
          </TouchableOpacity>
        </View>

        {/* KPI Cards */}
        <View style={{ flexDirection: 'row', gap: isWeb ? 10 : 8, marginBottom: 10 }}>
          <View
            style={{
              flex: 1,
              backgroundColor: '#0A192F',
              borderRadius: 12,
              padding: isWeb ? 14 : 10,
              borderWidth: 1,
              borderColor: '#172C48',
              flexDirection: isWeb ? 'row' : 'column',
              alignItems: isWeb ? 'center' : 'flex-start',
              justifyContent: 'space-between',
            }}
          >
            <View style={{ flex: isWeb ? 1 : undefined }}>
              <Text style={{ fontSize: 10, fontWeight: '600', color: '#EAE7DF', opacity: 0.85 }} numberOfLines={1}>
                {isWeb ? 'Total Recorded' : 'Total'}
              </Text>
              <Text style={{ fontSize: isWeb ? 18 : 14, fontWeight: '800', color: '#C6A96B', marginTop: 3 }} numberOfLines={1}>
                ₹{totalAmount.toLocaleString('en-IN')}
              </Text>
            </View>
            {isWeb ? (
              <View
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 10,
                  backgroundColor: '#172C48',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Ionicons name="wallet-outline" size={17} color="#C6A96B" />
              </View>
            ) : null}
          </View>

          <View
            style={{
              flex: 1,
              backgroundColor: '#FFFFFF',
              borderRadius: 12,
              padding: isWeb ? 14 : 10,
              borderWidth: 1,
              borderColor: '#DCD7CD',
              flexDirection: isWeb ? 'row' : 'column',
              alignItems: isWeb ? 'center' : 'flex-start',
              justifyContent: 'space-between',
            }}
          >
            <View style={{ flex: isWeb ? 1 : undefined }}>
              <Text style={{ fontSize: 10, fontWeight: '600', color: '#64748B' }} numberOfLines={1}>
                {isWeb ? "Today's Spend" : 'Today'}
              </Text>
              <Text style={{ fontSize: isWeb ? 18 : 14, fontWeight: '800', color: '#0A192F', marginTop: 3 }} numberOfLines={1}>
                ₹{todayAmount.toLocaleString('en-IN')}
              </Text>
            </View>
            {isWeb ? (
              <View
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 10,
                  backgroundColor: '#F7F1E3',
                  borderWidth: 1,
                  borderColor: '#E5D5B0',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Ionicons name="today-outline" size={17} color="#9A7B3E" />
              </View>
            ) : null}
          </View>

          <View
            style={{
              flex: 0.75,
              backgroundColor: '#FFFFFF',
              borderRadius: 12,
              padding: isWeb ? 14 : 10,
              borderWidth: 1,
              borderColor: '#DCD7CD',
              flexDirection: isWeb ? 'row' : 'column',
              alignItems: isWeb ? 'center' : 'flex-start',
              justifyContent: 'space-between',
            }}
          >
            <View style={{ flex: isWeb ? 1 : undefined }}>
              <Text style={{ fontSize: 10, fontWeight: '600', color: '#64748B' }} numberOfLines={1}>
                Entries
              </Text>
              <Text style={{ fontSize: isWeb ? 18 : 14, fontWeight: '800', color: '#0A192F', marginTop: 3 }} numberOfLines={1}>
                {filteredExpenses.length}
              </Text>
            </View>
            {isWeb ? (
              <View
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 10,
                  backgroundColor: '#E6ECF5',
                  borderWidth: 1,
                  borderColor: '#C7D3E3',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Ionicons name="receipt-outline" size={17} color="#0A192F" />
              </View>
            ) : null}
          </View>
        </View>

        <SearchBar value={search} onChangeText={setSearch} placeholder="Search item, shop/paid to, or notes..." />

        {/* Category Filter Chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ flexGrow: 0, minHeight: 44, maxHeight: 46, marginBottom: 8 }}
          contentContainerStyle={{ gap: 6, alignItems: 'center', paddingVertical: 4 }}
        >
          {[{ key: 'all', label: 'All Categories' }, ...EXPENSE_CATEGORIES].map((c) => {
            const active = categoryFilter === c.key;
            return (
              <TouchableOpacity
                key={c.key}
                onPress={() => setCategoryFilter(c.key)}
                style={{
                  paddingHorizontal: 12,
                  paddingVertical: 6,
                  borderRadius: 999,
                  backgroundColor: active ? '#0A192F' : '#FFFFFF',
                  borderWidth: 1,
                  borderColor: active ? '#0A192F' : '#DCD7CD',
                }}
              >
                <Text style={{ fontSize: 11, fontWeight: active ? '700' : '600', color: active ? '#C6A96B' : '#172C48' }}>
                  {c.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {loading ? (
          <LoadingView />
        ) : (
          <FlatList
            data={filteredExpenses}
            keyExtractor={(item) => item._id}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 24 }}
            ListEmptyComponent={
              <View
                style={{
                  backgroundColor: '#FFFFFF',
                  borderRadius: 16,
                  borderWidth: 1,
                  borderColor: '#DCD7CD',
                  paddingVertical: 36,
                  paddingHorizontal: 20,
                  alignItems: 'center',
                  marginTop: 6,
                }}
              >
                <View
                  style={{
                    width: 52,
                    height: 52,
                    borderRadius: 16,
                    backgroundColor: '#F7F1E3',
                    borderWidth: 1,
                    borderColor: '#E5D5B0',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: 12,
                  }}
                >
                  <Ionicons name="receipt-outline" size={24} color="#9A7B3E" />
                </View>
                <Text style={{ fontSize: 15, fontWeight: '700', color: '#0A192F' }}>
                  No expenses recorded
                </Text>
                <Text style={{ fontSize: 12, color: '#64748B', textAlign: 'center', marginTop: 4, marginBottom: 14 }}>
                  Log tea, snacks, courier charges, spare parts, or daily shop bills.
                </Text>
                <TouchableOpacity
                  onPress={() => setModalVisible(true)}
                  style={{
                    backgroundColor: '#0A192F',
                    paddingHorizontal: 16,
                    paddingVertical: 9,
                    borderRadius: 10,
                    flexDirection: 'row',
                    alignItems: 'center',
                  }}
                >
                  <Ionicons name="add" size={16} color="#C6A96B" />
                  <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '700', marginLeft: 5 }}>
                    Record First Expense
                  </Text>
                </TouchableOpacity>
              </View>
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
          {EXPENSE_CATEGORIES.filter((c) => c.key !== 'personal' || (Platform.OS !== 'web' && isAdmin)).map((c) => (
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
          {EXPENSE_PAYMENT_METHODS.map((pm) => (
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
