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
  Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Defs, LinearGradient, Stop, Path, Line, Circle } from 'react-native-svg';

export const ScreenWrapper = ({ children, scrollable = false }) => {
  const wrapperStyle = {
    flex: 1,
    backgroundColor: '#EAE7DF',
  };
  if (scrollable) {
    return (
      <SafeAreaView style={wrapperStyle} edges={['bottom']}>
        <ScrollView style={{ flex: 1, paddingHorizontal: 16, paddingTop: 12 }} showsVerticalScrollIndicator={false}>
          {children}
          <View style={{ height: 32 }} />
        </ScrollView>
      </SafeAreaView>
    );
  }
  return (
    <SafeAreaView style={wrapperStyle} edges={['bottom']}>
      {children}
    </SafeAreaView>
  );
};

export const Card = ({ children, style = {}, onPress }) => {
  const isWeb = Platform.OS === 'web';
  const fadeAnim = React.useRef(new Animated.Value(0)).current;
  const slideAnim = React.useRef(new Animated.Value(10)).current;
  const scaleAnim = React.useRef(new Animated.Value(1)).current;

  React.useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 280,
        useNativeDriver: !isWeb,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 280,
        useNativeDriver: !isWeb,
      }),
    ]).start();
  }, []);

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.975,
      useNativeDriver: !isWeb,
      speed: 32,
      bounciness: 4,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      useNativeDriver: !isWeb,
      speed: 24,
      bounciness: 6,
    }).start();
  };

  const cardStyle = StyleSheet.flatten([
    {
      backgroundColor: '#FFFFFF',
      borderRadius: isWeb ? 16 : 14,
      padding: isWeb ? 18 : 12,
      borderWidth: 1,
      borderColor: '#DCD7CD',
      marginBottom: isWeb ? 14 : 9,
      ...(isWeb
        ? {
            shadowColor: '#0A192F',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.05,
            shadowRadius: 8,
          }
        : {
            elevation: 0,
            shadowOpacity: 0,
          }),
    },
    style,
  ]);

  const animStyle = {
    opacity: fadeAnim,
    transform: [{ translateY: slideAnim }, { scale: scaleAnim }],
  };

  if (onPress) {
    const { width, minWidth, flex, marginBottom, ...innerCardStyle } = cardStyle;
    return (
      <Animated.View style={[{ width, minWidth, flex, marginBottom }, animStyle]}>
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={onPress}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          {...(isWeb
            ? {
                onMouseEnter: () =>
                  Animated.spring(scaleAnim, { toValue: 1.015, useNativeDriver: false, speed: 28 }).start(),
                onMouseLeave: () =>
                  Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: false, speed: 28 }).start(),
              }
            : {})}
          style={[innerCardStyle, { width: '100%', marginBottom: 0 }]}
        >
          {children}
        </TouchableOpacity>
      </Animated.View>
    );
  }
  return <Animated.View style={[cardStyle, animStyle]}>{children}</Animated.View>;
};

export const StatCard = ({ title, value, subtitle, icon, color = 'blue', onPress, style = {} }) => {
  const palette = {
    blue: { bg: '#F7F1E3', border: '#E5D5B0', fg: '#9A7B3E', accent: '#C6A96B' },
    emerald: { bg: '#ECFDF5', border: '#D1FAE5', fg: '#059669', accent: '#10B981' },
    amber: { bg: '#F7F1E3', border: '#E5D5B0', fg: '#9A7B3E', accent: '#C6A96B' },
    rose: { bg: '#FFF1F2', border: '#FECDD3', fg: '#E11D48', accent: '#F43F5E' },
    indigo: { bg: '#E6ECF5', border: '#C7D3E3', fg: '#0A192F', accent: '#172C48' },
    slate: { bg: '#E6ECF5', border: '#C7D3E3', fg: '#172C48', accent: '#0A192F' },
  };
  const p = palette[color] || palette.blue;
  const isWeb = Platform.OS === 'web';

  return (
    <Card
      onPress={onPress}
      style={{
        width: isWeb ? '23.8%' : '48.8%',
        minWidth: isWeb ? 180 : undefined,
        marginBottom: isWeb ? 14 : 10,
        padding: isWeb ? 16 : 13,
        borderRadius: 16,
        backgroundColor: '#FFFFFF',
        borderColor: '#E2E8F0',
        ...(isWeb
          ? {
              shadowColor: '#0F172A',
              shadowOffset: { width: 0, height: 3 },
              shadowOpacity: 0.04,
              shadowRadius: 10,
            }
          : {
              elevation: 0,
              shadowOpacity: 0,
            }),
        ...style,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <View style={{ flex: 1, paddingRight: 8 }}>
          <Text
            maxFontSizeMultiplier={1.15}
            style={{ fontSize: isWeb ? 12 : 11, fontWeight: '600', color: '#334155' }}
            numberOfLines={1}
          >
            {title}
          </Text>
          <Text
            maxFontSizeMultiplier={1.15}
            adjustsFontSizeToFit
            style={{
              fontSize: isWeb ? 21 : 17,
              fontWeight: '800',
              color: '#0F172A',
              marginTop: 4,
              letterSpacing: -0.3,
            }}
            numberOfLines={1}
          >
            {value}
          </Text>
        </View>
        <View
          style={{
            width: isWeb ? 38 : 34,
            height: isWeb ? 38 : 34,
            borderRadius: 11,
            backgroundColor: p.bg,
            borderWidth: 1,
            borderColor: p.border,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Ionicons name={icon || 'stats-chart'} size={isWeb ? 18 : 16} color={p.fg} />
        </View>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 }}>
        <View style={{ width: 26, height: 3, borderRadius: 2, backgroundColor: p.accent }} />
        {onPress ? (
          <Ionicons name="arrow-forward" size={12} color="#475569" />
        ) : null}
      </View>
      {subtitle ? (
        <Text maxFontSizeMultiplier={1.15} style={{ fontSize: 10, fontWeight: '500', color: '#334155', marginTop: 2 }} numberOfLines={1}>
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
    bg = '#FDE68A';
    text = '#1E40AF';
    dot = '#18181B';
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
    primary: '#0A192F',
    gold: '#C6A96B',
    success: '#059669',
    danger: '#E11D48',
    outline: '#FFFFFF',
    dark: '#172C48',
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
          borderColor: '#D6D1C7',
          opacity: disabled || loading ? 0.65 : 1,
          shadowColor: '#0A192F',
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
            color="#334155"
            style={{ marginRight: 7, marginTop: multiline ? 10 : 0 }}
          />
        ) : null}
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor="#64748B"
          keyboardType={keyboardType}
          secureTextEntry={secureTextEntry}
          multiline={multiline}
          editable={editable}
          style={{
            flex: 1,
            paddingVertical: isWeb ? 9 : 7.5,
            fontSize: isWeb ? 13.5 : 12.5,
            fontWeight: '500',
            color: editable ? '#0F172A' : '#334155',
            minHeight: multiline ? 72 : undefined,
            ...(isWeb ? { outlineStyle: 'none' } : {}),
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
      <Ionicons name="search-outline" size={16} color="#334155" />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#64748B"
        style={{
          flex: 1,
          marginLeft: 8,
          fontSize: isWeb ? 13.5 : 12.5,
          fontWeight: '500',
          color: '#0F172A',
          ...(isWeb ? { outlineStyle: 'none' } : {}),
        }}
      />
      {value ? (
        <TouchableOpacity onPress={() => onChangeText('')}>
          <Ionicons name="close-circle" size={16} color="#475569" />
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
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <View style={{ width: 4, height: isWeb ? 16 : 13, borderRadius: 2, backgroundColor: '#C6A96B' }} />
        <Text maxFontSizeMultiplier={1.15} style={{ fontSize: isWeb ? 16 : 13.5, fontWeight: isWeb ? '700' : '600', color: '#0A192F' }}>
          {title}
        </Text>
      </View>
      {actionLabel && onAction ? (
        <TouchableOpacity onPress={onAction}>
          <Text maxFontSizeMultiplier={1.15} style={{ fontSize: 11.5, fontWeight: '600', color: '#172C48' }}>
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
  <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#EAE7DF' }}>
    <ActivityIndicator size="large" color="#0A192F" />
    <Text style={{ fontSize: 12, color: '#172C48', marginTop: 8 }}>{message}</Text>
  </View>
);

export const SimpleBarChart = ({ title, data = [], currency = '₹', barColor = '#0A192F' }) => {
  const maxVal = Math.max(1, ...data.map((d) => Math.abs(d.value || 0)));
  const isWeb = Platform.OS === 'web';
  return (
    <Card>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
        <Text maxFontSizeMultiplier={1.15} style={{ fontSize: 14, fontWeight: '700', color: '#0A192F', flex: 1, marginRight: 8 }} numberOfLines={1}>
          {title}
        </Text>
        <View style={{ backgroundColor: '#172C48', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 }}>
          <Text style={{ fontSize: 10, fontWeight: isWeb ? '600' : '500', color: '#C6A96B' }}>LIVE</Text>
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
  lineColor = '#18181B',
  badge = 'GRAPH',
}) => {
  const [plotWidth, setPlotWidth] = React.useState(0);
  const [selectedIndex, setSelectedIndex] = React.useState(null);
  const [isHovered, setIsHovered] = React.useState(false);
  const rawId = React.useId ? React.useId() : Math.random().toString(36).slice(2);
  const gradId = `areaGrad_${String(rawId).replace(/[^a-zA-Z0-9_-]/g, '_')}`;
  const isWeb = Platform.OS === 'web';

  const formatCompact = (v) => {
    const num = Number(v || 0);
    const abs = Math.abs(num);
    const sign = num < 0 ? '-' : '';
    if (abs >= 100000) return `${sign}${currency}${(abs / 100000).toFixed(1)}L`;
    if (abs >= 1000) return `${sign}${currency}${(abs / 1000).toFixed(1)}k`;
    return `${sign}${currency}${Math.round(abs)}`;
  };

  const formatFull = (v) => `${currency}${Number(v || 0).toLocaleString('en-IN')}`;

  const totalValue = data.reduce((sum, d) => sum + Number(d.value || 0), 0);
  const rawMax = Math.max(0, ...data.map((d) => Number(d.value || 0)));
  const maxVal = rawMax > 0 ? Math.ceil(rawMax * 1.12) : 1000;
  const minVal = Math.min(0, ...data.map((d) => Number(d.value || 0)));
  const range = maxVal - minVal || 1;

  const plotHeight = 148;
  const topPad = 14;
  const bottomPad = 12;
  const usableHeight = plotHeight - topPad - bottomPad;
  const baselineY = topPad + (1 - (0 - minVal) / range) * usableHeight;

  const points =
    plotWidth > 0 && data.length > 0
      ? data.map((item, idx) => {
          const x =
            data.length === 1
              ? plotWidth / 2
              : 14 + (idx / (data.length - 1)) * Math.max(1, plotWidth - 28);
          const val = Number(item.value || 0);
          const y = topPad + (1 - (val - minVal) / range) * usableHeight;
          return { x, y, val, label: item.label };
        })
      : [];

  // Smooth horizontal-tangent cubic Bezier curve (zero overshoot below 0)
  const buildSmoothLinePath = (pts) => {
    if (pts.length === 0) return '';
    if (pts.length === 1) return `M ${pts[0].x} ${pts[0].y}`;
    let d = `M ${pts[0].x} ${pts[0].y}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i];
      const p1 = pts[i + 1];
      const cpOffset = (p1.x - p0.x) * 0.42;
      d += ` C ${p0.x + cpOffset} ${p0.y}, ${p1.x - cpOffset} ${p1.y}, ${p1.x} ${p1.y}`;
    }
    return d;
  };

  const linePath = buildSmoothLinePath(points);
  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x} ${baselineY} L ${points[0].x} ${baselineY} Z`
      : '';

  // Default active index: latest point (or highest non-zero if latest is 0)
  const defaultIdx = React.useMemo(() => {
    if (!data.length) return 0;
    const lastIdx = data.length - 1;
    if (Number(data[lastIdx]?.value || 0) > 0) return lastIdx;
    let bestIdx = lastIdx;
    let bestVal = -Infinity;
    data.forEach((d, i) => {
      if (Number(d.value || 0) > bestVal) {
        bestVal = Number(d.value || 0);
        bestIdx = i;
      }
    });
    return bestIdx;
  }, [data]);

  const activeIdx =
    selectedIndex !== null && selectedIndex < data.length ? selectedIndex : null;
  const activePoint = activeIdx !== null ? points[activeIdx] : null;
  const activeDatum = activeIdx !== null ? data[activeIdx] : null;

  const gridRatios = [0, 0.333, 0.666, 1];

  return (
    <Card>
      {/* Header Row */}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10, gap: 8 }}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text maxFontSizeMultiplier={1.15} style={{ fontSize: isWeb ? 14 : 13, fontWeight: isWeb ? '700' : '600', color: '#0F172A' }} numberOfLines={1}>
            {title}
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 3, flexWrap: 'wrap' }}>
            <View style={{ backgroundColor: '#FEF3C7', paddingHorizontal: 6, paddingVertical: 1.5, borderRadius: 5 }}>
              <Text style={{ fontSize: 9, fontWeight: isWeb ? '700' : '600', color: lineColor }}>{badge}</Text>
            </View>
            {subtitle ? (
              <Text style={{ fontSize: 10, color: '#64748B', flexShrink: 1 }} numberOfLines={1}>
                {subtitle}
              </Text>
            ) : null}
          </View>
        </View>

        <View style={{ alignItems: 'flex-end', flexShrink: 0 }}>
          <Text style={{ fontSize: 9, color: '#64748B', fontWeight: '500' }}>TOTAL</Text>
          <Text maxFontSizeMultiplier={1.1} style={{ fontSize: isWeb ? 15 : 13.5, fontWeight: isWeb ? '800' : '600', color: '#0F172A' }}>
            {formatFull(totalValue)}
          </Text>
        </View>
      </View>

      {/* Active Point Readout Pill (only shown while hovering on web or tapped on mobile) */}
      {activeDatum ? (
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: '#F8FAFC',
            borderWidth: 1,
            borderColor: '#E2E8F0',
            borderRadius: 9,
            paddingHorizontal: 10,
            paddingVertical: 6,
            gap: 6,
            marginBottom: 8,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: lineColor }} />
            <Text style={{ fontSize: 11, color: '#475569', fontWeight: '600' }} numberOfLines={1}>
              {activeDatum.fullLabel || activeDatum.label}
            </Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <Text style={{ fontSize: 11, fontWeight: isWeb ? '700' : '600', color: lineColor }}>
              Sales: {formatFull(activeDatum.value)}
            </Text>
            {activeDatum.profit !== undefined ? (
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: isWeb ? '700' : '600',
                  color: activeDatum.profit >= 0 ? '#059669' : '#E11D48',
                }}
              >
                Profit: {formatFull(activeDatum.profit)}
              </Text>
            ) : null}
          </View>
        </View>
      ) : (
        <Text style={{ fontSize: 10.5, color: '#94A3B8', marginBottom: 8 }}>
          {isWeb ? 'Hover over graph to inspect sales & profit' : 'Tap any point to view sales & profit (tap again to hide)'}
        </Text>
      )}

      {data.length === 0 ? (
        <Text style={{ fontSize: 12, color: '#94A3B8', paddingVertical: 20, textAlign: 'center' }}>
          No graph data available
        </Text>
      ) : (
        <View>
          <View style={{ flexDirection: 'row', alignItems: 'stretch' }}>
            {/* Y-axis Scale */}
            <View
              style={{
                width: 44,
                height: plotHeight,
                justifyContent: 'space-between',
                paddingTop: topPad - 6,
                paddingBottom: bottomPad - 6,
                paddingRight: 6,
              }}
            >
              {gridRatios.map((r, idx) => {
                const tickVal = maxVal - r * range;
                return (
                  <Text key={idx} style={{ fontSize: 9.5, color: '#94A3B8', textAlign: 'right' }} numberOfLines={1}>
                    {formatCompact(tickVal)}
                  </Text>
                );
              })}
            </View>

            {/* SVG Plot Canvas */}
            <View
              onLayout={(e) => setPlotWidth(e.nativeEvent.layout.width)}
              {...(isWeb
                ? {
                    onMouseLeave: () => {
                      setIsHovered(false);
                      setSelectedIndex(null);
                    },
                  }
                : {})}
              style={{ flex: 1, height: plotHeight, position: 'relative' }}
            >
              {plotWidth > 0 ? (
                <Svg width={plotWidth} height={plotHeight}>
                  <Defs>
                    <LinearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                      <Stop offset="0%" stopColor={lineColor} stopOpacity="0.24" />
                      <Stop offset="100%" stopColor={lineColor} stopOpacity="0.01" />
                    </LinearGradient>
                  </Defs>

                  {/* Dashed Horizontal Gridlines */}
                  {gridRatios.map((r, idx) => {
                    const y = topPad + r * usableHeight;
                    const isBase = r === 1;
                    return (
                      <Line
                        key={`grid-${idx}`}
                        x1={0}
                        y1={y}
                        x2={plotWidth}
                        y2={y}
                        stroke={isBase ? '#CBD5E1' : '#E2E8F0'}
                        strokeWidth={1}
                        strokeDasharray={isBase ? undefined : '4,4'}
                      />
                    );
                  })}

                  {/* Gradient Area Fill */}
                  {areaPath ? <Path d={areaPath} fill={`url(#${gradId})`} /> : null}

                  {/* Smooth Curve Stroke */}
                  {linePath ? (
                    <Path
                      d={linePath}
                      fill="none"
                      stroke={lineColor}
                      strokeWidth={2.5}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  ) : null}

                  {/* Active Vertical Crosshair */}
                  {activePoint ? (
                    <Line
                      x1={activePoint.x}
                      y1={topPad}
                      x2={activePoint.x}
                      y2={baselineY}
                      stroke={lineColor}
                      strokeOpacity={0.35}
                      strokeWidth={1.2}
                      strokeDasharray="3,3"
                    />
                  ) : null}

                  {/* Data Nodes */}
                  {points.map((pt, idx) => {
                    const isActive = idx === activeIdx;
                    return (
                      <React.Fragment key={`node-${idx}`}>
                        {isActive ? (
                          <Circle
                            cx={pt.x}
                            cy={pt.y}
                            r={8}
                            fill={lineColor}
                            fillOpacity={0.18}
                          />
                        ) : null}
                        <Circle
                          cx={pt.x}
                          cy={pt.y}
                          r={isActive ? 4.5 : 2.8}
                          fill="#FFFFFF"
                          stroke={pt.val < 0 ? '#E11D48' : lineColor}
                          strokeWidth={isActive ? 2.5 : 1.8}
                        />
                      </React.Fragment>
                    );
                  })}
                </Svg>
              ) : null}

              {/* Interactive Touch / Hover Columns */}
              {points.length > 0 ? (
                <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, flexDirection: 'row' }}>
                  {points.map((_, idx) => (
                    <TouchableOpacity
                      key={`hit-${idx}`}
                      activeOpacity={1}
                      onPress={() => {
                        setSelectedIndex((prev) => (prev === idx ? null : idx));
                        setIsHovered((prev) => !prev);
                      }}
                      {...(isWeb
                        ? {
                            onMouseEnter: () => {
                              setSelectedIndex(idx);
                              setIsHovered(true);
                            },
                          }
                        : {})}
                      style={{ flex: 1, height: '100%' }}
                    />
                  ))}
                </View>
              ) : null}

              {/* Floating Premium Hover / Tap Tooltip */}
              {activePoint && activeDatum && plotWidth > 0 ? (
                <View
                  pointerEvents="none"
                  style={{
                    position: 'absolute',
                    left: Math.min(Math.max(4, activePoint.x - 84), Math.max(4, plotWidth - 172)),
                    top: activePoint.y > 76 ? activePoint.y - 76 : Math.min(plotHeight - 72, activePoint.y + 12),
                    width: 168,
                    backgroundColor: '#0F172A',
                    borderRadius: 10,
                    paddingHorizontal: 10,
                    paddingVertical: 8,
                    borderWidth: 1,
                    borderColor: '#334155',
                    shadowColor: '#0F172A',
                    shadowOffset: { width: 0, height: 6 },
                    shadowOpacity: 0.25,
                    shadowRadius: 12,
                    elevation: 6,
                    zIndex: 20,
                  }}
                >
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                    <Text style={{ fontSize: 10, fontWeight: '700', color: '#E2E8F0' }} numberOfLines={1}>
                      {activeDatum.fullLabel || activeDatum.label}
                    </Text>
                    {activeDatum.ordersCount !== undefined ? (
                      <Text style={{ fontSize: 9, color: '#94A3B8' }}>
                        {activeDatum.ordersCount} {activeDatum.ordersCount === 1 ? 'order' : 'orders'}
                      </Text>
                    ) : null}
                  </View>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Text style={{ fontSize: 10, color: '#94A3B8' }}>Revenue</Text>
                    <Text style={{ fontSize: 11, fontWeight: '700', color: '#FFFFFF' }}>
                      {formatFull(activeDatum.value)}
                    </Text>
                  </View>
                  {activeDatum.profit !== undefined ? (
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 2 }}>
                      <Text style={{ fontSize: 10, color: '#94A3B8' }}>Profit</Text>
                      <Text
                        style={{
                          fontSize: 11,
                          fontWeight: '700',
                          color: activeDatum.profit >= 0 ? '#34D399' : '#FB7185',
                        }}
                      >
                        {formatFull(activeDatum.profit)}
                      </Text>
                    </View>
                  ) : null}
                </View>
              ) : null}
            </View>
          </View>

          {/* X-axis Labels */}
          <View style={{ flexDirection: 'row', marginLeft: 44, justifyContent: 'space-between', paddingHorizontal: 4, marginTop: 4 }}>
            {data.map((item, idx) => {
              const isActive = idx === activeIdx;
              return (
                <TouchableOpacity key={idx} onPress={() => setSelectedIndex((prev) => (prev === idx ? null : idx))} style={{ flex: 1 }}>
                  <Text
                    maxFontSizeMultiplier={1.1}
                    style={{
                      fontSize: 10,
                      color: isActive ? lineColor : '#64748B',
                      fontWeight: isActive ? '700' : '400',
                      textAlign: 'center',
                    }}
                    numberOfLines={1}
                  >
                    {item.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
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
          borderColor: open ? '#18181B' : '#CBD5E1',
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
                  ...(isWeb ? { outlineStyle: 'none' } : {}),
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
                    backgroundColor: selected ? '#FEF3C7' : '#FFFFFF',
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
                      color: selected ? '#09090B' : '#0F172A',
                      flex: 1,
                    }}
                  >
                    {opt}
                  </Text>
                  {selected ? <Ionicons name="checkmark" size={15} color="#18181B" /> : null}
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
