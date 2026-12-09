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
  const [inspections, setInspections] = useState([]);
  const [mobiles, setMobiles] = useState([]);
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
      setInspections(iRes.data.data || []);
      setMobiles((mRes.data.data || []).filter((m) => m.status !== 'Sold'));
    } catch (err) {
      Alert.alert('Error', extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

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
      Alert.alert('Success', 'Inspection recorded and mobile status updated.');
    } catch (err) {
      Alert.alert('Error', extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScreenWrapper>
      <View className="px-4 pt-3 flex-1">
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <Text maxFontSizeMultiplier={1.15} style={{ fontSize: 17, fontWeight: '800', color: '#0F172A', flex: 1, marginRight: 8 }} numberOfLines={1}>
            Mobile Inspections
          </Text>
          <TouchableOpacity
            onPress={() => setModalVisible(true)}
            style={{
              backgroundColor: '#2563EB',
              paddingHorizontal: 12,
              paddingVertical: 8,
              borderRadius: 10,
              flexDirection: 'row',
              alignItems: 'center',
            }}
          >
            <Ionicons name="add" size={16} color="#FFF" />
            <Text maxFontSizeMultiplier={1.15} style={{ color: '#FFF', fontWeight: '700', fontSize: 12, marginLeft: 4 }}>
              Inspect
            </Text>
          </TouchableOpacity>
        </View>

        {loading ? (
          <LoadingView />
        ) : (
          <FlatList
            data={inspections}
            keyExtractor={(item) => item._id}
            ListEmptyComponent={
              <EmptyState title="No inspections yet" subtitle="Inspect newly purchased mobiles." />
            }
            renderItem={({ item }) => (
              <Card>
                <View className="flex-row justify-between items-start">
                  <View className="flex-1">
                    <Text className="text-sm font-bold text-slate-900">
                      {item.usedMobile?.brand} {item.usedMobile?.model}
                    </Text>
                    <Text className="text-xs text-slate-500 mt-0.5">
                      IMEI: {item.imei} • {item.inspectionId}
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
                {mobiles.map((m) => (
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
              <View className="flex-row flex-wrap gap-1.5 mb-3">
                {INSPECTION_STATUSES.map((st) => (
                  <TouchableOpacity
                    key={st}
                    onPress={() => setForm({ ...form, inspectionStatus: st })}
                    className={`px-3 py-1.5 rounded-full border ${
                      form.inspectionStatus === st
                        ? 'bg-slate-900 border-slate-900'
                        : 'bg-white border-slate-200'
                    }`}
                  >
                    <Text
                      className={`text-[11px] font-semibold ${
                        form.inspectionStatus === st ? 'text-white' : 'text-slate-700'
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
                  const selected = form.defectCategories.includes(cat);
                  return (
                    <TouchableOpacity
                      key={cat}
                      onPress={() => toggleDefect(cat)}
                      className={`px-2.5 py-1.5 rounded-lg border ${
                        selected ? 'bg-rose-600 border-rose-600' : 'bg-white border-slate-200'
                      }`}
                    >
                      <Text
                        className={`text-[11px] ${
                          selected ? 'text-white font-semibold' : 'text-slate-700'
                        }`}
                      >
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
                placeholder="Describe any defects found"
                multiline
              />
              <InputField
                label="Inspection Result"
                value={form.inspectionResult}
                onChangeText={(v) => setForm({ ...form, inspectionResult: v })}
                placeholder="Summary / recommendation"
              />

              <PrimaryButton title="Submit Inspection" onPress={handleSave} loading={saving} style={{ marginTop: 4 }} />
      </AppModal>
    </ScreenWrapper>
  );
}
