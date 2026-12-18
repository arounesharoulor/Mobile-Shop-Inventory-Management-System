import React, { useEffect, useState } from 'react';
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
import apiClient, { extractErrorMessage } from '../api/client';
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
  const [adminLocked, setAdminLocked] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const checkAdminExists = async () => {
    try {
      const res = await apiClient.get('/auth/admin-exists');
      const exists = Boolean(res?.data?.exists);
      setAdminLocked(exists);
      if (exists) {
        setRole('employee');
      }
    } catch {
      // ignore network check errors
    }
  };

  useEffect(() => {
    checkAdminExists();
  }, []);

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setRegStep(1);
    if (nextMode === 'register') {
      checkAdminExists();
    }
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
        backgroundColor: isWideWeb ? '#EAE7DF' : '#0A192F',
        ...(isWideWeb
          ? {
              minHeight: '100vh',
              backgroundImage: 'linear-gradient(135deg, #EAE7DF 0%, #F4F2EC 55%, #E3DFD5 100%)',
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
            : { backgroundColor: '#0A192F', paddingBottom: Math.max(insets.bottom + 14, 20), justifyContent: 'space-between' }),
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
                  justifyContent: 'center',
                  backgroundColor: '#0A192F',
                  paddingTop: Math.max(insets.top + 16, 28),
                  paddingBottom: 12,
                }),
          }}
        >
          {/* Brand / Hero Panel */}
          <View
            style={{
              flex: isWideWeb ? 1 : undefined,
              backgroundColor: '#0A192F',
              overflow: 'hidden',
              position: 'relative',
              ...(isWideWeb
                ? { backgroundImage: 'linear-gradient(145deg, #0A192F 0%, #112240 55%, #172C48 100%)', padding: 48 }
                : {
                    paddingTop: 4,
                    paddingBottom: 20,
                    paddingHorizontal: 20,
                  }),
              justifyContent: 'center',
            }}
          >
            {!isWideWeb ? (
              <>
                <View
                  pointerEvents="none"
                  style={{
                    position: 'absolute',
                    top: -50,
                    right: -30,
                    width: 150,
                    height: 150,
                    borderRadius: 75,
                    borderWidth: 1,
                    borderColor: 'rgba(198, 169, 107, 0.16)',
                  }}
                />
                <View
                  pointerEvents="none"
                  style={{
                    position: 'absolute',
                    top: -20,
                    right: 10,
                    width: 90,
                    height: 90,
                    borderRadius: 45,
                    backgroundColor: 'rgba(23, 44, 72, 0.55)',
                  }}
                />
              </>
            ) : null}
            <View>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  backgroundColor: '#172C48',
                  borderWidth: 1,
                  borderColor: 'rgba(198, 169, 107, 0.45)',
                  paddingHorizontal: 10,
                  paddingVertical: 3.5,
                  borderRadius: 999,
                  alignSelf: 'flex-start',
                  marginBottom: isWideWeb ? 14 : 10,
                }}
              >
                <Ionicons name="storefront-outline" size={11} color="#C6A96B" />
                <Text style={{ color: '#EAE7DF', fontSize: 9.5, fontWeight: '700', marginLeft: 5, letterSpacing: 0.5 }}>
                  ENTERPRISE RETAIL & REPAIR ERP
                </Text>
              </View>

              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <View
                  style={{
                    width: isWideWeb ? 44 : 38,
                    height: isWideWeb ? 44 : 38,
                    borderRadius: 11,
                    backgroundColor: '#C6A96B',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginRight: 12,
                  }}
                >
                  <Ionicons name="phone-portrait-outline" size={isWideWeb ? 24 : 20} color="#0A192F" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text
                    maxFontSizeMultiplier={1.15}
                    style={{ fontSize: isWideWeb ? 22 : 19, fontWeight: '800', color: '#C6A96B', letterSpacing: -0.3 }}
                    numberOfLines={1}
                  >
                    A2S Communications
                  </Text>
                  <Text
                    maxFontSizeMultiplier={1.15}
                    style={{ fontSize: 11, color: '#EAE7DF', marginTop: 2, opacity: 0.85 }}
                    numberOfLines={1}
                  >
                    {isWideWeb ? 'Billing • Used Mobiles • Repairs • Inventory' : 'Retail • Used Mobiles • Repairs'}
                  </Text>
                </View>
              </View>

              {isWideWeb ? (
                <>
                  <Text style={{ fontSize: 13.5, color: '#EAE7DF', lineHeight: 21, marginTop: 14, opacity: 0.9 }}>
                    Unified workspace for mobile retail, second-hand device acquisition, repair labs,
                    and POS billing.
                  </Text>

                  {/* Adaptive ERP Module Icon Grid */}
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 24 }}>
                    {[
                      { icon: 'cart-outline', label: 'POS & GST Billing', color: '#C6A96B', bg: 'rgba(198,169,107,0.16)' },
                      { icon: 'phone-portrait-outline', label: 'Used Mobile IMEI', color: '#C6A96B', bg: 'rgba(198,169,107,0.16)' },
                      { icon: 'construct-outline', label: 'Repair Tracking', color: '#C6A96B', bg: 'rgba(198,169,107,0.16)' },
                      { icon: 'cube-outline', label: 'Stock & Alerts', color: '#C6A96B', bg: 'rgba(198,169,107,0.16)' },
                    ].map((mod) => (
                      <View
                        key={mod.label}
                        style={{
                          width: '48%',
                          backgroundColor: '#172C48',
                          borderWidth: 1,
                          borderColor: 'rgba(198, 169, 107, 0.25)',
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
                        backgroundColor: '#172C48',
                        borderWidth: 1,
                        borderColor: 'rgba(198, 169, 107, 0.28)',
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginRight: 12,
                      }}
                    >
                      <Ionicons name={f.icon} size={17} color="#C6A96B" />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 13, fontWeight: '700', color: '#FFFFFF' }}>
                        {f.title}
                      </Text>
                      <Text style={{ fontSize: 11.5, color: '#EAE7DF', marginTop: 2, lineHeight: 16, opacity: 0.78 }}>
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
              backgroundColor: isWideWeb ? '#EAE7DF' : 'transparent',
              ...(isWideWeb
                ? {
                    backgroundImage: 'linear-gradient(135deg, #EAE7DF 0%, #F4F2EC 100%)',
                  }
                : {}),
              paddingHorizontal: isWideWeb ? 36 : 16,
              paddingVertical: isWideWeb ? 28 : 0,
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
                      borderColor: '#D6D1C7',
                      shadowColor: '#0A192F',
                      shadowOffset: { width: 0, height: 12 },
                      shadowOpacity: 0.10,
                      shadowRadius: 24,
                      elevation: 6,
                    }
                  : {
                      backgroundColor: '#FFFFFF',
                      borderRadius: 22,
                      padding: 20,
                      borderWidth: 1,
                      borderColor: 'rgba(198, 169, 107, 0.35)',
                      shadowOpacity: 0,
                      elevation: 0,
                    }),
              }}
            >
            {/* Mode Switcher */}
            <View
              style={{
                flexDirection: 'row',
                backgroundColor: '#EAE7DF',
                padding: 4,
                borderRadius: 12,
                marginBottom: 16,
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
                      backgroundColor: active ? '#0A192F' : 'transparent',
                      shadowOpacity: 0,
                      elevation: 0,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 13,
                        fontWeight: active ? '700' : '600',
                        color: active ? '#C6A96B' : '#172C48',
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
                <Text style={{ fontSize: 20, fontWeight: '800', color: '#0A192F' }}>
                  Welcome back
                </Text>
                <Text style={{ fontSize: 12, color: '#475569', marginTop: 3, marginBottom: 16 }}>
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
                {adminLocked ? (
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      backgroundColor: '#F7F1E3',
                      borderWidth: 1,
                      borderColor: '#E5D5B0',
                      paddingHorizontal: 10,
                      paddingVertical: 8,
                      borderRadius: 10,
                      marginBottom: 12,
                      gap: 7,
                    }}
                  >
                    <Ionicons name="storefront-outline" size={15} color="#0A192F" />
                    <Text style={{ fontSize: 11.5, fontWeight: '700', color: '#0A192F', flex: 1 }}>
                      Shop Common Login (Admin account already exists)
                    </Text>
                  </View>
                ) : (
                  <View
                    style={{
                      flexDirection: 'row',
                      backgroundColor: '#EAE7DF',
                      padding: 3,
                      borderRadius: 10,
                      marginBottom: 12,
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
                            backgroundColor: selected ? '#0A192F' : 'transparent',
                          }}
                        >
                          <Ionicons
                            name={icon}
                            size={14}
                            color={selected ? '#C6A96B' : '#172C48'}
                          />
                          <Text
                            style={{
                              fontSize: 12,
                              fontWeight: selected ? '700' : '600',
                              color: selected ? '#FFFFFF' : '#172C48',
                              marginLeft: 5,
                            }}
                          >
                            {label}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                )}

                {/* 2-Step Register Progress Header */}
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <Text style={{ fontSize: 18, fontWeight: '800', color: '#0A192F' }}>
                    {regStep === 1 ? 'Personal Details' : 'Account & Role'}
                  </Text>
                  <View style={{ backgroundColor: '#172C48', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 }}>
                    <Text style={{ fontSize: 11, fontWeight: '700', color: '#C6A96B' }}>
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
                paddingTop: 16,
                paddingBottom: 4,
                alignItems: 'center',
              }}
            >
              <Text maxFontSizeMultiplier={1.15} style={{ fontSize: 10.5, fontWeight: '600', color: '#C6A96B', textAlign: 'center', opacity: 0.9 }}>
                A2S Communications • Puducherry
              </Text>
            </View>
          ) : null}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
