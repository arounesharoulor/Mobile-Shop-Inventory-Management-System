import React, { useCallback, useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, Alert, Switch, Platform } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import apiClient, { extractErrorMessage } from '../api/client';
import { MOBILE_MODELS, MOBILE_PROBLEMS } from '../constants/mobileCatalog';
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

export default function VendorsScreen({ navigation }) {
  const [vendors, setVendors] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editingMobileId, setEditingMobileId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    fullName: '',
    phone: '',
    alternativePhone: '',
    address: '',
    email: '',
    identificationType: 'Aadhaar',
    identificationNumber: '',
    verificationStatus: 'Verified',
    notes: '',
    includeMobile: true,
    mobileModel: '',
    customModel: '',
    imei: '',
    purchaseAmount: '',
    mobileProblem: '',
    customProblem: '',
  });

  const fetchVendors = async () => {
    try {
      const res = await apiClient.get('/vendors', { params: { search, limit: 50 } });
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
    setEditingMobileId(null);
    setForm({
      fullName: '',
      phone: '',
      alternativePhone: '',
      address: '',
      email: '',
      identificationType: 'Aadhaar',
      identificationNumber: '',
      verificationStatus: 'Verified',
      notes: '',
      includeMobile: true,
      mobileModel: '',
      customModel: '',
      imei: '',
      purchaseAmount: '',
      mobileProblem: '',
      customProblem: '',
    });
    setModalVisible(true);
  };

  const openEdit = async (v) => {
    let vendorObj = v;
    let mobileObj = v.latestMobile;
    try {
      const res = await apiClient.get(`/vendors/${v._id}`);
      const d = res.data.data;
      if (d?.vendor) vendorObj = d.vendor;
      if (!mobileObj && Array.isArray(d?.mobiles) && d.mobiles.length > 0) {
        const raw = d.mobiles[0];
        mobileObj = {
          _id: raw._id,
          fullModel: `${raw.brand} ${raw.model}`.trim(),
          imei: raw.imei,
          purchaseCost: raw.purchaseCost,
          defectDescription: raw.notes || '',
        };
      }
    } catch {
      // Fallback to list item
    }

    const isKnownModel = mobileObj?.fullModel && MOBILE_MODELS.includes(mobileObj.fullModel);
    const isKnownProblem =
      mobileObj?.defectDescription && MOBILE_PROBLEMS.includes(mobileObj.defectDescription);
    setEditingId(vendorObj._id);
    setEditingMobileId(mobileObj?._id || null);
    setForm({
      fullName: vendorObj.fullName || '',
      phone: vendorObj.phone || '',
      alternativePhone: vendorObj.alternativePhone || '',
      address: vendorObj.address || '',
      email: vendorObj.email || '',
      identificationType: vendorObj.identificationType || 'Aadhaar',
      identificationNumber: vendorObj.identificationNumber || '',
      verificationStatus: vendorObj.verificationStatus || 'Verified',
      notes: vendorObj.notes || '',
      includeMobile: Boolean(mobileObj),
      mobileModel: mobileObj ? (isKnownModel ? mobileObj.fullModel : 'Other (Custom Model)') : '',
      customModel: mobileObj && !isKnownModel ? mobileObj.fullModel || '' : '',
      imei: mobileObj?.imei || '',
      purchaseAmount: mobileObj?.purchaseCost !== undefined ? String(mobileObj.purchaseCost) : '',
      mobileProblem: mobileObj?.defectDescription
        ? isKnownProblem
          ? mobileObj.defectDescription
          : 'Other Problem'
        : '',
      customProblem: mobileObj?.defectDescription && !isKnownProblem ? mobileObj.defectDescription : '',
    });
    setModalVisible(true);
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

    const chosenModel =
      form.mobileModel === 'Other (Custom Model)' ? form.customModel.trim() : form.mobileModel;

    if (!editingId && form.includeMobile && (!chosenModel || !form.purchaseAmount)) {
      Alert.alert(
        'Mobile Details Required',
        'Please select Mobile Model and enter Purchase Cost (or turn off Vendor Mobile).'
      );
      return;
    }

    setSaving(true);
    try {
      if (editingId) {
        await apiClient.put(`/vendors/${editingId}`, {
          fullName: form.fullName,
          phone: form.phone,
          alternativePhone: form.alternativePhone,
          address: form.address,
          email: form.email,
          identificationType: form.identificationType,
          identificationNumber: form.identificationNumber,
          verificationStatus: form.verificationStatus,
          notes: form.notes,
        });
        if (editingMobileId && form.includeMobile && form.imei.trim()) {
          await apiClient.put(`/used-mobiles/${editingMobileId}`, {
            imei: form.imei.trim(),
          });
        } else if (!editingMobileId && form.includeMobile && chosenModel && form.purchaseAmount) {
          const parts = chosenModel.split(' ');
          const brand = parts[0] || 'Mobile';
          const model = parts.slice(1).join(' ') || chosenModel;
          const chosenProblem =
            form.mobileProblem === 'Other Problem' ? form.customProblem.trim() : form.mobileProblem;
          await apiClient.post('/mobile-purchases', {
            vendor: editingId,
            brand,
            model,
            imei: form.imei.trim(),
            purchaseAmount: Number(form.purchaseAmount),
            needsRepair: Boolean(chosenProblem || form.mobileProblem),
            defectDescription: chosenProblem || 'Vendor phone repair before resale',
            ownershipChecklist: {
              idProofVerified: true,
              imeiMatchesBoxOrDevice: true,
              notStolenOrBlacklisted: true,
              noFindMyOrFrpLock: true,
              sellerDeclarationSigned: true,
            },
          });
        }
        setModalVisible(false);
        fetchVendors();
        Alert.alert('Updated', 'Vendor and mobile details updated.');
        return;
      }

      const vRes = await apiClient.post('/vendors', {
        fullName: form.fullName,
        phone: form.phone,
        alternativePhone: form.alternativePhone,
        address: form.address,
        email: form.email,
        identificationType: form.identificationType,
        identificationNumber: form.identificationNumber,
        verificationStatus: form.verificationStatus,
        notes: form.notes,
      });
      const newVendor = vRes.data.data;

      if (form.includeMobile && chosenModel) {
        const parts = chosenModel.split(' ');
        const brand = parts[0] || 'Mobile';
        const model = parts.slice(1).join(' ') || chosenModel;
        const chosenProblem =
          form.mobileProblem === 'Other Problem' ? form.customProblem.trim() : form.mobileProblem;
        const needsRepair = Boolean(chosenProblem || form.mobileProblem);

        await apiClient.post('/mobile-purchases', {
          vendor: newVendor._id,
          brand,
          model,
          imei: form.imei.trim(),
          purchaseAmount: Number(form.purchaseAmount),
          needsRepair,
          defectDescription: chosenProblem || 'Vendor phone repair before resale',
          ownershipChecklist: {
            idProofVerified: true,
            imeiMatchesBoxOrDevice: true,
            notStolenOrBlacklisted: true,
            noFindMyOrFrpLock: true,
            sellerDeclarationSigned: true,
          },
        });
      }

      setModalVisible(false);
      fetchVendors();
      Alert.alert(
        'Saved',
        form.includeMobile
          ? form.mobileProblem
            ? 'Vendor & mobile saved and sent to Repair Orders (Used Mobile Repairs).'
            : 'Vendor & mobile saved and sent to Inspection Pending.'
          : 'Vendor registered successfully.'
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
            <Text style={{ fontSize: 17, fontWeight: '800', color: '#0F172A', flex: 1, marginRight: 8 }} numberOfLines={1}>
              Vendors
            </Text>
          ) : (
            <Text style={{ fontSize: 12, fontWeight: '500', color: '#64748B', flex: 1, marginRight: 8 }} numberOfLines={1}>
              Register vendors & buy phones
            </Text>
          )}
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

        <SearchBar value={search} onChangeText={setSearch} placeholder="Search vendors..." />

        {loading ? (
          <LoadingView />
        ) : (
          <FlatList
            data={vendors}
            keyExtractor={(item) => item._id}
            ListEmptyComponent={
              <EmptyState title="No vendors found" subtitle="Register a vendor and log the mobile they are selling." />
            }
            renderItem={({ item }) => (
              <Card onPress={() => navigation.navigate('VendorDetail', { id: item._id })}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <View style={{ flex: 1, marginRight: 8 }}>
                    <Text style={{ fontSize: 14, fontWeight: '700', color: '#0F172A' }}>{item.fullName}</Text>
                    <Text style={{ fontSize: 12, color: '#475569', marginTop: 2 }}>{item.phone}</Text>
                    {item.identificationType ? (
                      <Text style={{ fontSize: 11, color: '#94A3B8', marginTop: 2 }}>
                        {item.identificationType}: {item.identificationNumber || '-'}
                      </Text>
                    ) : null}
                  </View>
                  <View style={{ alignItems: 'flex-end', gap: 6 }}>
                    <StatusBadge status={item.verificationStatus} />
                    <View style={{ flexDirection: 'row', gap: 10, marginTop: 4 }}>
                      <TouchableOpacity onPress={() => openEdit(item)} style={{ padding: 4 }}>
                        <Ionicons name="create-outline" size={18} color="#2563EB" />
                      </TouchableOpacity>
                      <TouchableOpacity onPress={() => handleDelete(item)} style={{ padding: 4 }}>
                        <Ionicons name="trash-outline" size={18} color="#E11D48" />
                      </TouchableOpacity>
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
        title={editingId ? 'Edit Vendor' : 'Register Vendor & Mobile'}
        icon="business-outline"
      >
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}>
            <InputField
              label="Vendor Name"
              value={form.fullName}
              onChangeText={(v) => setForm({ ...form, fullName: v })}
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
              label="ID Number (Aadhaar/PAN)"
              value={form.identificationNumber}
              onChangeText={(v) => setForm({ ...form, identificationNumber: v })}
            />
          </View>
          <View style={{ flex: 1 }}>
            <InputField
              label="Address"
              value={form.address}
              onChangeText={(v) => setForm({ ...form, address: v })}
            />
          </View>
        </View>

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
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: form.includeMobile ? 12 : 0 }}>
            <View style={{ flex: 1, marginRight: 8 }}>
              <Text style={{ fontSize: 13, fontWeight: '700', color: '#0F172A' }}>
                Vendor Mobile for Resale
              </Text>
              <Text style={{ fontSize: 11, color: '#64748B' }}>
                Log or edit phone model, IMEI & defect
              </Text>
            </View>
            <Switch
              value={form.includeMobile}
              onValueChange={(v) => setForm({ ...form, includeMobile: v })}
            />
          </View>

          {form.includeMobile ? (
            <>
              <DropdownSelect
                label="Mobile Model"
                value={form.mobileModel}
                options={MOBILE_MODELS}
                onSelect={(val) => setForm({ ...form, mobileModel: val })}
                placeholder="Search & select mobile model"
                required
              />
              {form.mobileModel === 'Other (Custom Model)' ? (
                <InputField
                  label="Custom Model"
                  value={form.customModel}
                  onChangeText={(v) => setForm({ ...form, customModel: v })}
                  required
                />
              ) : null}
              <InputField
                label="IMEI Number (Optional — can add later)"
                value={form.imei}
                onChangeText={(v) => setForm({ ...form, imei: v })}
                placeholder="15-digit IMEI (leave blank if unknown)"
                keyboardType="numeric"
              />
              <DropdownSelect
                label="Mobile Defect / Problem (if any)"
                value={form.mobileProblem}
                options={MOBILE_PROBLEMS}
                onSelect={(val) => setForm({ ...form, mobileProblem: val })}
                placeholder="Select defect to send to Repair Orders"
              />
              {form.mobileProblem === 'Other Problem' ? (
                <InputField
                  label="Specify Other Problem"
                  value={form.customProblem}
                  onChangeText={(v) => setForm({ ...form, customProblem: v })}
                  placeholder="Describe the mobile issue"
                  required
                />
              ) : null}
              {!editingMobileId ? (
                <InputField
                  label="Purchase Cost (₹)"
                  value={form.purchaseAmount}
                  onChangeText={(v) => setForm({ ...form, purchaseAmount: v })}
                  keyboardType="numeric"
                  required
                />
              ) : null}
            </>
          ) : null}
        </View>

        <PrimaryButton
          title={editingId ? 'Update Vendor' : form.includeMobile ? 'Save Vendor & Mobile' : 'Save Vendor'}
          onPress={handleSave}
          loading={saving}
        />
      </AppModal>
    </ScreenWrapper>
  );
}
