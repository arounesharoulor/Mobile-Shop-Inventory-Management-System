import React, { useCallback, useState } from 'react';
import { View, Text, TouchableOpacity, Platform } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import apiClient, { extractErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ScreenWrapper, Card, InputField, PrimaryButton, SectionHeader } from '../components/UI';

export default function MoreMenuScreen({ navigation }) {
  const { user, isAdmin, logout, commonDivisions, updateUserLocal } = useAuth();
  const { showToast } = useToast();
  const isWeb = Platform.OS === 'web';
  const showService = isAdmin || commonDivisions?.service !== false;

  const [shopOpen, setShopOpen] = useState(true);
  const [editingShop, setEditingShop] = useState(false);
  const [savingShop, setSavingShop] = useState(false);
  const [shopForm, setShopForm] = useState({
    shopName: 'A2S Communications',
    phone: '',
    email: '',
    address: '',
    gstin: '',
    defaultTaxRate: '0',
    invoicePrefix: 'INV',
  });

  const [vaultOpen, setVaultOpen] = useState(false);
  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    email: user?.email || '',
    address: user?.address || '',
    shopNotes: user?.shopNotes || '',
  });
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [savingVault, setSavingVault] = useState(false);

  const loadProfileData = async () => {
    try {
      const [settingsRes, meRes] = await Promise.all([
        apiClient.get('/settings').catch(() => null),
        apiClient.get('/auth/me').catch(() => null),
      ]);
      if (settingsRes?.data?.data) {
        const s = settingsRes.data.data;
        setShopForm({
          shopName: s.shopName || 'A2S Communications',
          phone: s.phone || '',
          email: s.email || '',
          address: s.address || '',
          gstin: s.gstin || '',
          defaultTaxRate: String(s.defaultTaxRate ?? 0),
          invoicePrefix: s.invoicePrefix || 'INV',
        });
      }
      const me = meRes?.data?.data;
      if (me) {
        updateUserLocal(me);
        setProfileForm({
          name: me.name || '',
          phone: me.phone || '',
          email: me.email || '',
          address: me.address || '',
          shopNotes: me.shopNotes || '',
        });
      }
    } catch {
      // ignore
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadProfileData();
    }, [user?.email])
  );

  const handleSaveShopInfo = async () => {
    setSavingShop(true);
    try {
      await apiClient.put('/settings', {
        shopName: shopForm.shopName.trim(),
        phone: shopForm.phone.trim(),
        email: shopForm.email.trim(),
        address: shopForm.address.trim(),
        gstin: shopForm.gstin.trim(),
        defaultTaxRate: Number(shopForm.defaultTaxRate) || 0,
        invoicePrefix: shopForm.invoicePrefix.trim() || 'INV',
      });
      setEditingShop(false);
      showToast('Shop information updated', 'success');
      loadProfileData();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setSavingShop(false);
    }
  };

  const handleSaveVault = async () => {
    setSavingVault(true);
    try {
      const res = await apiClient.put('/auth/profile', {
        name: profileForm.name.trim(),
        phone: profileForm.phone.trim(),
        email: profileForm.email.trim(),
        address: profileForm.address.trim(),
        shopNotes: profileForm.shopNotes.trim(),
      });
      if (res?.data?.data) {
        await updateUserLocal(res.data.data);
      }
      if (currentPassword && newPassword) {
        await apiClient.put('/auth/change-password', {
          currentPassword,
          newPassword,
        });
        setCurrentPassword('');
        setNewPassword('');
      }
      showToast('Account & shop details saved to server', 'success');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setSavingVault(false);
    }
  };

  const items = [
    ...(showService
      ? [
          { label: 'Customers', sub: 'Intake & history', icon: 'people-outline', screen: 'Customers', color: '#0A192F', bg: '#F7F1E3' },
          { label: 'Inspections', sub: 'Device check', icon: 'shield-checkmark-outline', screen: 'Inspections', color: '#059669', bg: '#ECFDF5' },
        ]
      : []),
    { label: 'Stored Bills', sub: 'All generated bills', icon: 'document-text-outline', screen: 'Invoices', color: '#059669', bg: '#ECFDF5' },
    { label: 'Notifications', sub: 'Alerts & logs', icon: 'notifications-outline', screen: 'Notifications', color: '#D97706', bg: '#FFFBEB' },
    ...(isAdmin
      ? [
          { label: 'Daily Expenses', sub: 'Amounts given & bills', icon: 'wallet-outline', screen: 'Expenses', color: '#DC2626', bg: '#FEF2F2' },
          { label: 'Buy Mobile', sub: '2nd-hand intake', icon: 'phone-portrait-outline', screen: 'MobilePurchase', color: '#4F46E5', bg: '#EEF2FF' },
          { label: 'Vendors & Bills', sub: 'Suppliers & dues', icon: 'business-outline', screen: 'Vendors', color: '#0284C7', bg: '#F0F9FF' },
          { label: 'P&L Reports', sub: 'Finance & Excel', icon: 'bar-chart-outline', screen: 'Finance', color: '#7C3AED', bg: '#F5F3FF' },
        ]
      : []),
  ];

  return (
    <ScreenWrapper scrollable>
      {/* Profile Hero Card */}
      <View
        style={{
          backgroundColor: '#0A192F',
          borderRadius: 18,
          padding: 16,
          marginBottom: 14,
          borderWidth: 1,
          borderColor: '#172C48',
          flexDirection: 'row',
          alignItems: 'center',
        }}
      >
        <View
          style={{
            width: 46,
            height: 46,
            borderRadius: 14,
            backgroundColor: '#C6A96B',
            alignItems: 'center',
            justifyContent: 'center',
            marginRight: 12,
          }}
        >
          <Text style={{ fontSize: 18, fontWeight: '800', color: '#0A192F' }}>
            {(user?.name || 'A').slice(0, 1).toUpperCase()}
          </Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 10, fontWeight: '700', color: '#C6A96B', textTransform: 'uppercase', letterSpacing: 0.6 }}>
            {isAdmin ? 'Admin Console' : 'Shop Common Portal'}
          </Text>
          <Text style={{ fontSize: 16.5, fontWeight: '800', color: '#FFFFFF', marginTop: 1 }} numberOfLines={1}>
            {user?.name}
          </Text>
          <Text style={{ fontSize: 11, color: '#EAE7DF', opacity: 0.82 }} numberOfLines={1}>
            {user?.email} {user?.phone ? `• ${user.phone}` : ''}
          </Text>
        </View>
      </View>

      {/* Dropdown 1: Shop Information (Tap to expand/collapse + Edit) */}
      <Card style={{ marginBottom: 12, padding: 14 }}>
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => setShopOpen(!shopOpen)}
          style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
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
              <Ionicons name="storefront-outline" size={17} color="#9A7B3E" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 14, fontWeight: '700', color: '#0A192F' }}>Shop Information</Text>
              <Text style={{ fontSize: 11, color: '#64748B' }} numberOfLines={1}>
                {shopForm.shopName}
              </Text>
            </View>
          </View>
          <Ionicons name={shopOpen ? 'chevron-up' : 'chevron-down'} size={18} color="#0A192F" />
        </TouchableOpacity>

        {shopOpen ? (
          <View style={{ marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: '#F1EFEA' }}>
            {editingShop ? (
              <>
                <InputField
                  label="Shop Name"
                  value={shopForm.shopName}
                  onChangeText={(v) => setShopForm({ ...shopForm, shopName: v })}
                  placeholder="A2S Communications"
                />
                <InputField
                  label="Contact Phone"
                  value={shopForm.phone}
                  onChangeText={(v) => setShopForm({ ...shopForm, phone: v })}
                  placeholder="+91 ..."
                  keyboardType="phone-pad"
                />
                <InputField
                  label="Shop Email"
                  value={shopForm.email}
                  onChangeText={(v) => setShopForm({ ...shopForm, email: v })}
                  placeholder="shop@example.com"
                  keyboardType="email-address"
                />
                <InputField
                  label="Address"
                  value={shopForm.address}
                  onChangeText={(v) => setShopForm({ ...shopForm, address: v })}
                  placeholder="Shop address..."
                  multiline
                />
                <InputField
                  label="GST Number"
                  value={shopForm.gstin}
                  onChangeText={(v) => setShopForm({ ...shopForm, gstin: v })}
                  placeholder="Optional GSTIN"
                />
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <View style={{ flex: 1 }}>
                    <InputField
                      label="Default Tax Rate (%)"
                      value={shopForm.defaultTaxRate}
                      onChangeText={(v) => setShopForm({ ...shopForm, defaultTaxRate: v })}
                      placeholder="0"
                      keyboardType="numeric"
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <InputField
                      label="Invoice Prefix"
                      value={shopForm.invoicePrefix}
                      onChangeText={(v) => setShopForm({ ...shopForm, invoicePrefix: v })}
                      placeholder="INV"
                    />
                  </View>
                </View>
                <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
                  <PrimaryButton
                    title="Cancel"
                    variant="outline"
                    onPress={() => setEditingShop(false)}
                    style={{ flex: 0.4 }}
                  />
                  <PrimaryButton
                    title="Save Info"
                    icon="checkmark-outline"
                    onPress={handleSaveShopInfo}
                    loading={savingShop}
                    style={{ flex: 0.6 }}
                  />
                </View>
              </>
            ) : (
              <View style={{ gap: 10 }}>
                <View>
                  <Text style={{ fontSize: 10.5, color: '#64748B', fontWeight: '600' }}>SHOP NAME</Text>
                  <Text style={{ fontSize: 13, color: '#0A192F', fontWeight: '700', marginTop: 2 }}>
                    {shopForm.shopName || 'A2S Communications'}
                  </Text>
                </View>
                <View>
                  <Text style={{ fontSize: 10.5, color: '#64748B', fontWeight: '600' }}>CONTACT PHONE</Text>
                  <Text style={{ fontSize: 12.5, color: '#0A192F', fontWeight: '600', marginTop: 2 }}>
                    {shopForm.phone || user?.phone || 'Not set'}
                  </Text>
                </View>
                <View>
                  <Text style={{ fontSize: 10.5, color: '#64748B', fontWeight: '600' }}>SHOP EMAIL</Text>
                  <Text style={{ fontSize: 12.5, color: '#0A192F', fontWeight: '600', marginTop: 2 }}>
                    {shopForm.email || user?.email || 'Not set'}
                  </Text>
                </View>
                <View>
                  <Text style={{ fontSize: 10.5, color: '#64748B', fontWeight: '600' }}>ADDRESS</Text>
                  <Text style={{ fontSize: 12.5, color: '#0A192F', fontWeight: '500', marginTop: 2, lineHeight: 17 }}>
                    {shopForm.address || user?.address || 'Puducherry'}
                  </Text>
                </View>
                {shopForm.gstin ? (
                  <View>
                    <Text style={{ fontSize: 10.5, color: '#64748B', fontWeight: '600' }}>GST NUMBER</Text>
                    <Text style={{ fontSize: 12.5, color: '#0A192F', fontWeight: '700', marginTop: 2 }}>
                      {shopForm.gstin}
                    </Text>
                  </View>
                ) : null}
                <View style={{ flexDirection: 'row', gap: 16 }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 10.5, color: '#64748B', fontWeight: '600' }}>DEFAULT TAX (%)</Text>
                    <Text style={{ fontSize: 12.5, color: '#0A192F', fontWeight: '700', marginTop: 2 }}>
                      {shopForm.defaultTaxRate || '0'}%
                    </Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 10.5, color: '#64748B', fontWeight: '600' }}>INVOICE PREFIX</Text>
                    <Text style={{ fontSize: 12.5, color: '#0A192F', fontWeight: '700', marginTop: 2 }}>
                      {shopForm.invoicePrefix || 'INV'}
                    </Text>
                  </View>
                </View>
                {isAdmin ? (
                  <TouchableOpacity
                    onPress={() => setEditingShop(true)}
                    style={{
                      marginTop: 4,
                      backgroundColor: '#0A192F',
                      paddingVertical: 9,
                      borderRadius: 10,
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Ionicons name="create-outline" size={15} color="#C6A96B" />
                    <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '700', marginLeft: 6 }}>
                      Edit Shop Information
                    </Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            )}
          </View>
        ) : null}
      </Card>

      {/* Dropdown 2: Saved Credentials & Shop Notes */}
      <Card style={{ marginBottom: 14, padding: 14 }}>
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => setVaultOpen(!vaultOpen)}
          style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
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
              <Ionicons name="key-outline" size={17} color="#0A192F" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 14, fontWeight: '700', color: '#0A192F' }}>
                Account, Password & Shop Notes
              </Text>
              <Text style={{ fontSize: 11, color: '#64748B' }} numberOfLines={1}>
                Synced with backend • Tap to view or update
              </Text>
            </View>
          </View>
          <Ionicons name={vaultOpen ? 'chevron-up' : 'chevron-down'} size={18} color="#0A192F" />
        </TouchableOpacity>

        {vaultOpen ? (
          <View style={{ marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: '#F1EFEA' }}>
            <InputField
              label="Full Name"
              value={profileForm.name}
              onChangeText={(v) => setProfileForm({ ...profileForm, name: v })}
              placeholder="Your name"
              leftIcon="person-outline"
            />
            <InputField
              label="Phone Number"
              value={profileForm.phone}
              onChangeText={(v) => setProfileForm({ ...profileForm, phone: v })}
              placeholder="Phone number"
              keyboardType="phone-pad"
              leftIcon="call-outline"
            />
            <InputField
              label="Login Email"
              value={profileForm.email}
              onChangeText={(v) => setProfileForm({ ...profileForm, email: v })}
              placeholder="name@yourshop.com"
              keyboardType="email-address"
              leftIcon="mail-outline"
            />
            <InputField
              label="Address"
              value={profileForm.address}
              onChangeText={(v) => setProfileForm({ ...profileForm, address: v })}
              placeholder="Address"
              leftIcon="location-outline"
            />
            <InputField
              label="Other Shop Details (Wi-Fi / Bank / UPI / Notes)"
              value={profileForm.shopNotes}
              onChangeText={(v) => setProfileForm({ ...profileForm, shopNotes: v })}
              placeholder="Store UPI ID, bank details, Wi-Fi password, or notes..."
              multiline
              leftIcon="document-text-outline"
            />
            <InputField
              label="Current Password (only to change password)"
              value={currentPassword}
              onChangeText={setCurrentPassword}
              placeholder="Enter current password"
              secureTextEntry={!showPass}
              leftIcon="lock-closed-outline"
              rightElement={
                <TouchableOpacity onPress={() => setShowPass(!showPass)} style={{ padding: 4 }}>
                  <Ionicons name={showPass ? 'eye-off-outline' : 'eye-outline'} size={18} color="#64748B" />
                </TouchableOpacity>
              }
            />
            <InputField
              label="New Password (min 6 chars)"
              value={newPassword}
              onChangeText={setNewPassword}
              placeholder="Enter new password"
              secureTextEntry={!showPass}
              leftIcon="key-outline"
            />
            <PrimaryButton
              title="Save to Backend"
              icon="cloud-upload-outline"
              onPress={handleSaveVault}
              loading={savingVault}
            />
          </View>
        ) : null}
      </Card>

      {/* Quick Modules Grid */}
      <SectionHeader title="Workspace Modules" />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
        {items.map((item) => (
          <Card
            key={item.screen}
            onPress={() => navigation.navigate(item.screen)}
            style={{
              width: isWeb ? '23.8%' : '48.6%',
              padding: 13,
              borderRadius: 15,
              marginBottom: 10,
            }}
          >
            <View
              style={{
                width: 36,
                height: 36,
                borderRadius: 10,
                backgroundColor: item.bg,
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 9,
              }}
            >
              <Ionicons name={item.icon} size={18} color={item.color} />
            </View>
            <Text style={{ fontSize: 13, fontWeight: '700', color: '#0A192F' }} numberOfLines={1}>
              {item.label}
            </Text>
            <Text style={{ fontSize: 10.5, color: '#64748B', marginTop: 2 }} numberOfLines={1}>
              {item.sub}
            </Text>
          </Card>
        ))}
      </View>

      <PrimaryButton
        title="Logout"
        variant="danger"
        icon="log-out-outline"
        onPress={logout}
        style={{ marginTop: 8 }}
      />
    </ScreenWrapper>
  );
}
