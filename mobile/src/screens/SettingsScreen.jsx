import React, { useEffect, useState } from 'react';
import { Text, Alert } from 'react-native';
import apiClient, { extractErrorMessage } from '../api/client';
import { ScreenWrapper, Card, InputField, PrimaryButton, LoadingView } from '../components/UI';

export default function SettingsScreen() {
  const [form, setForm] = useState({
    shopName: '',
    address: '',
    phone: '',
    email: '',
    gstNumber: '',
    defaultTaxRate: '0',
    invoicePrefix: 'INV',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await apiClient.get('/settings');
        const s = res.data.data || {};
        setForm({
          shopName: s.shopName || '',
          address: s.address || '',
          phone: s.phone || '',
          email: s.email || '',
          gstNumber: s.gstNumber || '',
          defaultTaxRate: String(s.defaultTaxRate || 0),
          invoicePrefix: s.invoicePrefix || 'INV',
        });
      } catch (err) {
        Alert.alert('Error', extractErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      await apiClient.put('/settings', {
        ...form,
        defaultTaxRate: Number(form.defaultTaxRate) || 0,
      });
      Alert.alert('Saved', 'Shop settings updated.');
    } catch (err) {
      Alert.alert('Error', extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingView />;

  return (
    <ScreenWrapper scrollable>
      <Text className="text-lg font-bold text-slate-900 mb-3">Shop Settings</Text>
      <Card>
        <InputField label="Shop Name" value={form.shopName} onChangeText={(v) => setForm({ ...form, shopName: v })} />
        <InputField label="Address" value={form.address} onChangeText={(v) => setForm({ ...form, address: v })} />
        <InputField label="Phone" value={form.phone} onChangeText={(v) => setForm({ ...form, phone: v })} />
        <InputField label="Email" value={form.email} onChangeText={(v) => setForm({ ...form, email: v })} />
        <InputField label="GST Number" value={form.gstNumber} onChangeText={(v) => setForm({ ...form, gstNumber: v })} />
        <InputField label="Default Tax Rate (%)" value={form.defaultTaxRate} onChangeText={(v) => setForm({ ...form, defaultTaxRate: v })} keyboardType="numeric" />
        <InputField label="Invoice Prefix" value={form.invoicePrefix} onChangeText={(v) => setForm({ ...form, invoicePrefix: v })} />
        <PrimaryButton title="Save Settings" onPress={handleSave} loading={saving} />
      </Card>
    </ScreenWrapper>
  );
}
