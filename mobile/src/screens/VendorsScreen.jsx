import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Alert,
  Platform,
  Image,
  ScrollView,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import apiClient, { API_BASE_URL, extractErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { pickAndUploadBillImage } from '../utils/imageUpload';
import VendorBillItemsForm, { createEmptyBillItem } from '../components/VendorBillItemsForm';
import { saveCustomCatalogItem } from '../constants/mobileCatalog';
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

const PAYMENT_METHODS = ['Cash', 'UPI', 'Card', 'Bank Transfer', 'Other'];

export default function VendorsScreen({ navigation }) {
  const { isAdmin } = useAuth();
  const [vendors, setVendors] = useState([]);
  const [search, setSearch] = useState('');
  const [dateFilter, setDateFilter] = useState('all'); // 'all' | 'today' | 'this_week' | 'this_month'
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [excelModalVisible, setExcelModalVisible] = useState(false);
  const [downloadingExcel, setDownloadingExcel] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [vendorMode, setVendorMode] = useState('new'); // 'new' | 'alter_bill' | 'add_bill' | 'edit_vendor'
  const [selectedBillId, setSelectedBillId] = useState('');
  const [alterBillForm, setAlterBillForm] = useState({
    billId: '',
    billNumber: '',
    billDate: null,
    billImageUrl: '',
    grossAmount: '0',
    oldBalance: '0',
    oldPaidAmount: '0',
    paidAmount: '0',
    paymentMethod: 'Cash',
    notes: '',
    boughtItems: [],
    returnedItems: [],
    paymentEntries: [],
    newSettleAmount: '',
    newSettleDate: new Date().toISOString().slice(0, 10),
    newSettleMethod: 'Cash',
  });
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  const [form, setForm] = useState({
    fullName: '',
    phone: '',
    address: '',
    identificationNumber: '',
    verificationStatus: 'Verified',
    notes: '',
    billNumber: '',
    billItems: [createEmptyBillItem('Accessories')],
    totalAmount: '',
    paidAmount: '0',
    billPaymentStatus: 'Pending',
    paymentMethod: 'Cash',
    billImageUrl: '',
    billImagePublicId: '',
  });

  const fetchVendors = async () => {
    try {
      const res = await apiClient.get('/vendors', { params: { search, limit: 100 } });
      setVendors(res.data.data || []);
    } catch (err) {
      Alert.alert('Error', extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchVendors();
    }, [search])
  );

  const loadBillIntoAlterForm = (bill) => {
    if (!bill) {
      setSelectedBillId('');
      setAlterBillForm({
        billId: '',
        billNumber: '',
        billDate: null,
        billImageUrl: '',
        grossAmount: '0',
        paidAmount: '0',
        paymentMethod: 'Cash',
        notes: '',
        boughtItems: [],
        returnedItems: [],
      });
      return;
    }
    const retAmt = Number(bill.returnedAmount) || 0;
    const gross =
      bill.grossAmount !== undefined && bill.grossAmount !== null
        ? Number(bill.grossAmount)
        : (Number(bill.totalAmount) || 0) + retAmt;
    const existingEntries = Array.isArray(bill.paymentEntries) && bill.paymentEntries.length > 0
      ? bill.paymentEntries.map((pe) => ({
          amount: String(pe.amount || 0),
          paymentDate: pe.paymentDate ? new Date(pe.paymentDate).toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10),
          paymentMethod: pe.paymentMethod || bill.paymentMethod || 'Cash',
          note: pe.note || '',
        }))
      : Number(bill.paidAmount) > 0
      ? [
          {
            amount: String(bill.paidAmount),
            paymentDate: bill.billDate ? new Date(bill.billDate).toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10),
            paymentMethod: bill.paymentMethod || 'Cash',
            note: 'Previous payment',
          },
        ]
      : [];
    setSelectedBillId(bill._id);
    setAlterBillForm({
      billId: bill.billId || '',
      billNumber: bill.billNumber || '',
      billDate: bill.billDate ? new Date(bill.billDate).toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10),
      billImageUrl: bill.billImageUrl || '',
      billImagePublicId: bill.billImagePublicId || '',
      grossAmount: String(gross),
      oldBalance: String(bill.pendingAmount ?? Math.max(0, (Number(bill.totalAmount) || 0) - (Number(bill.paidAmount) || 0))),
      oldPaidAmount: String(bill.paidAmount || 0),
      paidAmount: String(bill.paidAmount || 0),
      paymentMethod: bill.paymentMethod || 'Cash',
      notes: bill.notes || '',
      boughtItems: (bill.items || []).map((bi) => ({
        category: bi.category || 'Accessories',
        customCategory: bi.customCategory || '',
        variety: bi.variety || '',
        itemName: bi.itemName || bi.variety || bi.category || '',
        quantity: String(bi.quantity || 1),
        amount: String(bi.amount || 0),
      })),
      returnedItems: (bill.returnedItems || []).map((ri) => ({
        itemName: ri.itemName || '',
        quantity: String(ri.quantity || 1),
        amount: String(ri.amount || 0),
        returnedAt: ri.returnedAt ? new Date(ri.returnedAt).toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10),
        note: ri.note || '',
      })),
      paymentEntries: existingEntries,
      newSettleAmount: '',
      newSettleDate: new Date().toISOString().slice(0, 10),
      newSettleMethod: bill.paymentMethod || 'Cash',
    });
  };

  const selectRegisteredVendor = (v, preferredMode = 'alter_bill') => {
    if (!v) {
      setEditingId(null);
      setVendorMode('new');
      setSelectedBillId('');
      setForm({
        fullName: '',
        phone: '',
        address: '',
        identificationNumber: '',
        verificationStatus: 'Verified',
        notes: '',
        billNumber: '',
        billItems: [createEmptyBillItem('Accessories')],
        totalAmount: '',
        paidAmount: '0',
        billPaymentStatus: 'Pending',
        paymentMethod: 'Cash',
        billImageUrl: '',
        billImagePublicId: '',
      });
      return;
    }
    setEditingId(v._id);
    const hasBills = Array.isArray(v.bills) && v.bills.length > 0;
    const mode = preferredMode === 'alter_bill' && !hasBills ? 'add_bill' : preferredMode;
    setVendorMode(mode);
    setForm({
      fullName: v.fullName || '',
      phone: v.phone || '',
      address: v.address || '',
      identificationNumber: v.identificationNumber || '',
      verificationStatus: v.verificationStatus || 'Verified',
      notes: v.notes || '',
      billNumber: '',
      billItems: [createEmptyBillItem('Accessories')],
      totalAmount: '',
      paidAmount: '0',
      billPaymentStatus: 'Pending',
      paymentMethod: 'Cash',
      billImageUrl: '',
      billImagePublicId: '',
    });
    if (hasBills) {
      loadBillIntoAlterForm(v.bills[0]);
    } else {
      loadBillIntoAlterForm(null);
    }
  };

  const openModal = () => {
    selectRegisteredVendor(null, 'new');
    setModalVisible(true);
  };

  const openEdit = (v, mode = 'edit_vendor') => {
    selectRegisteredVendor(v, mode);
    setModalVisible(true);
  };

  const handleBillItemsChange = (nextItems) => {
    const sum = nextItems.reduce((acc, it) => acc + (Number(it.amount) || 0), 0);
    setForm((prev) => ({
      ...prev,
      billItems: nextItems,
      totalAmount: sum > 0 ? String(sum) : prev.totalAmount,
    }));
  };

  const handlePickBill = async () => {
    setUploadingImage(true);
    try {
      const uploaded = await pickAndUploadBillImage();
      if (uploaded) {
        setForm((prev) => ({
          ...prev,
          billImageUrl: uploaded.url,
          billImagePublicId: uploaded.publicId || '',
        }));
      }
    } catch (err) {
      Alert.alert('Upload Failed', extractErrorMessage(err));
    } finally {
      setUploadingImage(false);
    }
  };

  const handleDownloadExcel = async () => {
    if (Platform.OS !== 'web' || !isAdmin) return;
    setDownloadingExcel(true);
    try {
      const token = await AsyncStorage.getItem('erp_token');
      const resp = await fetch(`${API_BASE_URL}/vendors/export/excel`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!resp.ok) throw new Error('Failed to export Excel sheet');
      const blob = await resp.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `vendors-report-${new Date().toISOString().slice(0, 10)}.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      Alert.alert('Export Error', err.message || 'Could not download Excel file.');
    } finally {
      setDownloadingExcel(false);
    }
  };

  const handleDelete = (v) => {
    Alert.alert('Delete Vendor', `Remove vendor ${v.fullName}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await apiClient.delete(`/vendors/${v._id}`);
            fetchVendors();
          } catch (err) {
            Alert.alert('Error', extractErrorMessage(err));
          }
        },
      },
    ]);
  };

  const selectedVendorObj = vendors.find((v) => v._id === editingId) || null;
  const alterGrossNum = Math.max(0, Number(alterBillForm.grossAmount) || 0);
  const alterOldBalanceNum = Math.max(0, Number(alterBillForm.oldBalance) || 0);
  const alterOldPaidNum = Math.max(0, Number(alterBillForm.oldPaidAmount) || 0);
  const alterReturnNum = (alterBillForm.returnedItems || []).reduce(
    (sum, ri) => sum + Math.max(0, Number(ri.amount) || 0),
    0
  );
  const alterNetNum = Math.max(0, alterGrossNum - alterReturnNum);
  const alterSettledEntriesSum = (alterBillForm.paymentEntries || []).reduce(
    (sum, pe) => sum + Math.max(0, Number(pe.amount) || 0),
    0
  );
  const alterTodaySettleNum = Math.max(0, Number(alterBillForm.newSettleAmount) || 0);
  const alterPaidNum = Math.min(alterNetNum, alterSettledEntriesSum + alterTodaySettleNum);
  const alterNewSettlementDelta = Math.max(0, alterPaidNum - alterOldPaidNum);
  const alterPendingNum = Math.max(0, alterNetNum - alterPaidNum);

  const handleSave = async () => {
    if (editingId && vendorMode === 'alter_bill') {
      if (!selectedBillId) {
        Alert.alert('No Bill Selected', 'Select a bill to return materials or alter amounts.');
        return;
      }
      setSaving(true);
      try {
        await apiClient.put(`/vendors/${editingId}/bills/${selectedBillId}`, {
          billNumber: alterBillForm.billNumber?.trim() || '',
          billDate: alterBillForm.billDate ? new Date(alterBillForm.billDate).toISOString() : undefined,
          billImageUrl: alterBillForm.billImageUrl || '',
          billImagePublicId: alterBillForm.billImagePublicId || '',
          items: (alterBillForm.boughtItems || []).map((bi) => ({
            category: bi.category || 'Accessories',
            customCategory: bi.customCategory || '',
            variety: bi.variety || '',
            itemName: String(bi.itemName || bi.variety || bi.category || 'Material').trim(),
            quantity: Math.max(1, Number(bi.quantity) || 1),
            amount: Math.max(0, Number(bi.amount) || 0),
          })),
          grossAmount: alterGrossNum,
          returnedItems: (alterBillForm.returnedItems || [])
            .filter((ri) => ri.itemName.trim() || Number(ri.amount) > 0)
            .map((ri) => ({
              itemName: ri.itemName.trim() || 'Returned Material',
              quantity: Math.max(1, Number(ri.quantity) || 1),
              amount: Math.max(0, Number(ri.amount) || 0),
              returnedAt: ri.returnedAt ? new Date(ri.returnedAt).toISOString() : new Date().toISOString(),
              note: ri.note?.trim() || '',
            })),
          returnedAmount: alterReturnNum,
          paymentEntries: [
            ...(alterBillForm.paymentEntries || []),
            ...(alterTodaySettleNum > 0
              ? [
                  {
                    amount: alterTodaySettleNum,
                    paymentDate: alterBillForm.newSettleDate || new Date().toISOString().slice(0, 10),
                    paymentMethod: alterBillForm.newSettleMethod || 'Cash',
                    note: 'Settlement payment',
                  },
                ]
              : []),
          ]
            .filter((pe) => Number(pe.amount) > 0)
            .map((pe) => ({
              amount: Math.max(0, Number(pe.amount) || 0),
              paymentDate: pe.paymentDate ? new Date(pe.paymentDate).toISOString() : new Date().toISOString(),
              paymentMethod: pe.paymentMethod || 'Cash',
              note: pe.note?.trim() || '',
            })),
          paidAmount: alterPaidNum,
          paymentMethod: alterBillForm.paymentMethod,
          notes: alterBillForm.notes.trim(),
        });
        setModalVisible(false);
        fetchVendors();
        Alert.alert('Saved', `Bill updated. Net Amount: ₹${alterNetNum} (Returned: ₹${alterReturnNum})`);
      } catch (err) {
        Alert.alert('Error', extractErrorMessage(err));
      } finally {
        setSaving(false);
      }
      return;
    }

    if (!form.fullName.trim() || !form.phone.trim()) {
      Alert.alert('Validation', 'Vendor name and phone number are required.');
      return;
    }

    const itemsTotal = form.billItems.reduce((acc, it) => acc + (Number(it.amount) || 0), 0);
    const resolvedTotal = Number(form.totalAmount) > 0 ? Number(form.totalAmount) : itemsTotal;

    if ((!editingId || vendorMode === 'add_bill') && isAdmin && resolvedTotal <= 0) {
      Alert.alert('Bill Amount Required', 'Please enter material amount(s) or Total Bill Amount.');
      return;
    }

    setSaving(true);
    try {
      if (editingId && vendorMode === 'edit_vendor') {
        await apiClient.put(`/vendors/${editingId}`, {
          fullName: form.fullName.trim(),
          phone: form.phone.trim(),
          address: form.address.trim(),
          identificationNumber: form.identificationNumber.trim(),
          verificationStatus: form.verificationStatus,
          notes: form.notes.trim(),
        });
        setModalVisible(false);
        fetchVendors();
        Alert.alert('Updated', 'Vendor details updated.');
        return;
      }

      let targetVendorId = editingId;
      if (!targetVendorId) {
        const vRes = await apiClient.post('/vendors', {
          fullName: form.fullName.trim(),
          phone: form.phone.trim(),
          address: form.address.trim(),
          identificationNumber: form.identificationNumber.trim(),
          verificationStatus: form.verificationStatus,
          notes: form.notes.trim(),
        });
        targetVendorId = vRes.data.data._id;
      }

      if (isAdmin && resolvedTotal > 0) {
        const itemCats = Array.from(new Set(form.billItems.map((it) => it.category).filter(Boolean)));
        const topCat =
          itemCats.length > 1 ? 'Parts & Accessories' : itemCats[0] || 'Accessories';

        await apiClient.post(`/vendors/${targetVendorId}/bills`, {
          materialCategory: topCat,
          billNumber: form.billNumber.trim(),
          items: form.billItems.map((it) => {
            const chosenModel =
              it.mobileModel === 'Other (Custom Model)'
                ? it.customModel?.trim() || ''
                : it.mobileModel || '';
            const baseName = it.itemName?.trim() || it.variety || it.customCategory?.trim() || '';
            const fullName = chosenModel ? `${baseName} (${chosenModel})` : baseName;
            return {
              category: it.category,
              customCategory: it.customCategory?.trim() || '',
              variety: it.variety,
              itemName: fullName,
              quantity: Number(it.quantity) || 1,
              amount: Number(it.amount) || 0,
            };
          }),
          totalAmount: resolvedTotal,
          paidAmount:
            form.billPaymentStatus === 'Paid'
              ? resolvedTotal
              : form.billPaymentStatus === 'Pending'
              ? 0
              : Math.min(resolvedTotal, Math.max(0, Number(form.paidAmount) || 0)),
          paymentStatus: form.billPaymentStatus,
          paymentMethod: form.paymentMethod,
          billImageUrl: form.billImageUrl,
          billImagePublicId: form.billImagePublicId,
        });

        for (const it of form.billItems) {
          if (it.mobileModel === 'Other (Custom Model)' && it.customModel?.trim()) {
            await saveCustomCatalogItem('model', it.customModel.trim());
          }
          if (it.category === 'Other' && it.customCategory?.trim()) {
            await saveCustomCatalogItem('vendor_cat', it.customCategory.trim());
          }
          if (it.variety?.startsWith('Other') && it.itemName?.trim()) {
            await saveCustomCatalogItem(
              it.category === 'Accessories' ? 'vendor_acc' : 'vendor_spare',
              it.itemName.trim()
            );
          }
        }
      }

      setModalVisible(false);
      fetchVendors();
      Alert.alert('Saved', editingId ? 'New bill added to vendor.' : 'Vendor and material purchase bill saved.');
    } catch (err) {
      Alert.alert('Error', extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const fmtVendorDate = (d) => {
    if (!d) return 'No Date';
    return new Date(d).toLocaleDateString('en-IN', {
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  const filteredVendors = [...vendors]
    .filter((v) => {
      if (dateFilter === 'all') return true;
      const d = new Date(v.latestBillDate || v.createdAt);
      const now = new Date();
      if (dateFilter === 'today') return d.toDateString() === now.toDateString();
      if (dateFilter === 'this_week') {
        const start = new Date(now);
        start.setDate(now.getDate() - now.getDay());
        start.setHours(0, 0, 0, 0);
        return d >= start;
      }
      if (dateFilter === 'this_month') {
        return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
      }
      return true;
    })
    .sort((a, b) => new Date(b.latestBillDate || b.createdAt) - new Date(a.latestBillDate || a.createdAt));

  return (
    <ScreenWrapper>
      <View style={{ paddingHorizontal: 12, paddingTop: 8, flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
          {Platform.OS === 'web' ? (
            <View style={{ flex: 1, marginRight: 8 }}>
              <Text maxFontSizeMultiplier={1.15} style={{ fontSize: 15, fontWeight: '800', color: '#0F172A' }} numberOfLines={1}>
                Parts & Accessories Vendors
              </Text>
              <Text maxFontSizeMultiplier={1.15} style={{ fontSize: 11, color: '#64748B' }}>
                Suppliers, bought materials & purchase bills
              </Text>
            </View>
          ) : (
            <Text maxFontSizeMultiplier={1.15} style={{ fontSize: 12, fontWeight: '500', color: '#64748B', flex: 1, marginRight: 8 }} numberOfLines={1}>
              Suppliers & material bills
            </Text>
          )}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            {Platform.OS === 'web' && isAdmin ? (
              <TouchableOpacity
                onPress={() => setExcelModalVisible(true)}
                style={{
                  backgroundColor: '#059669',
                  paddingHorizontal: 10,
                  paddingVertical: 7,
                  borderRadius: 8,
                  flexDirection: 'row',
                  alignItems: 'center',
                }}
              >
                <Ionicons name="grid-outline" size={14} color="#FFF" />
                <Text style={{ color: '#FFF', fontWeight: '700', fontSize: 11, marginLeft: 4 }}>
                  Excel Sheet
                </Text>
              </TouchableOpacity>
            ) : null}
            <TouchableOpacity
              onPress={openModal}
              style={{
                backgroundColor: '#0A192F',
                paddingHorizontal: 10,
                paddingVertical: 7,
                borderRadius: 8,
                flexDirection: 'row',
                alignItems: 'center',
              }}
            >
              <Ionicons name="add" size={15} color="#FFF" />
              <Text style={{ color: '#FFF', fontWeight: '700', fontSize: 11, marginLeft: 3 }}>
                Add Vendor
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        <SearchBar value={search} onChangeText={setSearch} placeholder="Search vendors..." />

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
          {[
            ['all', 'All Dates'],
            ['today', 'Today'],
            ['this_week', 'This Week'],
            ['this_month', 'This Month'],
          ].map(([k, lbl]) => (
            <TouchableOpacity
              key={k}
              onPress={() => setDateFilter(k)}
              style={{
                paddingHorizontal: 11,
                paddingVertical: 5,
                borderRadius: 8,
                borderWidth: 1,
                backgroundColor: dateFilter === k ? '#0A192F' : '#FFFFFF',
                borderColor: dateFilter === k ? '#0A192F' : '#CBD5E1',
              }}
            >
              <Text style={{ fontSize: 11, fontWeight: '700', color: dateFilter === k ? '#C6A96B' : '#334155' }}>
                {lbl}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {loading ? (
          <LoadingView />
        ) : Platform.OS === 'web' ? (
          filteredVendors.length === 0 ? (
            <EmptyState
              title="No vendors found"
              subtitle="Register parts & accessories vendors and upload their purchase bills."
            />
          ) : (
            <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator>
              <View
                style={{
                  width: '100%',
                  backgroundColor: '#FFFFFF',
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: '#CBD5E1',
                  overflow: 'hidden',
                }}
              >
                <View
                  style={{
                    flexDirection: 'row',
                    backgroundColor: '#0A192F',
                    paddingVertical: 10,
                    paddingHorizontal: 12,
                    alignItems: 'center',
                  }}
                >
                  <Text style={{ width: 96, color: '#C6A96B', fontSize: 11, fontWeight: '700' }}>
                    Date
                  </Text>
                  <Text style={{ flex: 1.25, color: '#FFFFFF', fontSize: 11, fontWeight: '700', paddingRight: 6 }}>
                    Vendor
                  </Text>
                  <Text style={{ flex: 1.65, color: '#FFFFFF', fontSize: 11, fontWeight: '700', paddingRight: 8 }}>
                    Last Material
                  </Text>
                  <Text style={{ width: 44, color: '#FFFFFF', fontSize: 11, fontWeight: '700', textAlign: 'center' }}>
                    Bills
                  </Text>
                  <Text style={{ flex: 0.95, color: '#C6A96B', fontSize: 11, fontWeight: '700', textAlign: 'right', paddingRight: 8 }}>
                    Total / Net
                  </Text>
                  <Text style={{ flex: 1.1, color: '#FFFFFF', fontSize: 11, fontWeight: '700', textAlign: 'right', paddingRight: 8 }}>
                    Paid / Due Balance
                  </Text>
                  <Text style={{ width: 138, color: '#FFFFFF', fontSize: 11, fontWeight: '700', textAlign: 'right' }}>
                    Actions
                  </Text>
                </View>

                {filteredVendors.map((item, idx) => {
                  const gross = item.grossBillAmount ?? (item.totalBillAmount || 0) + (item.returnedBillAmount || 0);
                  const ret = item.returnedBillAmount || 0;
                  const net = item.totalBillAmount || 0;
                  const paid = item.paidBillAmount || 0;
                  const due = item.pendingBillAmount || 0;
                  const itemDateLabel = fmtVendorDate(item.latestBillDate || item.createdAt);
                  const prevDateLabel =
                    idx > 0
                      ? fmtVendorDate(filteredVendors[idx - 1].latestBillDate || filteredVendors[idx - 1].createdAt)
                      : null;
                  const showDateGroup = itemDateLabel !== prevDateLabel;
                  return (
                    <React.Fragment key={item._id}>
                      {showDateGroup ? (
                        <View
                          style={{
                            backgroundColor: '#F1F5F9',
                            paddingVertical: 5,
                            paddingHorizontal: 12,
                            borderTopWidth: idx === 0 ? 0 : 1,
                            borderTopColor: '#CBD5E1',
                            flexDirection: 'row',
                            alignItems: 'center',
                            gap: 6,
                          }}
                        >
                          <Ionicons name="calendar-outline" size={12} color="#0A192F" />
                          <Text style={{ fontSize: 10.5, fontWeight: '800', color: '#0A192F' }}>
                            {itemDateLabel}
                          </Text>
                        </View>
                      ) : null}
                      <TouchableOpacity
                        activeOpacity={0.85}
                        onPress={() => navigation.navigate('VendorDetail', { id: item._id })}
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          paddingVertical: 10,
                          paddingHorizontal: 12,
                          backgroundColor: idx % 2 === 0 ? '#FFFFFF' : '#F8FAFC',
                          borderTopWidth: 1,
                          borderTopColor: '#E2E8F0',
                        }}
                      >
                        <View style={{ width: 96, paddingRight: 6, alignItems: 'flex-start' }}>
                          <View
                            style={{
                              backgroundColor: '#FEF3C7',
                              borderWidth: 1,
                              borderColor: '#F59E0B',
                              paddingHorizontal: 6,
                              paddingVertical: 2.5,
                              borderRadius: 6,
                            }}
                          >
                            <Text style={{ fontSize: 10, fontWeight: '700', color: '#92400E' }} numberOfLines={1}>
                              {itemDateLabel}
                            </Text>
                          </View>
                        </View>

                        <View style={{ flex: 1.25, paddingRight: 6 }}>
                          <Text style={{ fontSize: 12, fontWeight: '700', color: '#0A192F' }} numberOfLines={1}>
                            {item.fullName}
                          </Text>
                          <Text style={{ fontSize: 10.5, fontWeight: '500', color: '#475569', marginTop: 1 }} numberOfLines={1}>
                            {item.phone}
                            {item.address ? ` • ${item.address}` : ''}
                          </Text>
                        </View>

                        <View style={{ flex: 1.65, paddingRight: 8 }}>
                          {item.recentItemsSummary?.length > 0 ? (
                            <Text style={{ fontSize: 10.5, fontWeight: '600', color: '#1E293B' }} numberOfLines={2}>
                              • {item.recentItemsSummary[0]}
                            </Text>
                          ) : (
                            <Text style={{ fontSize: 10.5, color: '#64748B' }}>-</Text>
                          )}
                          {item.returnedSummary?.length > 0 ? (
                            <Text style={{ fontSize: 10, fontWeight: '600', color: '#DC2626', marginTop: 2 }} numberOfLines={1}>
                              ↩ {item.returnedSummary[0]}
                            </Text>
                          ) : null}
                        </View>

                        <View style={{ width: 44, alignItems: 'center' }}>
                          <View style={{ backgroundColor: '#F7F1E3', paddingHorizontal: 7, paddingVertical: 2.5, borderRadius: 6 }}>
                            <Text style={{ fontSize: 10.5, fontWeight: '700', color: '#172C48' }}>
                              {item.billCount || 0}
                            </Text>
                          </View>
                        </View>

                        <View style={{ flex: 0.95, alignItems: 'flex-end', paddingRight: 8 }}>
                          <Text style={{ fontSize: 12, fontWeight: '800', color: '#0A192F' }}>
                            ₹{net}
                          </Text>
                          {ret > 0 ? (
                            <Text style={{ fontSize: 9.5, fontWeight: '600', color: '#DC2626' }}>
                              Gross ₹{gross} (-₹{ret})
                            </Text>
                          ) : null}
                        </View>

                        <View style={{ flex: 1.1, alignItems: 'flex-end', paddingRight: 8 }}>
                          <Text style={{ fontSize: 11, fontWeight: '700', color: '#059669' }}>
                            Paid: ₹{paid}
                          </Text>
                          {due > 0 ? (
                            <View style={{ backgroundColor: '#FEE2E2', paddingHorizontal: 6, paddingVertical: 1.5, borderRadius: 5, marginTop: 2 }}>
                              <Text style={{ fontSize: 10.5, fontWeight: '800', color: '#DC2626' }}>
                                Due: ₹{due}
                              </Text>
                            </View>
                          ) : (
                            <Text style={{ fontSize: 10, fontWeight: '700', color: '#059669', marginTop: 1 }}>
                              Due: ₹0 (Settled)
                            </Text>
                          )}
                        </View>

                        <View style={{ width: 138, flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', gap: 5 }}>
                          <TouchableOpacity
                            onPress={(e) => {
                              e?.stopPropagation?.();
                              openEdit(item, 'alter_bill');
                            }}
                            style={{
                              backgroundColor: '#FEF3C7',
                              paddingHorizontal: 7,
                              paddingVertical: 4,
                              borderRadius: 6,
                              borderWidth: 1,
                              borderColor: '#F59E0B',
                            }}
                          >
                            <Text style={{ fontSize: 10, fontWeight: '700', color: '#92400E' }}>Return / Alter</Text>
                          </TouchableOpacity>
                          <TouchableOpacity
                            onPress={(e) => {
                              e?.stopPropagation?.();
                              openEdit(item, 'edit_vendor');
                            }}
                            style={{ padding: 3 }}
                          >
                            <Ionicons name="create-outline" size={15} color="#0A192F" />
                          </TouchableOpacity>
                          {isAdmin ? (
                            <TouchableOpacity
                              onPress={(e) => {
                                e?.stopPropagation?.();
                                handleDelete(item);
                              }}
                              style={{ padding: 3 }}
                            >
                              <Ionicons name="trash-outline" size={15} color="#E11D48" />
                            </TouchableOpacity>
                          ) : null}
                        </View>
                      </TouchableOpacity>
                    </React.Fragment>
                  );
                })}
              </View>
            </ScrollView>
          )
        ) : (
          <FlatList
            data={filteredVendors}
            keyExtractor={(item) => item._id}
            ListEmptyComponent={
              <EmptyState
                title="No vendors found"
                subtitle="Register parts & accessories vendors and upload their purchase bills."
              />
            }
            renderItem={({ item }) => (
              <Card onPress={() => navigation.navigate('VendorDetail', { id: item._id })} style={{ padding: 11, marginBottom: 8 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <View style={{ flex: 1, marginRight: 8 }}>
                    <Text style={{ fontSize: 13, fontWeight: '600', color: '#0F172A' }}>
                      {item.fullName}
                    </Text>
                    <Text style={{ fontSize: 11.5, fontWeight: '400', color: '#334155', marginTop: 1 }}>
                      {item.phone}
                      {item.address ? ` • ${item.address}` : ''}
                    </Text>
                    {item.recentItemsSummary?.length > 0 ? (
                      <Text style={{ fontSize: 10.5, fontWeight: '500', color: '#334155', marginTop: 2 }} numberOfLines={2}>
                        {item.recentItemsSummary[0]}
                      </Text>
                    ) : null}
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 5, flexWrap: 'wrap' }}>
                      <View
                        style={{
                          backgroundColor: '#F7F1E3',
                          paddingHorizontal: 7,
                          paddingVertical: 2,
                          borderRadius: 5,
                        }}
                      >
                        <Text style={{ fontSize: 10, fontWeight: '500', color: '#172C48' }}>
                          {item.billCount || 0} {(item.billCount || 0) === 1 ? 'Bill' : 'Bills'}
                        </Text>
                      </View>
                      {isAdmin && (item.totalBillAmount > 0 || item.returnedBillAmount > 0) ? (
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                          <Text style={{ fontSize: 11, fontWeight: '700', color: '#0F172A' }}>
                            Total: ₹{item.totalBillAmount}
                          </Text>
                          <Text style={{ fontSize: 10.5, fontWeight: '700', color: '#059669' }}>
                            Paid: ₹{item.paidBillAmount || 0}
                          </Text>
                          <Text
                            style={{
                              fontSize: 10.5,
                              fontWeight: '700',
                              color: (item.pendingBillAmount || 0) > 0 ? '#DC2626' : '#059669',
                            }}
                          >
                            Due: ₹{item.pendingBillAmount || 0}
                          </Text>
                        </View>
                      ) : null}
                    </View>
                  </View>
                  <View style={{ alignItems: 'flex-end', gap: 5 }}>
                    <StatusBadge status={item.verificationStatus} />
                    <View style={{ flexDirection: 'row', gap: 6, marginTop: 2, alignItems: 'center' }}>
                      <TouchableOpacity
                        onPress={() => openEdit(item, 'alter_bill')}
                        style={{ backgroundColor: '#FEF3C7', paddingHorizontal: 7, paddingVertical: 3, borderRadius: 6 }}
                      >
                        <Text style={{ fontSize: 10, fontWeight: '700', color: '#92400E' }}>Return</Text>
                      </TouchableOpacity>
                      <TouchableOpacity onPress={() => openEdit(item, 'edit_vendor')} style={{ padding: 3 }}>
                        <Ionicons name="create-outline" size={16} color="#0A192F" />
                      </TouchableOpacity>
                      {isAdmin ? (
                        <TouchableOpacity onPress={() => handleDelete(item)} style={{ padding: 3 }}>
                          <Ionicons name="trash-outline" size={16} color="#E11D48" />
                        </TouchableOpacity>
                      ) : null}
                    </View>
                  </View>
                </View>
              </Card>
            )}
          />
        )}
      </View>

      <AppModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        title={
          editingId
            ? `${selectedVendorObj?.fullName || 'Vendor'} — ${vendorMode === 'alter_bill' ? 'Return / Alter Bill' : vendorMode === 'add_bill' ? 'Add Purchase Bill' : 'Edit Vendor'}`
            : 'Register Vendor & Bill'
        }
        icon="business-outline"
      >
        {vendors.length > 0 ? (
          <View style={{ marginBottom: 10 }}>
            <DropdownSelect
              label="Registered Vendor (Select Previous Vendor or + New Vendor)"
              value={
                selectedVendorObj
                  ? `${selectedVendorObj.fullName} (${selectedVendorObj.phone})`
                  : '+ New Vendor (Register Fresh)'
              }
              options={[
                '+ New Vendor (Register Fresh)',
                ...vendors.map((v) => `${v.fullName} (${v.phone})`),
              ]}
              onSelect={(choice) => {
                if (choice.startsWith('+ New Vendor')) {
                  selectRegisteredVendor(null, 'new');
                } else {
                  const found = vendors.find((v) => `${v.fullName} (${v.phone})` === choice);
                  if (found) selectRegisteredVendor(found, 'alter_bill');
                }
              }}
            />
          </View>
        ) : null}

        {selectedVendorObj ? (
          <View
            style={{
              backgroundColor: '#F8FAFC',
              borderRadius: 10,
              borderWidth: 1,
              borderColor: '#CBD5E1',
              padding: 10,
              marginBottom: 10,
            }}
          >
            <Text style={{ fontSize: 11.5, fontWeight: '800', color: '#0A192F', marginBottom: 6 }}>
              Vendor Record — {selectedVendorObj.fullName}
            </Text>
            <View style={{ flexDirection: 'row', gap: 10, marginBottom: 4 }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 10, fontWeight: '600', color: '#475569' }}>Phone</Text>
                <Text style={{ fontSize: 11.5, fontWeight: '700', color: '#0F172A' }}>{selectedVendorObj.phone}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 10, fontWeight: '600', color: '#475569' }}>Vendor ID / GST</Text>
                <Text style={{ fontSize: 11.5, fontWeight: '700', color: '#0F172A' }}>
                  {selectedVendorObj.identificationNumber || selectedVendorObj.vendorId || '-'}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 10, fontWeight: '600', color: '#475569' }}>Address</Text>
                <Text style={{ fontSize: 11.5, fontWeight: '600', color: '#0F172A' }} numberOfLines={1}>
                  {selectedVendorObj.address || '-'}
                </Text>
              </View>
            </View>
            <View style={{ flexDirection: 'row', borderTopWidth: 1, borderTopColor: '#E2E8F0', paddingTop: 6, marginTop: 4, gap: 6 }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 9.5, fontWeight: '600', color: '#475569' }}>Bills</Text>
                <Text style={{ fontSize: 11.5, fontWeight: '700', color: '#0A192F' }}>{selectedVendorObj.billCount || 0}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 9.5, fontWeight: '600', color: '#475569' }}>Gross</Text>
                <Text style={{ fontSize: 11.5, fontWeight: '700', color: '#334155' }}>
                  ₹{selectedVendorObj.grossBillAmount ?? (selectedVendorObj.totalBillAmount || 0) + (selectedVendorObj.returnedBillAmount || 0)}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 9.5, fontWeight: '600', color: '#DC2626' }}>Returned</Text>
                <Text style={{ fontSize: 11.5, fontWeight: '700', color: '#DC2626' }}>
                  -₹{selectedVendorObj.returnedBillAmount || 0}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 9.5, fontWeight: '600', color: '#475569' }}>Net Total</Text>
                <Text style={{ fontSize: 11.5, fontWeight: '800', color: '#059669' }}>
                  ₹{selectedVendorObj.totalBillAmount || 0}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 9.5, fontWeight: '600', color: '#475569' }}>Due</Text>
                <Text style={{ fontSize: 11.5, fontWeight: '700', color: (selectedVendorObj.pendingBillAmount || 0) > 0 ? '#DC2626' : '#059669' }}>
                  ₹{selectedVendorObj.pendingBillAmount || 0}
                </Text>
              </View>
            </View>
          </View>
        ) : null}

        {editingId ? (
          <View style={{ flexDirection: 'row', gap: 6, marginBottom: 12 }}>
            {[
              ['alter_bill', 'Edit / Return Bill'],
              ['add_bill', '+ New Bill'],
              ['edit_vendor', 'Vendor Info'],
            ].map(([mKey, mLabel]) => (
              <TouchableOpacity
                key={mKey}
                onPress={() => setVendorMode(mKey)}
                style={{
                  flex: 1,
                  paddingVertical: 7,
                  borderRadius: 8,
                  borderWidth: 1,
                  alignItems: 'center',
                  backgroundColor: vendorMode === mKey ? '#0A192F' : '#FFFFFF',
                  borderColor: vendorMode === mKey ? '#0A192F' : '#CBD5E1',
                }}
              >
                <Text style={{ fontSize: 11, fontWeight: '700', color: vendorMode === mKey ? '#C6A96B' : '#334155' }}>
                  {mLabel}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        ) : null}

        {editingId && vendorMode === 'alter_bill' ? (
          <View style={{ marginBottom: 12 }}>
            {!(selectedVendorObj?.bills?.length > 0) ? (
              <View style={{ backgroundColor: '#F8FAFC', padding: 12, borderRadius: 10, borderWidth: 1, borderColor: '#E2E8F0', marginBottom: 10 }}>
                <Text style={{ fontSize: 12, fontWeight: '600', color: '#334155' }}>
                  No purchase bills recorded for this vendor yet. Switch to "+ New Bill" to add one.
                </Text>
              </View>
            ) : (
              <>
                <Text style={{ fontSize: 12, fontWeight: '700', color: '#0F172A', marginBottom: 6 }}>
                  All Bills for {selectedVendorObj.fullName} ({selectedVendorObj.bills.length}) — Tap a Bill to Return / Settle
                </Text>
                <View style={{ gap: 7, marginBottom: 12 }}>
                  {selectedVendorObj.bills.map((b) => {
                    const active = selectedBillId === b._id;
                    const bGross =
                      b.grossAmount !== undefined && b.grossAmount !== null
                        ? b.grossAmount
                        : (b.totalAmount || 0) + (b.returnedAmount || 0);
                    const bRet = b.returnedAmount || 0;
                    const bPaid = b.paidAmount || 0;
                    const bDue = b.pendingAmount ?? Math.max(0, (b.totalAmount || 0) - bPaid);
                    return (
                      <TouchableOpacity
                        key={b._id}
                        onPress={() => loadBillIntoAlterForm(b)}
                        style={{
                          padding: 10,
                          borderRadius: 10,
                          borderWidth: active ? 2 : 1,
                          backgroundColor: active ? '#F0F4F8' : '#FFFFFF',
                          borderColor: active ? '#0A192F' : '#CBD5E1',
                        }}
                      >
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                            <Text style={{ fontSize: 11.5, fontWeight: '800', color: '#0A192F' }}>
                              {b.billId}{b.billNumber ? ` • IMEI: ${b.billNumber}` : ''}
                            </Text>
                            <View style={{ backgroundColor: '#FEF3C7', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 5, borderWidth: 1, borderColor: '#F59E0B' }}>
                              <Text style={{ fontSize: 10, fontWeight: '700', color: '#92400E' }}>
                                {fmtVendorDate(b.billDate)}
                              </Text>
                            </View>
                          </View>
                          <StatusBadge status={b.paymentStatus} />
                        </View>

                        {b.itemsDescription ? (
                          <Text style={{ fontSize: 11, fontWeight: '500', color: '#1E293B', marginBottom: 5 }}>
                            {b.itemsDescription}
                          </Text>
                        ) : null}

                        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, borderTopWidth: 1, borderTopColor: '#E2E8F0', paddingTop: 5 }}>
                          <Text style={{ fontSize: 11, fontWeight: '600', color: '#334155' }}>
                            Gross: ₹{bGross}
                          </Text>
                          {bRet > 0 ? (
                            <Text style={{ fontSize: 11, fontWeight: '700', color: '#DC2626' }}>
                              Ret: -₹{bRet}
                            </Text>
                          ) : null}
                          <Text style={{ fontSize: 11, fontWeight: '800', color: '#0A192F' }}>
                            Net: ₹{b.totalAmount || 0}
                          </Text>
                          <Text style={{ fontSize: 11, fontWeight: '700', color: '#059669' }}>
                            Paid: ₹{bPaid}
                          </Text>
                          <Text style={{ fontSize: 11, fontWeight: '700', color: bDue > 0 ? '#DC2626' : '#059669' }}>
                            Due: ₹{bDue}
                          </Text>
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <View style={{ flexDirection: 'row', gap: 10, marginBottom: 8 }}>
                  <View style={{ flex: 1 }}>
                    <InputField
                      label="IMEI Number"
                      value={alterBillForm.billNumber || ''}
                      onChangeText={(v) => setAlterBillForm((prev) => ({ ...prev, billNumber: v }))}
                      placeholder="e.g. 15-digit IMEI"
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <InputField
                      label="Bill Date (YYYY-MM-DD)"
                      value={alterBillForm.billDate || ''}
                      onChangeText={(v) => setAlterBillForm((prev) => ({ ...prev, billDate: v }))}
                      placeholder="YYYY-MM-DD"
                    />
                  </View>
                </View>

                {alterBillForm.billImageUrl ? (
                  <View style={{ marginBottom: 10, borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 10, overflow: 'hidden', backgroundColor: '#F8FAFC' }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 6, backgroundColor: '#E2E8F0' }}>
                      <Text style={{ fontSize: 11, fontWeight: '700', color: '#0A192F' }}>Uploaded Bill Photo</Text>
                      <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
                        <TouchableOpacity
                          onPress={async () => {
                            setUploadingImage(true);
                            try {
                              const uploaded = await pickAndUploadBillImage();
                              if (uploaded) {
                                setAlterBillForm((prev) => ({
                                  ...prev,
                                  billImageUrl: uploaded.url,
                                  billImagePublicId: uploaded.publicId || '',
                                }));
                              }
                            } catch (err) {
                              Alert.alert('Upload Failed', extractErrorMessage(err));
                            } finally {
                              setUploadingImage(false);
                            }
                          }}
                        >
                          <Text style={{ fontSize: 11, fontWeight: '700', color: '#059669' }}>
                            {uploadingImage ? 'Uploading...' : 'Change Photo'}
                          </Text>
                        </TouchableOpacity>
                        {Platform.OS === 'web' ? (
                          <TouchableOpacity onPress={() => window.open(alterBillForm.billImageUrl, '_blank')}>
                            <Text style={{ fontSize: 11, fontWeight: '700', color: '#2563EB' }}>Open Full</Text>
                          </TouchableOpacity>
                        ) : null}
                      </View>
                    </View>
                    <Image
                      source={{ uri: alterBillForm.billImageUrl }}
                      style={{ width: '100%', height: 150 }}
                      resizeMode="contain"
                    />
                  </View>
                ) : (
                  <TouchableOpacity
                    disabled={uploadingImage}
                    onPress={async () => {
                      setUploadingImage(true);
                      try {
                        const uploaded = await pickAndUploadBillImage();
                        if (uploaded) {
                          setAlterBillForm((prev) => ({
                            ...prev,
                            billImageUrl: uploaded.url,
                            billImagePublicId: uploaded.publicId || '',
                          }));
                        }
                      } catch (err) {
                        Alert.alert('Upload Failed', extractErrorMessage(err));
                      } finally {
                        setUploadingImage(false);
                      }
                    }}
                    style={{ marginBottom: 10, padding: 9, borderRadius: 8, backgroundColor: '#F8FAFC', borderWidth: 1, borderStyle: 'dashed', borderColor: '#94A3B8', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}
                  >
                    <Text style={{ fontSize: 11, fontWeight: '600', color: '#334155' }}>
                      {uploadingImage ? 'Uploading bill photo...' : 'No bill photo attached yet'}
                    </Text>
                    <Text style={{ fontSize: 11, fontWeight: '700', color: '#0A192F' }}>+ Upload Photo</Text>
                  </TouchableOpacity>
                )}

                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <Text style={{ fontSize: 12, fontWeight: '700', color: '#0F172A' }}>
                    Materials Bought on This Bill (Edit Name / Qty / Amt)
                  </Text>
                  <TouchableOpacity
                    onPress={() =>
                      setAlterBillForm((prev) => ({
                        ...prev,
                        boughtItems: [
                          ...(prev.boughtItems || []),
                          {
                            category: 'Spare Parts',
                            customCategory: '',
                            variety: '',
                            itemName: '',
                            quantity: '1',
                            amount: '0',
                          },
                        ],
                      }))
                    }
                    style={{
                      backgroundColor: '#EEF2FF',
                      paddingHorizontal: 9,
                      paddingVertical: 4,
                      borderRadius: 7,
                      borderWidth: 1,
                      borderColor: '#6366F1',
                    }}
                  >
                    <Text style={{ fontSize: 11, fontWeight: '700', color: '#3730A3' }}>+ Add Item</Text>
                  </TouchableOpacity>
                </View>

                {alterBillForm.boughtItems.length > 0 ? (
                  <View style={{ borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 10, overflow: 'hidden', marginBottom: 10 }}>
                    <View style={{ flexDirection: 'row', backgroundColor: '#0A192F', paddingVertical: 7, paddingHorizontal: 8 }}>
                      <Text style={{ flex: 2, fontSize: 10.5, fontWeight: '700', color: '#FFFFFF' }}>Material Bought (Editable)</Text>
                      <Text style={{ width: 52, fontSize: 10.5, fontWeight: '700', color: '#FFFFFF', textAlign: 'center' }}>Qty</Text>
                      <Text style={{ width: 84, fontSize: 10.5, fontWeight: '700', color: '#FFFFFF', textAlign: 'right' }}>Amt (₹)</Text>
                      <Text style={{ width: 68, fontSize: 10.5, fontWeight: '700', color: '#C6A96B', textAlign: 'right' }}>Return</Text>
                    </View>
                    {alterBillForm.boughtItems.map((bi, idx) => {
                      const label = bi.itemName || bi.variety || bi.category;
                      const updateBoughtItem = (patch) => {
                        setAlterBillForm((prev) => {
                          const nextBought = prev.boughtItems.map((x, i) => (i === idx ? { ...x, ...patch } : x));
                          const newSum = nextBought.reduce((s, x) => s + (Math.max(0, Number(x.amount) || 0)), 0);
                          return {
                            ...prev,
                            boughtItems: nextBought,
                            grossAmount: newSum > 0 ? String(newSum) : prev.grossAmount,
                          };
                        });
                      };
                      return (
                        <View
                          key={idx}
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            gap: 6,
                            paddingVertical: 6,
                            paddingHorizontal: 8,
                            backgroundColor: idx % 2 === 0 ? '#FFFFFF' : '#F8FAFC',
                            borderTopWidth: 1,
                            borderTopColor: '#E2E8F0',
                          }}
                        >
                          <View style={{ flex: 2 }}>
                            <InputField
                              value={bi.itemName}
                              onChangeText={(v) => updateBoughtItem({ itemName: v })}
                              placeholder="Material name"
                            />
                          </View>
                          <View style={{ width: 52 }}>
                            <InputField
                              value={String(bi.quantity ?? '1')}
                              onChangeText={(v) => updateBoughtItem({ quantity: v })}
                              keyboardType="numeric"
                            />
                          </View>
                          <View style={{ width: 84 }}>
                            <InputField
                              value={String(bi.amount ?? '0')}
                              onChangeText={(v) => updateBoughtItem({ amount: v })}
                              keyboardType="numeric"
                              placeholder="0"
                            />
                          </View>
                          <View style={{ width: 68, alignItems: 'flex-end', paddingBottom: 8 }}>
                            <TouchableOpacity
                              onPress={() =>
                                setAlterBillForm((prev) => ({
                                  ...prev,
                                  returnedItems: [
                                    ...(prev.returnedItems || []),
                                    {
                                      itemName: label,
                                      quantity: '1',
                                      amount: String(bi.unitPrice || bi.amount || 0),
                                      returnedAt: new Date().toISOString().slice(0, 10),
                                      note: '',
                                    },
                                  ],
                                }))
                              }
                              style={{ backgroundColor: '#FEF3C7', paddingHorizontal: 7, paddingVertical: 5, borderRadius: 5, borderWidth: 1, borderColor: '#F59E0B' }}
                            >
                              <Text style={{ fontSize: 10, fontWeight: '700', color: '#92400E' }}>+ Return</Text>
                            </TouchableOpacity>
                          </View>
                        </View>
                      );
                    })}
                  </View>
                ) : null}

                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <Text style={{ fontSize: 12, fontWeight: '700', color: '#0F172A' }}>
                    Returned Materials to Vendor
                  </Text>
                  <TouchableOpacity
                    onPress={() =>
                      setAlterBillForm((prev) => ({
                        ...prev,
                        returnedItems: [
                          ...(prev.returnedItems || []),
                          {
                            itemName: '',
                            quantity: '1',
                            amount: '',
                            returnedAt: new Date().toISOString().slice(0, 10),
                            note: '',
                          },
                        ],
                      }))
                    }
                    style={{
                      backgroundColor: '#FEF3C7',
                      paddingHorizontal: 9,
                      paddingVertical: 4,
                      borderRadius: 7,
                      borderWidth: 1,
                      borderColor: '#F59E0B',
                    }}
                  >
                    <Text style={{ fontSize: 11, fontWeight: '700', color: '#92400E' }}>+ Add Return</Text>
                  </TouchableOpacity>
                </View>

                {(alterBillForm.returnedItems || []).length > 0 ? (
                  <View style={{ borderWidth: 1, borderColor: '#FDE68A', borderRadius: 10, overflow: 'hidden', marginBottom: 10, backgroundColor: '#FFFBEB' }}>
                    <View style={{ flexDirection: 'row', backgroundColor: '#FEF3C7', paddingVertical: 6, paddingHorizontal: 8 }}>
                      <Text style={{ flex: 2, fontSize: 10.5, fontWeight: '700', color: '#92400E' }}>Returned Material</Text>
                      <Text style={{ width: 52, fontSize: 10.5, fontWeight: '700', color: '#92400E', textAlign: 'center' }}>Qty</Text>
                      <Text style={{ width: 82, fontSize: 10.5, fontWeight: '700', color: '#92400E', textAlign: 'right' }}>Return (₹)</Text>
                      <Text style={{ width: 102, fontSize: 10.5, fontWeight: '700', color: '#92400E', textAlign: 'center' }}>Return Date</Text>
                      <Text style={{ width: 28 }} />
                    </View>
                    {(alterBillForm.returnedItems || []).map((ri, idx) => (
                      <View
                        key={idx}
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          gap: 6,
                          paddingVertical: 6,
                          paddingHorizontal: 8,
                          borderTopWidth: 1,
                          borderTopColor: '#FDE68A',
                        }}
                      >
                        <View style={{ flex: 2 }}>
                          <InputField
                            value={ri.itemName}
                            onChangeText={(v) =>
                              setAlterBillForm((prev) => ({
                                ...prev,
                                returnedItems: prev.returnedItems.map((x, i) => (i === idx ? { ...x, itemName: v } : x)),
                              }))
                            }
                            placeholder="Material name"
                          />
                        </View>
                        <View style={{ width: 52 }}>
                          <InputField
                            value={ri.quantity}
                            onChangeText={(v) =>
                              setAlterBillForm((prev) => ({
                                ...prev,
                                returnedItems: prev.returnedItems.map((x, i) => (i === idx ? { ...x, quantity: v } : x)),
                              }))
                            }
                            keyboardType="numeric"
                          />
                        </View>
                        <View style={{ width: 82 }}>
                          <InputField
                            value={ri.amount}
                            onChangeText={(v) =>
                              setAlterBillForm((prev) => ({
                                ...prev,
                                returnedItems: prev.returnedItems.map((x, i) => (i === idx ? { ...x, amount: v } : x)),
                              }))
                            }
                            keyboardType="numeric"
                            placeholder="0"
                          />
                        </View>
                        <View style={{ width: 102 }}>
                          <InputField
                            value={ri.returnedAt || ''}
                            onChangeText={(v) =>
                              setAlterBillForm((prev) => ({
                                ...prev,
                                returnedItems: prev.returnedItems.map((x, i) => (i === idx ? { ...x, returnedAt: v } : x)),
                              }))
                            }
                            placeholder="YYYY-MM-DD"
                          />
                        </View>
                        <TouchableOpacity
                          onPress={() =>
                            setAlterBillForm((prev) => ({
                              ...prev,
                              returnedItems: prev.returnedItems.filter((_, i) => i !== idx),
                            }))
                          }
                          style={{ width: 24, alignItems: 'center', paddingBottom: 8 }}
                        >
                          <Ionicons name="trash-outline" size={16} color="#DC2626" />
                        </TouchableOpacity>
                      </View>
                    ))}
                  </View>
                ) : null}

                {/* Live Bill Summary Cards */}
                <View style={{ flexDirection: 'row', gap: 8, marginBottom: 10 }}>
                  <View style={{ flex: 1, backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 8, padding: 8 }}>
                    <Text style={{ fontSize: 10, fontWeight: '600', color: '#475569' }}>Bill Amount</Text>
                    <Text style={{ fontSize: 14, fontWeight: '800', color: '#0A192F' }}>₹{alterNetNum}</Text>
                    {alterReturnNum > 0 ? (
                      <Text style={{ fontSize: 9.5, fontWeight: '600', color: '#DC2626' }}>
                        Gross ₹{alterGrossNum} − Ret ₹{alterReturnNum}
                      </Text>
                    ) : null}
                  </View>
                  <View style={{ flex: 1, backgroundColor: '#ECFDF5', borderWidth: 1, borderColor: '#A7F3D0', borderRadius: 8, padding: 8 }}>
                    <Text style={{ fontSize: 10, fontWeight: '600', color: '#047857' }}>Total Paid</Text>
                    <Text style={{ fontSize: 14, fontWeight: '800', color: '#059669' }}>₹{alterPaidNum}</Text>
                    {alterTodaySettleNum > 0 ? (
                      <Text style={{ fontSize: 9.5, fontWeight: '600', color: '#047857' }}>
                        Earlier ₹{alterSettledEntriesSum} + Today ₹{alterTodaySettleNum}
                      </Text>
                    ) : null}
                  </View>
                  <View
                    style={{
                      flex: 1,
                      backgroundColor: alterPendingNum > 0 ? '#FEF2F2' : '#ECFDF5',
                      borderWidth: 1,
                      borderColor: alterPendingNum > 0 ? '#FECACA' : '#A7F3D0',
                      borderRadius: 8,
                      padding: 8,
                    }}
                  >
                    <Text style={{ fontSize: 10, fontWeight: '600', color: alterPendingNum > 0 ? '#B91C1C' : '#047857' }}>
                      Balance Due
                    </Text>
                    <Text style={{ fontSize: 14, fontWeight: '800', color: alterPendingNum > 0 ? '#DC2626' : '#059669' }}>
                      ₹{alterPendingNum}
                    </Text>
                  </View>
                </View>

                <View style={{ flexDirection: 'row', gap: 10, marginBottom: 8 }}>
                  <View style={{ flex: 1 }}>
                    <InputField
                      label="Total Bill Amount (₹)"
                      value={alterBillForm.grossAmount}
                      onChangeText={(v) => setAlterBillForm((prev) => ({ ...prev, grossAmount: v }))}
                      keyboardType="numeric"
                    />
                  </View>
                </View>

                {/* Pay Due Today */}
                <View style={{ backgroundColor: '#ECFDF5', borderWidth: 1.5, borderColor: '#10B981', borderRadius: 10, padding: 10, marginBottom: 10 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <Text style={{ fontSize: 12, fontWeight: '800', color: '#065F46' }}>
                      Pay Due Today (₹)
                    </Text>
                    {Math.max(0, alterNetNum - alterSettledEntriesSum) > 0 ? (
                      <TouchableOpacity
                        onPress={() =>
                          setAlterBillForm((prev) => ({
                            ...prev,
                            newSettleAmount: String(Math.max(0, alterNetNum - alterSettledEntriesSum)),
                          }))
                        }
                        style={{ backgroundColor: '#059669', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 }}
                      >
                        <Text style={{ fontSize: 10, fontWeight: '700', color: '#FFFFFF' }}>
                          Pay Full Due (₹{Math.max(0, alterNetNum - alterSettledEntriesSum)})
                        </Text>
                      </TouchableOpacity>
                    ) : null}
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}>
                    <View style={{ flex: 1.2 }}>
                      <InputField
                        label="Pay Amount (₹)"
                        value={alterBillForm.newSettleAmount}
                        onChangeText={(v) => setAlterBillForm((prev) => ({ ...prev, newSettleAmount: v }))}
                        keyboardType="numeric"
                        placeholder="e.g. 10000"
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <InputField
                        label="Date"
                        value={alterBillForm.newSettleDate}
                        onChangeText={(v) => setAlterBillForm((prev) => ({ ...prev, newSettleDate: v }))}
                        placeholder="YYYY-MM-DD"
                      />
                    </View>
                    <TouchableOpacity
                      onPress={() => {
                        const opts = ['Cash', 'GPay', 'UPI', 'Card', 'Bank Transfer'];
                        const nextMethod = opts[(opts.indexOf(alterBillForm.newSettleMethod || 'Cash') + 1) % opts.length];
                        setAlterBillForm((prev) => ({ ...prev, newSettleMethod: nextMethod }));
                      }}
                      style={{
                        width: 82,
                        paddingVertical: 9,
                        borderRadius: 8,
                        backgroundColor: '#FFFFFF',
                        borderWidth: 1,
                        borderColor: '#10B981',
                        alignItems: 'center',
                        marginBottom: 8,
                      }}
                    >
                      <Text style={{ fontSize: 11, fontWeight: '700', color: '#065F46' }}>
                        {alterBillForm.newSettleMethod || 'Cash'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Previous Payments History */}
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 2, marginBottom: 6 }}>
                  <Text style={{ fontSize: 12, fontWeight: '700', color: '#0F172A' }}>
                    Previous Payments ({(alterBillForm.paymentEntries || []).length})
                  </Text>
                  <TouchableOpacity
                    onPress={() =>
                      setAlterBillForm((prev) => ({
                        ...prev,
                        paymentEntries: [
                          ...(prev.paymentEntries || []),
                          {
                            amount: '',
                            paymentDate: new Date().toISOString().slice(0, 10),
                            paymentMethod: 'Cash',
                            note: '',
                          },
                        ],
                      }))
                    }
                    style={{
                      backgroundColor: '#ECFDF5',
                      paddingHorizontal: 9,
                      paddingVertical: 4,
                      borderRadius: 7,
                      borderWidth: 1,
                      borderColor: '#10B981',
                    }}
                  >
                    <Text style={{ fontSize: 11, fontWeight: '700', color: '#047857' }}>+ Add Settlement</Text>
                  </TouchableOpacity>
                </View>

                {(alterBillForm.paymentEntries || []).length > 0 ? (
                  <View style={{ borderWidth: 1, borderColor: '#A7F3D0', borderRadius: 10, overflow: 'hidden', marginBottom: 10, backgroundColor: '#F0FDF4' }}>
                    <View style={{ flexDirection: 'row', backgroundColor: '#DCFCE7', paddingVertical: 6, paddingHorizontal: 8 }}>
                      <Text style={{ flex: 1, fontSize: 10.5, fontWeight: '700', color: '#166534' }}>Settle Amt (₹)</Text>
                      <Text style={{ width: 104, fontSize: 10.5, fontWeight: '700', color: '#166534', textAlign: 'center' }}>Date</Text>
                      <Text style={{ width: 88, fontSize: 10.5, fontWeight: '700', color: '#166534', textAlign: 'center' }}>Method</Text>
                      <Text style={{ width: 26 }} />
                    </View>
                    {(alterBillForm.paymentEntries || []).map((pe, pIdx) => (
                      <View
                        key={pIdx}
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          gap: 6,
                          paddingVertical: 6,
                          paddingHorizontal: 8,
                          borderTopWidth: 1,
                          borderTopColor: '#BBF7D0',
                        }}
                      >
                        <View style={{ flex: 1 }}>
                          <InputField
                            value={pe.amount}
                            onChangeText={(v) =>
                              setAlterBillForm((prev) => ({
                                ...prev,
                                paymentEntries: prev.paymentEntries.map((x, i) => (i === pIdx ? { ...x, amount: v } : x)),
                              }))
                            }
                            keyboardType="numeric"
                            placeholder="e.g. 2000"
                          />
                        </View>
                        <View style={{ width: 104 }}>
                          <InputField
                            value={pe.paymentDate || ''}
                            onChangeText={(v) =>
                              setAlterBillForm((prev) => ({
                                ...prev,
                                paymentEntries: prev.paymentEntries.map((x, i) => (i === pIdx ? { ...x, paymentDate: v } : x)),
                              }))
                            }
                            placeholder="YYYY-MM-DD"
                          />
                        </View>
                        <TouchableOpacity
                          onPress={() => {
                            const opts = ['Cash', 'GPay', 'UPI', 'Card', 'Bank Transfer'];
                            const nextMethod = opts[(opts.indexOf(pe.paymentMethod || 'Cash') + 1) % opts.length];
                            setAlterBillForm((prev) => ({
                              ...prev,
                              paymentEntries: prev.paymentEntries.map((x, i) =>
                                i === pIdx ? { ...x, paymentMethod: nextMethod } : x
                              ),
                            }));
                          }}
                          style={{
                            width: 88,
                            paddingVertical: 8,
                            borderRadius: 8,
                            backgroundColor: '#FFFFFF',
                            borderWidth: 1,
                            borderColor: '#CBD5E1',
                            alignItems: 'center',
                            marginBottom: 8,
                          }}
                        >
                          <Text style={{ fontSize: 11, fontWeight: '700', color: '#0A192F' }}>
                            {pe.paymentMethod || 'Cash'}
                          </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          onPress={() =>
                            setAlterBillForm((prev) => ({
                              ...prev,
                              paymentEntries: prev.paymentEntries.filter((_, i) => i !== pIdx),
                            }))
                          }
                          style={{ width: 24, alignItems: 'center', paddingBottom: 8 }}
                        >
                          <Ionicons name="trash-outline" size={16} color="#DC2626" />
                        </TouchableOpacity>
                      </View>
                    ))}
                  </View>
                ) : (
                  <View style={{ backgroundColor: '#F8FAFC', padding: 8, borderRadius: 8, borderWidth: 1, borderColor: '#E2E8F0', marginBottom: 10 }}>
                    <Text style={{ fontSize: 11, fontWeight: '500', color: '#475569' }}>
                      No settlement payments added yet. Tap "+ Add Settlement" to record ₹2000 or any installment paid.
                    </Text>
                  </View>
                )}

                <View style={{ backgroundColor: '#0A192F', borderRadius: 10, padding: 12, marginTop: 4, marginBottom: 6 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 3 }}>
                    <Text style={{ fontSize: 11.5, fontWeight: '600', color: '#E2E8F0' }}>Total Bill Amount</Text>
                    <Text style={{ fontSize: 11.5, fontWeight: '700', color: '#FFFFFF' }}>₹{alterGrossNum}</Text>
                  </View>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 3 }}>
                    <Text style={{ fontSize: 11.5, fontWeight: '600', color: '#FCA5A5' }}>Returned Products (-)</Text>
                    <Text style={{ fontSize: 11.5, fontWeight: '700', color: '#FCA5A5' }}>-₹{alterReturnNum}</Text>
                  </View>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: '#334155', paddingTop: 5, marginTop: 3, marginBottom: 3 }}>
                    <Text style={{ fontSize: 12, fontWeight: '700', color: '#C6A96B' }}>Net Bill (Bill − Return)</Text>
                    <Text style={{ fontSize: 12.5, fontWeight: '800', color: '#FFFFFF' }}>₹{alterNetNum}</Text>
                  </View>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 3 }}>
                    <Text style={{ fontSize: 11.5, fontWeight: '600', color: '#6EE7B7' }}>
                      Total Paid ({alterTodaySettleNum > 0 ? `Earlier ₹${alterSettledEntriesSum} + Today ₹${alterTodaySettleNum}` : 'All Payments'})
                    </Text>
                    <Text style={{ fontSize: 11.5, fontWeight: '700', color: '#34D399' }}>-₹{alterPaidNum}</Text>
                  </View>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: '#334155', paddingTop: 6, marginTop: 3 }}>
                    <Text style={{ fontSize: 13, fontWeight: '800', color: '#FFFFFF' }}>Balance Due</Text>
                    <Text style={{ fontSize: 14.5, fontWeight: '800', color: alterPendingNum > 0 ? '#FB7185' : '#34D399' }}>
                      ₹{alterPendingNum}{alterPendingNum === 0 ? ' (Paid)' : ''}
                    </Text>
                  </View>
                </View>
              </>
            )}
          </View>
        ) : (
          <>
            {!editingId || vendorMode === 'edit_vendor' ? (
              <View style={{ marginBottom: 10 }}>
                <Text style={{ fontSize: 12, fontWeight: '600', color: '#0F172A', marginBottom: 6 }}>
                  Vendor Details
                </Text>
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <View style={{ flex: 1 }}>
                    <InputField
                      label="Vendor / Shop Name"
                      value={form.fullName}
                      onChangeText={(v) => setForm({ ...form, fullName: v })}
                      placeholder="e.g. Sri Balaji Spares"
                      required
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <InputField
                      label="Phone Number"
                      value={form.phone}
                      onChangeText={(v) => setForm({ ...form, phone: v })}
                      keyboardType="phone-pad"
                      required
                    />
                  </View>
                </View>
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <View style={{ flex: 1 }}>
                    <InputField
                      label="ID / GST Number"
                      value={form.identificationNumber}
                      onChangeText={(v) => setForm({ ...form, identificationNumber: v })}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <InputField
                      label="Address / Market"
                      value={form.address}
                      onChangeText={(v) => setForm({ ...form, address: v })}
                    />
                  </View>
                </View>
                <InputField
                  label="Notes"
                  value={form.notes}
                  onChangeText={(v) => setForm({ ...form, notes: v })}
                  placeholder="Optional vendor notes"
                />
              </View>
            ) : null}

            {(!editingId || vendorMode === 'add_bill') && isAdmin ? (
              <View
                style={{
                  borderTopWidth: !editingId ? 1 : 0,
                  borderTopColor: '#E2E8F0',
                  paddingTop: !editingId ? 10 : 0,
                  marginBottom: 12,
                }}
              >
                <Text style={{ fontSize: 12, fontWeight: '600', color: '#0F172A', marginBottom: 8 }}>
                  Purchase Bill & Materials
                </Text>

                <VendorBillItemsForm
                  items={form.billItems}
                  onChangeItems={handleBillItemsChange}
                />

                <View style={{ flexDirection: 'row', gap: 10, marginTop: 4 }}>
                  <View style={{ flex: 1 }}>
                    <InputField
                      label="IMEI Number"
                      value={form.billNumber}
                      onChangeText={(v) => setForm({ ...form, billNumber: v })}
                      placeholder="e.g. 15-digit IMEI"
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <InputField
                      label="Total Bill Amount (₹)"
                      value={form.totalAmount}
                      onChangeText={(v) => setForm({ ...form, totalAmount: v })}
                      keyboardType="numeric"
                      required
                    />
                  </View>
                </View>
                <Text style={{ fontSize: 11.5, fontWeight: '600', color: '#0F172A', marginBottom: 5 }}>
                  Bill Payment Status
                </Text>
                <View style={{ flexDirection: 'row', gap: 8, marginBottom: 10 }}>
                  {[
                    ['Pending', 'Pending (Unpaid)'],
                    ['Partial', 'Partial Paid'],
                    ['Paid', 'Paid'],
                  ].map(([stKey, stLabel]) => {
                    const active = form.billPaymentStatus === stKey;
                    return (
                      <TouchableOpacity
                        key={stKey}
                        onPress={() => {
                          const billTot =
                            Number(form.totalAmount) > 0
                              ? Number(form.totalAmount)
                              : form.billItems.reduce((acc, it) => acc + (Number(it.amount) || 0), 0);
                          setForm((prev) => ({
                            ...prev,
                            billPaymentStatus: stKey,
                            paidAmount:
                              stKey === 'Paid'
                                ? String(billTot || 0)
                                : stKey === 'Pending'
                                ? '0'
                                : prev.paidAmount === '0' || prev.paidAmount === String(billTot)
                                ? ''
                                : prev.paidAmount,
                          }));
                        }}
                        style={{
                          flex: 1,
                          paddingVertical: 7,
                          borderRadius: 8,
                          borderWidth: 1.5,
                          alignItems: 'center',
                          backgroundColor: active
                            ? stKey === 'Paid'
                              ? '#059669'
                              : stKey === 'Partial'
                              ? '#D97706'
                              : '#0A192F'
                            : '#FFFFFF',
                          borderColor: active
                            ? stKey === 'Paid'
                              ? '#059669'
                              : stKey === 'Partial'
                              ? '#D97706'
                              : '#0A192F'
                            : '#CBD5E1',
                        }}
                      >
                        <Text
                          style={{
                            fontSize: 11,
                            fontWeight: '700',
                            color: active ? '#FFFFFF' : '#334155',
                          }}
                        >
                          {stLabel}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <View style={{ flex: 1 }}>
                    <InputField
                      label="Paid Amount (₹)"
                      value={form.paidAmount}
                      onChangeText={(v) => {
                        const billTot =
                          Number(form.totalAmount) > 0
                            ? Number(form.totalAmount)
                            : form.billItems.reduce((acc, it) => acc + (Number(it.amount) || 0), 0);
                        const entered = Number(v) || 0;
                        const nextStatus =
                          entered <= 0
                            ? 'Pending'
                            : billTot > 0 && entered >= billTot
                            ? 'Paid'
                            : 'Partial';
                        setForm((prev) => ({
                          ...prev,
                          paidAmount: v,
                          billPaymentStatus: nextStatus,
                        }));
                      }}
                      placeholder="Enter paid ₹"
                      keyboardType="numeric"
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <DropdownSelect
                      label="Payment Method"
                      value={form.paymentMethod}
                      options={PAYMENT_METHODS}
                      onSelect={(val) => setForm({ ...form, paymentMethod: val })}
                    />
                  </View>
                </View>

                {(() => {
                  const newBillTot =
                    Number(form.totalAmount) > 0
                      ? Number(form.totalAmount)
                      : form.billItems.reduce((acc, it) => acc + (Number(it.amount) || 0), 0);
                  const newBillPaid =
                    form.billPaymentStatus === 'Paid'
                      ? newBillTot
                      : form.billPaymentStatus === 'Pending'
                      ? 0
                      : Math.min(newBillTot, Math.max(0, Number(form.paidAmount) || 0));
                  const thisBillDue = Math.max(0, newBillTot - newBillPaid);
                  const prevOldBal = selectedVendorObj?.pendingBillAmount || 0;
                  const newCombinedBal = prevOldBal + thisBillDue;
                  return (
                    <View style={{ backgroundColor: '#0A192F', borderRadius: 10, padding: 10, marginBottom: 10 }}>
                      <View style={{ flexDirection: 'row', gap: 6, marginBottom: selectedVendorObj ? 8 : 0 }}>
                        <View style={{ flex: 1, backgroundColor: '#172C48', borderRadius: 8, padding: 7 }}>
                          <Text style={{ fontSize: 9.5, color: '#94A3B8', fontWeight: '600' }}>Total Bill</Text>
                          <Text style={{ fontSize: 13, fontWeight: '800', color: '#FFFFFF', marginTop: 1 }}>
                            ₹{newBillTot}
                          </Text>
                        </View>
                        <View style={{ flex: 1, backgroundColor: '#172C48', borderRadius: 8, padding: 7 }}>
                          <Text style={{ fontSize: 9.5, color: '#6EE7B7', fontWeight: '600' }}>Paid Now</Text>
                          <Text style={{ fontSize: 13, fontWeight: '800', color: '#34D399', marginTop: 1 }}>
                            ₹{newBillPaid}
                          </Text>
                        </View>
                        <View style={{ flex: 1, backgroundColor: '#172C48', borderRadius: 8, padding: 7 }}>
                          <Text style={{ fontSize: 9.5, color: thisBillDue > 0 ? '#FCA5A5' : '#6EE7B7', fontWeight: '600' }}>
                            Due Balance
                          </Text>
                          <Text style={{ fontSize: 13, fontWeight: '800', color: thisBillDue > 0 ? '#FB7185' : '#34D399', marginTop: 1 }}>
                            ₹{thisBillDue}
                          </Text>
                        </View>
                      </View>
                      {selectedVendorObj ? (
                        <>
                          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 2 }}>
                            <Text style={{ fontSize: 11, fontWeight: '600', color: '#FDE68A' }}>Previous Old Balance</Text>
                            <Text style={{ fontSize: 11, fontWeight: '700', color: '#FDE68A' }}>₹{prevOldBal}</Text>
                          </View>
                          <View style={{ flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: '#334155', paddingTop: 5, marginTop: 3 }}>
                            <Text style={{ fontSize: 12, fontWeight: '800', color: '#C6A96B' }}>New Total Vendor Due Balance</Text>
                            <Text style={{ fontSize: 13, fontWeight: '800', color: newCombinedBal > 0 ? '#FB7185' : '#34D399' }}>
                              ₹{newCombinedBal}
                            </Text>
                          </View>
                        </>
                      ) : null}
                    </View>
                  );
                })()}

                <TouchableOpacity
                  onPress={handlePickBill}
                  disabled={uploadingImage}
                  style={{
                    borderWidth: 1.5,
                    borderStyle: 'dashed',
                    borderColor: form.billImageUrl ? '#10B981' : '#94A3B8',
                    backgroundColor: form.billImageUrl ? '#ECFDF5' : '#FFFFFF',
                    borderRadius: 10,
                    padding: 10,
                    alignItems: 'center',
                    flexDirection: 'row',
                    justifyContent: 'center',
                    gap: 7,
                  }}
                >
                  <Ionicons
                    name={form.billImageUrl ? 'checkmark-circle' : 'cloud-upload-outline'}
                    size={18}
                    color={form.billImageUrl ? '#059669' : '#0A192F'}
                  />
                  <Text
                    style={{
                      fontSize: 11.5,
                      fontWeight: '700',
                      color: form.billImageUrl ? '#065F46' : '#1E293B',
                    }}
                  >
                    {uploadingImage
                      ? 'Uploading bill image...'
                      : form.billImageUrl
                      ? 'Bill Photo Attached (Tap to change)'
                      : 'Upload Bill Photo / Receipt'}
                  </Text>
                </TouchableOpacity>
                {form.billImageUrl ? (
                  <Image
                    source={{ uri: form.billImageUrl }}
                    style={{ width: '100%', height: 130, borderRadius: 10, marginTop: 8 }}
                    resizeMode="cover"
                  />
                ) : null}
              </View>
            ) : null}
          </>
        )}

        <PrimaryButton
          title={
            editingId && vendorMode === 'alter_bill'
              ? `Save Return & Net Bill (₹${alterNetNum})`
              : editingId && vendorMode === 'add_bill'
              ? 'Save New Bill to Vendor'
              : editingId
              ? 'Update Vendor'
              : 'Save Vendor & Upload Bill'
          }
          onPress={handleSave}
          loading={saving}
        />
      </AppModal>

      {/* Web-Only Admin Excel Sheet Viewer & Exporter */}
      {Platform.OS === 'web' && isAdmin ? (
        <AppModal
          visible={excelModalVisible}
          onClose={() => setExcelModalVisible(false)}
          title="Vendors Excel Sheet (Admin Web)"
          icon="grid-outline"
        >
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <Text style={{ fontSize: 12, color: '#475569' }}>
              {vendors.length} registered vendor(s)
            </Text>
            <TouchableOpacity
              onPress={handleDownloadExcel}
              disabled={downloadingExcel}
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
                {downloadingExcel ? 'Exporting...' : 'Download .xlsx'}
              </Text>
            </TouchableOpacity>
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator>
            <View style={{ borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 8, overflow: 'hidden' }}>
              <View style={{ flexDirection: 'row', backgroundColor: '#0F172A', paddingVertical: 8, paddingHorizontal: 10 }}>
                <Text style={{ width: 95, color: '#FFF', fontSize: 11, fontWeight: '700' }}>Vendor ID</Text>
                <Text style={{ width: 150, color: '#FFF', fontSize: 11, fontWeight: '700' }}>Vendor Name</Text>
                <Text style={{ width: 110, color: '#FFF', fontSize: 11, fontWeight: '700' }}>Phone</Text>
                <Text style={{ width: 140, color: '#FFF', fontSize: 11, fontWeight: '700' }}>Categories</Text>
                <Text style={{ width: 220, color: '#FFF', fontSize: 11, fontWeight: '700' }}>Materials Bought</Text>
                <Text style={{ width: 55, color: '#FFF', fontSize: 11, fontWeight: '700' }}>Bills</Text>
                <Text style={{ width: 90, color: '#FFF', fontSize: 11, fontWeight: '700' }}>Total (₹)</Text>
                <Text style={{ width: 90, color: '#FFF', fontSize: 11, fontWeight: '700' }}>Pending (₹)</Text>
              </View>
              {vendors.map((v, idx) => (
                <View
                  key={v._id}
                  style={{
                    flexDirection: 'row',
                    paddingVertical: 8,
                    paddingHorizontal: 10,
                    backgroundColor: idx % 2 === 0 ? '#FFFFFF' : '#F8FAFC',
                    borderTopWidth: 1,
                    borderTopColor: '#E2E8F0',
                  }}
                >
                  <Text style={{ width: 95, fontSize: 11, color: '#334155' }}>{v.vendorId}</Text>
                  <Text style={{ width: 150, fontSize: 11, fontWeight: '600', color: '#0F172A' }}>{v.fullName}</Text>
                  <Text style={{ width: 110, fontSize: 11, color: '#334155' }}>{v.phone}</Text>
                  <Text style={{ width: 140, fontSize: 11, color: '#475569' }}>
                    {v.recentCategories?.join(', ') || '-'}
                  </Text>
                  <Text style={{ width: 220, fontSize: 11, color: '#475569' }} numberOfLines={2}>
                    {v.recentItemsSummary?.join(' | ') || '-'}
                  </Text>
                  <Text style={{ width: 55, fontSize: 11, color: '#0F172A' }}>{v.billCount || 0}</Text>
                  <Text style={{ width: 90, fontSize: 11, fontWeight: '700', color: '#059669' }}>
                    ₹{v.totalBillAmount || 0}
                  </Text>
                  <Text style={{ width: 90, fontSize: 11, fontWeight: '700', color: '#D97706' }}>
                    ₹{v.pendingBillAmount || 0}
                  </Text>
                </View>
              ))}
            </View>
          </ScrollView>
        </AppModal>
      ) : null}
    </ScreenWrapper>
  );
}
