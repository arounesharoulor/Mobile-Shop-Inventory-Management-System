import React, { useState } from 'react';
import {
  View,
  Text,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  TouchableOpacity,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../context/AuthContext';
import { extractErrorMessage } from '../api/client';
import { InputField, PrimaryButton } from '../components/UI';

const FEATURES = [
  {
    icon: 'receipt-outline',
    title: 'Smart POS & PDF Invoices',
    desc: 'Instant billing for accessories and certified used phones with partial payment tracking.',
  },
  {
    icon: 'shield-checkmark-outline',
    title: 'IMEI & Inspection Workflow',
    desc: 'Unique IMEI validation, ownership checklist, and 13-point defect inspection.',
  },
  {
    icon: 'lock-closed-outline',
    title: 'Role-Based Financial Control',
    desc: 'Strict backend isolation keeps purchase costs, margins, and P&L Admin-only.',
  },
];

export default function LoginScreen() {
  const { login, register } = useAuth();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const isWeb = Platform.OS === 'web';
  const isWideWeb = isWeb && width >= 860;

  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [regStep, setRegStep] = useState(1); // 1 | 2

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('admin');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setRegStep(1);
  };

  const handleNextStep = () => {
    if (!name.trim() || !phone.trim()) {
      Alert.alert('Step 1 Incomplete', 'Please enter your full name and phone number.');
      return;
    }
    setRegStep(2);
  };

  const handleSubmit = async () => {
    if (mode === 'login') {
      if (!email.trim() || !password) {
        Alert.alert('Validation', 'Please enter both email and password.');
        return;
      }
      setLoading(true);
      try {
        await login(email.trim(), password);
      } catch (err) {
        Alert.alert('Login Failed', extractErrorMessage(err));
      } finally {
        setLoading(false);
      }
    } else {
      if (!email.trim() || password.length < 6) {
        Alert.alert('Step 2 Incomplete', 'Valid email and password (min 6 characters) are required.');
        return;
      }
      setLoading(true);
      try {
        await register({
          name: name.trim(),
          phone: phone.trim(),
          address: address.trim(),
          email: email.trim(),
          password,
          role,
        });
      } catch (err) {
        Alert.alert('Registration Failed', extractErrorMessage(err));
      } finally {
        setLoading(false);
      }
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : Platform.OS === 'android' ? 'height' : undefined}
      style={{
        flex: 1,
        backgroundColor: isWeb ? '#ECEAE4' : '#F6F5F1',
        ...(isWeb
          ? {
              minHeight: '100vh',
              backgroundImage: 'linear-gradient(135deg, #ECEAE4 0%, #F7F6F2 55%, #E7E5DF 100%)',
            }
          : {}),
      }}
    >
      <ScrollView
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={{
          flexGrow: 1,
          ...(isWideWeb
            ? { minHeight: '100vh', width: '100%' }
            : { backgroundColor: '#F6F5F1', paddingBottom: Math.max(insets.bottom + 10, 14) }),
        }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View
          style={{
            width: '100%',
            ...(isWideWeb
              ? {
                  flex: 1,
                  minHeight: '100vh',
                  flexDirection: 'row',
                  backgroundColor: '#FFFFFF',
                }
              : {
                  flex: 1,
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  backgroundColor: '#F6F5F1',
                }),
          }}
        >
          {/* Brand / Hero Panel */}
          <View
            style={{
              flex: isWideWeb ? 1 : undefined,
              backgroundColor: '#09090B',
              overflow: 'hidden',
              position: 'relative',
              ...(isWideWeb
                ? { backgroundImage: 'linear-gradient(145deg, #09090B 0%, #18181B 60%, #27272A 100%)' }
                : {
                    paddingTop: Math.max(insets.top + 14, 24),
                    paddingBottom: 28,
                    paddingHorizontal: 20,
                    borderBottomLeftRadius: 24,
                    borderBottomRightRadius: 24,
                  }),
              ...(isWideWeb ? { padding: 48 } : {}),
              justifyContent: 'center',
            }}
          >
            {!isWideWeb ? (
              <>
                <View
                  pointerEvents="none"
                  style={{
                    position: 'absolute',
                    top: -36,
                    right: -28,
                    width: 130,
                    height: 130,
                    borderRadius: 65,
                    backgroundColor: 'rgba(217, 119, 6, 0.16)',
                  }}
                />
                <View
                  pointerEvents="none"
                  style={{
                    position: 'absolute',
                    bottom: -40,
                    left: -25,
                    width: 100,
                    height: 100,
                    borderRadius: 50,
                    backgroundColor: 'rgba(245, 158, 11, 0.10)',
                  }}
                />
              </>
            ) : null}
            <View>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  backgroundColor: 'rgba(217, 119, 6, 0.16)',
                  borderWidth: 1,
                  borderColor: 'rgba(245, 158, 11, 0.35)',
                  paddingHorizontal: 10,
                  paddingVertical: 3.5,
                  borderRadius: 999,
                  alignSelf: 'flex-start',
                  marginBottom: isWideWeb ? 14 : 8,
                }}
              >
                <Ionicons name="storefront-outline" size={11} color="#FBBF24" />
                <Text style={{ color: '#FDE68A', fontSize: 9.5, fontWeight: '700', marginLeft: 5, letterSpacing: 0.4 }}>
                  ENTERPRISE RETAIL & REPAIR ERP
                </Text>
              </View>

              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <View
                  style={{
                    width: isWideWeb ? 44 : 36,
                    height: isWideWeb ? 44 : 36,
                    borderRadius: 11,
                    backgroundColor: '#D97706',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginRight: 12,
                  }}
                >
                  <Ionicons name="phone-portrait-outline" size={isWideWeb ? 24 : 20} color="#FFFFFF" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text
                    maxFontSizeMultiplier={1.15}
                    style={{ fontSize: isWideWeb ? 22 : 18.5, fontWeight: '800', color: '#FFFFFF', letterSpacing: -0.3 }}
                    numberOfLines={1}
                  >
                    A2S Communications
                  </Text>
                  <Text
                    maxFontSizeMultiplier={1.15}
                    style={{ fontSize: 11, color: '#A1A1AA', marginTop: 2 }}
                    numberOfLines={1}
                  >
                    {isWideWeb ? 'Billing â€¢ Used Mobiles â€¢ Repairs â€¢ Inventory' : 'Retail â€¢ Used Mobiles â€¢ Repairs'}
                  </Text>
                </View>
              </View>

              {isWideWeb ? (
                <>
                  <Text style={{ fontSize: 13.5, color: '#CBD5E1', lineHeight: 21, marginTop: 14 }}>
                    Unified workspace for mobile retail, second-hand device acquisition, repair labs,
                    and POS billing.
                  </Text>

                  {/* Adaptive ERP Module Icon Grid */}
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 24 }}>
                    {[
                      { icon: 'cart-outline', label: 'POS & GST Billing', color: '#FBBF24', bg: 'rgba(217,119,6,0.16)' },
                      { icon: 'phone-portrait-outline', label: 'Used Mobile IMEI', color: '#34D399', bg: 'rgba(16,185,129,0.14)' },
                      { icon: 'construct-outline', label: 'Repair Tracking', color: '#F59E0B', bg: 'rgba(245,158,11,0.14)' },
                      { icon: 'cube-outline', label: 'Stock & Alerts', color: '#A78BFA', bg: 'rgba(139,92,246,0.14)' },
                    ].map((mod) => (
                      <View
                        key={mod.label}
                        style={{
                          width: '48%',
                          backgroundColor: 'rgba(255, 255, 255, 0.04)',
                          borderWidth: 1,
                          borderColor: 'rgba(255, 255, 255, 0.10)',
                          borderRadius: 14,
                          padding: 12,
                          flexDirection: 'row',
                          alignItems: 'center',
                        }}
                      >
                        <View
                          style={{
                            width: 32,
                            height: 32,
                            borderRadius: 9,
                            backgroundColor: mod.bg,
                            alignItems: 'center',
                            justifyContent: 'center',
                            marginRight: 10,
                          }}
                        >
                          <Ionicons name={mod.icon} size={17} color={mod.color} />
                        </View>
                        <Text style={{ fontSize: 12, fontWeight: '600', color: '#F1F5F9', flex: 1 }}>
                          {mod.label}
                        </Text>
                      </View>
                    ))}
                  </View>
                </>
              ) : null}
            </View>

            {isWideWeb ? (
              <View style={{ marginTop: 24, gap: 14 }}>
                {FEATURES.map((f, i) => (
                  <View key={i} style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
                    <View
                      style={{
                        width: 34,
                        height: 34,
                        borderRadius: 10,
                        backgroundColor: '#1E293B',
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginRight: 12,
                      }}
                    >
                      <Ionicons name={f.icon} size={17} color="#FBBF24" />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 13, fontWeight: '700', color: '#F8FAFC' }}>
                        {f.title}
                      </Text>
                      <Text style={{ fontSize: 11.5, color: '#94A3B8', marginTop: 2, lineHeight: 16 }}>
                        {f.desc}
                      </Text>
                    </View>
                  </View>
                ))}
              </View>
            ) : null}
          </View>

          {/* Sign In / 2-Step Register Form */}
          <View
            style={{
              flex: isWideWeb ? 1 : undefined,
              backgroundColor: isWideWeb ? '#F6F5F1' : 'transparent',
              ...(isWideWeb
                ? {
                    backgroundImage: 'linear-gradient(135deg, #F7F6F2 0%, #EFECE6 100%)',
                  }
                : {}),
              paddingHorizontal: isWideWeb ? 36 : 16,
              paddingVertical: isWideWeb ? 28 : 0,
              marginTop: isWideWeb ? 0 : -14,
              justifyContent: 'center',
              alignItems: isWideWeb ? 'center' : undefined,
            }}
          >
            <View
              style={{
                width: '100%',
                ...(isWideWeb
                  ? {
                      maxWidth: 420,
                      backgroundColor: '#FFFFFF',
                      borderRadius: 20,
                      padding: 26,
                      borderWidth: 1,
                      borderColor: '#E4E4E7',
                      shadowColor: '#09090B',
                      shadowOffset: { width: 0, height: 12 },
                      shadowOpacity: 0.08,
                      shadowRadius: 24,
                      elevation: 6,
                    }
                  : {
                      backgroundColor: '#FFFFFF',
                      borderRadius: 20,
                      padding: 18,
                      borderWidth: 1,
                      borderColor: '#E4E4E7',
                      shadowOpacity: 0,
                      elevation: 0,
                    }),
              }}
            >
            {/* Mode Switcher */}
            <View
              style={{
                flexDirection: 'row',
                backgroundColor: '#F1F5F9',
                padding: 4,
                borderRadius: 12,
                marginBottom: 18,
              }}
            >
              {[
                ['login', 'Sign In'],
                ['register', 'Create Account'],
              ].map(([key, label]) => {
                const active = mode === key;
                return (
                  <TouchableOpacity
                    key={key}
                    onPress={() => switchMode(key)}
                    style={{
                      flex: 1,
                      paddingVertical: 8,
                      borderRadius: 9,
                      alignItems: 'center',
                      backgroundColor: active ? '#FFFFFF' : 'transparent',
                      borderWidth: active ? 1 : 0,
                      borderColor: active ? '#E2E8F0' : 'transparent',
                      shadowOpacity: 0,
                      elevation: 0,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 13,
                        fontWeight: active ? '700' : '600',
                        color: active ? '#0F172A' : '#64748B',
                      }}
                    >
                      {label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {mode === 'login' ? (
              <>
                <Text style={{ fontSize: 20, fontWeight: '800', color: '#0F172A' }}>
                  Welcome back
                </Text>
                <Text style={{ fontSize: 12, color: '#64748B', marginTop: 3, marginBottom: 18 }}>
                  Sign in with your Admin or Shop Common Login credentials
                </Text>

                <InputField
                  label="Email Address"
                  value={email}
                  onChangeText={setEmail}
                  placeholder="name@yourshop.com"
                  keyboardType="email-address"
                  leftIcon="mail-outline"
                  required
                />
                <InputField
                  label="Password"
                  value={password}
                  onChangeText={setPassword}
                  placeholder="Enter your password"
                  secureTextEntry={!showPassword}
                  leftIcon="lock-closed-outline"
                  rightElement={
                    <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={{ padding: 4 }}>
                      <Ionicons
                        name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                        size={18}
                        color="#64748B"
                      />
                    </TouchableOpacity>
                  }
                  required
                />

                <PrimaryButton
                  title="Sign In to Workspace"
                  icon="arrow-forward-outline"
                  onPress={handleSubmit}
                  loading={loading}
                  style={{ marginTop: 6 }}
                />
              </>
            ) : (
              <>
                {/* Admin / Employee Role Tab Switch */}
                <View
                  style={{
                    flexDirection: 'row',
                    backgroundColor: '#E2E8F0',
                    padding: 3,
                    borderRadius: 10,
                    marginBottom: 14,
                  }}
                >
                  {[
                    ['admin', 'Admin Login', 'shield-checkmark-outline'],
                    ['employee', 'Common Login', 'storefront-outline'],
                  ].map(([r, label, icon]) => {
                    const selected = role === r;
                    return (
                      <TouchableOpacity
                        key={r}
                        onPress={() => setRole(r)}
                        style={{
                          flex: 1,
                          flexDirection: 'row',
                          alignItems: 'center',
                          justifyContent: 'center',
                          paddingVertical: 7,
                          borderRadius: 8,
                          backgroundColor: selected ? '#0F172A' : 'transparent',
                        }}
                      >
                        <Ionicons
                          name={icon}
                          size={14}
                          color={selected ? '#FFFFFF' : '#475569'}
                        />
                        <Text
                          style={{
                            fontSize: 12,
                            fontWeight: selected ? '700' : '600',
                            color: selected ? '#FFFFFF' : '#475569',
                            marginLeft: 5,
                          }}
                        >
                          {label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {/* 2-Step Register Progress Header */}
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <Text style={{ fontSize: 18, fontWeight: '800', color: '#18181B' }}>
                    {regStep === 1 ? 'Personal Details' : 'Account & Role'}
                  </Text>
                  <View style={{ backgroundColor: '#FEF3C7', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 }}>
                    <Text style={{ fontSize: 11, fontWeight: '700', color: '#B45309' }}>
                      Step {regStep} of 2
                    </Text>
                  </View>
                </View>

                {/* Step Progress Bar */}
                <View style={{ flexDirection: 'row', gap: 6, marginBottom: 16 }}>
                  <View style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: '#18181B' }} />
                  <View
                    style={{
                      flex: 1,
                      height: 4,
                      borderRadius: 2,
                      backgroundColor: regStep === 2 ? '#18181B' : '#E2E8F0',
                    }}
                  />
                </View>

                {regStep === 1 ? (
                  <>
                    <InputField
                      label="Full Name"
                      value={name}
                      onChangeText={setName}
                      placeholder="Enter your full name"
                      leftIcon="person-outline"
                      required
                    />
                    <InputField
                      label="Phone Number"
                      value={phone}
                      onChangeText={setPhone}
                      placeholder="10-digit mobile number"
                      keyboardType="phone-pad"
                      leftIcon="call-outline"
                      required
                    />
                    <InputField
                      label="Shop / Home Address"
                      value={address}
                      onChangeText={setAddress}
                      placeholder="Optional address"
                      leftIcon="location-outline"
                    />
                    <PrimaryButton
                      title="Continue to Step 2"
                      icon="arrow-forward-outline"
                      onPress={handleNextStep}
                      style={{ marginTop: 4 }}
                    />
                  </>
                ) : (
                  <>
                    <InputField
                      label="Email Address"
                      value={email}
                      onChangeText={setEmail}
                      placeholder="name@yourshop.com"
                      keyboardType="email-address"
                      leftIcon="mail-outline"
                      required
                    />
                    <InputField
                      label="Password"
                      value={password}
                      onChangeText={setPassword}
                      placeholder="Minimum 6 characters"
                      secureTextEntry={!showPassword}
                      leftIcon="lock-closed-outline"
                      rightElement={
                        <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={{ padding: 4 }}>
                          <Ionicons
                            name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                            size={18}
                            color="#64748B"
                          />
                        </TouchableOpacity>
                      }
                      required
                    />

                    <View style={{ flexDirection: 'row', gap: 10, marginTop: 4 }}>
                      <PrimaryButton
                        title="Back"
                        variant="outline"
                        icon="arrow-back-outline"
                        onPress={() => setRegStep(1)}
                        style={{ flex: 0.4 }}
                      />
                      <PrimaryButton
                        title="Create Account"
                        icon="checkmark-circle-outline"
                        onPress={handleSubmit}
                        loading={loading}
                        style={{ flex: 0.6 }}
                      />
                    </View>
                  </>
                )}
              </>
            )}
            </View>
          </View>

          {!isWideWeb ? (
            <View
              style={{
                paddingHorizontal: 20,
                paddingTop: 12,
                paddingBottom: 4,
                alignItems: 'center',
              }}
            >
              <Text maxFontSizeMultiplier={1.15} style={{ fontSize: 10.5, fontWeight: '600', color: '#71717A', textAlign: 'center' }}>
                A2S Communications â€¢ Puducherry
              </Text>
            </View>
          ) : null}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
