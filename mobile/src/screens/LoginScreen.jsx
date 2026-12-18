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
        backgroundColor: isWeb ? '#EEF2FF' : '#F1F5F9',
        ...(isWeb
          ? {
              minHeight: '100vh',
              backgroundImage: 'linear-gradient(135deg, #E0E7FF 0%, #F8FAFC 50%, #DBEAFE 100%)',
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
            : { backgroundColor: '#F1F5F9', paddingBottom: 18 }),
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
                  backgroundColor: '#F1F5F9',
                }),
          }}
        >
          {/* Brand / Hero Panel */}
          <View
            style={{
              flex: isWideWeb ? 1 : undefined,
              backgroundColor: '#0F172A',
              overflow: 'hidden',
              position: 'relative',
              ...(isWideWeb
                ? { backgroundImage: 'linear-gradient(145deg, #090D16 0%, #0F172A 55%, #1E293B 100%)' }
                : {
                    paddingTop: 44,
                    paddingBottom: 42,
                    paddingHorizontal: 20,
                    borderBottomLeftRadius: 30,
                    borderBottomRightRadius: 30,
                  }),
              ...(isWideWeb ? { padding: 56 } : {}),
              justifyContent: 'center',
            }}
          >
            {!isWideWeb ? (
              <>
                <View
                  pointerEvents="none"
                  style={{
                    position: 'absolute',
                    top: -40,
                    right: -30,
                    width: 150,
                    height: 150,
                    borderRadius: 75,
                    backgroundColor: 'rgba(37, 99, 235, 0.16)',
                  }}
                />
                <View
                  pointerEvents="none"
                  style={{
                    position: 'absolute',
                    bottom: -45,
                    left: -25,
                    width: 120,
                    height: 120,
                    borderRadius: 60,
                    backgroundColor: 'rgba(99, 102, 241, 0.12)',
                  }}
                />
              </>
            ) : null}
            <View>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  backgroundColor: 'rgba(37, 99, 235, 0.2)',
                  borderWidth: 1,
                  borderColor: 'rgba(59, 130, 246, 0.35)',
                  paddingHorizontal: 10,
                  paddingVertical: 4,
                  borderRadius: 999,
                  alignSelf: 'flex-start',
                  marginBottom: isWideWeb ? 16 : 10,
                }}
              >
                <Ionicons name="storefront-outline" size={12} color="#60A5FA" />
                <Text style={{ color: '#93C5FD', fontSize: 10, fontWeight: '700', marginLeft: 5 }}>
                  ENTERPRISE RETAIL & REPAIR ERP
                </Text>
              </View>

              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <View
                  style={{
                    width: isWideWeb ? 46 : 38,
                    height: isWideWeb ? 46 : 38,
                    borderRadius: 12,
                    backgroundColor: '#2563EB',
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
                    style={{ fontSize: isWideWeb ? 22 : 19.5, fontWeight: '800', color: '#FFFFFF', letterSpacing: -0.3 }}
                    numberOfLines={1}
                  >
                    A2S Communications
                  </Text>
                  <Text
                    maxFontSizeMultiplier={1.15}
                    style={{ fontSize: 11.5, color: '#94A3B8', marginTop: 2 }}
                    numberOfLines={1}
                  >
                    {isWideWeb ? 'Billing • Used Mobiles • Repairs • Inventory' : 'Retail • Used Mobiles • Repairs'}
                  </Text>
                </View>
              </View>

              {!isWideWeb ? (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 14 }}>
                  {[
                    { icon: 'cart-outline', label: 'POS Billing', color: '#60A5FA' },
                    { icon: 'phone-portrait-outline', label: 'Used Mobiles', color: '#34D399' },
                    { icon: 'construct-outline', label: 'Repairs', color: '#FBBF24' },
                  ].map((pill) => (
                    <View
                      key={pill.label}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        backgroundColor: 'rgba(255, 255, 255, 0.07)',
                        borderWidth: 1,
                        borderColor: 'rgba(255, 255, 255, 0.12)',
                        paddingHorizontal: 9,
                        paddingVertical: 4,
                        borderRadius: 999,
                      }}
                    >
                      <Ionicons name={pill.icon} size={11} color={pill.color} />
                      <Text maxFontSizeMultiplier={1.15} style={{ fontSize: 10, fontWeight: '600', color: '#E2E8F0', marginLeft: 4 }}>
                        {pill.label}
                      </Text>
                    </View>
                  ))}
                </View>
              ) : null}

              {isWideWeb ? (
                <>
                  <Text style={{ fontSize: 13.5, color: '#CBD5E1', lineHeight: 21, marginTop: 14 }}>
                    Unified workspace for mobile retail, second-hand device acquisition, repair labs,
                    and POS billing.
                  </Text>

                  {/* Adaptive ERP Module Icon Grid */}
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 24 }}>
                    {[
                      { icon: 'cart-outline', label: 'POS & GST Billing', color: '#3B82F6', bg: 'rgba(59,130,246,0.14)' },
                      { icon: 'phone-portrait-outline', label: 'Used Mobile IMEI', color: '#10B981', bg: 'rgba(16,185,129,0.14)' },
                      { icon: 'construct-outline', label: 'Repair Tracking', color: '#F59E0B', bg: 'rgba(245,158,11,0.14)' },
                      { icon: 'cube-outline', label: 'Stock & Alerts', color: '#8B5CF6', bg: 'rgba(139,92,246,0.14)' },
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
                      <Ionicons name={f.icon} size={17} color="#60A5FA" />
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
              backgroundColor: isWideWeb ? '#F1F5F9' : 'transparent',
              ...(isWideWeb
                ? {
                    backgroundImage: 'linear-gradient(135deg, #F8FAFC 0%, #F1F5F9 55%, #E2E8F0 100%)',
                  }
                : {}),
              paddingHorizontal: isWideWeb ? 40 : 16,
              paddingVertical: isWideWeb ? 40 : 0,
              marginTop: isWideWeb ? 0 : -24,
              justifyContent: 'center',
              alignItems: isWideWeb ? 'center' : undefined,
            }}
          >
            <View
              style={{
                width: '100%',
                ...(isWideWeb
                  ? {
                      maxWidth: 430,
                      backgroundColor: '#FFFFFF',
                      borderRadius: 22,
                      padding: 32,
                      borderWidth: 1,
                      borderColor: '#E2E8F0',
                      shadowColor: '#0F172A',
                      shadowOffset: { width: 0, height: 14 },
                      shadowOpacity: 0.08,
                      shadowRadius: 28,
                      elevation: 8,
                    }
                  : {
                      backgroundColor: '#FFFFFF',
                      borderRadius: 22,
                      padding: 20,
                      borderWidth: 1,
                      borderColor: '#E2E8F0',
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
                  <Text style={{ fontSize: 19, fontWeight: '800', color: '#0F172A' }}>
                    {regStep === 1 ? 'Personal Details' : 'Account & Role'}
                  </Text>
                  <View style={{ backgroundColor: '#EFF6FF', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 }}>
                    <Text style={{ fontSize: 11, fontWeight: '700', color: '#2563EB' }}>
                      Step {regStep} of 2
                    </Text>
                  </View>
                </View>

                {/* Step Progress Bar */}
                <View style={{ flexDirection: 'row', gap: 6, marginBottom: 16 }}>
                  <View style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: '#2563EB' }} />
                  <View
                    style={{
                      flex: 1,
                      height: 4,
                      borderRadius: 2,
                      backgroundColor: regStep === 2 ? '#2563EB' : '#E2E8F0',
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
                paddingTop: 18,
                paddingBottom: 10,
                alignItems: 'center',
                gap: 8,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    backgroundColor: '#FFFFFF',
                    borderWidth: 1,
                    borderColor: '#E2E8F0',
                    paddingHorizontal: 10,
                    paddingVertical: 5,
                    borderRadius: 999,
                  }}
                >
                  <Ionicons name="shield-checkmark-outline" size={12} color="#2563EB" />
                  <Text maxFontSizeMultiplier={1.15} style={{ fontSize: 10.5, fontWeight: '600', color: '#334155', marginLeft: 4 }}>
                    Admin Console
                  </Text>
                </View>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    backgroundColor: '#FFFFFF',
                    borderWidth: 1,
                    borderColor: '#E2E8F0',
                    paddingHorizontal: 10,
                    paddingVertical: 5,
                    borderRadius: 999,
                  }}
                >
                  <Ionicons name="storefront-outline" size={12} color="#059669" />
                  <Text maxFontSizeMultiplier={1.15} style={{ fontSize: 10.5, fontWeight: '600', color: '#334155', marginLeft: 4 }}>
                    Shop Common Login
                  </Text>
                </View>
              </View>
              <Text maxFontSizeMultiplier={1.15} style={{ fontSize: 10.5, fontWeight: '600', color: '#64748B', textAlign: 'center' }}>
                A2S Communications • Puducherry
              </Text>
            </View>
          ) : null}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
