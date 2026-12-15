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
      <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: dot, marginRight: 5 }} />
      <Text style={{ fontSize: 10, fontWeight: '500', color: text }}>{status}</Text>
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
          borderRadius: 10,
          paddingVertical: Platform.OS === 'web' ? 12 : 10,
          paddingHorizontal: 16,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          borderWidth: variant === 'outline' ? 1 : 0,
          borderColor: '#CBD5E1',
          opacity: disabled || loading ? 0.65 : 1,
          shadowColor: variant === 'primary' ? '#2563EB' : '#0F172A',
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: variant === 'outline' ? 0 : 0.14,
          shadowRadius: 4,
          elevation: variant === 'outline' ? 0 : 2,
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
              fontWeight: '600',
              fontSize: Platform.OS === 'web' ? 13.5 : 13,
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
}) => {
  const isWeb = Platform.OS === 'web';
  return (
    <View style={{ marginBottom: isWeb ? 12 : 9 }}>
      {label ? (
        <Text style={{ fontSize: isWeb ? 12 : 11, fontWeight: '500', color: '#475569', marginBottom: 4 }}>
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
          borderRadius: 10,
          paddingHorizontal: 10,
          overflow: 'hidden',
        }}
      >
        {leftIcon ? (
          <Ionicons
            name={leftIcon}
            size={16}
            color="#64748B"
            style={{ marginRight: 7, marginTop: multiline ? 10 : 0 }}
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
            paddingVertical: isWeb ? 9 : 7.5,
            fontSize: isWeb ? 13.5 : 12.5,
            fontWeight: '400',
            color: editable ? '#0F172A' : '#64748B',
            minHeight: multiline ? 72 : undefined,
            outlineStyle: isWeb ? 'none' : undefined,
          }}
          textAlignVertical={multiline ? 'top' : 'center'}
        />
        {rightElement || null}
      </View>
    </View>
  );
};

export const SearchBar = ({ value, onChangeText, placeholder = 'Search...' }) => {
  const isWeb = Platform.OS === 'web';
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFFFFF',
        borderWidth: 1,
        borderColor: '#E2E8F0',
        borderRadius: 10,
        paddingHorizontal: 10,
        paddingVertical: isWeb ? 8 : 6.5,
        marginBottom: 10,
      }}
    >
      <Ionicons name="search-outline" size={16} color="#64748B" />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#94A3B8"
        style={{
          flex: 1,
          marginLeft: 8,
          fontSize: isWeb ? 13.5 : 12.5,
          fontWeight: '400',
          color: '#0F172A',
          outlineStyle: isWeb ? 'none' : undefined,
        }}
      />
      {value ? (
        <TouchableOpacity onPress={() => onChangeText('')}>
          <Ionicons name="close-circle" size={16} color="#94A3B8" />
        </TouchableOpacity>
      ) : null}
    </View>
  );
};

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

export const LineGraphChart = ({
  title,
  subtitle,
  data = [],
  currency = '₹',
  lineColor = '#2563EB',
  fillColor = 'rgba(37, 99, 235, 0.10)',
  badge = 'GRAPH',
}) => {
  const [plotWidth, setPlotWidth] = React.useState(0);
  const isWeb = Platform.OS === 'web';
  const formatCompact = (v) => {
    const num = Number(v || 0);
    const abs = Math.abs(num);
    const sign = num < 0 ? '-' : '';
    if (abs >= 100000) return `${sign}${currency}${(abs / 100000).toFixed(1)}L`;
    if (abs >= 1000) return `${sign}${currency}${(abs / 1000).toFixed(1)}k`;
    return `${sign}${currency}${Math.round(abs)}`;
  };

  const maxVal = Math.max(1, ...data.map((d) => Number(d.value || 0)));
  const minVal = Math.min(0, ...data.map((d) => Number(d.value || 0)));
  const range = maxVal - minVal || 1;
  const plotHeight = 132;
  const topPad = 22;
  const bottomPad = 10;
  const usableHeight = plotHeight - topPad - bottomPad;
  const baselineY = topPad + (1 - (0 - minVal) / range) * usableHeight;

  const points =
    plotWidth > 0 && data.length > 0
      ? data.map((item, idx) => {
          const x =
            data.length === 1
              ? plotWidth / 2
              : 18 + (idx / (data.length - 1)) * Math.max(1, plotWidth - 36);
          const val = Number(item.value || 0);
          const y = topPad + (1 - (val - minVal) / range) * usableHeight;
          return { x, y, val, label: item.label };
        })
      : [];

  const gridTicks = [maxVal, minVal + range / 2, minVal];

  return (
    <Card>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
        <View style={{ flex: 1, marginRight: 8 }}>
          <Text maxFontSizeMultiplier={1.15} style={{ fontSize: isWeb ? 14 : 13, fontWeight: isWeb ? '700' : '600', color: '#0F172A' }} numberOfLines={1}>
            {title}
          </Text>
          {subtitle ? (
            <Text style={{ fontSize: 10.5, color: '#64748B', marginTop: 1 }} numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
        </View>
        <View style={{ backgroundColor: '#EFF6FF', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 }}>
          <Text style={{ fontSize: 10, fontWeight: isWeb ? '600' : '500', color: lineColor }}>{badge}</Text>
        </View>
      </View>

      {data.length === 0 ? (
        <Text style={{ fontSize: 12, color: '#94A3B8', paddingVertical: 16 }}>No graph data available</Text>
      ) : (
        <View>
          <View style={{ flexDirection: 'row', alignItems: 'stretch' }}>
            {/* Y-axis scale */}
            <View style={{ width: 44, height: plotHeight, justifyContent: 'space-between', paddingTop: topPad - 6, paddingBottom: bottomPad - 6, paddingRight: 6 }}>
              {gridTicks.map((tick, idx) => (
                <Text key={idx} style={{ fontSize: 9.5, color: '#94A3B8', textAlign: 'right' }} numberOfLines={1}>
                  {formatCompact(tick)}
                </Text>
              ))}
            </View>

            {/* Plot canvas */}
            <View
              onLayout={(e) => setPlotWidth(e.nativeEvent.layout.width)}
              style={{ flex: 1, height: plotHeight, position: 'relative' }}
            >
              {/* Horizontal Gridlines */}
              {[0, 0.5, 1].map((ratio, idx) => (
                <View
                  key={idx}
                  style={{
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    top: topPad + ratio * usableHeight,
                    height: 1,
                    backgroundColor: ratio === 1 ? '#CBD5E1' : '#F1F5F9',
                  }}
                />
              ))}

              {/* Subtle vertical area columns */}
              {points.map((pt, idx) => {
                const colHeight = Math.max(0, baselineY - pt.y);
                return (
                  <View
                    key={`area-${idx}`}
                    style={{
                      position: 'absolute',
                      left: pt.x - (isWeb ? 10 : 7),
                      top: pt.y,
                      width: isWeb ? 20 : 14,
                      height: colHeight,
                      backgroundColor: fillColor,
                      borderTopLeftRadius: 6,
                      borderTopRightRadius: 6,
                    }}
                  />
                );
              })}

              {/* Connected Line Segments */}
              {points.slice(0, -1).map((p1, idx) => {
                const p2 = points[idx + 1];
                const dx = p2.x - p1.x;
                const dy = p2.y - p1.y;
                const len = Math.sqrt(dx * dx + dy * dy);
                const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
                const midX = (p1.x + p2.x) / 2;
                const midY = (p1.y + p2.y) / 2;
                return (
                  <View
                    key={`seg-${idx}`}
                    style={{
                      position: 'absolute',
                      left: midX - len / 2,
                      top: midY - 1.25,
                      width: len,
                      height: 2.5,
                      borderRadius: 2,
                      backgroundColor: lineColor,
                      transform: [{ rotate: `${angle}deg` }],
                    }}
                  />
                );
              })}

              {/* Data Nodes & Value Labels */}
              {points.map((pt, idx) => (
                <React.Fragment key={`pt-${idx}`}>
                  <Text
                    maxFontSizeMultiplier={1.1}
                    style={{
                      position: 'absolute',
                      left: pt.x - 22,
                      top: Math.max(0, pt.y - 18),
                      width: 44,
                      textAlign: 'center',
                      fontSize: 9.5,
                      fontWeight: isWeb ? '600' : '500',
                      color: pt.val < 0 ? '#E11D48' : '#334155',
                    }}
                    numberOfLines={1}
                  >
                    {formatCompact(pt.val)}
                  </Text>
                  <View
                    style={{
                      position: 'absolute',
                      left: pt.x - 4.5,
                      top: pt.y - 4.5,
                      width: 9,
                      height: 9,
                      borderRadius: 5,
                      backgroundColor: '#FFFFFF',
                      borderWidth: 2.5,
                      borderColor: pt.val < 0 ? '#E11D48' : lineColor,
                    }}
                  />
                </React.Fragment>
              ))}
            </View>
          </View>

          {/* X-axis Labels */}
          <View style={{ flexDirection: 'row', marginLeft: 44, justifyContent: 'space-between', paddingHorizontal: 4, marginTop: 4 }}>
            {data.map((item, idx) => (
              <Text
                key={idx}
                maxFontSizeMultiplier={1.1}
                style={{ fontSize: 10, color: '#64748B', fontWeight: isWeb ? '600' : '400', textAlign: 'center', flex: 1 }}
                numberOfLines={1}
              >
                {item.label}
              </Text>
            ))}
          </View>
        </View>
      )}
    </Card>
  );
};

export const AppModal = ({ visible, onClose, title, icon = 'layers-outline', children }) => {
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
          padding: isWeb ? 24 : 12,
        }}
      >
        <View
          style={{
            backgroundColor: '#FFFFFF',
            width: '100%',
            maxWidth: isWeb ? 520 : 420,
            maxHeight: isWeb ? '88vh' : '88%',
            borderRadius: isWeb ? 18 : 16,
            overflow: 'hidden',
            borderWidth: 1,
            borderColor: '#CBD5E1',
            shadowColor: '#0F172A',
            shadowOffset: { width: 0, height: 12 },
            shadowOpacity: 0.22,
            shadowRadius: 24,
            elevation: 10,
          }}
        >
          {/* Premium Dark Navy Header */}
          <View
            style={{
              backgroundColor: '#0F172A',
              paddingHorizontal: isWeb ? 18 : 14,
              paddingVertical: isWeb ? 12 : 10,
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1, marginRight: 10 }}>
              <View
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 8,
                  backgroundColor: 'rgba(37, 99, 235, 0.28)',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginRight: 9,
                }}
              >
                <Ionicons name={icon} size={15} color="#60A5FA" />
              </View>
              <Text
                style={{ fontSize: isWeb ? 15 : 14, fontWeight: '600', color: '#FFFFFF', flex: 1 }}
                numberOfLines={1}
              >
                {title}
              </Text>
            </View>
            <TouchableOpacity
              onPress={onClose}
              style={{
                width: 28,
                height: 28,
                borderRadius: 8,
                backgroundColor: '#1E293B',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Ionicons name="close" size={16} color="#CBD5E1" />
            </TouchableOpacity>
          </View>

          {/* Scrollable Body */}
          <ScrollView
            style={{ maxHeight: isWeb ? '74vh' : '82%' }}
            contentContainerStyle={{ padding: isWeb ? 18 : 13 }}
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
    <View style={{ marginBottom: isWeb ? 12 : 9 }}>
      {label ? (
        <Text style={{ fontSize: isWeb ? 12 : 11, fontWeight: '500', color: '#475569', marginBottom: 4 }}>
          {label} {required ? <Text style={{ color: '#E11D48' }}>*</Text> : null}
        </Text>
      ) : null}
      <TouchableOpacity
        onPress={() => {
          setQuery('');
          setOpen(!open);
        }}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          backgroundColor: '#FFFFFF',
          borderWidth: 1,
          borderColor: open ? '#2563EB' : '#CBD5E1',
          borderRadius: 10,
          paddingHorizontal: 10,
          paddingVertical: isWeb ? 9 : 8,
        }}
      >
        <Text
          style={{
            fontSize: isWeb ? 13.5 : 12.5,
            fontWeight: '400',
            color: value ? '#0F172A' : '#94A3B8',
            flex: 1,
          }}
          numberOfLines={1}
        >
          {value || placeholder}
        </Text>
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={15} color="#64748B" />
      </TouchableOpacity>

      {open ? (
        <View
          style={{
            marginTop: 4,
            backgroundColor: '#FFFFFF',
            borderWidth: 1,
            borderColor: '#CBD5E1',
            borderRadius: 12,
            overflow: 'hidden',
            shadowColor: '#0F172A',
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.08,
            shadowRadius: 8,
            elevation: 4,
          }}
        >
          {searchable ? (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                borderBottomWidth: 1,
                borderBottomColor: '#E2E8F0',
                paddingHorizontal: 10,
                paddingVertical: 7,
                backgroundColor: '#F8FAFC',
              }}
            >
              <Ionicons name="search-outline" size={15} color="#64748B" />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder="Type to filter..."
                placeholderTextColor="#94A3B8"
                style={{
                  flex: 1,
                  marginLeft: 6,
                  fontSize: 13,
                  color: '#0F172A',
                  outlineStyle: isWeb ? 'none' : undefined,
                }}
              />
            </View>
          ) : null}
          <ScrollView style={{ maxHeight: 190 }} nestedScrollEnabled keyboardShouldPersistTaps="handled">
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
                    paddingVertical: 9,
                    paddingHorizontal: 12,
                    backgroundColor: selected ? '#EFF6FF' : '#FFFFFF',
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    borderBottomWidth: 1,
                    borderBottomColor: '#F1F5F9',
                  }}
                >
                  <Text
                    style={{
                      fontSize: 13,
                      fontWeight: selected ? '600' : '400',
                      color: selected ? '#1D4ED8' : '#0F172A',
                      flex: 1,
                    }}
                  >
                    {opt}
                  </Text>
                  {selected ? <Ionicons name="checkmark" size={15} color="#2563EB" /> : null}
                </TouchableOpacity>
              );
            })}
            {filtered.length === 0 ? (
              <Text style={{ fontSize: 12, color: '#94A3B8', textAlign: 'center', paddingVertical: 12 }}>
                No matching options
              </Text>
            ) : null}
          </ScrollView>
        </View>
      ) : null}
    </View>
  );
};
