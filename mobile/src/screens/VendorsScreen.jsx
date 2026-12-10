import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Alert,
  Switch,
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
import VendorBillItemsForm, {
  MATERIAL_CATEGORIES,
  createEmptyBillItem,
} from '../components/VendorBillItemsForm';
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
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [excelModalVisible, setExcelModalVisible] = useState(false);
  const [downloadingExcel, setDownloadingExcel] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  const [form, setForm] = useState({
    fullName: '',
    phone: '',
    address: '',
    identificationNumber: '',
    verificationStatus: 'Verified',
    notes: '',
    includeBill: false,
    materialCategory: 'Accessories',
    billNumber: '',
    billItems: [createEmptyBillItem('Accessories')],
    itemsDescription: '',
    totalAmount: '',
    paidAmount: '',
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

  const openModal = () => {
    setEditingId(null);
    setForm({
      fullName: '',
      phone: '',
      address: '',
      identificationNumber: '',
      verificationStatus: 'Verified',
      notes: '',
      includeBill: false,
      materialCategory: 'Accessories',
      billNumber: '',
      billItems: [createEmptyBillItem('Accessories')],
      itemsDescription: '',
      totalAmount: '',
      paidAmount: '',
      paymentMethod: 'Cash',
      billImageUrl: '',
      billImagePublicId: '',
    });
    setModalVisible(true);
  };

  const openEdit = (v) => {
    setEditingId(v._id);
    setForm({
      fullName: v.fullName || '',
      phone: v.phone || '',
      address: v.address || '',
      identificationNumber: v.identificationNumber || '',
      verificationStatus: v.verificationStatus || 'Verified',
      notes: v.notes || '',
      includeBill: false,
      materialCategory: 'Accessories',
      billNumber: '',
      billItems: [createEmptyBillItem('Accessories')],
      itemsDescription: '',
      totalAmount: '',
      paidAmount: '',
      paymentMethod: 'Cash',
      billImageUrl: '',
      billImagePublicId: '',
    });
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

  const handleSave = async () => {
    if (!form.fullName.trim() || !form.phone.trim()) {
      Alert.alert('Validation', 'Vendor name and phone number are required.');
      return;
    }

    const itemsTotal = form.billItems.reduce((acc, it) => acc + (Number(it.amount) || 0), 0);
    const resolvedTotal = Number(form.totalAmount) > 0 ? Number(form.totalAmount) : itemsTotal;

    if (!editingId && isAdmin && form.includeBill && resolvedTotal <= 0) {
      Alert.alert('Bill Amount Required', 'Enter item amounts or a valid total bill amount.');
      return;
    }

    setSaving(true);
    try {
      if (editingId) {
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

      const vRes = await apiClient.post('/vendors', {
        fullName: form.fullName.trim(),
        phone: form.phone.trim(),
        address: form.address.trim(),
        identificationNumber: form.identificationNumber.trim(),
        verificationStatus: form.verificationStatus,
        notes: form.notes.trim(),
      });
      const newVendor = vRes.data.data;

      if (isAdmin && form.includeBill && resolvedTotal > 0) {
        await apiClient.post(`/vendors/${newVendor._id}/bills`, {
          materialCategory: form.materialCategory,
          billNumber: form.billNumber.trim(),
          items: form.billItems.map((it) => ({
            variety: it.variety,
            itemName: it.itemName || it.variety,
            quantity: Number(it.quantity) || 1,
            amount: Number(it.amount) || 0,
          })),
          itemsDescription: form.itemsDescription.trim(),
          totalAmount: resolvedTotal,
          paidAmount: form.paidAmount !== '' ? Number(form.paidAmount) : resolvedTotal,
          paymentMethod: form.paymentMethod,
          billImageUrl: form.billImageUrl,
          billImagePublicId: form.billImagePublicId,
        });
      }

      setModalVisible(false);
      fetchVendors();
      Alert.alert(
        'Saved',
        form.includeBill ? 'Vendor registered and material bill uploaded.' : 'Vendor registered successfully.'
      );
    } catch (err) {
      Alert.alert('Error', extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScreenWrapper>
      <View style={{ paddingHorizontal: 14, paddingTop: 10, flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          {Platform.OS === 'web' ? (
            <View style={{ flex: 1, marginRight: 8 }}>
              <Text style={{ fontSize: 17, fontWeight: '800', color: '#0F172A' }} numberOfLines={1}>
                Parts & Accessories Vendors
              </Text>
              <Text style={{ fontSize: 11, color: '#64748B' }}>
                Register suppliers, log material varieties & upload purchase bills
              </Text>
            </View>
          ) : (
            <Text style={{ fontSize: 12, fontWeight: '500', color: '#64748B', flex: 1, marginRight: 8 }} numberOfLines={1}>
              Suppliers & material bills
            </Text>
          )}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            {Platform.OS === 'web' && isAdmin ? (
              <TouchableOpacity
                onPress={() => setExcelModalVisible(true)}
                style={{
                  backgroundColor: '#059669',
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                  borderRadius: 10,
                  flexDirection: 'row',
                  alignItems: 'center',
                }}
              >
                <Ionicons name="grid-outline" size={15} color="#FFF" />
                <Text style={{ color: '#FFF', fontWeight: '700', fontSize: 12, marginLeft: 5 }}>
                  Excel Sheet
                </Text>
              </TouchableOpacity>
            ) : null}
            <TouchableOpacity
              onPress={openModal}
              style={{
                backgroundColor: '#2563EB',
                paddingHorizontal: 12,
                paddingVertical: 8,
                borderRadius: 10,
                flexDirection: 'row',
                alignItems: 'center',
              }}
            >
              <Ionicons name="add" size={16} color="#FFF" />
              <Text style={{ color: '#FFF', fontWeight: '700', fontSize: 12, marginLeft: 4 }}>
                Add Vendor
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        <SearchBar value={search} onChangeText={setSearch} placeholder="Search vendors..." />

        {loading ? (
          <LoadingView />
        ) : (
          <FlatList
            data={vendors}
            keyExtractor={(item) => item._id}
            ListEmptyComponent={
              <EmptyState
                title="No vendors found"
                subtitle="Register parts & accessories vendors and upload their purchase bills."
              />
            }
            renderItem={({ item }) => (
              <Card onPress={() => navigation.navigate('VendorDetail', { id: item._id })}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <View style={{ flex: 1, marginRight: 8 }}>
                    <Text style={{ fontSize: 14, fontWeight: '700', color: '#0F172A' }}>{item.fullName}</Text>
                    <Text style={{ fontSize: 12, color: '#475569', marginTop: 2 }}>{item.phone}</Text>
                    {item.address ? (
                      <Text style={{ fontSize: 11, color: '#64748B', marginTop: 2 }} numberOfLines={1}>
                        {item.address}
                      </Text>
                    ) : null}
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 6, flexWrap: 'wrap' }}>
                      <View
                        style={{
                          backgroundColor: '#EFF6FF',
                          paddingHorizontal: 8,
                          paddingVertical: 3,
                          borderRadius: 6,
                        }}
                      >
                        <Text style={{ fontSize: 11, fontWeight: '600', color: '#1D4ED8' }}>
                          {item.billCount || 0} {(item.billCount || 0) === 1 ? 'Bill' : 'Bills'}
                        </Text>
                      </View>
                      {isAdmin && item.totalBillAmount > 0 ? (
                        <Text style={{ fontSize: 11, fontWeight: '700', color: '#0F172A' }}>
                          Total: ₹{item.totalBillAmount}
                        </Text>
                      ) : null}
                    </View>
                  </View>
                  <View style={{ alignItems: 'flex-end', gap: 6 }}>
                    <StatusBadge status={item.verificationStatus} />
                    <View style={{ flexDirection: 'row', gap: 10, marginTop: 4 }}>
                      <TouchableOpacity onPress={() => openEdit(item)} style={{ padding: 4 }}>
                        <Ionicons name="create-outline" size={18} color="#2563EB" />
                      </TouchableOpacity>
                      {isAdmin ? (
                        <TouchableOpacity onPress={() => handleDelete(item)} style={{ padding: 4 }}>
                          <Ionicons name="trash-outline" size={18} color="#E11D48" />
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
        title={editingId ? 'Edit Vendor' : 'Register Vendor'}
        icon="business-outline"
      >
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}>
            <InputField
              label="Vendor / Shop Name"
              value={form.fullName}
              onChangeText={(v) => setForm({ ...form, fullName: v })}
              placeholder="e.g. Sri Balaji Mobile Spares"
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
          placeholder="e.g. Display, battery, cases wholesale supplier"
        />

        {!editingId && isAdmin ? (
          <View
            style={{
              backgroundColor: '#F8FAFC',
              borderWidth: 1,
              borderColor: '#E2E8F0',
              borderRadius: 14,
              padding: 12,
              marginBottom: 14,
            }}
          >
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: form.includeBill ? 12 : 0,
              }}
            >
              <View style={{ flex: 1, marginRight: 8 }}>
                <Text style={{ fontSize: 13, fontWeight: '700', color: '#0F172A' }}>
                  Upload Purchase Bill Now
                </Text>
                <Text style={{ fontSize: 11, color: '#64748B' }}>
                  Log accessories/parts varieties, quantities & bill photo
                </Text>
              </View>
              <Switch
                value={form.includeBill}
                onValueChange={(v) => setForm({ ...form, includeBill: v })}
              />
            </View>

            {form.includeBill ? (
              <>
                <DropdownSelect
                  label="Material Category"
                  value={form.materialCategory}
                  options={MATERIAL_CATEGORIES}
                  onSelect={(val) =>
                    setForm({
                      ...form,
                      materialCategory: val,
                      billItems: [createEmptyBillItem(val)],
                    })
                  }
                />

                <VendorBillItemsForm
                  category={form.materialCategory}
                  items={form.billItems}
                  onChangeItems={handleBillItemsChange}
                />

                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <View style={{ flex: 1 }}>
                    <InputField
                      label="Bill Number"
                      value={form.billNumber}
                      onChangeText={(v) => setForm({ ...form, billNumber: v })}
                      placeholder="e.g. INV-402"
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
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <View style={{ flex: 1 }}>
                    <InputField
                      label="Paid Amount (₹)"
                      value={form.paidAmount}
                      onChangeText={(v) => setForm({ ...form, paidAmount: v })}
                      placeholder="Leave blank if paid full"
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

                <TouchableOpacity
                  onPress={handlePickBill}
                  disabled={uploadingImage}
                  style={{
                    borderWidth: 1.5,
                    borderStyle: 'dashed',
                    borderColor: form.billImageUrl ? '#10B981' : '#94A3B8',
                    backgroundColor: form.billImageUrl ? '#ECFDF5' : '#FFFFFF',
                    borderRadius: 12,
                    padding: 12,
                    alignItems: 'center',
                    flexDirection: 'row',
                    justifyContent: 'center',
                    gap: 8,
                  }}
                >
                  <Ionicons
                    name={form.billImageUrl ? 'checkmark-circle' : 'cloud-upload-outline'}
                    size={20}
                    color={form.billImageUrl ? '#059669' : '#2563EB'}
                  />
                  <Text
                    style={{
                      fontSize: 12,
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
                    style={{ width: '100%', height: 140, borderRadius: 10, marginTop: 8 }}
                    resizeMode="cover"
                  />
                ) : null}
              </>
            ) : null}
          </View>
        ) : null}

        <PrimaryButton
          title={editingId ? 'Update Vendor' : form.includeBill ? 'Save Vendor & Bill' : 'Save Vendor'}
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
                <Text style={{ width: 200, color: '#FFF', fontSize: 11, fontWeight: '700' }}>Recent Materials</Text>
                <Text style={{ width: 65, color: '#FFF', fontSize: 11, fontWeight: '700' }}>Bills</Text>
                <Text style={{ width: 95, color: '#FFF', fontSize: 11, fontWeight: '700' }}>Total (₹)</Text>
                <Text style={{ width: 95, color: '#FFF', fontSize: 11, fontWeight: '700' }}>Pending (₹)</Text>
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
                  <Text style={{ width: 200, fontSize: 11, color: '#475569' }} numberOfLines={2}>
                    {v.recentItemsSummary?.join(' | ') || '-'}
                  </Text>
                  <Text style={{ width: 65, fontSize: 11, color: '#0F172A' }}>{v.billCount || 0}</Text>
                  <Text style={{ width: 95, fontSize: 11, fontWeight: '700', color: '#059669' }}>
                    ₹{v.totalBillAmount || 0}
                  </Text>
                  <Text style={{ width: 95, fontSize: 11, fontWeight: '700', color: '#D97706' }}>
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
