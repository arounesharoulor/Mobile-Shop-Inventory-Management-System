import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  Modal,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import apiClient, { extractErrorMessage } from '../api/client';
import {
  ScreenWrapper,
  Card,
  SearchBar,
  StatusBadge,
  PrimaryButton,
  InputField,
  EmptyState,
  LoadingView,
  AppModal,
} from '../components/UI';

export default function EmployeesScreen() {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all'); // 'all' | 'employee' | 'admin'
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [detailModal, setDetailModal] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    password: '',
    address: '',
    salary: '',
    role: 'employee',
  });

  const loadUsers = async () => {
    try {
      const res = await apiClient.get('/users', {
        params: {
          search,
          role: roleFilter === 'all' ? '' : roleFilter,
          limit: 100,
        },
      });
      setUsers(res.data.data || []);
    } catch (err) {
      Alert.alert('Error', extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadUsers();
    }, [search, roleFilter])
  );

  const handleCreate = async () => {
    if (!form.name.trim() || !form.phone.trim() || !form.email.trim() || form.password.length < 6) {
      Alert.alert('Validation', 'Name, phone, email, and password (min 6 chars) are required.');
      return;
    }
    setSaving(true);
    try {
      await apiClient.post('/users', {
        ...form,
        salary: Number(form.salary) || 0,
      });
      setModalVisible(false);
      setForm({ name: '', phone: '', email: '', password: '', address: '', salary: '', role: 'employee' });
      loadUsers();
      Alert.alert('Success', 'Staff account created.');
    } catch (err) {
      Alert.alert('Error', extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (emp) => {
    try {
      await apiClient.put(`/users/${emp._id}`, { isActive: !emp.isActive });
      loadUsers();
    } catch (err) {
      Alert.alert('Error', extractErrorMessage(err));
    }
  };

  const openEmployeeSummary = async (emp) => {
    try {
      const res = await apiClient.get(`/users/${emp._id}/summary`);
      setDetailModal(res.data.data);
    } catch (err) {
      Alert.alert('Error', extractErrorMessage(err));
    }
  };

  const loggedInEmployees = users.filter((u) => u.lastLogin);

  return (
    <ScreenWrapper>
      <View style={{ paddingHorizontal: 16, paddingTop: 12, flex: 1 }}>
        {/* Header */}
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <View style={{ flex: 1, marginRight: 8 }}>
            <Text maxFontSizeMultiplier={1.15} style={{ fontSize: 16, fontWeight: '800', color: '#0F172A' }} numberOfLines={1}>
              Employees & Logins
            </Text>
            <Text maxFontSizeMultiplier={1.15} style={{ fontSize: 11, color: '#64748B', marginTop: 1 }}>
              {users.length} staff â€¢ {loggedInEmployees.length} logged in
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => setModalVisible(true)}
            style={{
              backgroundColor: '#18181B',
              paddingHorizontal: 12,
              paddingVertical: 8,
              borderRadius: 10,
              flexDirection: 'row',
              alignItems: 'center',
            }}
          >
            <Ionicons name="person-add-outline" size={14} color="#FFF" />
            <Text maxFontSizeMultiplier={1.15} style={{ color: '#FFF', fontWeight: '700', fontSize: 12, marginLeft: 5 }}>
              Add Staff
            </Text>
          </TouchableOpacity>
        </View>

        <SearchBar value={search} onChangeText={setSearch} placeholder="Search name, email, ID..." />

        {/* Role Filter Pills */}
        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 10 }}>
          {[
            ['all', 'All Staff'],
            ['employee', 'Employees'],
            ['admin', 'Admins'],
          ].map(([key, label]) => (
            <TouchableOpacity
              key={key}
              onPress={() => setRoleFilter(key)}
              style={{
                paddingHorizontal: 12,
                paddingVertical: 6,
                borderRadius: 999,
                backgroundColor: roleFilter === key ? '#0F172A' : '#FFFFFF',
                borderWidth: 1,
                borderColor: roleFilter === key ? '#0F172A' : '#E2E8F0',
              }}
            >
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: '600',
                  color: roleFilter === key ? '#FFFFFF' : '#475569',
                }}
              >
                {label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {loading ? (
          <LoadingView />
        ) : (
          <FlatList
            data={users}
            keyExtractor={(item) => item._id}
            ListEmptyComponent={
              <EmptyState title="No staff accounts found" subtitle="Create an employee or wait for staff registration." />
            }
            renderItem={({ item }) => (
              <Card onPress={() => openEmployeeSummary(item)}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <View style={{ flex: 1, paddingRight: 8 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Text style={{ fontSize: 14, fontWeight: '700', color: '#0F172A' }}>
                        {item.name}
                      </Text>
                      <View
                        style={{
                          backgroundColor: item.role === 'admin' ? '#EEF2FF' : '#F1F5F9',
                          paddingHorizontal: 7,
                          paddingVertical: 2,
                          borderRadius: 6,
                        }}
                      >
                        <Text
                          style={{
                            fontSize: 10,
                            fontWeight: '700',
                            color: item.role === 'admin' ? '#4F46E5' : '#475569',
                          }}
                        >
                          {item.role.toUpperCase()}
                        </Text>
                      </View>
                    </View>
                    <Text style={{ fontSize: 11.5, color: '#64748B', marginTop: 2 }}>
                      {item.employeeId} â€¢ {item.email}
                    </Text>
                    <Text style={{ fontSize: 11.5, color: '#475569', marginTop: 2 }}>
                      {item.phone} {item.salary ? `â€¢ Salary: â‚¹${item.salary}` : ''}
                    </Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 6 }}>
                      <Ionicons
                        name={item.lastLogin ? 'checkmark-circle' : 'time-outline'}
                        size={13}
                        color={item.lastLogin ? '#059669' : '#94A3B8'}
                      />
                      <Text
                        style={{
                          fontSize: 11,
                          color: item.lastLogin ? '#059669' : '#94A3B8',
                          fontWeight: '600',
                          marginLeft: 4,
                        }}
                      >
                        {item.lastLogin
                          ? `Last Login: ${new Date(item.lastLogin).toLocaleString()}`
                          : 'Never logged in yet'}
                      </Text>
                    </View>
                  </View>

                  <TouchableOpacity onPress={() => toggleStatus(item)}>
                    <StatusBadge status={item.isActive ? 'Active' : 'Inactive'} />
                  </TouchableOpacity>
                </View>
              </Card>
            )}
          />
        )}
      </View>

      {/* Admin Create Employee Modal */}
      <AppModal visible={modalVisible} onClose={() => setModalVisible(false)} title="Create Staff Account">
        <InputField label="Full Name" value={form.name} onChangeText={(v) => setForm({ ...form, name: v })} required />
        <InputField label="Phone" value={form.phone} onChangeText={(v) => setForm({ ...form, phone: v })} keyboardType="phone-pad" required />
        <InputField label="Email" value={form.email} onChangeText={(v) => setForm({ ...form, email: v })} keyboardType="email-address" required />
        <InputField label="Password" value={form.password} onChangeText={(v) => setForm({ ...form, password: v })} secureTextEntry required />
        <InputField label="Address" value={form.address} onChangeText={(v) => setForm({ ...form, address: v })} />
        <InputField label="Monthly Salary (â‚¹)" value={form.salary} onChangeText={(v) => setForm({ ...form, salary: v })} keyboardType="numeric" />
        <View style={{ flexDirection: 'row', gap: 10, marginBottom: 14 }}>
          {['employee', 'admin'].map((r) => (
            <TouchableOpacity
              key={r}
              onPress={() => setForm({ ...form, role: r })}
              style={{
                flex: 1,
                paddingVertical: 10,
                borderRadius: 10,
                borderWidth: 1,
                borderColor: form.role === r ? '#18181B' : '#CBD5E1',
                backgroundColor: form.role === r ? '#FEF3C7' : '#F8FAFC',
                alignItems: 'center',
              }}
            >
              <Text style={{ fontSize: 12, fontWeight: '700', color: form.role === r ? '#09090B' : '#475569' }}>
                {r.toUpperCase()}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
        <PrimaryButton title="Create Staff Account" onPress={handleCreate} loading={saving} />
      </AppModal>

      {/* Employee Activity & Login Summary Modal */}
      <AppModal
        visible={Boolean(detailModal)}
        onClose={() => setDetailModal(null)}
        title={`${detailModal?.user?.name || 'Employee'} (${detailModal?.user?.role?.toUpperCase() || ''})`}
        icon="person-outline"
      >
        <Text style={{ fontSize: 11.5, color: '#64748B', marginBottom: 10 }}>
          ID: {detailModal?.user?.employeeId} â€¢ {detailModal?.user?.email}
        </Text>

        <View style={{ flexDirection: 'row', justifyContent: 'space-between', backgroundColor: '#F8FAFC', padding: 12, borderRadius: 12, marginBottom: 14, borderWidth: 1, borderColor: '#E2E8F0' }}>
          <View>
            <Text style={{ fontSize: 10, color: '#64748B' }}>Sales</Text>
            <Text style={{ fontSize: 14, fontWeight: '700', color: '#0F172A' }}>
              {detailModal?.metrics?.totalSalesCount || 0} (â‚¹{detailModal?.metrics?.totalSalesAmount || 0})
            </Text>
          </View>
          <View>
            <Text style={{ fontSize: 10, color: '#64748B' }}>Repairs Done</Text>
            <Text style={{ fontSize: 14, fontWeight: '700', color: '#059669' }}>
              {detailModal?.metrics?.completedRepairs || 0}
            </Text>
          </View>
          <View>
            <Text style={{ fontSize: 10, color: '#64748B' }}>Purchases</Text>
            <Text style={{ fontSize: 14, fontWeight: '700', color: '#18181B' }}>
              {detailModal?.metrics?.totalPurchasesRegistered || 0}
            </Text>
          </View>
        </View>

        <Text style={{ fontSize: 12, fontWeight: '700', color: '#334155', marginBottom: 8 }}>
          Recent Activity & Login Trail
        </Text>
        {(detailModal?.activities || []).length === 0 ? (
          <Text style={{ fontSize: 12, color: '#94A3B8' }}>No activity recorded yet.</Text>
        ) : (
          detailModal.activities.map((a) => (
            <View key={a._id} style={{ paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={{ fontSize: 11, fontWeight: '700', color: '#18181B' }}>{a.action}</Text>
                <Text style={{ fontSize: 10, color: '#94A3B8' }}>
                  {new Date(a.createdAt).toLocaleString()}
                </Text>
              </View>
              <Text style={{ fontSize: 12, color: '#334155', marginTop: 2 }}>{a.description}</Text>
            </View>
          ))
        )}
      </AppModal>
    </ScreenWrapper>
  );
}
