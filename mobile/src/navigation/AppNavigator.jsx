import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Platform,
  useWindowDimensions,
  PanResponder,
} from 'react-native';
import { NavigationContainer, createNavigationContainerRef } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import apiClient from '../api/client';
import { LoadingView } from '../components/UI';

import LoginScreen from '../screens/LoginScreen';
import AdminDashboardScreen from '../screens/AdminDashboardScreen';
import EmployeeDashboardScreen from '../screens/EmployeeDashboardScreen';
import POSScreen from '../screens/POSScreen';
import InventoryScreen from '../screens/InventoryScreen';
import RepairsScreen from '../screens/RepairsScreen';
import FinanceReportsScreen from '../screens/FinanceReportsScreen';
import MoreMenuScreen from '../screens/MoreMenuScreen';
import CustomersScreen from '../screens/CustomersScreen';
import CustomerDetailScreen from '../screens/CustomerDetailScreen';
import VendorsScreen from '../screens/VendorsScreen';
import VendorDetailScreen from '../screens/VendorDetailScreen';
import MobilePurchaseScreen from '../screens/MobilePurchaseScreen';
import InspectionScreen from '../screens/InspectionScreen';
import InvoicesScreen from '../screens/InvoicesScreen';
import EmployeesScreen from '../screens/EmployeesScreen';
import NotificationsScreen from '../screens/NotificationsScreen';
import ExpensesScreen from '../screens/ExpensesScreen';
import SettingsScreen from '../screens/SettingsScreen';

export const navigationRef = createNavigationContainerRef();

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();
const MoreStack = createNativeStackNavigator();
const WebStack = createNativeStackNavigator();

const ROUTE_TITLES = {
  Dashboard: 'Dashboard Overview',
  POS: 'Point of Sale (POS)',
  Invoices: 'Invoices & Customer Dues',
  Inventory: 'Accessories & Used Mobile Inventory',
  MobilePurchase: 'Used Mobile Purchase',
  Inspections: 'Mobile Inspection & Defects',
  Repairs: 'Repair & Service Management',
  Customers: 'Customer Management',
  CustomerDetail: 'Customer Profile & History',
  Vendors: 'Vendor Management',
  VendorDetail: 'Vendor Profile & Payables',
  Finance: 'Finance & Reports',
  Expenses: 'Shop Expenses',
  Employees: 'Employee Management',
  Notifications: 'Notifications & Alerts',
  Settings: 'Shop Settings',
  Profile: 'Profile & Shop Info',
};

function MoreNavigator({ isAdmin }) {
  return (
    <MoreStack.Navigator
      screenOptions={({ navigation }) => ({
        headerStyle: { backgroundColor: '#FFFFFF' },
        headerTitleStyle: { fontWeight: 'bold', fontSize: 16, color: '#0F172A' },
        headerLeft: () => (
          <TouchableOpacity
            onPress={() => navigation.getParent()?.navigate('Dashboard')}
            style={{
              marginRight: 10,
              padding: 6,
              borderRadius: 8,
              backgroundColor: '#F1F5F9',
            }}
          >
            <Ionicons name="arrow-back" size={18} color="#0F172A" />
          </TouchableOpacity>
        ),
      })}
    >
      <MoreStack.Screen name="MoreHome" component={MoreMenuScreen} options={{ title: 'Profile & Shop Info' }} />
      <MoreStack.Screen name="Customers" component={CustomersScreen} />
      <MoreStack.Screen name="CustomerDetail" component={CustomerDetailScreen} options={{ title: 'Customer Profile' }} />
      <MoreStack.Screen name="Inspections" component={InspectionScreen} options={{ title: 'Mobile Inspections' }} />
      <MoreStack.Screen name="Expenses" component={ExpensesScreen} options={{ title: 'Shop Expenses' }} />
      <MoreStack.Screen name="Invoices" component={InvoicesScreen} options={{ title: 'Stored Bills' }} />
      <MoreStack.Screen name="Notifications" component={NotificationsScreen} />
      {isAdmin ? (
        <>
          <MoreStack.Screen name="MobilePurchase" component={MobilePurchaseScreen} options={{ title: 'Used Mobile Purchase' }} />
          <MoreStack.Screen name="Vendors" component={VendorsScreen} />
          <MoreStack.Screen name="VendorDetail" component={VendorDetailScreen} options={{ title: 'Vendor Profile' }} />
          <MoreStack.Screen name="Employees" component={EmployeesScreen} options={{ title: 'Employees' }} />
          <MoreStack.Screen name="Finance" component={FinanceReportsScreen} options={{ title: 'Finance & Reports' }} />
          <MoreStack.Screen name="Settings" component={SettingsScreen} options={{ title: 'Shop Settings' }} />
        </>
      ) : null}
    </MoreStack.Navigator>
  );
}

function MainTabs() {
  const { isAdmin, commonDivisions } = useAuth();
  const showService = isAdmin || commonDivisions?.service !== false;
  const insets = useSafeAreaInsets();
  const bottomPad = Math.max(8, insets.bottom);
  const tabOrder = isAdmin
    ? ['Dashboard', 'Inventory', 'Repairs', 'Expenses', 'Finance', 'More']
    : showService
    ? ['Dashboard', 'POS', 'Inventory', 'Repairs', 'Expenses', 'More']
    : ['Dashboard', 'POS', 'Inventory', 'Expenses', 'More'];

  const panResponder = React.useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, gs) =>
          Math.abs(gs.dx) > 55 && Math.abs(gs.dx) > Math.abs(gs.dy) * 2,
        onPanResponderRelease: (_, gs) => {
          if (!navigationRef.isReady()) return;
          const current = navigationRef.getCurrentRoute()?.name;
          const idx = tabOrder.indexOf(current);
          if (idx === -1) return;
          if (gs.dx < -65 && idx < tabOrder.length - 1) {
            navigationRef.navigate(tabOrder[idx + 1]);
          } else if (gs.dx > 65 && idx > 0) {
            navigationRef.navigate(tabOrder[idx - 1]);
          }
        },
      }),
    [isAdmin]
  );

  return (
    <View style={{ flex: 1 }} {...panResponder.panHandlers}>
      <Tab.Navigator
      screenOptions={({ route, navigation }) => ({
        headerStyle: { backgroundColor: '#FFFFFF' },
        headerTitleStyle: { fontWeight: 'bold', fontSize: 16, color: '#0F172A' },
        headerLeft:
          route.name !== 'Dashboard'
            ? () => (
                <TouchableOpacity
                  onPress={() => navigation.navigate('Dashboard')}
                  style={{
                    marginLeft: 14,
                    padding: 6,
                    borderRadius: 8,
                    backgroundColor: '#F1F5F9',
                  }}
                >
                  <Ionicons name="arrow-back" size={18} color="#0F172A" />
                </TouchableOpacity>
              )
            : undefined,
        tabBarActiveTintColor: '#0A192F',
        tabBarInactiveTintColor: '#64748B',
        tabBarLabelStyle: { fontSize: 10.5, fontWeight: '600', marginTop: 2 },
        tabBarStyle: {
          paddingTop: 6,
          paddingBottom: bottomPad,
          height: 58 + bottomPad,
          backgroundColor: '#FFFFFF',
          borderTopColor: '#DCD7CD',
          borderTopWidth: 1,
          borderTopLeftRadius: 18,
          borderTopRightRadius: 18,
          shadowColor: '#0A192F',
          shadowOffset: { width: 0, height: -4 },
          shadowOpacity: 0.06,
          shadowRadius: 12,
          elevation: 8,
        },
        tabBarIcon: ({ color, focused }) => {
          const icons = {
            Dashboard: focused ? 'grid' : 'grid-outline',
            POS: focused ? 'cart' : 'cart-outline',
            Inventory: focused ? 'cube' : 'cube-outline',
            Repairs: focused ? 'construct' : 'construct-outline',
            Expenses: focused ? 'wallet' : 'wallet-outline',
            Finance: focused ? 'bar-chart' : 'bar-chart-outline',
            More: focused ? 'person' : 'person-outline',
          };
          return (
            <View
              style={{
                paddingHorizontal: 12,
                paddingVertical: 4,
                borderRadius: 10,
                backgroundColor: focused ? '#0A192F' : 'transparent',
              }}
            >
              <Ionicons name={icons[route.name] || 'ellipse'} size={19} color={focused ? '#C6A96B' : color} />
            </View>
          );
        },
      })}
    >
      <Tab.Screen
        name="Dashboard"
        component={isAdmin ? AdminDashboardScreen : EmployeeDashboardScreen}
        options={{ title: isAdmin ? 'Admin Dashboard' : 'Shop Dashboard', tabBarLabel: 'Home' }}
      />
      {!isAdmin ? (
        <Tab.Screen name="POS" component={POSScreen} options={{ title: 'POS Billing', tabBarLabel: 'POS' }} />
      ) : null}
      <Tab.Screen name="Inventory" component={InventoryScreen} options={{ tabBarLabel: 'Stock' }} />
      {showService ? <Tab.Screen name="Repairs" component={RepairsScreen} options={{ tabBarLabel: 'Repairs' }} /> : null}
      <Tab.Screen
        name="Expenses"
        component={ExpensesScreen}
        options={{ title: 'Daily Expenses', tabBarLabel: 'Expenses' }}
      />
      {isAdmin ? (
        <Tab.Screen name="Finance" component={FinanceReportsScreen} options={{ title: 'Finance', tabBarLabel: 'Finance' }} />
      ) : null}
      <Tab.Screen name="More" options={{ headerShown: false, tabBarLabel: 'Profile' }}>
        {() => <MoreNavigator isAdmin={isAdmin} />}
      </Tab.Screen>
    </Tab.Navigator>
    </View>
  );
}

function WebSidebarShell({ currentRoute }) {
  const { user, isAdmin, logout, commonDivisions } = useAuth();
  const showAcc = isAdmin || commonDivisions?.accessories !== false;
  const showService = isAdmin || commonDivisions?.service !== false;

  const sections = isAdmin
    ? [
        {
          title: 'OVERVIEW',
          items: [
            { id: 'Dashboard', name: 'Dashboard', label: 'Dashboard', icon: 'grid-outline' },
            { id: 'Profile', name: 'Profile', label: 'Profile & Shop Info', icon: 'person-outline' },
            { id: 'Notifications', name: 'Notifications', label: 'Notifications', icon: 'notifications-outline' },
          ],
        },
        {
          title: 'SALES & BILLING',
          items: [
            { id: 'POS', name: 'POS', label: 'POS Billing', icon: 'cart-outline' },
          ],
        },
        {
          title: 'STOCK & REPAIRS',
          items: [
            { id: 'Inventory', name: 'Inventory', label: 'Inventory', icon: 'cube-outline' },
            { id: 'MobilePurchase', name: 'MobilePurchase', label: 'Buy Used Mobile', icon: 'phone-portrait-outline' },
            { id: 'Inspections', name: 'Inspections', label: 'Inspections', icon: 'shield-checkmark-outline' },
            { id: 'Repairs', name: 'Repairs', label: 'Repair Orders', icon: 'construct-outline' },
            { id: 'Expenses', name: 'Expenses', label: 'Shop Expenses', icon: 'wallet-outline' },
          ],
        },
        {
          title: 'DIRECTORY',
          items: [
            { id: 'Customers', name: 'Customers', label: 'Customers', icon: 'people-outline' },
          ],
        },
        {
          title: 'ADMIN & FINANCE',
          items: [
            { id: 'Vendors', name: 'Vendors', label: 'Vendors & Bills', icon: 'business-outline' },
            { id: 'Invoices', name: 'Invoices', label: 'Invoices & Dues', icon: 'document-text-outline' },
            { id: 'Finance', name: 'Finance', label: 'Finance & Reports', icon: 'bar-chart-outline' },
          ],
        },
      ]
    : [
        {
          title: 'OVERVIEW',
          items: [
            { id: 'Dashboard', name: 'Dashboard', label: 'Dashboard', icon: 'grid-outline' },
            { id: 'Profile', name: 'Profile', label: 'Profile & Shop Info', icon: 'person-outline' },
            { id: 'Notifications', name: 'Notifications', label: 'Notifications', icon: 'notifications-outline' },
          ],
        },
        ...(showAcc
          ? [
              {
                title: '1. ACCESSORIES ONLY',
                items: [
                  { id: 'AccPOS', name: 'POS', label: 'Accessories POS', icon: 'cart-outline' },
                  { id: 'AccStock', name: 'Inventory', label: 'Accessories Stock', icon: 'headset-outline' },
                ],
              },
            ]
          : []),
        ...(showService
          ? [
              {
                title: '2. REPAIRS & 2ND-HAND',
                items: [
                  { id: 'Repairs', name: 'Repairs', label: 'Repair Orders', icon: 'construct-outline' },
                  { id: 'UsedMobileSale', name: 'Inventory', label: 'Used Mobile Sale', icon: 'phone-portrait-outline' },
                  { id: 'Inspections', name: 'Inspections', label: 'Inspections', icon: 'shield-checkmark-outline' },
                  { id: 'Customers', name: 'Customers', label: 'Customers', icon: 'people-outline' },
                ],
              },
            ]
          : []),
        {
          title: 'COMMON (BOTH)',
          items: [
            { id: 'Invoices', name: 'Invoices', label: 'Stored Bills', icon: 'document-text-outline' },
            { id: 'Expenses', name: 'Expenses', label: 'Shop Expenses', icon: 'wallet-outline' },
          ],
        },
      ];

  const navigateTo = (routeName) => {
    if (navigationRef.isReady()) {
      navigationRef.navigate(routeName);
    }
  };

  return (
    <View style={{ flex: 1, flexDirection: 'row', minHeight: '100vh', backgroundColor: '#EAE7DF' }}>
      {/* Fixed Left Sidebar */}
      <View
        style={{
          width: 260,
          backgroundColor: '#0A192F',
          borderRightWidth: 1,
          borderRightColor: '#172C48',
          justifyContent: 'space-between',
        }}
      >
        <View style={{ flex: 1 }}>
          {/* Brand Header */}
          <View
            style={{
              paddingHorizontal: 20,
              paddingVertical: 18,
              borderBottomWidth: 1,
              borderBottomColor: '#172C48',
              flexDirection: 'row',
              alignItems: 'center',
            }}
          >
            <View
              style={{
                width: 38,
                height: 38,
                borderRadius: 10,
                backgroundColor: '#C6A96B',
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: 10,
              }}
            >
              <Ionicons name="phone-portrait-outline" size={20} color="#0A192F" />
            </View>
            <View>
              <Text style={{ fontSize: 15, fontWeight: '800', color: '#FFFFFF' }}>
                A2S Communications
              </Text>
              <Text style={{ fontSize: 10, fontWeight: '700', color: '#C6A96B', textTransform: 'uppercase' }}>
                {isAdmin ? 'Admin Console' : 'Shop Common Portal'}
              </Text>
            </View>
          </View>

          {/* Navigation Menu */}
          <ScrollView style={{ flex: 1, paddingHorizontal: 12, paddingTop: 12 }} showsVerticalScrollIndicator={false}>
            {sections.map((sec) => (
              <View key={sec.title} style={{ marginBottom: 16 }}>
                <Text
                  style={{
                    fontSize: 10,
                    fontWeight: '700',
                    color: '#64748B',
                    letterSpacing: 0.8,
                    paddingHorizontal: 10,
                    marginBottom: 6,
                  }}
                >
                  {sec.title}
                </Text>
                {sec.items.map((item) => {
                  const active = currentRoute === item.name;
                  return (
                    <TouchableOpacity
                      key={item.id || item.name}
                      onPress={() => navigateTo(item.name)}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        paddingVertical: 10,
                        paddingHorizontal: 12,
                        borderRadius: 10,
                        marginBottom: 3,
                        backgroundColor: active ? '#172C48' : 'transparent',
                        borderWidth: 1,
                        borderColor: active ? 'rgba(198, 169, 107, 0.45)' : 'transparent',
                      }}
                    >
                      <Ionicons
                        name={item.icon}
                        size={18}
                        color={active ? '#C6A96B' : '#94A3B8'}
                      />
                      <Text
                        style={{
                          fontSize: 13,
                          fontWeight: active ? '700' : '500',
                          color: active ? '#FFFFFF' : '#EAE7DF',
                          marginLeft: 10,
                        }}
                      >
                        {item.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            ))}
          </ScrollView>
        </View>

        {/* User Footer */}
        <View
          style={{
            padding: 14,
            borderTopWidth: 1,
            borderTopColor: '#172C48',
            backgroundColor: '#071224',
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <View style={{ flex: 1, marginRight: 8 }}>
              <Text style={{ fontSize: 13, fontWeight: '700', color: '#FFFFFF' }} numberOfLines={1}>
                {user?.name}
              </Text>
              <Text style={{ fontSize: 11, color: '#C6A96B' }} numberOfLines={1}>
                {user?.email}
              </Text>
            </View>
            <TouchableOpacity
              onPress={logout}
              style={{
                backgroundColor: '#172C48',
                padding: 8,
                borderRadius: 10,
              }}
            >
              <Ionicons name="log-out-outline" size={18} color="#FDA4AF" />
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Main Content Area */}
      <View
        style={{
          flex: 1,
          backgroundColor: '#EAE7DF',
        }}
      >
        {/* Top Bar */}
        <View
          style={{
            height: 62,
            backgroundColor: '#FFFFFF',
            borderBottomWidth: 1,
            borderBottomColor: '#DCD7CD',
            paddingHorizontal: 24,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            {navigationRef.isReady() && navigationRef.canGoBack() ? (
              <TouchableOpacity
                onPress={() => navigationRef.goBack()}
                style={{
                  padding: 6,
                  borderRadius: 8,
                  backgroundColor: '#F1F5F9',
                }}
              >
                <Ionicons name="arrow-back" size={18} color="#0F172A" />
              </TouchableOpacity>
            ) : null}
            <Text style={{ fontSize: 17, fontWeight: '700', color: '#0F172A' }}>
              {ROUTE_TITLES[currentRoute] || 'A2S Communications'}
            </Text>
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <TouchableOpacity
              onPress={() => navigateTo('POS')}
              style={{
                backgroundColor: '#0A192F',
                paddingHorizontal: 14,
                paddingVertical: 8,
                borderRadius: 10,
                flexDirection: 'row',
                alignItems: 'center',
              }}
            >
              <Ionicons name="add-circle-outline" size={16} color="#C6A96B" />
              <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '700', marginLeft: 5 }}>
                POS Billing (Sell)
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => navigateTo('Notifications')}
              style={{
                width: 38,
                height: 38,
                borderRadius: 10,
                backgroundColor: '#F8FAFC',
                borderWidth: 1,
                borderColor: '#E2E8F0',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Ionicons name="notifications-outline" size={18} color="#334155" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Active Screen */}
        <View style={{ flex: 1 }}>
          <WebStack.Navigator screenOptions={{ headerShown: false }}>
            <WebStack.Screen
              name="Dashboard"
              component={isAdmin ? AdminDashboardScreen : EmployeeDashboardScreen}
            />
            <WebStack.Screen name="POS" component={POSScreen} />
            <WebStack.Screen name="Inventory" component={InventoryScreen} />
            <WebStack.Screen name="Repairs" component={RepairsScreen} />
            <WebStack.Screen name="Customers" component={CustomersScreen} />
            <WebStack.Screen name="CustomerDetail" component={CustomerDetailScreen} />
            <WebStack.Screen name="Inspections" component={InspectionScreen} />
            <WebStack.Screen name="Expenses" component={ExpensesScreen} />
            <WebStack.Screen name="Invoices" component={InvoicesScreen} />
            <WebStack.Screen name="Notifications" component={NotificationsScreen} />
            <WebStack.Screen name="Profile" component={MoreMenuScreen} />
            {isAdmin ? (
              <>
                <WebStack.Screen name="MobilePurchase" component={MobilePurchaseScreen} />
                <WebStack.Screen name="Vendors" component={VendorsScreen} />
                <WebStack.Screen name="VendorDetail" component={VendorDetailScreen} />
                <WebStack.Screen name="Finance" component={FinanceReportsScreen} />
                <WebStack.Screen name="Employees" component={EmployeesScreen} />
                <WebStack.Screen name="Settings" component={SettingsScreen} />
              </>
            ) : null}
          </WebStack.Navigator>
        </View>
      </View>
    </View>
  );
}

export default function AppNavigator() {
  const { user, loading } = useAuth();
  const { showToast } = useToast();
  const { width } = useWindowDimensions();
  const [currentRoute, setCurrentRoute] = useState('Dashboard');
  const seenNotifIds = useRef(new Set());
  const isInitialNotifLoad = useRef(true);
  const isWideWeb = Platform.OS === 'web' && width >= 860;

  useEffect(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      if (!document.getElementById('a2s-premium-font')) {
        const link = document.createElement('link');
        link.id = 'a2s-premium-font';
        link.rel = 'stylesheet';
        link.href =
          'https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap';
        document.head.appendChild(link);
      }
      if (!document.getElementById('a2s-premium-typography')) {
        const styleEl = document.createElement('style');
        styleEl.id = 'a2s-premium-typography';
        styleEl.textContent = `
          html, body, input, textarea, button, select {
            font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            -webkit-font-smoothing: antialiased;
            -moz-osx-font-smoothing: grayscale;
            letter-spacing: -0.01em;
          }
        `;
        document.head.appendChild(styleEl);
      }
    }
  }, []);

  useEffect(() => {
    if (!user) {
      seenNotifIds.current.clear();
      isInitialNotifLoad.current = true;
      return;
    }

    const pollNotifications = async () => {
      try {
        const res = await apiClient.get('/notifications', { params: { limit: 5 } });
        const list = res.data?.data || [];
        if (isInitialNotifLoad.current) {
          list.forEach((n) => seenNotifIds.current.add(n._id));
          isInitialNotifLoad.current = false;
          return;
        }
        for (const n of list) {
          if (!seenNotifIds.current.has(n._id)) {
            seenNotifIds.current.add(n._id);
            showToast(n.message, 'info', n.title);
          }
        }
      } catch {
        // Silent background poll
      }
    };

    pollNotifications();
    const interval = setInterval(pollNotifications, 12000);
    return () => clearInterval(interval);
  }, [user, showToast]);

  if (loading) {
    return <LoadingView message="Starting A2S Communications..." />;
  }

  return (
    <NavigationContainer
      ref={navigationRef}
      onStateChange={() => {
        const route = navigationRef.getCurrentRoute();
        if (route?.name) setCurrentRoute(route.name);
      }}
    >
      {!user ? (
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          <Stack.Screen name="Login" component={LoginScreen} />
        </Stack.Navigator>
      ) : isWideWeb ? (
        <WebSidebarShell currentRoute={currentRoute} />
      ) : (
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          <Stack.Screen name="Main" component={MainTabs} />
        </Stack.Navigator>
      )}
    </NavigationContainer>
  );
}
