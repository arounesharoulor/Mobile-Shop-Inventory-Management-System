import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Modal,
  Alert,
  Platform,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import apiClient, { API_BASE_URL, extractErrorMessage } from '../api/client';
import {
  EXPENSE_CATEGORIES,
  CATEGORY_CONFIG,
  EXPENSE_PAYMENT_METHODS,
  getExpenseMeta,
} from '../constants/expenseCatalog';
import {
  ScreenWrapper,
  Card,
  StatusBadge,
  PrimaryButton,
  InputField,
  LoadingView,
  AppModal,
} from '../components/UI';

const REPORT_TYPES = [
  { key: 'profit-loss', label: 'Profit & Loss' },
  { key: 'revenue', label: 'Revenue' },
  { key: 'sales', label: 'Sales' },
  { key: 'purchases', label: 'Purchases' },
  { key: 'accessories-stock', label: 'Acc. Stock' },
  { key: 'used-mobile-stock', label: 'Mobile Stock' },
  { key: 'repairs', label: 'Repairs' },
  { key: 'expenses', label: 'Expenses' },
  { key: 'pending-payments', label: 'Pending Dues' },
];

export default function FinanceReportsScreen() {
  const [tab, setTab] = useState('reports'); // 'reports' | 'expenses'
  const [selectedReport, setSelectedReport] = useState('profit-loss');
  const [range, setRange] = useState('this_month');
  const [reportData, setReportData] = useState(null);
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expModal, setExpModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [excelModalVisible, setExcelModalVisible] = useState(false);
  const [expForm, setExpForm] = useState({
    category: 'tea_snacks',
    title: '',
    quantityOrUnit: '',
    paidTo: '',
    amount: '',
    description: '',
    paymentMethod: 'Cash',
  });

  const loadData = async () => {
    setLoading(true);
    try {
      if (tab === 'reports') {
        const res = await apiClient.get(`/reports/${selectedReport}`, { params: { range } });
        setReportData(res.data.data);
      } else {
        const res = await apiClient.get('/expenses', { params: { limit: 50 } });
        setExpenses(res.data.data || []);
      }
    } catch (err) {
      Alert.alert('Error', extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [tab, selectedReport, range])
  );

  const handleCreateExpense = async () => {
    if (!expForm.title || !expForm.amount) {
      Alert.alert('Validation', 'Title and amount are required.');
      return;
    }
    setSaving(true);
    try {
      await apiClient.post('/expenses', {
        ...expForm,
        amount: Number(expForm.amount),
      });
      setExpModal(false);
      setExpForm({
        category: 'tea_snacks',
        title: '',
        quantityOrUnit: '',
        paidTo: '',
        amount: '',
        description: '',
        paymentMethod: 'Cash',
      });
      loadData();
    } catch (err) {
      Alert.alert('Error', extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleExportExcel = async () => {
    if (Platform.OS !== 'web') return;
    setExporting(true);
    try {
      const token = await AsyncStorage.getItem('erp_token');
      const qs = range ? `&range=${encodeURIComponent(range)}` : '';
      const resp = await fetch(
        `${API_BASE_URL}/reports/${selectedReport}/export?format=excel${qs}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      if (!resp.ok) throw new Error('Export failed');
      const blob = await resp.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${selectedReport}-report.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      Alert.alert('Export Error', err.message || 'Could not export report.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <ScreenWrapper>
      <View style={{ paddingHorizontal: 14, paddingTop: 10, flex: 1 }}>
        {(Platform.OS === 'web' || tab === 'expenses') ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
            {Platform.OS === 'web' ? (
              <Text style={{ fontSize: 17, fontWeight: '800', color: '#0F172A', flex: 1, marginRight: 8 }} numberOfLines={1}>
                Finance & Reports
              </Text>
            ) : (
              <Text style={{ fontSize: 12, fontWeight: '500', color: '#64748B', flex: 1 }}>
                Manage shop expenses
              </Text>
            )}
            {tab === 'expenses' ? (
              <TouchableOpacity
                onPress={() => setExpModal(true)}
                style={{
                  backgroundColor: '#2563EB',
                  paddingHorizontal: 12,
                  paddingVertical: 7,
                  borderRadius: 9,
                  flexDirection: 'row',
                  alignItems: 'center',
                }}
              >
                <Ionicons name="add" size={15} color="#FFF" />
                <Text style={{ color: '#FFF', fontWeight: '600', fontSize: 12, marginLeft: 4 }}>
                  Add Expense
                </Text>
              </TouchableOpacity>
            ) : null}
          </View>
        ) : null}

        <View className="flex-row bg-slate-200 p-1 rounded-xl mb-3">
          <TouchableOpacity
            onPress={() => setTab('reports')}
            className={`flex-1 py-2 rounded-lg items-center ${tab === 'reports' ? 'bg-white' : ''}`}
          >
            <Text className="text-xs font-bold text-slate-900">Reports & P&L</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setTab('expenses')}
            className={`flex-1 py-2 rounded-lg items-center ${tab === 'expenses' ? 'bg-white' : ''}`}
          >
            <Text className="text-xs font-bold text-slate-900">Expenses</Text>
          </TouchableOpacity>
        </View>

        {tab === 'reports' ? (
          <ScrollView showsVerticalScrollIndicator={false}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-2">
              {REPORT_TYPES.map((rt) => (
                <TouchableOpacity
                  key={rt.key}
                  onPress={() => setSelectedReport(rt.key)}
                  className={`mr-2 px-3 py-1.5 rounded-full border ${
                    selectedReport === rt.key
                      ? 'bg-slate-900 border-slate-900'
                      : 'bg-white border-slate-200'
                  }`}
                >
                  <Text
                    className={`text-xs font-semibold ${
                      selectedReport === rt.key ? 'text-white' : 'text-slate-700'
                    }`}
                  >
                    {rt.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10, flexGrow: 0 }}>
              {[
                ['today', 'Today'],
                ['this_week', 'This Week'],
                ['this_month', 'This Month'],
                ['', 'All Time'],
              ].map(([val, lbl]) => (
                <TouchableOpacity
                  key={lbl}
                  onPress={() => setRange(val)}
                  style={{
                    marginRight: 8,
                    paddingHorizontal: 12,
                    paddingVertical: 6,
                    borderRadius: 8,
                    borderWidth: 1,
                    backgroundColor: range === val ? '#2563EB' : '#FFFFFF',
                    borderColor: range === val ? '#2563EB' : '#E2E8F0',
                  }}
                >
                  <Text style={{ fontSize: 11.5, fontWeight: '600', color: range === val ? '#FFFFFF' : '#475569' }}>
                    {lbl}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            {loading ? (
              <LoadingView />
            ) : (
              <>
                {(selectedReport === 'profit-loss' || selectedReport === 'revenue') && reportData?.rows ? (
                  <View
                    style={{
                      backgroundColor: '#0F172A',
                      borderRadius: 14,
                      padding: 14,
                      marginBottom: 10,
                    }}
                  >
                    <Text style={{ fontSize: 10.5, fontWeight: '600', color: '#94A3B8', textTransform: 'uppercase' }}>
                      {selectedReport === 'revenue' ? 'Total Revenue' : 'Net Profit'} ({range ? range.replace('_', ' ') : 'All Time'})
                    </Text>
                    <Text
                      style={{
                        fontSize: 22,
                        fontWeight: '800',
                        color:
                          selectedReport === 'revenue'
                            ? '#60A5FA'
                            : Number(reportData.rows.find((r) => r.metric === 'Net Profit')?.amount || 0) >= 0
                            ? '#34D399'
                            : '#FB7185',
                        marginTop: 2,
                      }}
                    >
                      ₹
                      {Number(
                        reportData.rows.find(
                          (r) => r.metric === (selectedReport === 'revenue' ? 'Total Revenue' : 'Net Profit')
                        )?.amount || 0
                      ).toLocaleString('en-IN')}
                    </Text>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#1E293B' }}>
                      <View>
                        <Text style={{ fontSize: 10, color: '#94A3B8' }}>Total Revenue</Text>
                        <Text style={{ fontSize: 13, fontWeight: '700', color: '#FFFFFF' }}>
                          ₹{Number(reportData.rows.find((r) => r.metric === 'Total Revenue')?.amount || 0).toLocaleString('en-IN')}
                        </Text>
                      </View>
                      <View>
                        <Text style={{ fontSize: 10, color: '#94A3B8' }}>Gross Profit</Text>
                        <Text style={{ fontSize: 13, fontWeight: '700', color: '#60A5FA' }}>
                          ₹{Number(reportData.rows.find((r) => r.metric === 'Gross Profit')?.amount || 0).toLocaleString('en-IN')}
                        </Text>
                      </View>
                      <View>
                        <Text style={{ fontSize: 10, color: '#94A3B8' }}>Expenses</Text>
                        <Text style={{ fontSize: 13, fontWeight: '700', color: '#FBBF24' }}>
                          ₹{Number(reportData.rows.find((r) => r.metric === 'Operating & Salary Expenses')?.amount || 0).toLocaleString('en-IN')}
                        </Text>
                      </View>
                    </View>
                  </View>
                ) : null}

                <Card>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                    <View>
                      <Text style={{ fontSize: 14, fontWeight: '700', color: '#0F172A' }}>
                        {reportData?.title}
                      </Text>
                      <Text style={{ fontSize: 11, color: '#64748B', marginTop: 1 }}>
                        {(reportData?.rows || []).length} record(s)
                      </Text>
                    </View>
                    {Platform.OS === 'web' ? (
                      <View style={{ flexDirection: 'row', gap: 6 }}>
                        <TouchableOpacity
                          onPress={() => setExcelModalVisible(true)}
                          style={{
                            backgroundColor: '#2563EB',
                            paddingHorizontal: 10,
                            paddingVertical: 6,
                            borderRadius: 8,
                            flexDirection: 'row',
                            alignItems: 'center',
                          }}
                        >
                          <Ionicons name="grid-outline" size={14} color="#FFF" />
                          <Text style={{ color: '#FFF', fontSize: 11, fontWeight: '600', marginLeft: 4 }}>
                            View Excel
                          </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          onPress={handleExportExcel}
                          disabled={exporting}
                          style={{
                            backgroundColor: '#059669',
                            paddingHorizontal: 10,
                            paddingVertical: 6,
                            borderRadius: 8,
                            flexDirection: 'row',
                            alignItems: 'center',
                          }}
                        >
                          <Ionicons name="download-outline" size={14} color="#FFF" />
                          <Text style={{ color: '#FFF', fontSize: 11, fontWeight: '600', marginLeft: 4 }}>
                            {exporting ? 'Exporting...' : 'Download .xlsx'}
                          </Text>
                        </TouchableOpacity>
                      </View>
                    ) : null}
                  </View>

                  {(reportData?.rows || []).length === 0 ? (
                    <Text style={{ fontSize: 12, color: '#94A3B8', paddingVertical: 12 }}>
                      No records for selected period.
                    </Text>
                  ) : reportData.rows[0]?.metric !== undefined ? (
                    reportData.rows.map((row, idx) => {
                      const val = Number(row.amount || 0);
                      const isTotal =
                        String(row.metric).toLowerCase().includes('total') ||
                        String(row.metric).toLowerCase().includes('profit');
                      return (
                        <View
                          key={idx}
                          style={{
                            flexDirection: 'row',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            paddingVertical: 8,
                            borderBottomWidth: 1,
                            borderBottomColor: '#F1F5F9',
                          }}
                        >
                          <Text
                            style={{
                              fontSize: 12,
                              fontWeight: isTotal ? '700' : '500',
                              color: isTotal ? '#0F172A' : '#475569',
                              flex: 1,
                              paddingRight: 8,
                            }}
                          >
                            {row.metric}
                          </Text>
                          <Text
                            style={{
                              fontSize: 12.5,
                              fontWeight: '700',
                              color: val < 0 ? '#E11D48' : isTotal ? '#059669' : '#0F172A',
                            }}
                          >
                            ₹{val.toLocaleString('en-IN')}
                          </Text>
                        </View>
                      );
                    })
                  ) : (
                    <ScrollView horizontal showsHorizontalScrollIndicator contentContainerStyle={{ flexGrow: 1 }}>
                      <View style={{ minWidth: '100%', borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 10, overflow: 'hidden' }}>
                        {/* Dark Table Header */}
                        <View style={{ flexDirection: 'row', backgroundColor: '#0F172A', paddingVertical: 9, paddingHorizontal: 10 }}>
                          {(reportData?.columns || Object.keys(reportData.rows[0] || {})).map((col) => (
                            <Text
                              key={col}
                              style={{
                                width: col.toLowerCase().includes('description') || col.toLowerCase().includes('name') || col.toLowerCase().includes('device') ? 175 : 108,
                                fontSize: 10.5,
                                fontWeight: '600',
                                color: '#E2E8F0',
                                paddingRight: 8,
                              }}
                              numberOfLines={1}
                            >
                              {col}
                            </Text>
                          ))}
                        </View>

                        {/* Table Rows */}
                        {reportData.rows.map((row, rIdx) => {
                          const keys = Object.keys(row);
                          const cols = reportData?.columns || keys;
                          return (
                            <View
                              key={rIdx}
                              style={{
                                flexDirection: 'row',
                                alignItems: 'center',
                                paddingVertical: 8,
                                paddingHorizontal: 10,
                                backgroundColor: rIdx % 2 === 0 ? '#FFFFFF' : '#F8FAFC',
                                borderTopWidth: 1,
                                borderTopColor: '#E2E8F0',
                              }}
                            >
                              {keys.map((k, cIdx) => {
                                const colLabel = cols[cIdx] || k;
                                const rawVal = row[k];
                                const isMoney = [
                                  'total',
                                  'paid',
                                  'pending',
                                  'amount',
                                  'cost',
                                  'sellingPrice',
                                  'stockValue',
                                  'purchaseCost',
                                  'repairExpenses',
                                  'profit',
                                  'partsCost',
                                  'labour',
                                  'totalExpense',
                                ].includes(k);
                                const isStatus = k === 'status';
                                const w =
                                  colLabel.toLowerCase().includes('description') ||
                                  colLabel.toLowerCase().includes('name') ||
                                  colLabel.toLowerCase().includes('device')
                                    ? 175
                                    : 108;

                                if (isStatus) {
                                  return (
                                    <View key={k} style={{ width: w, paddingRight: 8 }}>
                                      <StatusBadge status={String(rawVal || '-')} />
                                    </View>
                                  );
                                }

                                return (
                                  <Text
                                    key={k}
                                    style={{
                                      width: w,
                                      fontSize: 11.5,
                                      fontWeight: isMoney ? '600' : '400',
                                      color:
                                        k === 'profit' && Number(rawVal) < 0
                                          ? '#E11D48'
                                          : k === 'profit'
                                          ? '#059669'
                                          : k === 'pending' && Number(rawVal) > 0
                                          ? '#D97706'
                                          : '#0F172A',
                                      paddingRight: 8,
                                    }}
                                    numberOfLines={2}
                                  >
                                    {isMoney ? `₹${Number(rawVal || 0).toLocaleString('en-IN')}` : String(rawVal ?? '-')}
                                  </Text>
                                );
                              })}
                            </View>
                          );
                        })}
                      </View>
                    </ScrollView>
                  )}
                </Card>

                {(selectedReport === 'profit-loss' || selectedReport === 'revenue') && reportData?.breakdown ? (
                  <>
                    {[
                      ['Accessories Profit Breakdown', reportData.breakdown.accessoryProfits || [], '#2563EB'],
                      ['Used Mobile Profit Breakdown', reportData.breakdown.usedMobileProfits || [], '#7C3AED'],
                      ['Customer Repair Profit Breakdown', reportData.breakdown.repairProfits || [], '#059669'],
                    ].map(([sectionTitle, list, accent]) => (
                      <Card key={sectionTitle}>
                        <Text style={{ fontSize: 13, fontWeight: '700', color: accent, marginBottom: 8 }}>
                          {sectionTitle} ({list.length})
                        </Text>
                        {list.length === 0 ? (
                          <Text style={{ fontSize: 11.5, color: '#94A3B8' }}>No transactions in this period.</Text>
                        ) : (
                          list.map((item, idx) => (
                            <View
                              key={idx}
                              style={{
                                paddingVertical: 8,
                                borderBottomWidth: idx < list.length - 1 ? 1 : 0,
                                borderBottomColor: '#F1F5F9',
                              }}
                            >
                              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                <View style={{ flex: 1, marginRight: 8 }}>
                                  <Text style={{ fontSize: 12.5, fontWeight: '600', color: '#0F172A' }}>
                                    {item.name}
                                    {item.quantity > 1 ? ` (×${item.quantity})` : ''}
                                  </Text>
                                  <Text style={{ fontSize: 11, color: '#475569', marginTop: 1 }}>
                                    Customer: {item.customerName}
                                    {item.customerPhone ? ` • ${item.customerPhone}` : ''}
                                  </Text>
                                  <Text style={{ fontSize: 10.5, color: '#94A3B8', marginTop: 1 }}>
                                    {item.date ? new Date(item.date).toLocaleDateString('en-IN') : ''}
                                    {item.skuOrImei ? ` • ${item.skuOrImei}` : ''}
                                    {item.repairId ? ` • ${item.repairId}` : ''}
                                  </Text>
                                </View>
                                <View style={{ alignItems: 'flex-end' }}>
                                  <Text
                                    style={{
                                      fontSize: 12.5,
                                      fontWeight: '700',
                                      color: item.profit >= 0 ? '#059669' : '#E11D48',
                                    }}
                                  >
                                    {item.profit >= 0 ? '+' : ''}₹{Number(item.profit || 0).toLocaleString('en-IN')}
                                  </Text>
                                  <Text style={{ fontSize: 10.5, color: '#64748B', marginTop: 1 }}>
                                    Sell: ₹{item.sellingPrice} | Cost: ₹{item.costPrice}
                                  </Text>
                                </View>
                              </View>
                            </View>
                          ))
                        )}
                      </Card>
                    ))}
                  </>
                ) : null}
              </>
            )}
          </ScrollView>
        ) : loading ? (
          <LoadingView />
        ) : (
          <ScrollView showsVerticalScrollIndicator={false}>
            {/* Expense Summary Banner */}
            <View
              style={{
                backgroundColor: '#0F172A',
                borderRadius: 16,
                padding: 16,
                marginBottom: 12,
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <View>
                <Text maxFontSizeMultiplier={1.15} style={{ fontSize: 11, color: '#94A3B8', fontWeight: '600' }}>
                  TOTAL RECORDED EXPENSES
                </Text>
                <Text maxFontSizeMultiplier={1.15} style={{ fontSize: 20, fontWeight: '800', color: '#FFFFFF', marginTop: 2 }}>
                  ₹{expenses.reduce((s, e) => s + (e.amount || 0), 0).toLocaleString('en-IN')}
                </Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text maxFontSizeMultiplier={1.15} style={{ fontSize: 11, color: '#94A3B8' }}>
                  {expenses.length} entries
                </Text>
                <Text maxFontSizeMultiplier={1.15} style={{ fontSize: 12, fontWeight: '700', color: '#34D399', marginTop: 2 }}>
                  Paid: ₹{expenses.reduce((s, e) => s + (e.paidAmount || 0), 0).toLocaleString('en-IN')}
                </Text>
              </View>
            </View>

            {expenses.length === 0 ? (
              <Card>
                <Text style={{ fontSize: 12.5, color: '#64748B', textAlign: 'center', paddingVertical: 16 }}>
                  No expenses recorded yet. Tap + Add Expense to log rent, salaries, or spare parts.
                </Text>
              </Card>
            ) : (
              expenses.map((e) => {
                const meta = getExpenseMeta(e.category);
                return (
                  <Card key={e._id}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1, marginRight: 10 }}>
                        <View
                          style={{
                            width: 38,
                            height: 38,
                            borderRadius: 11,
                            backgroundColor: meta.bg,
                            alignItems: 'center',
                            justifyContent: 'center',
                            marginRight: 10,
                          }}
                        >
                          <Ionicons name={meta.icon} size={18} color={meta.color} />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text maxFontSizeMultiplier={1.15} style={{ fontSize: 13.5, fontWeight: '700', color: '#0F172A' }} numberOfLines={1}>
                            {e.title}
                          </Text>
                          {e.quantityOrUnit || e.paidTo ? (
                            <Text maxFontSizeMultiplier={1.15} style={{ fontSize: 11, color: '#334155', marginTop: 1 }} numberOfLines={1}>
                              {e.quantityOrUnit ? `Qty: ${e.quantityOrUnit}` : ''}
                              {e.quantityOrUnit && e.paidTo ? ' • ' : ''}
                              {e.paidTo ? `Paid to: ${e.paidTo}` : ''}
                            </Text>
                          ) : null}
                          <Text maxFontSizeMultiplier={1.15} style={{ fontSize: 11, color: '#64748B', marginTop: 2 }}>
                            {meta.label} • {new Date(e.expenseDate).toLocaleDateString('en-IN')} • {e.paymentMethod}
                          </Text>
                          {e.description ? (
                            <Text maxFontSizeMultiplier={1.15} style={{ fontSize: 10.5, color: '#475569', marginTop: 2 }} numberOfLines={2}>
                              {e.description}
                            </Text>
                          ) : null}
                        </View>
                      </View>
                      <View style={{ alignItems: 'flex-end' }}>
                        <Text maxFontSizeMultiplier={1.15} style={{ fontSize: 14, fontWeight: '800', color: '#E11D48' }}>
                          ₹{(e.amount || 0).toLocaleString('en-IN')}
                        </Text>
                        <View style={{ marginTop: 4 }}>
                          <StatusBadge status={e.paymentStatus} />
                        </View>
                      </View>
                    </View>
                  </Card>
                );
              })
            )}
          </ScrollView>
        )}
      </View>

      <AppModal visible={expModal} onClose={() => setExpModal(false)} title="Record Detailed Expense" icon="receipt-outline">
        {(() => {
          const activeCfg = CATEGORY_CONFIG[expForm.category] || CATEGORY_CONFIG.other;
          return (
            <View>
              <Text style={{ fontSize: 12, fontWeight: '600', color: '#334155', marginBottom: 6 }}>
                Category
              </Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
                {EXPENSE_CATEGORIES.map((cat) => (
                  <TouchableOpacity
                    key={cat.key}
                    onPress={() => {
                      const prevPresets = CATEGORY_CONFIG[expForm.category]?.presets || [];
                      const shouldClear = prevPresets.includes(expForm.title);
                      setExpForm({
                        ...expForm,
                        category: cat.key,
                        title: shouldClear ? '' : expForm.title,
                      });
                    }}
                    style={{
                      paddingHorizontal: 10,
                      paddingVertical: 6,
                      borderRadius: 8,
                      borderWidth: 1,
                      backgroundColor: expForm.category === cat.key ? '#0F172A' : '#FFFFFF',
                      borderColor: expForm.category === cat.key ? '#0F172A' : '#CBD5E1',
                    }}
                  >
                    <Text style={{ fontSize: 11, fontWeight: '600', color: expForm.category === cat.key ? '#FFFFFF' : '#334155' }}>
                      {cat.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {activeCfg.presets?.length > 0 ? (
                <View style={{ marginBottom: 10 }}>
                  <Text style={{ fontSize: 11, color: '#64748B', marginBottom: 5 }}>Quick Select:</Text>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                    {activeCfg.presets.map((preset) => (
                      <TouchableOpacity
                        key={preset}
                        onPress={() => setExpForm({ ...expForm, title: preset })}
                        style={{
                          paddingHorizontal: 9,
                          paddingVertical: 4,
                          borderRadius: 999,
                          backgroundColor: expForm.title === preset ? '#EEF2FF' : '#F8FAFC',
                          borderWidth: 1,
                          borderColor: expForm.title === preset ? '#4F46E5' : '#E2E8F0',
                        }}
                      >
                        <Text style={{ fontSize: 10.5, fontWeight: '600', color: expForm.title === preset ? '#4338CA' : '#475569' }}>
                          {preset}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              ) : null}

              <InputField
                label={activeCfg.titleLabel}
                value={expForm.title}
                onChangeText={(v) => setExpForm({ ...expForm, title: v })}
                placeholder={activeCfg.titlePlaceholder}
                required
              />

              <View style={{ flexDirection: 'row', gap: 10 }}>
                <View style={{ flex: 1 }}>
                  <InputField
                    label={activeCfg.qtyLabel}
                    value={expForm.quantityOrUnit}
                    onChangeText={(v) => setExpForm({ ...expForm, quantityOrUnit: v })}
                    placeholder={activeCfg.qtyPlaceholder}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <InputField
                    label="Amount (₹)"
                    value={expForm.amount}
                    onChangeText={(v) => setExpForm({ ...expForm, amount: v })}
                    placeholder="e.g. 120"
                    keyboardType="numeric"
                    required
                  />
                </View>
              </View>

              <InputField
                label={activeCfg.paidToLabel}
                value={expForm.paidTo}
                onChangeText={(v) => setExpForm({ ...expForm, paidTo: v })}
                placeholder={activeCfg.paidToPlaceholder}
              />

              <Text style={{ fontSize: 12, fontWeight: '600', color: '#334155', marginBottom: 6 }}>
                Payment Method
              </Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
                {EXPENSE_PAYMENT_METHODS.map((pm) => (
                  <TouchableOpacity
                    key={pm}
                    onPress={() => setExpForm({ ...expForm, paymentMethod: pm })}
                    style={{
                      paddingHorizontal: 10,
                      paddingVertical: 5,
                      borderRadius: 7,
                      borderWidth: 1,
                      backgroundColor: expForm.paymentMethod === pm ? '#4F46E5' : '#FFFFFF',
                      borderColor: expForm.paymentMethod === pm ? '#4F46E5' : '#CBD5E1',
                    }}
                  >
                    <Text style={{ fontSize: 11, fontWeight: '500', color: expForm.paymentMethod === pm ? '#FFFFFF' : '#334155' }}>
                      {pm}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <InputField
                label="Detailed Notes / Purpose"
                value={expForm.description}
                onChangeText={(v) => setExpForm({ ...expForm, description: v })}
                placeholder={activeCfg.notesPlaceholder}
                multiline
              />
              <PrimaryButton title="Save Expense" onPress={handleCreateExpense} loading={saving} />
            </View>
          );
        })()}
      </AppModal>

      {Platform.OS === 'web' ? (
        <AppModal
          visible={excelModalVisible}
          onClose={() => setExcelModalVisible(false)}
          title={`${reportData?.title || 'Report'} — Excel View`}
          icon="grid-outline"
        >
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <Text style={{ fontSize: 12, color: '#475569' }}>
              {(reportData?.rows || []).length} row(s)
            </Text>
            <TouchableOpacity
              onPress={handleExportExcel}
              disabled={exporting}
              style={{
                backgroundColor: '#059669',
                paddingHorizontal: 12,
                paddingVertical: 7,
                borderRadius: 8,
                flexDirection: 'row',
                alignItems: 'center',
              }}
            >
              <Ionicons name="download-outline" size={15} color="#FFF" />
              <Text style={{ color: '#FFF', fontWeight: '700', fontSize: 12, marginLeft: 5 }}>
                {exporting ? 'Exporting...' : 'Download .xlsx'}
              </Text>
            </TouchableOpacity>
          </View>

          {(reportData?.rows || []).length === 0 ? (
            <Text style={{ fontSize: 12, color: '#94A3B8', paddingVertical: 16 }}>
              No rows to display in Excel sheet.
            </Text>
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator>
              <View style={{ borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 8, overflow: 'hidden' }}>
                <View style={{ flexDirection: 'row', backgroundColor: '#0F172A', paddingVertical: 8, paddingHorizontal: 10 }}>
                  <Text style={{ width: 42, color: '#94A3B8', fontSize: 11, fontWeight: '700' }}>#</Text>
                  {(reportData?.columns || Object.keys(reportData.rows[0] || {})).map((col) => (
                    <Text
                      key={col}
                      style={{
                        width: col.toLowerCase().includes('description') || col.toLowerCase().includes('name') || col.toLowerCase().includes('device') ? 180 : 115,
                        color: '#FFF',
                        fontSize: 11,
                        fontWeight: '700',
                        paddingRight: 8,
                      }}
                    >
                      {col}
                    </Text>
                  ))}
                </View>
                {reportData.rows.map((r, rIdx) => {
                  const vals = Object.values(r);
                  const cols = reportData?.columns || Object.keys(r);
                  return (
                    <View
                      key={rIdx}
                      style={{
                        flexDirection: 'row',
                        paddingVertical: 7,
                        paddingHorizontal: 10,
                        backgroundColor: rIdx % 2 === 0 ? '#FFFFFF' : '#F8FAFC',
                        borderTopWidth: 1,
                        borderTopColor: '#E2E8F0',
                      }}
                    >
                      <Text style={{ width: 42, fontSize: 11, color: '#64748B' }}>{rIdx + 1}</Text>
                      {vals.map((val, cIdx) => {
                        const col = cols[cIdx] || '';
                        const w =
                          col.toLowerCase().includes('description') ||
                          col.toLowerCase().includes('name') ||
                          col.toLowerCase().includes('device')
                            ? 180
                            : 115;
                        return (
                          <Text key={cIdx} style={{ width: w, fontSize: 11, color: '#0F172A', paddingRight: 8 }} numberOfLines={2}>
                            {String(val ?? '-')}
                          </Text>
                        );
                      })}
                    </View>
                  );
                })}
              </View>
            </ScrollView>
          )}
        </AppModal>
      ) : null}
    </ScreenWrapper>
  );
}
