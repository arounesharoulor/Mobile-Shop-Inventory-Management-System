import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  Alert,
  TouchableOpacity,
  Image,
  Modal,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import apiClient, { extractErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { pickAndUploadBillImage } from '../utils/imageUpload';
import VendorBillItemsForm, {
  MATERIAL_CATEGORIES,
  createEmptyBillItem,
} from '../components/VendorBillItemsForm';
import {
  ScreenWrapper,
  Card,
  StatusBadge,
  LoadingView,
  SectionHeader,
  AppModal,
  InputField,
  PrimaryButton,
  DropdownSelect,
  EmptyState,
} from '../components/UI';

const PAYMENT_METHODS = ['Cash', 'UPI', 'Card', 'Bank Transfer', 'Other'];

export default function VendorDetailScreen({ route }) {
  const { id } = route.params;
  const { isAdmin } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [billModalVisible, setBillModalVisible] = useState(false);
  const [previewImageUrl, setPreviewImageUrl] = useState(null);
  const [savingBill, setSavingBill] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  const [billForm, setBillForm] = useState({
    materialCategory: 'Accessories',
    billNumber: '',
    billItems: [createEmptyBillItem('Accessories')],
    itemsDescription: '',
    totalAmount: '',
    paidAmount: '',
    paymentMethod: 'Cash',
    billImageUrl: '',
    billImagePublicId: '',
    notes: '',
  });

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

  const openBillModal = () => {
    setBillForm({
      materialCategory: 'Accessories',
      billNumber: '',
      billItems: [createEmptyBillItem('Accessories')],
      itemsDescription: '',
      totalAmount: '',
      paidAmount: '',
      paymentMethod: 'Cash',
      billImageUrl: '',
      billImagePublicId: '',
      notes: '',
    });
    setBillModalVisible(true);
  };

  const handleBillItemsChange = (nextItems) => {
    const sum = nextItems.reduce((acc, it) => acc + (Number(it.amount) || 0), 0);
    setBillForm((prev) => ({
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
        setBillForm((prev) => ({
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

  const handleSaveBill = async () => {
    const itemsTotal = billForm.billItems.reduce((acc, it) => acc + (Number(it.amount) || 0), 0);
    const resolvedTotal = Number(billForm.totalAmount) > 0 ? Number(billForm.totalAmount) : itemsTotal;
    if (resolvedTotal <= 0) {
      Alert.alert('Validation', 'Please enter item amounts or a valid bill amount.');
      return;
    }

    setSavingBill(true);
    try {
      await apiClient.post(`/vendors/${id}/bills`, {
        materialCategory: billForm.materialCategory,
        billNumber: billForm.billNumber.trim(),
        items: billForm.billItems.map((it) => ({
          variety: it.variety,
          itemName: it.itemName || it.variety,
          quantity: Number(it.quantity) || 1,
          amount: Number(it.amount) || 0,
        })),
        itemsDescription: billForm.itemsDescription.trim(),
        totalAmount: resolvedTotal,
        paidAmount:
          billForm.paidAmount !== ''
            ? Number(billForm.paidAmount)
            : resolvedTotal,
        paymentMethod: billForm.paymentMethod,
        billImageUrl: billForm.billImageUrl,
        billImagePublicId: billForm.billImagePublicId,
        notes: billForm.notes.trim(),
      });
      setBillModalVisible(false);
      loadVendor();
      Alert.alert('Saved', 'Purchase bill uploaded and recorded.');
    } catch (err) {
      Alert.alert('Error', extractErrorMessage(err));
    } finally {
      setSavingBill(false);
    }
  };

  const handleDeleteBill = (billId) => {
    Alert.alert('Delete Bill', 'Remove this purchase bill?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await apiClient.delete(`/vendors/${id}/bills/${billId}`);
            loadVendor();
          } catch (err) {
            Alert.alert('Error', extractErrorMessage(err));
          }
        },
      },
    ]);
  };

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

  const { vendor, bills = [], purchases = [], mobiles = [], financials } = data;

  return (
    <ScreenWrapper scrollable>
      <Card>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <View style={{ flex: 1, marginRight: 8 }}>
            <Text style={{ fontSize: 16, fontWeight: '800', color: '#0F172A' }}>{vendor.fullName}</Text>
            <Text style={{ fontSize: 12, color: '#475569', marginTop: 2 }}>
              {vendor.vendorId} • {vendor.phone}
            </Text>
            {vendor.address ? (
              <Text style={{ fontSize: 11, color: '#64748B', marginTop: 3 }}>{vendor.address}</Text>
            ) : null}
            {vendor.notes ? (
              <Text style={{ fontSize: 11, color: '#64748B', marginTop: 2 }}>{vendor.notes}</Text>
            ) : null}
          </View>
          <StatusBadge status={vendor.verificationStatus} />
        </View>
      </Card>

      {isAdmin && financials ? (
        <Card style={{ backgroundColor: '#0F172A' }}>
          <Text style={{ fontSize: 11, fontWeight: '700', color: '#94A3B8', textTransform: 'uppercase', marginBottom: 8 }}>
            Vendor Purchase Financials
          </Text>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <View>
              <Text style={{ fontSize: 11, color: '#94A3B8' }}>Total Bills</Text>
              <Text style={{ fontSize: 16, fontWeight: '800', color: '#FFFFFF' }}>
                ₹{financials.totalBillAmount ?? financials.totalPurchaseAmount}
              </Text>
            </View>
            <View>
              <Text style={{ fontSize: 11, color: '#94A3B8' }}>Paid</Text>
              <Text style={{ fontSize: 16, fontWeight: '800', color: '#34D399' }}>
                ₹{financials.totalBillPaid ?? financials.totalPaidAmount}
              </Text>
            </View>
            <View>
              <Text style={{ fontSize: 11, color: '#94A3B8' }}>Pending</Text>
              <Text style={{ fontSize: 16, fontWeight: '800', color: '#FBBF24' }}>
                ₹{financials.totalBillPending ?? financials.totalPendingAmount}
              </Text>
            </View>
          </View>
        </Card>
      ) : null}

      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8, marginBottom: 6 }}>
        <Text style={{ fontSize: 14, fontWeight: '800', color: '#0F172A' }}>
          Parts & Accessories Bills ({bills.length})
        </Text>
        {isAdmin ? (
          <TouchableOpacity
            onPress={openBillModal}
            style={{
              backgroundColor: '#2563EB',
              paddingHorizontal: 12,
              paddingVertical: 7,
              borderRadius: 9,
              flexDirection: 'row',
              alignItems: 'center',
            }}
          >
            <Ionicons name="cloud-upload-outline" size={15} color="#FFF" />
            <Text style={{ color: '#FFF', fontWeight: '700', fontSize: 12, marginLeft: 5 }}>
              Upload Bill
            </Text>
          </TouchableOpacity>
        ) : null}
      </View>

      {bills.length === 0 ? (
        <EmptyState
          title="No bills uploaded yet"
          subtitle={
            isAdmin
              ? 'Tap "Upload Bill" to attach a parts or accessories purchase bill.'
              : 'Admin can upload material purchase bills here.'
          }
        />
      ) : (
        bills.map((b) => (
          <Card key={b._id}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <View style={{ flex: 1, marginRight: 10 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                  <Text style={{ fontSize: 13, fontWeight: '700', color: '#0F172A' }}>
                    {b.materialCategory || 'Parts & Accessories'}
                  </Text>
                  {b.billNumber ? (
                    <Text style={{ fontSize: 11, fontWeight: '600', color: '#2563EB' }}>
                      #{b.billNumber}
                    </Text>
                  ) : null}
                </View>
                <Text style={{ fontSize: 11, color: '#64748B', marginTop: 2 }}>
                  {new Date(b.billDate || b.createdAt).toLocaleDateString()} • {b.billId}
                </Text>
                {b.itemsDescription ? (
                  <Text style={{ fontSize: 12, color: '#334155', marginTop: 4 }}>{b.itemsDescription}</Text>
                ) : null}
                {isAdmin ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 6 }}>
                    <Text style={{ fontSize: 13, fontWeight: '800', color: '#0F172A' }}>
                      ₹{b.totalAmount}
                    </Text>
                    <StatusBadge status={b.paymentStatus} />
                    <Text style={{ fontSize: 11, color: '#64748B' }}>{b.paymentMethod}</Text>
                  </View>
                ) : null}
              </View>

              <View style={{ alignItems: 'flex-end', gap: 8 }}>
                {b.billImageUrl ? (
                  <TouchableOpacity onPress={() => setPreviewImageUrl(b.billImageUrl)}>
                    <Image
                      source={{ uri: b.billImageUrl }}
                      style={{ width: 64, height: 64, borderRadius: 8, borderWidth: 1, borderColor: '#E2E8F0' }}
                      resizeMode="cover"
                    />
                    <Text style={{ fontSize: 10, color: '#2563EB', textAlign: 'center', marginTop: 2, fontWeight: '600' }}>
                      View Bill
                    </Text>
                  </TouchableOpacity>
                ) : null}
                {isAdmin ? (
                  <TouchableOpacity onPress={() => handleDeleteBill(b._id)} style={{ padding: 4 }}>
                    <Ionicons name="trash-outline" size={16} color="#E11D48" />
                  </TouchableOpacity>
                ) : null}
              </View>
            </View>
          </Card>
        ))
      )}

      {mobiles.length > 0 ? (
        <>
          <SectionHeader title={`Legacy Purchased Mobiles (${mobiles.length})`} />
          {mobiles.map((m) => (
            <Card key={m._id}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={{ fontSize: 13, fontWeight: '700', color: '#0F172A' }}>
                  {m.brand} {m.model}
                </Text>
                <StatusBadge status={m.status} />
              </View>
              <Text style={{ fontSize: 11, color: '#64748B', marginTop: 2 }}>IMEI: {m.imei}</Text>
              {isAdmin && m.purchaseCost !== undefined ? (
                <Text style={{ fontSize: 12, fontWeight: '600', color: '#1E293B', marginTop: 2 }}>
                  Purchase Cost: ₹{m.purchaseCost}
                </Text>
              ) : null}
            </Card>
          ))}
        </>
      ) : null}

      {isAdmin && purchases.some((p) => p.pendingAmount > 0) ? (
        <>
          <SectionHeader title="Pending Vendor Balances" />
          {purchases
            .filter((p) => p.pendingAmount > 0)
            .map((p) => (
              <Card key={p._id}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <View>
                    <Text style={{ fontSize: 12, fontWeight: '700', color: '#0F172A' }}>
                      {p.brand} {p.model} ({p.purchaseId})
                    </Text>
                    <Text style={{ fontSize: 11, color: '#B45309', marginTop: 2 }}>
                      Pending: ₹{p.pendingAmount}
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => handleSettlePurchase(p._id, p.pendingAmount)}
                    style={{ backgroundColor: '#059669', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 }}
                  >
                    <Text style={{ fontSize: 11, fontWeight: '700', color: '#FFF' }}>Pay Full</Text>
                  </TouchableOpacity>
                </View>
              </Card>
            ))}
        </>
      ) : null}

      <AppModal
        visible={billModalVisible}
        onClose={() => setBillModalVisible(false)}
        title="Upload Vendor Bill"
        icon="receipt-outline"
      >
        <DropdownSelect
          label="Material Category"
          value={billForm.materialCategory}
          options={MATERIAL_CATEGORIES}
          onSelect={(val) =>
            setBillForm({
              ...billForm,
              materialCategory: val,
              billItems: [createEmptyBillItem(val)],
            })
          }
        />
        <VendorBillItemsForm
          category={billForm.materialCategory}
          items={billForm.billItems}
          onChangeItems={handleBillItemsChange}
        />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}>
            <InputField
              label="Bill Number"
              value={billForm.billNumber}
              onChangeText={(v) => setBillForm({ ...billForm, billNumber: v })}
              placeholder="e.g. INV-402"
            />
          </View>
          <View style={{ flex: 1 }}>
            <InputField
              label="Total Bill Amount (₹)"
              value={billForm.totalAmount}
              onChangeText={(v) => setBillForm({ ...billForm, totalAmount: v })}
              keyboardType="numeric"
              required
            />
          </View>
        </View>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}>
            <InputField
              label="Paid Amount (₹)"
              value={billForm.paidAmount}
              onChangeText={(v) => setBillForm({ ...billForm, paidAmount: v })}
              placeholder="Leave blank if paid full"
              keyboardType="numeric"
            />
          </View>
          <View style={{ flex: 1 }}>
            <DropdownSelect
              label="Payment Method"
              value={billForm.paymentMethod}
              options={PAYMENT_METHODS}
              onSelect={(val) => setBillForm({ ...billForm, paymentMethod: val })}
            />
          </View>
        </View>
        <InputField
          label="Items / Parts Bought"
          value={billForm.itemsDescription}
          onChangeText={(v) => setBillForm({ ...billForm, itemsDescription: v })}
          placeholder="e.g. 10x Tempered Glass, 5x Type-C Cables, 2x Displays"
        />

        <TouchableOpacity
          onPress={handlePickBill}
          disabled={uploadingImage}
          style={{
            borderWidth: 1.5,
            borderStyle: 'dashed',
            borderColor: billForm.billImageUrl ? '#10B981' : '#94A3B8',
            backgroundColor: billForm.billImageUrl ? '#ECFDF5' : '#FFFFFF',
            borderRadius: 12,
            padding: 12,
            alignItems: 'center',
            flexDirection: 'row',
            justifyContent: 'center',
            gap: 8,
            marginBottom: 12,
          }}
        >
          <Ionicons
            name={billForm.billImageUrl ? 'checkmark-circle' : 'cloud-upload-outline'}
            size={20}
            color={billForm.billImageUrl ? '#059669' : '#2563EB'}
          />
          <Text
            style={{
              fontSize: 12,
              fontWeight: '700',
              color: billForm.billImageUrl ? '#065F46' : '#1E293B',
            }}
          >
            {uploadingImage
              ? 'Uploading bill image...'
              : billForm.billImageUrl
              ? 'Bill Photo Attached (Tap to change)'
              : 'Upload Bill Photo / Receipt'}
          </Text>
        </TouchableOpacity>
        {billForm.billImageUrl ? (
          <Image
            source={{ uri: billForm.billImageUrl }}
            style={{ width: '100%', height: 150, borderRadius: 10, marginBottom: 12 }}
            resizeMode="cover"
          />
        ) : null}

        <PrimaryButton title="Save & Upload Bill" onPress={handleSaveBill} loading={savingBill} />
      </AppModal>

      <Modal visible={Boolean(previewImageUrl)} transparent animationType="fade">
        <View
          style={{
            flex: 1,
            backgroundColor: 'rgba(15, 23, 42, 0.92)',
            justifyContent: 'center',
            alignItems: 'center',
            padding: 16,
          }}
        >
          <TouchableOpacity
            onPress={() => setPreviewImageUrl(null)}
            style={{
              position: 'absolute',
              top: 40,
              right: 20,
              backgroundColor: 'rgba(255,255,255,0.2)',
              padding: 10,
              borderRadius: 20,
              zIndex: 10,
            }}
          >
            <Ionicons name="close" size={24} color="#FFF" />
          </TouchableOpacity>
          {previewImageUrl ? (
            <Image
              source={{ uri: previewImageUrl }}
              style={{ width: '100%', height: '80%' }}
              resizeMode="contain"
            />
          ) : null}
        </View>
      </Modal>
    </ScreenWrapper>
  );
}
