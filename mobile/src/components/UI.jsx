import React from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
  Platform,
  StyleSheet,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

export const ScreenWrapper = ({ children, scrollable = false }) => {
  if (scrollable) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: '#F1F5F9' }} edges={['bottom']}>
        <ScrollView style={{ flex: 1, paddingHorizontal: 16, paddingTop: 12 }} showsVerticalScrollIndicator={false}>
          {children}
          <View style={{ height: 32 }} />
        </ScrollView>
      </SafeAreaView>
    );
  }
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#F1F5F9' }} edges={['bottom']}>
      {children}
    </SafeAreaView>
  );
};

export const Card = ({ children, style = {}, onPress }) => {
  const isWeb = Platform.OS === 'web';
  const cardStyle = StyleSheet.flatten([
    {
      backgroundColor: '#FFFFFF',
      borderRadius: isWeb ? 16 : 12,
      padding: isWeb ? 15 : 10,
      borderWidth: 1,
      borderColor: '#E2E8F0',
      marginBottom: isWeb ? 12 : 7,
      shadowColor: '#0F172A',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.04,
      shadowRadius: 4,
      elevation: 1,
    },
    style,
  ]);

  if (onPress) {
    return (
      <TouchableOpacity activeOpacity={0.82} onPress={onPress} style={cardStyle}>
        {children}
      </TouchableOpacity>
    );
  }
  return <View style={cardStyle}>{children}</View>;
};

export const StatCard = ({ title, value, subtitle, icon, color = 'blue', onPress, style = {} }) => {
  const palette = {
    blue: { bg: '#EFF6FF', fg: '#2563EB', accent: '#3B82F6' },
    emerald: { bg: '#ECFDF5', fg: '#059669', accent: '#10B981' },
    amber: { bg: '#FFFBEB', fg: '#D97706', accent: '#F59E0B' },
    rose: { bg: '#FFF1F2', fg: '#E11D48', accent: '#F43F5E' },
    indigo: { bg: '#EEF2FF', fg: '#4F46E5', accent: '#6366F1' },
    slate: { bg: '#F1F5F9', fg: '#334155', accent: '#64748B' },
  };
  const p = palette[color] || palette.blue;
  const isWeb = Platform.OS === 'web';

  return (
    <Card
      onPress={onPress}
      style={{
        width: isWeb ? '23.8%' : '48.8%',
        minWidth: isWeb ? 180 : undefined,
        marginBottom: isWeb ? 12 : 7,
        padding: isWeb ? 14 : 9,
        borderRadius: isWeb ? 16 : 12,
        ...style,
      }}
    >
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: isWeb ? 10 : 5,
        }}
      >
        <View
          style={{
            width: isWeb ? 36 : 26,
            height: isWeb ? 36 : 26,
            borderRadius: isWeb ? 10 : 8,
            backgroundColor: p.bg,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Ionicons name={icon || 'stats-chart'} size={isWeb ? 18 : 13} color={p.fg} />
        </View>
        <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: p.accent }} />
      </View>
      <Text
        maxFontSizeMultiplier={1.15}
        style={{ fontSize: isWeb ? 12 : 10.5, fontWeight: isWeb ? '500' : '400', color: '#64748B' }}
        numberOfLines={1}
      >
        {title}
      </Text>
      <Text
        maxFontSizeMultiplier={1.15}
        style={{
          fontSize: isWeb ? 19 : 14,
          fontWeight: isWeb ? '700' : '500',
          color: '#0F172A',
          marginTop: 1,
        }}
        numberOfLines={1}
      >
        {value}
      </Text>
      {subtitle ? (
        <Text maxFontSizeMultiplier={1.15} style={{ fontSize: 9.5, color: '#94A3B8', marginTop: 1 }} numberOfLines={1}>
          {subtitle}
        </Text>
      ) : null}
    </Card>
  );
};

export const StatusBadge = ({ status }) => {
  const s = (status || '').toLowerCase();
  let bg = '#F1F5F9';
  let text = '#334155';
  let dot = '#64748B';

  if (['paid', 'completed', 'delivered', 'ready for sale', 'verified', 'no repair required', 'active'].includes(s)) {
    bg = '#DCFCE7';
    text = '#166534';
    dot = '#16A34A';
  } else if (['pending', 'inspection pending', 'partial', 'waiting for spare parts', 'under inspection'].includes(s)) {
    bg = '#FEF3C7';
    text = '#92400E';
    dot = '#D97706';
  } else if (['under repair', 'repair in progress', 'testing', 'reserved', 'repair required', 'defects identified'].includes(s)) {
    bg = '#DBEAFE';
    text = '#1E40AF';
    dot = '#2563EB';
  } else if (s === 'sold') {
    bg = '#E0E7FF';
    text = '#3730A3';
    dot = '#4F46E5';
  } else if (['cancelled', 'damaged', 'rejected', 'inactive'].includes(s)) {
    bg = '#FFE4E6';
    text = '#9F1239';
    dot = '#E11D48';
  }

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: bg,
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 999,
        alignSelf: 'flex-start',
      }}
    >
      <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: dot, marginRight: 5 }} />
      <Text style={{ fontSize: 11, fontWeight: '600', color: text }}>{status}</Text>
    </View>
  );
};

export const PrimaryButton = ({
  title,
  onPress,
  loading = false,
  variant = 'primary',
  icon,
  disabled = false,
  style = {},
}) => {
  const bgHex = {
    primary: '#2563EB',
    success: '#059669',
    danger: '#E11D48',
    outline: '#FFFFFF',
    dark: '#0F172A',
  };

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      disabled={disabled || loading}
      onPress={onPress}
      style={StyleSheet.flatten([
        {
          backgroundColor: bgHex[variant] || bgHex.primary,
          borderRadius: 12,
          paddingVertical: 13,
          paddingHorizontal: 18,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          borderWidth: variant === 'outline' ? 1 : 0,
          borderColor: '#CBD5E1',
          opacity: disabled || loading ? 0.65 : 1,
          shadowColor: variant === 'primary' ? '#2563EB' : '#0F172A',
          shadowOffset: { width: 0, height: 3 },
          shadowOpacity: variant === 'outline' ? 0 : 0.18,
          shadowRadius: 6,
          elevation: variant === 'outline' ? 0 : 3,
        },
        style,
      ])}
    >
      {loading ? (
        <ActivityIndicator color={variant === 'outline' ? '#334155' : '#FFFFFF'} size="small" />
      ) : (
        <>
          {icon ? (
            <Ionicons
              name={icon}
              size={18}
              color={variant === 'outline' ? '#334155' : '#FFFFFF'}
              style={{ marginRight: 7 }}
            />
          ) : null}
          <Text
            style={{
              fontWeight: '700',
              fontSize: 14,
              color: variant === 'outline' ? '#334155' : '#FFFFFF',
            }}
          >
            {title}
          </Text>
        </>
      )}
    </TouchableOpacity>
  );
};

export const InputField = ({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType = 'default',
  secureTextEntry = false,
  multiline = false,
  required = false,
  editable = true,
  leftIcon,
  rightElement,
}) => (
  <View style={{ marginBottom: 14 }}>
    {label ? (
      <Text style={{ fontSize: 12, fontWeight: '600', color: '#334155', marginBottom: 6 }}>
        {label} {required ? <Text style={{ color: '#E11D48' }}>*</Text> : null}
      </Text>
    ) : null}
    <View
      style={{
        flexDirection: 'row',
        alignItems: multiline ? 'flex-start' : 'center',
        backgroundColor: editable ? '#FFFFFF' : '#F1F5F9',
        borderWidth: 1,
        borderColor: '#CBD5E1',
        borderRadius: 12,
        paddingHorizontal: 12,
        overflow: 'hidden',
      }}
    >
      {leftIcon ? (
        <Ionicons
          name={leftIcon}
          size={17}
          color="#64748B"
          style={{ marginRight: 8, marginTop: multiline ? 12 : 0 }}
        />
      ) : null}
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#94A3B8"
        keyboardType={keyboardType}
        secureTextEntry={secureTextEntry}
        multiline={multiline}
        editable={editable}
        style={{
          flex: 1,
          paddingVertical: 11,
          fontSize: 14,
          color: editable ? '#0F172A' : '#64748B',
          minHeight: multiline ? 80 : undefined,
          outlineStyle: Platform.OS === 'web' ? 'none' : undefined,
        }}
        textAlignVertical={multiline ? 'top' : 'center'}
      />
      {rightElement || null}
    </View>
  </View>
);

export const SearchBar = ({ value, onChangeText, placeholder = 'Search...' }) => (
  <View
    style={{
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: '#FFFFFF',
      borderWidth: 1,
      borderColor: '#E2E8F0',
      borderRadius: 12,
      paddingHorizontal: 12,
      paddingVertical: 9,
      marginBottom: 12,
    }}
  >
    <Ionicons name="search-outline" size={18} color="#64748B" />
    <TextInput
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor="#94A3B8"
      style={{
        flex: 1,
        marginLeft: 8,
        fontSize: 14,
        color: '#0F172A',
        outlineStyle: Platform.OS === 'web' ? 'none' : undefined,
      }}
    />
    {value ? (
      <TouchableOpacity onPress={() => onChangeText('')}>
        <Ionicons name="close-circle" size={18} color="#94A3B8" />
      </TouchableOpacity>
    ) : null}
  </View>
);

export const SectionHeader = ({ title, actionLabel, onAction }) => {
  const isWeb = Platform.OS === 'web';
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: isWeb ? 10 : 7,
        marginTop: isWeb ? 8 : 4,
      }}
    >
      <Text maxFontSizeMultiplier={1.15} style={{ fontSize: isWeb ? 16 : 13.5, fontWeight: '700', color: '#0F172A' }}>
        {title}
      </Text>
      {actionLabel && onAction ? (
        <TouchableOpacity onPress={onAction}>
          <Text maxFontSizeMultiplier={1.15} style={{ fontSize: 11.5, fontWeight: '600', color: '#2563EB' }}>
            {actionLabel}
          </Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
};

export const EmptyState = ({ icon = 'folder-open-outline', title, subtitle }) => (
  <View style={{ alignItems: 'center', justifyContent: 'center', paddingVertical: 48, paddingHorizontal: 24 }}>
    <View
      style={{
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: '#E2E8F0',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 12,
      }}
    >
      <Ionicons name={icon} size={28} color="#64748B" />
    </View>
    <Text style={{ fontSize: 15, fontWeight: '700', color: '#1E293B', textAlign: 'center' }}>{title}</Text>
    {subtitle ? (
      <Text style={{ fontSize: 12, color: '#64748B', textAlign: 'center', marginTop: 4 }}>{subtitle}</Text>
    ) : null}
  </View>
);

export const LoadingView = ({ message = 'Loading...' }) => (
  <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F1F5F9' }}>
    <ActivityIndicator size="large" color="#2563EB" />
    <Text style={{ fontSize: 12, color: '#64748B', marginTop: 8 }}>{message}</Text>
  </View>
);

export const SimpleBarChart = ({ title, data = [], currency = '₹', barColor = '#2563EB' }) => {
  const maxVal = Math.max(1, ...data.map((d) => Math.abs(d.value || 0)));
  const isWeb = Platform.OS === 'web';
  return (
    <Card>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
        <Text maxFontSizeMultiplier={1.15} style={{ fontSize: 14, fontWeight: '700', color: '#0F172A', flex: 1, marginRight: 8 }} numberOfLines={1}>
          {title}
        </Text>
        <View style={{ backgroundColor: '#EFF6FF', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 }}>
          <Text style={{ fontSize: 10, fontWeight: isWeb ? '600' : '500', color: '#2563EB' }}>LIVE</Text>
        </View>
      </View>
      {data.length === 0 ? (
        <Text style={{ fontSize: 12, color: '#94A3B8' }}>No chart data available</Text>
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', height: 136, paddingTop: 14 }}>
          {data.map((item, idx) => {
            const pct = Math.max(8, Math.round((Math.abs(item.value || 0) / maxVal) * 100));
            return (
              <View key={idx} style={{ alignItems: 'center', flex: 1, marginHorizontal: 3 }}>
                <Text maxFontSizeMultiplier={1.15} style={{ fontSize: 10, fontWeight: isWeb ? '600' : '400', color: '#475569', marginBottom: 4 }} numberOfLines={1}>
                  {currency}
                  {item.value >= 1000 ? `${(item.value / 1000).toFixed(1)}k` : item.value}
                </Text>
                <View
                  style={{
                    width: '100%',
                    maxWidth: 32,
                    height: 84,
                    justifyContent: 'flex-end',
                    backgroundColor: '#F1F5F9',
                    borderRadius: 8,
                    overflow: 'hidden',
                  }}
                >
                  <View
                    style={{
                      height: `${pct}%`,
                      width: '100%',
                      borderRadius: 8,
                      backgroundColor: item.value < 0 ? '#E11D48' : barColor,
                    }}
                  />
                </View>
                <Text maxFontSizeMultiplier={1.15} style={{ fontSize: 11, fontWeight: isWeb ? '600' : '400', color: '#64748B', marginTop: 6 }} numberOfLines={1}>
                  {item.label}
                </Text>
              </View>
            );
          })}
        </View>
      )}
    </Card>
  );
};

export const AppModal = ({ visible, onClose, title, icon = 'sparkles-outline', children }) => {
  const isWeb = Platform.OS === 'web';
  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <View
        style={{
          flex: 1,
          ...(isWeb
            ? {
                position: 'fixed',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                zIndex: 9999,
              }
            : {}),
          backgroundColor: 'rgba(15, 23, 42, 0.6)',
          justifyContent: 'center',
          alignItems: 'center',
          padding: isWeb ? 24 : 16,
        }}
      >
        <View
          style={{
            backgroundColor: '#FFFFFF',
            width: '100%',
            maxWidth: isWeb ? 520 : 420,
            maxHeight: isWeb ? '88vh' : '86%',
            borderRadius: 20,
            overflow: 'hidden',
            borderWidth: 1,
            borderColor: '#CBD5E1',
            shadowColor: '#0F172A',
            shadowOffset: { width: 0, height: 16 },
            shadowOpacity: 0.25,
            shadowRadius: 32,
            elevation: 12,
          }}
        >
          {/* Premium Dark Navy Header */}
          <View
            style={{
              backgroundColor: '#0F172A',
              paddingHorizontal: isWeb ? 20 : 16,
              paddingVertical: isWeb ? 14 : 12,
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1, marginRight: 10 }}>
              <View
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: 9,
                  backgroundColor: 'rgba(37, 99, 235, 0.28)',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginRight: 10,
                }}
              >
                <Ionicons name={icon} size={16} color="#60A5FA" />
              </View>
              <Text
                maxFontSizeMultiplier={1.15}
                style={{ fontSize: isWeb ? 16 : 15, fontWeight: '700', color: '#FFFFFF', flex: 1 }}
                numberOfLines={1}
              >
                {title}
              </Text>
            </View>
            <TouchableOpacity
              onPress={onClose}
              style={{
                width: 30,
                height: 30,
                borderRadius: 9,
                backgroundColor: '#1E293B',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Ionicons name="close" size={17} color="#CBD5E1" />
            </TouchableOpacity>
          </View>

          {/* Scrollable Body */}
          <ScrollView
            style={{ maxHeight: isWeb ? '74vh' : 480 }}
            contentContainerStyle={{ padding: isWeb ? 22 : 16 }}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {children}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

export const DropdownSelect = ({
  label,
  value,
  options = [],
  onSelect,
  placeholder = 'Select an option',
  searchable = true,
  required = false,
}) => {
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState('');
  const isWeb = Platform.OS === 'web';

  const filtered = options.filter((opt) =>
    opt.toLowerCase().includes(query.trim().toLowerCase())
  );

  return (
    <View style={{ marginBottom: 14 }}>
      {label ? (
        <Text style={{ fontSize: 12, fontWeight: '600', color: '#334155', marginBottom: 6 }}>
          {label} {required ? <Text style={{ color: '#E11D48' }}>*</Text> : null}
        </Text>
      ) : null}
      <TouchableOpacity
        onPress={() => {
          setQuery('');
          setOpen(true);
        }}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          backgroundColor: '#FFFFFF',
          borderWidth: 1,
          borderColor: '#CBD5E1',
          borderRadius: 12,
          paddingHorizontal: 12,
          paddingVertical: 11,
        }}
      >
        <Text
          style={{
            fontSize: 14,
            color: value ? '#0F172A' : '#94A3B8',
            flex: 1,
          }}
          numberOfLines={1}
        >
          {value || placeholder}
        </Text>
        <Ionicons name="chevron-down" size={17} color="#64748B" />
      </TouchableOpacity>

      <Modal visible={open} animationType="fade" transparent onRequestClose={() => setOpen(false)}>
        <View
          style={{
            flex: 1,
            ...(isWeb
              ? {
                  position: 'fixed',
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  zIndex: 10000,
                }
              : {}),
            backgroundColor: 'rgba(15, 23, 42, 0.55)',
            justifyContent: 'center',
            alignItems: 'center',
            padding: 20,
          }}
        >
          <View
            style={{
              backgroundColor: '#FFFFFF',
              width: '100%',
              maxWidth: 440,
              maxHeight: isWeb ? '75vh' : '75%',
              borderRadius: 18,
              overflow: 'hidden',
              borderWidth: 1,
              borderColor: '#CBD5E1',
            }}
          >
            <View
              style={{
                backgroundColor: '#0F172A',
                paddingHorizontal: 16,
                paddingVertical: 12,
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <Text style={{ fontSize: 15, fontWeight: '700', color: '#FFFFFF' }}>
                {label || 'Select'}
              </Text>
              <TouchableOpacity onPress={() => setOpen(false)}>
                <Ionicons name="close" size={20} color="#CBD5E1" />
              </TouchableOpacity>
            </View>
            <View style={{ padding: 12 }}>
              {searchable ? (
                <SearchBar
                  value={query}
                  onChangeText={setQuery}
                  placeholder="Type to search..."
                />
              ) : null}
              <ScrollView style={{ maxHeight: isWeb ? '50vh' : 340 }}>
                {filtered.map((opt) => {
                  const selected = opt === value;
                  return (
                    <TouchableOpacity
                      key={opt}
                      onPress={() => {
                        onSelect(opt);
                        setOpen(false);
                      }}
                      style={{
                        paddingVertical: 11,
                        paddingHorizontal: 12,
                        borderRadius: 10,
                        backgroundColor: selected ? '#EFF6FF' : 'transparent',
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        borderBottomWidth: 1,
                        borderBottomColor: '#F1F5F9',
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 13.5,
                          fontWeight: selected ? '700' : '500',
                          color: selected ? '#1D4ED8' : '#0F172A',
                          flex: 1,
                        }}
                      >
                        {opt}
                      </Text>
                      {selected ? <Ionicons name="checkmark" size={16} color="#2563EB" /> : null}
                    </TouchableOpacity>
                  );
                })}
                {filtered.length === 0 ? (
                  <Text style={{ fontSize: 12, color: '#94A3B8', textAlign: 'center', paddingVertical: 16 }}>
                    No matching options
                  </Text>
                ) : null}
              </ScrollView>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};
