import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import apiClient, { extractErrorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';
import {
  ScreenWrapper,
  Card,
  StatusBadge,
  PrimaryButton,
  InputField,
  EmptyState,
  LoadingView,
  AppModal,
} from '../components/UI';

const DEFECT_CATEGORIES = [
  'Display problem',
  'Touch problem',
  'Battery problem',
  'Charging problem',
  'Speaker problem',
  'Microphone problem',
  'Camera problem',
  'Network problem',
  'Wi-Fi problem',
  'Motherboard problem',
  'Software problem',
  'Physical damage',
  'Other problems',
];

const INSPECTION_STATUSES = [
  'Not Inspected',
  'Inspection In Progress',
  'Defects Identified',
  'Repair Required',
  'No Repair Required',
];

export default function InspectionScreen() {
  const { showToast } = useToast();
  const [tab, setTab] = useState('pending'); // 'pending' | 'completed'
  const [inspections, setInspections] = useState([]);
  const [pendingMobiles, setPendingMobiles] = useState([]);
  const [allMobiles, setAllMobiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    usedMobile: '',
    defectCategories: [],
    defectDescription: '',
    inspectionResult: '',
    inspectionStatus: 'No Repair Required',
    notes: '',
  });

  const loadData = async () => {
    try {
      const [iRes, mRes] = await Promise.all([
        apiClient.get('/inspections', { params: { limit: 50 } }),
        apiClient.get('/used-mobiles', { params: { limit: 100 } }),
      ]);
      const rawMobiles = (mRes.data.data || []).filter((m) => m.status !== 'Sold');
      setInspections(iRes.data.data || []);
      setAllMobiles(rawMobiles);
      setPendingMobiles(
        rawMobiles.filter((m) => ['Inspection Pending', 'Purchased'].includes(m.status))
      );
    } catch (err) {
      Alert.alert('Error', extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadData();
      const timer = setInterval(loadData, 10000);
      return () => clearInterval(timer);
    }, [])
  );

  const openInspectModal = (mobileId = '') => {
    setForm({
      usedMobile: mobileId || pendingMobiles[0]?._id || allMobiles[0]?._id || '',
      defectCategories: [],
      defectDescription: '',
      inspectionResult: '',
      inspectionStatus: 'No Repair Required',
      notes: '',
    });
    setModalVisible(true);
  };

  const handleQuickReady = async (mobile) => {
    try {
      await apiClient.post('/inspections', {
        usedMobile: mobile._id,
        defectCategories: [],
        defectDescription: 'Passed quick inspection â€” no defects',
        inspectionResult: 'Ready for resale',
        inspectionStatus: 'No Repair Required',
      });
      loadData();
      showToast(`${mobile.brand} ${mobile.model} is now Ready for Sale`, 'success', 'Ready for Sale');
    } catch (err) {
      Alert.alert('Error', extractErrorMessage(err));
    }
  };

  const toggleDefect = (cat) => {
    setForm((prev) => {
      const exists = prev.defectCategories.includes(cat);
      return {
        ...prev,
        defectCategories: exists
          ? prev.defectCategories.filter((c) => c !== cat)
          : [...prev.defectCategories, cat],
      };
    });
  };

  const handleSave = async () => {
    if (!form.usedMobile) {
      Alert.alert('Validation', 'Please select a mobile to inspect.');
      return;
    }
    setSaving(true);
    try {
      await apiClient.post('/inspections', form);
      setModalVisible(false);
      loadData();
      showToast('Inspection recorded and mobile status updated.', 'success', 'Inspection Saved');
    } catch (err) {
      Alert.alert('Error', extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScreenWrapper>
      <View className="px-4 pt-3 flex-1">
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
          <Text style={{ fontSize: 16, fontWeight: '700', color: '#0F172A', flex: 1, marginRight: 8 }} numberOfLines={1}>
            Mobile Inspections
          </Text>
          <TouchableOpacity
            onPress={() => openInspectModal()}
            style={{
              backgroundColor: '#18181B',
              paddingHorizontal: 12,
              paddingVertical: 7,
              borderRadius: 9,
              flexDirection: 'row',
              alignItems: 'center',
            }}
          >
            <Ionicons name="add" size={15} color="#FFF" />
            <Text style={{ color: '#FFF', fontWeight: '600', fontSize: 12, marginLeft: 4 }}>
              Inspect
            </Text>
          </TouchableOpacity>
        </View>

        {/* Clear Uncollapsed Used Mobile Flow Cycle */}
        <View
          style={{
            backgroundColor: '#FEF3C7',
            borderWidth: 1,
            borderColor: '#BFDBFE',
            borderRadius: 10,
            padding: 10,
            marginBottom: 10,
          }}
        >
          <Text style={{ fontSize: 11, fontWeight: '700', color: '#1E40AF', marginBottom: 4 }}>
            Used Mobile Resale Cycle
          </Text>
          <Text style={{ fontSize: 11, color: '#1E3A8A', lineHeight: 16 }}>
            1. Intake (Customers / Buy Used Mobile)  â†’  2. Inspect Here (No Repair â†’ Ready for Sale | Defect â†’ Repair Orders)  â†’  3. Admin Fixes Selling Price  â†’  4. POS Sale
          </Text>
        </View>

        {/* Pending vs Completed Tabs */}
        <View style={{ flexDirection: 'row', backgroundColor: '#E2E8F0', padding: 4, borderRadius: 10, marginBottom: 10 }}>
          <TouchableOpacity
            onPress={() => setTab('pending')}
            style={{
              flex: 1,
              paddingVertical: 7,
              borderRadius: 8,
              alignItems: 'center',
              backgroundColor: tab === 'pending' ? '#FFFFFF' : 'transparent',
            }}
          >
            <Text style={{ fontSize: 12, fontWeight: '600', color: '#0F172A' }}>
              Pending Inspection ({pendingMobiles.length})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setTab('completed')}
            style={{
              flex: 1,
              paddingVertical: 7,
              borderRadius: 8,
              alignItems: 'center',
              backgroundColor: tab === 'completed' ? '#FFFFFF' : 'transparent',
            }}
          >
            <Text style={{ fontSize: 12, fontWeight: '600', color: '#0F172A' }}>
              Completed ({inspections.length})
            </Text>
          </TouchableOpacity>
        </View>

        {loading ? (
          <LoadingView />
        ) : tab === 'pending' ? (
          <FlatList
            data={pendingMobiles}
            keyExtractor={(item) => item._id}
            ListEmptyComponent={
              <EmptyState
                title="No mobiles pending inspection"
                subtitle="Second-hand mobiles registered without a defect appear here for inspection."
              />
            }
            renderItem={({ item }) => (
              <Card>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <View style={{ flex: 1, marginRight: 8 }}>
                    <Text style={{ fontSize: 13.5, fontWeight: '600', color: '#0F172A' }}>
                      {item.brand} {item.model}
                    </Text>
                    <Text style={{ fontSize: 11.5, color: '#64748B', marginTop: 2 }}>
                      {item.mobileId} â€¢ IMEI: {item.imei}
                    </Text>
                  </View>
                  <StatusBadge status={item.status} />
                </View>

                <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                  <TouchableOpacity
                    onPress={() => handleQuickReady(item)}
                    style={{
                      backgroundColor: '#059669',
                      paddingHorizontal: 10,
                      paddingVertical: 6,
                      borderRadius: 8,
                    }}
                  >
                    <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '600' }}>
                      No Defect â†’ Ready for Sale
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => openInspectModal(item._id)}
                    style={{
                      backgroundColor: '#18181B',
                      paddingHorizontal: 10,
                      paddingVertical: 6,
                      borderRadius: 8,
                    }}
                  >
                    <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '600' }}>
                      Inspect / Log Defect
                    </Text>
                  </TouchableOpacity>
                </View>
              </Card>
            )}
          />
        ) : (
          <FlatList
            data={inspections}
            keyExtractor={(item) => item._id}
            ListEmptyComponent={
              <EmptyState title="No completed inspections yet" subtitle="Inspect pending mobiles to record results." />
            }
            renderItem={({ item }) => (
              <Card>
                <View className="flex-row justify-between items-start">
                  <View className="flex-1">
                    <Text className="text-sm font-bold text-slate-900">
                      {item.usedMobile?.brand} {item.usedMobile?.model}
                    </Text>
                    <Text className="text-xs text-slate-500 mt-0.5">
                      IMEI: {item.imei} â€¢ {item.inspectionId}
                    </Text>
                  </View>
                  <StatusBadge status={item.inspectionStatus} />
                </View>
                {item.defectCategories?.length > 0 ? (
                  <Text className="text-xs text-rose-700 mt-2">
                    Defects: {item.defectCategories.join(', ')}
                  </Text>
                ) : null}
                {item.defectDescription ? (
                  <Text className="text-xs text-slate-600 mt-1">{item.defectDescription}</Text>
                ) : null}
              </Card>
            )}
          />
        )}
      </View>

      <AppModal visible={modalVisible} onClose={() => setModalVisible(false)} title="Record Inspection">
        <Text className="text-xs font-semibold text-slate-700 mb-1.5">Select Mobile *</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-3">
          {allMobiles.map((m) => (
            <TouchableOpacity
              key={m._id}
              onPress={() => setForm({ ...form, usedMobile: m._id })}
              className={`mr-2 px-3 py-2 rounded-xl border ${
                form.usedMobile === m._id
                  ? 'bg-blue-600 border-blue-600'
                  : 'bg-white border-slate-200'
              }`}
            >
              <Text
                className={`text-xs font-semibold ${
                  form.usedMobile === m._id ? 'text-white' : 'text-slate-700'
                }`}
              >
                {m.brand} {m.model} ({m.imei.slice(-4)})
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <Text className="text-xs font-semibold text-slate-700 mb-1.5">Inspection Status</Text>
        <View className="flex-row flex-wrap gap-2 mb-3">
          {INSPECTION_STATUSES.map((st) => (
            <TouchableOpacity
              key={st}
              onPress={() => setForm({ ...form, inspectionStatus: st })}
              className={`px-3 py-1.5 rounded-lg border ${
                form.inspectionStatus === st
                  ? 'bg-slate-900 border-slate-900'
                  : 'bg-slate-50 border-slate-200'
              }`}
            >
              <Text
                className={`text-xs ${
                  form.inspectionStatus === st ? 'text-white font-semibold' : 'text-slate-700'
                }`}
              >
                {st}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text className="text-xs font-semibold text-slate-700 mb-1.5">Defect Categories</Text>
        <View className="flex-row flex-wrap gap-1.5 mb-3">
          {DEFECT_CATEGORIES.map((cat) => {
            const active = form.defectCategories.includes(cat);
            return (
              <TouchableOpacity
                key={cat}
                onPress={() => toggleDefect(cat)}
                className={`px-2.5 py-1.5 rounded-lg border ${
                  active ? 'bg-rose-600 border-rose-600' : 'bg-white border-slate-200'
                }`}
              >
                <Text className={`text-[11px] ${active ? 'text-white font-semibold' : 'text-slate-700'}`}>
                  {cat}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <InputField
          label="Defect Description"
          value={form.defectDescription}
          onChangeText={(v) => setForm({ ...form, defectDescription: v })}
          placeholder="Describe defects found..."
          multiline
        />
        <InputField
          label="Inspection Result / Summary"
          value={form.inspectionResult}
          onChangeText={(v) => setForm({ ...form, inspectionResult: v })}
          placeholder="e.g. Needs display replacement"
        />

        <PrimaryButton title="Save Inspection" onPress={handleSave} loading={saving} className="mt-2" />
      </AppModal>
    </ScreenWrapper>
  );
}
