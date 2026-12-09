import React, { useCallback, useState } from 'react';
import { View, Text, FlatList, Modal, TouchableOpacity, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import apiClient, { extractErrorMessage } from '../api/client';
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
} from '../components/UI';

export default function VendorsScreen({ navigation }) {
  const [vendors, setVendors] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    fullName: '',
    phone: '',
    alternativePhone: '',
    address: '',
    email: '',
    identificationType: 'Aadhaar',
    identificationNumber: '',
    verificationStatus: 'Pending',
    notes: '',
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

  const handleSave = async () => {
    if (!form.fullName.trim() || !form.phone.trim()) {
      Alert.alert('Validation', 'Vendor name and phone number are required.');
      return;
    }
    setSaving(true);
    try {
      await apiClient.post('/vendors', form);
      setModalVisible(false);
      setForm({
        fullName: '',
        phone: '',
        alternativePhone: '',
        address: '',
        email: '',
        identificationType: 'Aadhaar',
        identificationNumber: '',
        verificationStatus: 'Pending',
        notes: '',
      });
      fetchVendors();
    } catch (err) {
      Alert.alert('Error', extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScreenWrapper>
      <View className="px-4 pt-3 flex-1">
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <Text maxFontSizeMultiplier={1.15} style={{ fontSize: 17, fontWeight: '800', color: '#0F172A', flex: 1, marginRight: 8 }} numberOfLines={1}>
            Vendors
          </Text>
          <TouchableOpacity
            onPress={() => setModalVisible(true)}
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
            <Text maxFontSizeMultiplier={1.15} style={{ color: '#FFF', fontWeight: '700', fontSize: 12, marginLeft: 4 }}>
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
              <EmptyState title="No vendors found" subtitle="Register a vendor to record purchases." />
            }
            renderItem={({ item }) => (
              <Card onPress={() => navigation.navigate('VendorDetail', { id: item._id })}>
                <View className="flex-row justify-between items-center">
                  <View className="flex-1">
                    <Text className="text-sm font-bold text-slate-900">{item.fullName}</Text>
                    <Text className="text-xs text-slate-600 mt-0.5">{item.phone}</Text>
                    {item.identificationType ? (
                      <Text className="text-[11px] text-slate-400 mt-0.5">
                        {item.identificationType}: {item.identificationNumber}
                      </Text>
                    ) : null}
                  </View>
                  <StatusBadge status={item.verificationStatus} />
                </View>
              </Card>
            )}
          />
        )}
      </View>

      <AppModal visible={modalVisible} onClose={() => setModalVisible(false)} title="Register Vendor">
        <InputField
          label="Full Name"
          value={form.fullName}
          onChangeText={(v) => setForm({ ...form, fullName: v })}
          required
        />
        <InputField
          label="Phone Number"
          value={form.phone}
          onChangeText={(v) => setForm({ ...form, phone: v })}
          keyboardType="phone-pad"
          required
        />
        <InputField
          label="ID Number (Aadhaar / PAN)"
          value={form.identificationNumber}
          onChangeText={(v) => setForm({ ...form, identificationNumber: v })}
        />
        <InputField
          label="Address"
          value={form.address}
          onChangeText={(v) => setForm({ ...form, address: v })}
        />
        <PrimaryButton title="Save Vendor" onPress={handleSave} loading={saving} />
      </AppModal>
    </ScreenWrapper>
  );
}
