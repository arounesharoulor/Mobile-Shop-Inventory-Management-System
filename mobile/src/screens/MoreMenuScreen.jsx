import React, { useCallback, useState } from 'react';
import { View, Text, TouchableOpacity, Platform } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import apiClient from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ScreenWrapper, Card, InputField, PrimaryButton, SectionHeader } from '../components/UI';

const VAULT_KEY = 'erp_shop_profile_vault';

export default function MoreMenuScreen({ navigation }) {
  const { user, isAdmin, logout, commonDivisions } = useAuth();
  const { showToast } = useToast();
  const isWeb = Platform.OS === 'web';
  const showService = isAdmin || commonDivisions?.service !== false;

  const [shopInfo, setShopInfo] = useState(null);
  const [savedEmail, setSavedEmail] = useState(user?.email || '');
  const [savedPassword, setSavedPassword] = useState('');
  const [savedNotes, setSavedNotes] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [savingVault, setSavingVault] = useState(false);

  const loadProfileData = async () => {
    try {
      const [settingsRes, vaultRaw] = await Promise.all([
        apiClient.get('/settings').catch(() => null),
        AsyncStorage.getItem(VAULT_KEY).catch(() => null),
      ]);
      if (settingsRes?.data?.data) {
        setShopInfo(settingsRes.data.data);
      }
      if (vaultRaw) {
        const v = JSON.parse(vaultRaw);
        setSavedEmail(v.email || user?.email || '');
        setSavedPassword(v.password || '');
        setSavedNotes(v.notes || '');
      } else {
        setSavedEmail(user?.email || '');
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

  const handleSaveVault = async () => {
    setSavingVault(true);
    try {
      await AsyncStorage.setItem(
        VAULT_KEY,
        JSON.stringify({
          email: savedEmail.trim(),
          password: savedPassword,
          notes: savedNotes.trim(),
        })
      );
      showToast('Shop profile & credentials saved', 'success');
    } catch {
      showToast('Failed to save profile details', 'error');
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
    { label: 'Shop Expenses', sub: 'Snacks & bills', icon: 'wallet-outline', screen: 'Expenses', color: '#E11D48', bg: '#FFF1F2' },
    { label: 'Notifications', sub: 'Alerts & logs', icon: 'notifications-outline', screen: 'Notifications', color: '#D97706', bg: '#FFFBEB' },
    ...(isAdmin
      ? [
          { label: 'Buy Mobile', sub: '2nd-hand intake', icon: 'phone-portrait-outline', screen: 'MobilePurchase', color: '#4F46E5', bg: '#EEF2FF' },
          { label: 'Vendors & Bills', sub: 'Suppliers & dues', icon: 'business-outline', screen: 'Vendors', color: '#0284C7', bg: '#F0F9FF' },
          { label: 'Stored Bills', sub: 'All invoices', icon: 'document-text-outline', screen: 'Invoices', color: '#059669', bg: '#ECFDF5' },
          { label: 'P&L Reports', sub: 'Finance & Excel', icon: 'bar-chart-outline', screen: 'Finance', color: '#7C3AED', bg: '#F5F3FF' },
          { label: 'Shop Settings', sub: 'GST & profile', icon: 'settings-outline', screen: 'Settings', color: '#0A192F', bg: '#E6ECF5' },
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
          padding: 18,
          marginBottom: 14,
          borderWidth: 1,
          borderColor: '#172C48',
          flexDirection: 'row',
          alignItems: 'center',
        }}
      >
        <View
          style={{
            width: 48,
            height: 48,
            borderRadius: 14,
            backgroundColor: '#C6A96B',
            alignItems: 'center',
            justifyContent: 'center',
            marginRight: 12,
          }}
        >
          <Text style={{ fontSize: 19, fontWeight: '800', color: '#0A192F' }}>
            {(user?.name || 'A').slice(0, 1).toUpperCase()}
          </Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 10, fontWeight: '700', color: '#C6A96B', textTransform: 'uppercase', letterSpacing: 0.6 }}>
            {isAdmin ? 'Admin Console' : 'Shop Common Portal'}
          </Text>
          <Text style={{ fontSize: 17, fontWeight: '800', color: '#FFFFFF', marginTop: 1 }} numberOfLines={1}>
            {user?.name}
          </Text>
          <Text style={{ fontSize: 11.5, color: '#EAE7DF', opacity: 0.82 }} numberOfLines={1}>
            {user?.email} {user?.phone ? `• ${user.phone}` : ''}
          </Text>
        </View>
      </View>

      {/* Shop Information Card */}
      <SectionHeader
        title="Shop Information"
        actionLabel={isAdmin ? 'Edit in Settings' : undefined}
        onAction={isAdmin ? () => navigation.navigate('Settings') : undefined}
      />
      <Card style={{ marginBottom: 14 }}>
        <View style={{ gap: 8 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ fontSize: 11.5, color: '#64748B', fontWeight: '600' }}>Shop Name</Text>
            <Text style={{ fontSize: 12.5, color: '#0A192F', fontWeight: '700' }}>
              {shopInfo?.shopName || 'A2S Communications'}
            </Text>
          </View>
          <View style={{ height: 1, backgroundColor: '#F1EFEA' }} />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ fontSize: 11.5, color: '#64748B', fontWeight: '600' }}>Contact Phone</Text>
            <Text style={{ fontSize: 12, color: '#0A192F', fontWeight: '600' }}>
              {shopInfo?.phone || user?.phone || 'Not set'}
            </Text>
          </View>
          <View style={{ height: 1, backgroundColor: '#F1EFEA' }} />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ fontSize: 11.5, color: '#64748B', fontWeight: '600' }}>Shop Email</Text>
            <Text style={{ fontSize: 12, color: '#0A192F', fontWeight: '600' }}>
              {shopInfo?.email || user?.email || 'Not set'}
            </Text>
          </View>
          <View style={{ height: 1, backgroundColor: '#F1EFEA' }} />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
            <Text style={{ fontSize: 11.5, color: '#64748B', fontWeight: '600' }}>Address</Text>
            <Text style={{ fontSize: 11.5, color: '#0A192F', fontWeight: '500', flex: 1, textAlign: 'right' }}>
              {shopInfo?.address || user?.address || 'Puducherry'}
            </Text>
          </View>
          {shopInfo?.gstin ? (
            <>
              <View style={{ height: 1, backgroundColor: '#F1EFEA' }} />
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={{ fontSize: 11.5, color: '#64748B', fontWeight: '600' }}>GSTIN</Text>
                <Text style={{ fontSize: 12, color: '#0A192F', fontWeight: '700' }}>{shopInfo.gstin}</Text>
              </View>
            </>
          ) : null}
        </View>
      </Card>

      {/* Saved Login & Shop Credentials Vault */}
      <SectionHeader title="Saved Credentials & Shop Notes" />
      <Card style={{ marginBottom: 14 }}>
        <InputField
          label="Saved Login Email"
          value={savedEmail}
          onChangeText={setSavedEmail}
          placeholder="name@yourshop.com"
          keyboardType="email-address"
          leftIcon="mail-outline"
        />
        <InputField
          label="Saved Password"
          value={savedPassword}
          onChangeText={setSavedPassword}
          placeholder="Save login password for quick reference"
          secureTextEntry={!showPass}
          leftIcon="lock-closed-outline"
          rightElement={
            <TouchableOpacity onPress={() => setShowPass(!showPass)} style={{ padding: 4 }}>
              <Ionicons name={showPass ? 'eye-off-outline' : 'eye-outline'} size={18} color="#64748B" />
            </TouchableOpacity>
          }
        />
        <InputField
          label="Other Shop Details (Wi-Fi / Bank / UPI / Notes)"
          value={savedNotes}
          onChangeText={setSavedNotes}
          placeholder="Store UPI ID, bank details, Wi-Fi password, or notes..."
          multiline
          leftIcon="document-text-outline"
        />
        <PrimaryButton
          title="Save Profile & Credentials"
          icon="save-outline"
          onPress={handleSaveVault}
          loading={savingVault}
        />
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
