import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { DropdownSelect, InputField } from './UI';

export const MATERIAL_CATEGORIES = [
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
  return [];
};

export const createEmptyBillItem = (category = 'Accessories') => ({
  category,
  customCategory: '',
  variety: getVarietiesForCategory(category)[0] || '',
  itemName: '',
  quantity: '1',
  amount: '',
});

export default function VendorBillItemsForm({ items, onChangeItems }) {
  const updateItem = (idx, patch) => {
    const next = items.map((it, i) => (i === idx ? { ...it, ...patch } : it));
    onChangeItems(next);
  };

  const addItem = () => {
    onChangeItems([...items, createEmptyBillItem('Accessories')]);
  };

  const removeItem = (idx) => {
    if (items.length <= 1) return;
    onChangeItems(items.filter((_, i) => i !== idx));
  };

  const sum = items.reduce((acc, it) => acc + (Number(it.amount) || 0), 0);

  return (
    <View style={{ marginBottom: 10 }}>
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 8,
        }}
      >
        <Text style={{ fontSize: 12, fontWeight: '700', color: '#0F172A' }}>
          Materials Bought ({items.length})
        </Text>
        <TouchableOpacity
          onPress={addItem}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: '#EFF6FF',
            paddingHorizontal: 10,
            paddingVertical: 5,
            borderRadius: 8,
          }}
        >
          <Ionicons name="add-circle-outline" size={14} color="#2563EB" />
          <Text style={{ fontSize: 11, fontWeight: '700', color: '#2563EB', marginLeft: 4 }}>
            Add Material
          </Text>
        </TouchableOpacity>
      </View>

      {items.map((item, idx) => {
        const cat = item.category || 'Accessories';
        const varietyOptions = getVarietiesForCategory(cat);
        const isOtherCategory = cat === 'Other';
        const isOtherVariety = !isOtherCategory && item.variety?.startsWith('Other');

        return (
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
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 6,
              }}
            >
              <Text style={{ fontSize: 11, fontWeight: '700', color: '#475569' }}>
                Material #{idx + 1}
              </Text>
              {items.length > 1 ? (
                <TouchableOpacity onPress={() => removeItem(idx)}>
                  <Ionicons name="close-circle-outline" size={17} color="#E11D48" />
                </TouchableOpacity>
              ) : null}
            </View>

            <DropdownSelect
              label="Material Category"
              value={cat}
              options={MATERIAL_CATEGORIES}
              onSelect={(val) =>
                updateItem(idx, {
                  category: val,
                  customCategory: val === 'Other' ? item.customCategory : '',
                  variety: getVarietiesForCategory(val)[0] || '',
                  itemName: '',
                })
              }
              searchable={false}
            />

            {isOtherCategory ? (
              <>
                <InputField
                  label="Custom Category"
                  value={item.customCategory}
                  onChangeText={(v) => updateItem(idx, { customCategory: v })}
                  placeholder="e.g. Repair Tools, Packaging"
                  required
                />
                <InputField
                  label="Material / Variety Name"
                  value={item.itemName}
                  onChangeText={(v) => updateItem(idx, { itemName: v, variety: v })}
                  placeholder="Enter material name & details"
                  required
                />
              </>
            ) : (
              <>
                <DropdownSelect
                  label={cat === 'Accessories' ? 'Accessory Variety' : 'Spare Part Variety'}
                  value={item.variety}
                  options={varietyOptions}
                  onSelect={(val) => updateItem(idx, { variety: val })}
                  placeholder="Select variety"
                />
                {isOtherVariety ? (
                  <InputField
                    label="Specify Other Variety"
                    value={item.itemName}
                    onChangeText={(v) => updateItem(idx, { itemName: v })}
                    placeholder="Enter exact item name"
                    required
                  />
                ) : null}
              </>
            )}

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
        );
      })}

      {sum > 0 ? (
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            backgroundColor: '#ECFDF5',
            paddingHorizontal: 10,
            paddingVertical: 7,
            borderRadius: 8,
            borderWidth: 1,
            borderColor: '#A7F3D0',
          }}
        >
          <Text style={{ fontSize: 11.5, fontWeight: '700', color: '#065F46' }}>
            Total Materials Amount
          </Text>
          <Text style={{ fontSize: 12.5, fontWeight: '800', color: '#059669' }}>₹{sum}</Text>
        </View>
      ) : null}
    </View>
  );
}
