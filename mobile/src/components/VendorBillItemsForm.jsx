import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { DropdownSelect, InputField } from './UI';

export const MATERIAL_CATEGORIES = [
  'Parts & Accessories',
  'Accessories',
  'Spare Parts',
  'Other',
];

export const ACCESSORY_VARIETIES = [
  'Mobile Cases',
  'Tempered Glass',
  'Chargers',
  'Charging Cables',
  'Earphones',
  'Headphones',
  'Bluetooth Speakers',
  'Power Banks',
  'Smart Watches',
  'Adapters',
  'Other Accessories',
];

export const SPARE_PART_VARIETIES = [
  'Display / Screen',
  'Battery',
  'Charging Port / Flex',
  'Speaker / Mic',
  'Camera Module',
  'Back Glass / Housing',
  'Motherboard IC',
  'Other Spare Part',
];

export const getVarietiesForCategory = (category) => {
  if (category === 'Accessories') return ACCESSORY_VARIETIES;
  if (category === 'Spare Parts') return SPARE_PART_VARIETIES;
  if (category === 'Parts & Accessories') {
    return [...ACCESSORY_VARIETIES, ...SPARE_PART_VARIETIES];
  }
  return ['General Material', 'Other'];
};

export const createEmptyBillItem = (category = 'Parts & Accessories') => ({
  variety: getVarietiesForCategory(category)[0] || '',
  itemName: '',
  quantity: '1',
  amount: '',
});

export default function VendorBillItemsForm({ category, items, onChangeItems }) {
  const varietyOptions = getVarietiesForCategory(category);

  const updateItem = (idx, patch) => {
    const next = items.map((it, i) => (i === idx ? { ...it, ...patch } : it));
    onChangeItems(next);
  };

  const addItem = () => {
    onChangeItems([...items, createEmptyBillItem(category)]);
  };

  const removeItem = (idx) => {
    if (items.length <= 1) return;
    onChangeItems(items.filter((_, i) => i !== idx));
  };

  const sum = items.reduce((acc, it) => acc + (Number(it.amount) || 0), 0);

  return (
    <View style={{ marginBottom: 10 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
        <Text style={{ fontSize: 12, fontWeight: '700', color: '#0F172A' }}>
          Materials / Varieties Bought ({items.length})
        </Text>
        <TouchableOpacity
          onPress={addItem}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: '#EFF6FF',
            paddingHorizontal: 9,
            paddingVertical: 4,
            borderRadius: 8,
          }}
        >
          <Ionicons name="add-circle-outline" size={14} color="#2563EB" />
          <Text style={{ fontSize: 11, fontWeight: '700', color: '#2563EB', marginLeft: 4 }}>
            Add Material
          </Text>
        </TouchableOpacity>
      </View>

      {items.map((item, idx) => (
        <View
          key={idx}
          style={{
            backgroundColor: '#FFFFFF',
            borderWidth: 1,
            borderColor: '#E2E8F0',
            borderRadius: 10,
            padding: 10,
            marginBottom: 8,
          }}
        >
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
            <Text style={{ fontSize: 11, fontWeight: '700', color: '#475569' }}>
              Item #{idx + 1}
            </Text>
            {items.length > 1 ? (
              <TouchableOpacity onPress={() => removeItem(idx)}>
                <Ionicons name="close-circle-outline" size={18} color="#E11D48" />
              </TouchableOpacity>
            ) : null}
          </View>

          <DropdownSelect
            label={category === 'Accessories' ? 'Accessory Variety' : 'Material / Variety'}
            value={item.variety}
            options={varietyOptions}
            onSelect={(val) => updateItem(idx, { variety: val })}
            placeholder="Select variety"
          />

          {(item.variety?.startsWith('Other') || item.variety === 'General Material') ? (
            <InputField
              label="Item Name / Details"
              value={item.itemName}
              onChangeText={(v) => updateItem(idx, { itemName: v })}
              placeholder="Specify item name"
            />
          ) : null}

          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}>
              <InputField
                label="Qty"
                value={String(item.quantity)}
                onChangeText={(v) => updateItem(idx, { quantity: v })}
                keyboardType="numeric"
              />
            </View>
            <View style={{ flex: 1 }}>
              <InputField
                label="Amount (₹)"
                value={String(item.amount)}
                onChangeText={(v) => updateItem(idx, { amount: v })}
                keyboardType="numeric"
                placeholder="e.g. 1200"
              />
            </View>
          </View>
        </View>
      ))}

      {sum > 0 ? (
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 4 }}>
          <Text style={{ fontSize: 12, fontWeight: '600', color: '#475569' }}>Items Subtotal</Text>
          <Text style={{ fontSize: 13, fontWeight: '800', color: '#059669' }}>₹{sum}</Text>
        </View>
      ) : null}
    </View>
  );
}
