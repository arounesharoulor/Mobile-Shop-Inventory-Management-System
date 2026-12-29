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
import VendorBillItemsForm, { createEmptyBillItem } from '../components/VendorBillItemsForm';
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
  const [editingBillId, setEditingBillId] = useState(null);
  const [previewImageUrl, setPreviewImageUrl] = useState(null);
  const [savingBill, setSavingBill] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  const [billForm, setBillForm] = useState({
    materialCategory: 'Spare Parts',
    billNumber: '',
    billItems: [createEmptyBillItem('Spare Parts')],
    itemsDescription: '',
    totalAmount: '',
    paidAmount: '0',
    billPaymentStatus: 'Pending',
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
    setEditingBillId(null);
    setBillForm({
      materialCategory: 'Spare Parts',
      billNumber: '',
      billItems: [createEmptyBillItem('Spare Parts')],
      itemsDescription: '',
      totalAmount: '',
      paidAmount: '0',
      billPaymentStatus: 'Pending',
      paymentMethod: 'Cash',
      billImageUrl: '',
      billImagePublicId: '',
      notes: '',
    });
    setBillModalVisible(true);
  };

  const openEditBillModal = (b) => {
    const gross =
      b.grossAmount !== undefined && b.grossAmount !== null
        ? b.grossAmount
        : (b.totalAmount || 0) + (b.returnedAmount || 0);
    const mappedItems =
      Array.isArray(b.items) && b.items.length > 0
        ? b.items.map((it) => ({
            category: it.category || 'Spare Parts',
            customCategory: it.customCategory || '',
            variety: it.variety || '',
            mobileModel: '',
            customModel: '',
            itemName: it.itemName || it.variety || '',
            quantity: String(it.quantity || 1),
            amount: String(it.amount || 0),
          }))
        : [createEmptyBillItem('Spare Parts')];
    setEditingBillId(b._id);
    setBillForm({
      materialCategory: b.materialCategory || 'Spare Parts',
      billNumber: b.billNumber || '',
      billItems: mappedItems,
      itemsDescription: b.itemsDescription || '',
      totalAmount: String(gross || b.totalAmount || ''),
      paidAmount: String(b.paidAmount || 0),
      billPaymentStatus: b.paymentStatus || 'Pending',
      paymentMethod: b.paymentMethod || 'Cash',
      billImageUrl: b.billImageUrl || '',
      billImagePublicId: b.billImagePublicId || '',
      notes: b.notes || '',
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
      const itemCats = Array.from(new Set(billForm.billItems.map((it) => it.category).filter(Boolean)));
      const topCat =
        itemCats.length > 1 ? 'Parts & Accessories' : itemCats[0] || 'Accessories';

      const resolvedPaid =
        billForm.billPaymentStatus === 'Paid'
          ? resolvedTotal
          : billForm.billPaymentStatus === 'Pending'
          ? 0
          : Number(billForm.paidAmount) || 0;
      const mappedItemsPayload = billForm.billItems.map((it) => {
        const chosenModel =
          it.mobileModel === 'Other (Custom Model)'
            ? it.customModel?.trim() || ''
            : it.mobileModel || '';
        const baseName = it.itemName?.trim() || it.variety || it.customCategory?.trim() || '';
        const fullName = chosenModel && !baseName.includes(`(${chosenModel})`) ? `${baseName} (${chosenModel})` : baseName;
        return {
          category: it.category,
          customCategory: it.customCategory?.trim() || '',
          variety: it.variety,
          itemName: fullName,
          quantity: Number(it.quantity) || 1,
          amount: Number(it.amount) || 0,
        };
      });

      if (billForm.billPaymentStatus === 'Partial' && resolvedPaid >= resolvedTotal) {
        setSavingBill(false);
        Alert.alert(
          'Partial Amount Check',
          `You selected Partial Paid, so Paid Amount must be less than Total Bill Amount (₹${resolvedTotal}).`
        );
        return;
      }

      if (editingBillId) {
        await apiClient.put(`/vendors/${id}/bills/${editingBillId}`, {
          billNumber: billForm.billNumber.trim(),
          items: mappedItemsPayload,
          grossAmount: resolvedTotal,
          paidAmount: resolvedPaid,
          paymentStatus: billForm.billPaymentStatus,
          paymentMethod: billForm.paymentMethod,
          billImageUrl: billForm.billImageUrl,
          billImagePublicId: billForm.billImagePublicId,
          notes: billForm.notes.trim(),
        });
      } else {
        await apiClient.post(`/vendors/${id}/bills`, {
          materialCategory: topCat,
          billNumber: billForm.billNumber.trim(),
          items: mappedItemsPayload,
          itemsDescription: billForm.itemsDescription.trim(),
          totalAmount: resolvedTotal,
          paidAmount: resolvedPaid,
          paymentStatus: billForm.billPaymentStatus,
          paymentMethod: billForm.paymentMethod,
          billImageUrl: billForm.billImageUrl,
          billImagePublicId: billForm.billImagePublicId,
          notes: billForm.notes.trim(),
        });
      }
      setBillModalVisible(false);
      setEditingBillId(null);
      loadVendor();
      Alert.alert('Saved', editingBillId ? 'Saved vendor bill updated.' : 'Purchase bill uploaded and recorded.');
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

  const handleMarkBillPaid = async (bill) => {
    try {
      await apiClient.put(`/vendors/${id}/bills/${bill._id}`, {
        paidAmount: bill.totalAmount || 0,
      });
      loadVendor();
      Alert.alert('Paid', `Bill ${bill.billId} marked as Paid.`);
    } catch (err) {
      Alert.alert('Error', extractErrorMessage(err));
    }
  };

  if (loading || !data) return <LoadingView />;

  const { vendor, bills = [], purchases = [], mobiles = [], financials } = data;
  const fmtDate = (d) => {
    if (!d) return '-';
    return new Date(d).toLocaleDateString('en-IN', {
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  return (
    <ScreenWrapper scrollable>
      <Card>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
          <View style={{ flex: 1, marginRight: 8 }}>
            <Text style={{ fontSize: 18, fontWeight: '800', color: '#0A192F' }}>{vendor.fullName}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4, flexWrap: 'wrap' }}>
              <View style={{ backgroundColor: '#F1F5F9', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 }}>
                <Text style={{ fontSize: 11, fontWeight: '700', color: '#0F172A' }}>{vendor.vendorId}</Text>
              </View>
              <View style={{ backgroundColor: '#FEF3C7', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, borderWidth: 1, borderColor: '#F59E0B' }}>
                <Text style={{ fontSize: 11, fontWeight: '700', color: '#92400E' }}>
                  Registered: {fmtDate(vendor.createdAt)}
                </Text>
              </View>
            </View>
          </View>
          <StatusBadge status={vendor.verificationStatus} />
        </View>

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, borderTopWidth: 1, borderTopColor: '#E2E8F0', paddingTop: 10 }}>
          <View style={{ minWidth: 130, flex: 1 }}>
            <Text style={{ fontSize: 10, fontWeight: '600', color: '#475569' }}>Phone</Text>
            <Text style={{ fontSize: 12.5, fontWeight: '700', color: '#0F172A' }}>{vendor.phone || '-'}</Text>
          </View>
          {vendor.alternativePhone ? (
            <View style={{ minWidth: 130, flex: 1 }}>
              <Text style={{ fontSize: 10, fontWeight: '600', color: '#475569' }}>Alt Phone</Text>
              <Text style={{ fontSize: 12.5, fontWeight: '700', color: '#0F172A' }}>{vendor.alternativePhone}</Text>
            </View>
          ) : null}
          <View style={{ minWidth: 130, flex: 1 }}>
            <Text style={{ fontSize: 10, fontWeight: '600', color: '#475569' }}>GST / ID Number</Text>
            <Text style={{ fontSize: 12.5, fontWeight: '700', color: '#0F172A' }}>{vendor.identificationNumber || '-'}</Text>
          </View>
          <View style={{ minWidth: 150, flex: 1.4 }}>
            <Text style={{ fontSize: 10, fontWeight: '600', color: '#475569' }}>Address / Market</Text>
            <Text style={{ fontSize: 12, fontWeight: '600', color: '#0F172A' }}>{vendor.address || '-'}</Text>
          </View>
        </View>
        {vendor.notes ? (
          <View style={{ marginTop: 8, backgroundColor: '#F8FAFC', padding: 8, borderRadius: 8, borderWidth: 1, borderColor: '#E2E8F0' }}>
            <Text style={{ fontSize: 11, fontWeight: '600', color: '#334155' }}>Notes: {vendor.notes}</Text>
          </View>
        ) : null}
      </Card>

      {isAdmin && financials ? (
        <Card style={{ backgroundColor: '#0A192F' }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <Text style={{ fontSize: 11, fontWeight: '700', color: '#C6A96B', textTransform: 'uppercase' }}>
              Vendor Purchase Financials ({bills.length} Bills)
            </Text>
            {bills.length > 0 ? (
              <StatusBadge
                status={
                  (financials.totalBillPending ?? 0) <= 0
                    ? 'Paid'
                    : (financials.totalBillPaid ?? 0) > 0
                    ? 'Partial'
                    : 'Pending'
                }
              />
            ) : null}
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14, justifyContent: 'space-between' }}>
            <View>
              <Text style={{ fontSize: 10.5, fontWeight: '600', color: '#E2E8F0' }}>Gross Amount</Text>
              <Text style={{ fontSize: 15, fontWeight: '800', color: '#FFFFFF' }}>
                ₹{financials.totalGrossAmount ?? financials.totalBillAmount ?? 0}
              </Text>
            </View>
            <View>
              <Text style={{ fontSize: 10.5, fontWeight: '600', color: '#FCA5A5' }}>Returned (-)</Text>
              <Text style={{ fontSize: 15, fontWeight: '800', color: '#FCA5A5' }}>
                -₹{financials.totalReturnedAmount ?? 0}
              </Text>
            </View>
            <View>
              <Text style={{ fontSize: 10.5, fontWeight: '600', color: '#C6A96B' }}>Net Total</Text>
              <Text style={{ fontSize: 15, fontWeight: '800', color: '#C6A96B' }}>
                ₹{financials.totalBillAmount ?? financials.totalPurchaseAmount ?? 0}
              </Text>
            </View>
            <View>
              <Text style={{ fontSize: 10.5, fontWeight: '600', color: '#E2E8F0' }}>Paid</Text>
              <Text style={{ fontSize: 15, fontWeight: '800', color: '#34D399' }}>
                ₹{financials.totalBillPaid ?? financials.totalPaidAmount ?? 0}
              </Text>
            </View>
            <View>
              <Text style={{ fontSize: 10.5, fontWeight: '600', color: '#E2E8F0' }}>Pending Due</Text>
              <Text style={{ fontSize: 15, fontWeight: '800', color: (financials.totalBillPending ?? 0) > 0 ? '#FB7185' : '#34D399' }}>
                ₹{financials.totalBillPending ?? financials.totalPendingAmount ?? 0}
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
              backgroundColor: '#0A192F',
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
        bills.map((b) => {
          const gross = b.grossAmount !== undefined && b.grossAmount !== null ? b.grossAmount : (b.totalAmount || 0) + (b.returnedAmount || 0);
          const retAmt = b.returnedAmount || 0;
          return (
            <Card key={b._id}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                <View style={{ flex: 1, marginRight: 10 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    <Text style={{ fontSize: 13.5, fontWeight: '800', color: '#0A192F' }}>
                      {b.materialCategory || 'Parts & Accessories'}
                    </Text>
                    {b.billNumber ? (
                      <View style={{ backgroundColor: '#EEF2FF', paddingHorizontal: 7, paddingVertical: 2, borderRadius: 5 }}>
                        <Text style={{ fontSize: 10.5, fontWeight: '700', color: '#3730A3' }}>
                          IMEI: {b.billNumber}
                        </Text>
                      </View>
                    ) : null}
                    <View style={{ backgroundColor: '#FEF3C7', paddingHorizontal: 7, paddingVertical: 2, borderRadius: 5, borderWidth: 1, borderColor: '#F59E0B' }}>
                      <Text style={{ fontSize: 10.5, fontWeight: '700', color: '#92400E' }}>
                        {fmtDate(b.billDate || b.createdAt)}
                      </Text>
                    </View>
                  </View>
                  <Text style={{ fontSize: 11, fontWeight: '500', color: '#334155', marginTop: 3 }}>
                    {b.billId}{b.uploadedBy?.name ? ` • By ${b.uploadedBy.name}` : ''}
                  </Text>
                </View>

                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  {b.billImageUrl ? (
                    <TouchableOpacity onPress={() => setPreviewImageUrl(b.billImageUrl)} style={{ alignItems: 'center' }}>
                      <Image
                        source={{ uri: b.billImageUrl }}
                        style={{ width: 56, height: 56, borderRadius: 8, borderWidth: 1, borderColor: '#CBD5E1' }}
                        resizeMode="cover"
                      />
                      <Text style={{ fontSize: 9.5, color: '#2563EB', fontWeight: '700', marginTop: 2 }}>View Bill</Text>
                    </TouchableOpacity>
                  ) : null}
                  {isAdmin ? (
                    <TouchableOpacity onPress={() => handleDeleteBill(b._id)} style={{ padding: 4 }}>
                      <Ionicons name="trash-outline" size={16} color="#E11D48" />
                    </TouchableOpacity>
                  ) : null}
                </View>
              </View>

              {Array.isArray(b.items) && b.items.length > 0 ? (
                <View style={{ borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 8, overflow: 'hidden', marginBottom: 8 }}>
                  <View style={{ flexDirection: 'row', backgroundColor: '#0A192F', paddingVertical: 6, paddingHorizontal: 8 }}>
                    <Text style={{ flex: 2, fontSize: 10.5, fontWeight: '700', color: '#FFFFFF' }}>Material Bought</Text>
                    <Text style={{ flex: 1, fontSize: 10.5, fontWeight: '700', color: '#FFFFFF' }}>Category</Text>
                    <Text style={{ width: 42, fontSize: 10.5, fontWeight: '700', color: '#FFFFFF', textAlign: 'center' }}>Qty</Text>
                    <Text style={{ width: 70, fontSize: 10.5, fontWeight: '700', color: '#FFFFFF', textAlign: 'right' }}>Amt (₹)</Text>
                  </View>
                  {b.items.map((it, i) => (
                    <View
                      key={i}
                      style={{
                        flexDirection: 'row',
                        paddingVertical: 6,
                        paddingHorizontal: 8,
                        backgroundColor: i % 2 === 0 ? '#FFFFFF' : '#F8FAFC',
                        borderTopWidth: 1,
                        borderTopColor: '#E2E8F0',
                      }}
                    >
                      <Text style={{ flex: 2, fontSize: 11, fontWeight: '600', color: '#0F172A' }}>
                        {it.itemName || it.variety || '-'}
                      </Text>
                      <Text style={{ flex: 1, fontSize: 10.5, color: '#334155' }}>
                        {it.category === 'Other' && it.customCategory ? it.customCategory : it.category}
                      </Text>
                      <Text style={{ width: 42, fontSize: 11, fontWeight: '600', color: '#0F172A', textAlign: 'center' }}>
                        {it.quantity || 1}
                      </Text>
                      <Text style={{ width: 70, fontSize: 11, fontWeight: '700', color: '#0F172A', textAlign: 'right' }}>
                        ₹{it.amount || 0}
                      </Text>
                    </View>
                  ))}
                </View>
              ) : b.itemsDescription ? (
                <Text style={{ fontSize: 12, color: '#334155', marginBottom: 8 }}>{b.itemsDescription}</Text>
              ) : null}

              {Array.isArray(b.returnedItems) && b.returnedItems.length > 0 ? (
                <View style={{ borderWidth: 1, borderColor: '#FECACA', borderRadius: 8, overflow: 'hidden', marginBottom: 8, backgroundColor: '#FEF2F2' }}>
                  <View style={{ flexDirection: 'row', backgroundColor: '#FEE2E2', paddingVertical: 5, paddingHorizontal: 8 }}>
                    <Text style={{ flex: 2, fontSize: 10.5, fontWeight: '700', color: '#991B1B' }}>Returned Material</Text>
                    <Text style={{ width: 42, fontSize: 10.5, fontWeight: '700', color: '#991B1B', textAlign: 'center' }}>Qty</Text>
                    <Text style={{ width: 105, fontSize: 10.5, fontWeight: '700', color: '#991B1B', textAlign: 'center' }}>Return Date</Text>
                    <Text style={{ width: 70, fontSize: 10.5, fontWeight: '700', color: '#991B1B', textAlign: 'right' }}>Return (₹)</Text>
                  </View>
                  {b.returnedItems.map((ri, rIdx) => (
                    <View
                      key={rIdx}
                      style={{
                        flexDirection: 'row',
                        paddingVertical: 5,
                        paddingHorizontal: 8,
                        borderTopWidth: 1,
                        borderTopColor: '#FECACA',
                      }}
                    >
                      <Text style={{ flex: 2, fontSize: 11, fontWeight: '600', color: '#7F1D1D' }}>{ri.itemName}</Text>
                      <Text style={{ width: 42, fontSize: 11, fontWeight: '600', color: '#7F1D1D', textAlign: 'center' }}>{ri.quantity || 1}</Text>
                      <Text style={{ width: 105, fontSize: 10.5, fontWeight: '600', color: '#991B1B', textAlign: 'center' }}>
                        {ri.returnedAt ? fmtDate(ri.returnedAt) : '-'}
                      </Text>
                      <Text style={{ width: 70, fontSize: 11, fontWeight: '700', color: '#DC2626', textAlign: 'right' }}>
                        -₹{ri.amount || 0}
                      </Text>
                    </View>
                  ))}
                </View>
              ) : null}

              {isAdmin ? (
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: 8,
                    paddingTop: 8,
                    borderTopWidth: 1,
                    borderTopColor: '#E2E8F0',
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                    {retAmt > 0 ? (
                      <Text style={{ fontSize: 11.5, fontWeight: '600', color: '#475569' }}>
                        Gross: ₹{gross} • Ret: -₹{retAmt}
                      </Text>
                    ) : null}
                    <Text style={{ fontSize: 13.5, fontWeight: '800', color: '#0A192F' }}>
                      Net: ₹{b.totalAmount}
                    </Text>
                    <Text style={{ fontSize: 11.5, fontWeight: '700', color: '#059669' }}>
                      Paid: ₹{b.paidAmount || 0}
                    </Text>
                    {(b.pendingAmount || 0) > 0 ? (
                      <Text style={{ fontSize: 11.5, fontWeight: '700', color: '#DC2626' }}>
                        Due: ₹{b.pendingAmount}
                      </Text>
                    ) : null}
                    <StatusBadge status={b.paymentStatus} />
                    <Text style={{ fontSize: 11, fontWeight: '600', color: '#334155' }}>{b.paymentMethod}</Text>
                  </View>
                  <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
                    <TouchableOpacity
                      onPress={() => openEditBillModal(b)}
                      style={{
                        backgroundColor: '#EEF2FF',
                        paddingHorizontal: 10,
                        paddingVertical: 5,
                        borderRadius: 7,
                        borderWidth: 1,
                        borderColor: '#6366F1',
                      }}
                    >
                      <Text style={{ fontSize: 11, fontWeight: '700', color: '#3730A3' }}>Edit Bill</Text>
                    </TouchableOpacity>
                    {(b.pendingAmount || 0) > 0 ? (
                      <TouchableOpacity
                        onPress={() => handleMarkBillPaid(b)}
                        style={{
                          backgroundColor: '#059669',
                          paddingHorizontal: 10,
                          paddingVertical: 5,
                          borderRadius: 7,
                        }}
                      >
                        <Text style={{ fontSize: 11, fontWeight: '700', color: '#FFFFFF' }}>Mark Paid</Text>
                      </TouchableOpacity>
                    ) : null}
                  </View>
                </View>
              ) : null}
            </Card>
          );
        })
      )}

      {isAdmin && financials?.payments?.length > 0 ? (
        <>
          <SectionHeader title={`Payment History (${financials.payments.length})`} />
          {financials.payments.map((p) => (
            <Card key={p._id}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <View>
                  <Text style={{ fontSize: 12.5, fontWeight: '700', color: '#0F172A' }}>
                    ₹{p.amount} • {p.paymentMethod}
                  </Text>
                  <Text style={{ fontSize: 11, color: '#334155', marginTop: 2 }}>
                    {fmtDate(p.paymentDate)}{p.notes ? ` • ${p.notes}` : ''}
                  </Text>
                </View>
                <StatusBadge status="Paid" />
              </View>
            </Card>
          ))}
        </>
      ) : null}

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
        title={editingBillId ? 'Edit Saved Vendor Bill' : 'Upload Vendor Bill'}
        icon="receipt-outline"
      >
        <VendorBillItemsForm
          items={billForm.billItems}
          onChangeItems={handleBillItemsChange}
        />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}>
            <InputField
              label="IMEI Number"
              value={billForm.billNumber}
              onChangeText={(v) => setBillForm({ ...billForm, billNumber: v })}
              placeholder="e.g. 15-digit IMEI"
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

        <Text style={{ fontSize: 11.5, fontWeight: '600', color: '#0F172A', marginBottom: 5 }}>
          Bill Payment Status
        </Text>
        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 10 }}>
          {[
            ['Pending', 'Pending (Unpaid)'],
            ['Partial', 'Partial Paid'],
            ['Paid', 'Paid'],
          ].map(([stKey, stLabel]) => {
            const active = billForm.billPaymentStatus === stKey;
            return (
              <TouchableOpacity
                key={stKey}
                onPress={() => {
                  const billTot =
                    Number(billForm.totalAmount) > 0
                      ? Number(billForm.totalAmount)
                      : billForm.billItems.reduce((acc, it) => acc + (Number(it.amount) || 0), 0);
                  setBillForm((prev) => ({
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
                <Text style={{ fontSize: 11, fontWeight: '700', color: active ? '#FFFFFF' : '#334155' }}>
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
              value={billForm.paidAmount}
              onChangeText={(v) => {
                const billTot =
                  Number(billForm.totalAmount) > 0
                    ? Number(billForm.totalAmount)
                    : billForm.billItems.reduce((acc, it) => acc + (Number(it.amount) || 0), 0);
                const entered = Number(v) || 0;
                const nextStatus =
                  entered <= 0
                    ? 'Pending'
                    : billTot > 0 && entered >= billTot
                    ? 'Paid'
                    : 'Partial';
                setBillForm((prev) => ({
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
              value={billForm.paymentMethod}
              options={PAYMENT_METHODS}
              onSelect={(val) => setBillForm({ ...billForm, paymentMethod: val })}
            />
          </View>
        </View>

        {(() => {
          const newBillTot =
            Number(billForm.totalAmount) > 0
              ? Number(billForm.totalAmount)
              : billForm.billItems.reduce((acc, it) => acc + (Number(it.amount) || 0), 0);
          const prevPendingDue = !editingBillId ? Number(financials?.totalBillPending || 0) : 0;
          const mergedPayable = prevPendingDue + newBillTot;
          const enteredPaid =
            billForm.billPaymentStatus === 'Pending'
              ? 0
              : billForm.billPaymentStatus === 'Paid'
              ? Math.max(newBillTot, Number(billForm.paidAmount) || 0)
              : Math.max(0, Number(billForm.paidAmount) || 0);
          const remainingDue = Math.max(0, mergedPayable - enteredPaid);
          const overallStatusAfter =
            remainingDue <= 0 && mergedPayable > 0
              ? 'Paid'
              : enteredPaid > 0 || (financials?.totalBillPaid || 0) > 0
              ? 'Partial'
              : 'Pending';

          return (
            <View style={{ backgroundColor: '#0A192F', borderRadius: 12, padding: 11, marginBottom: 10 }}>
              {!editingBillId && prevPendingDue > 0 ? (
                <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap', marginBottom: 8 }}>
                  {newBillTot > 0 ? (
                    <TouchableOpacity
                      onPress={() =>
                        setBillForm((p) => ({
                          ...p,
                          billPaymentStatus: 'Paid',
                          paidAmount: String(newBillTot),
                        }))
                      }
                      style={{ backgroundColor: '#172C48', borderWidth: 1, borderColor: '#C6A96B', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 }}
                    >
                      <Text style={{ fontSize: 10, fontWeight: '700', color: '#C6A96B' }}>
                        Pay New Bill (₹{newBillTot})
                      </Text>
                    </TouchableOpacity>
                  ) : null}
                  <TouchableOpacity
                    onPress={() =>
                      setBillForm((p) => ({
                        ...p,
                        billPaymentStatus: 'Paid',
                        paidAmount: String(mergedPayable),
                      }))
                    }
                    style={{ backgroundColor: '#059669', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 }}
                  >
                    <Text style={{ fontSize: 10, fontWeight: '700', color: '#FFFFFF' }}>
                      Pay Merged Full (₹{mergedPayable})
                    </Text>
                  </TouchableOpacity>
                </View>
              ) : null}

              {!editingBillId ? (
                <>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 3 }}>
                    <Text style={{ fontSize: 11, fontWeight: '600', color: '#FDE68A' }}>Previous Pending Due</Text>
                    <Text style={{ fontSize: 11.5, fontWeight: '700', color: '#FDE68A' }}>₹{prevPendingDue}</Text>
                  </View>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 3 }}>
                    <Text style={{ fontSize: 11, fontWeight: '600', color: '#E2E8F0' }}>+ Newly Bought Bill</Text>
                    <Text style={{ fontSize: 11.5, fontWeight: '700', color: '#FFFFFF' }}>+₹{newBillTot}</Text>
                  </View>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 3 }}>
                    <Text style={{ fontSize: 11, fontWeight: '700', color: '#C6A96B' }}>= Merged Total (Due + New Bill)</Text>
                    <Text style={{ fontSize: 12, fontWeight: '800', color: '#C6A96B' }}>₹{mergedPayable}</Text>
                  </View>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                    <Text style={{ fontSize: 11, fontWeight: '600', color: '#6EE7B7' }}>- Paid Now</Text>
                    <Text style={{ fontSize: 11.5, fontWeight: '700', color: '#34D399' }}>-₹{enteredPaid}</Text>
                  </View>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderTopWidth: 1, borderTopColor: '#334155', paddingTop: 6, marginTop: 2 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Text style={{ fontSize: 12, fontWeight: '800', color: '#FFFFFF' }}>Remaining Due Balance</Text>
                      <StatusBadge status={overallStatusAfter} />
                    </View>
                    <Text style={{ fontSize: 14, fontWeight: '800', color: remainingDue > 0 ? '#FB7185' : '#34D399' }}>
                      ₹{remainingDue}
                    </Text>
                  </View>
                </>
              ) : (
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  <View style={{ flex: 1, backgroundColor: '#172C48', borderRadius: 8, padding: 7 }}>
                    <Text style={{ fontSize: 9.5, color: '#94A3B8', fontWeight: '600' }}>Bill Total</Text>
                    <Text style={{ fontSize: 13, fontWeight: '800', color: '#FFFFFF', marginTop: 1 }}>₹{newBillTot}</Text>
                  </View>
                  <View style={{ flex: 1, backgroundColor: '#172C48', borderRadius: 8, padding: 7 }}>
                    <Text style={{ fontSize: 9.5, color: '#6EE7B7', fontWeight: '600' }}>Paid</Text>
                    <Text style={{ fontSize: 13, fontWeight: '800', color: '#34D399', marginTop: 1 }}>₹{Math.min(newBillTot, enteredPaid)}</Text>
                  </View>
                  <View style={{ flex: 1, backgroundColor: '#172C48', borderRadius: 8, padding: 7 }}>
                    <Text style={{ fontSize: 9.5, color: Math.max(0, newBillTot - enteredPaid) > 0 ? '#FCA5A5' : '#6EE7B7', fontWeight: '600' }}>Bill Due</Text>
                    <Text style={{ fontSize: 13, fontWeight: '800', color: Math.max(0, newBillTot - enteredPaid) > 0 ? '#FB7185' : '#34D399', marginTop: 1 }}>
                      ₹{Math.max(0, newBillTot - enteredPaid)}
                    </Text>
                  </View>
                </View>
              )}
            </View>
          );
        })()}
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
            color={billForm.billImageUrl ? '#059669' : '#0A192F'}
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
