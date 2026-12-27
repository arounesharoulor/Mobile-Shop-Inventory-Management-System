import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { DropdownSelect, InputField } from './UI';
import { MOBILE_MODELS, loadCustomCatalog } from '../constants/mobileCatalog';

export const MATERIAL_CATEGORIES = [
  'Other',
  'Spare Parts',
  'Accessories',
];

export const ACCESSORY_VARIETIES = [
  'Other Accessories',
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
  'Software',
  'FRP Unlock',
  'Country / Carrier Unlock',
];

export const SPARE_PART_VARIETIES = [
  'Other Spare Part',
  'Display / Screen',
  'Battery',
  'Charging Port / Flex',
  'Speaker / Mic',
  'Camera Module',
  'Back Glass / Housing',
  'Motherboard IC',
  'Software',
  'FRP Unlock',
  'Country / Carrier Unlock',
];

export const getVarietiesForCategory = (category) => {
  if (category === 'Accessories') return ACCESSORY_VARIETIES;
  if (category === 'Spare Parts') return SPARE_PART_VARIETIES;
  return [];
};

export const createEmptyBillItem = (category = 'Spare Parts') => {
  const varieties = getVarietiesForCategory(category);
  const defaultVariety = varieties.find((v) => !v.startsWith('Other')) || varieties[0] || '';
  return {
    category,
    customCategory: '',
    variety: defaultVariety,
    mobileModel: '',
    customModel: '',
    itemName: '',
    quantity: '1',
    amount: '',
  };
};

export default function VendorBillItemsForm({ items, onChangeItems }) {
  const [customCatalog, setCustomCatalog] = useState({
    models: [],
    vendorCats: [],
    vendorAcc: [],
    vendorSpare: [],
  });

  useEffect(() => {
    loadCustomCatalog().then((c) => setCustomCatalog(c));
  }, [items.length]);

  const categoryOptions = ['Other', ...customCatalog.vendorCats, 'Spare Parts', 'Accessories'];
  const modelOptions = [
    'Other (Custom Model)',
    ...customCatalog.models,
    ...MOBILE_MODELS.filter((m) => m !== 'Other (Custom Model)'),
  ];

  const updateItem = (idx, patch) => {
    const next = items.map((it, i) => (i === idx ? { ...it, ...patch } : it));
    onChangeItems(next);
  };

  const addItem = (cat = 'Spare Parts') => {
    onChangeItems([...items, createEmptyBillItem(cat)]);
  };

  const removeItem = (idx) => {
    if (items.length <= 1) return;
    onChangeItems(items.filter((_, i) => i !== idx));
  };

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
        <View style={{ flexDirection: 'row', gap: 6 }}>
          <TouchableOpacity
            onPress={() => addItem('Spare Parts')}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              backgroundColor: '#0A192F',
              paddingHorizontal: 9,
              paddingVertical: 4,
              borderRadius: 7,
            }}
          >
            <Ionicons name="add-circle-outline" size={13} color="#C6A96B" />
            <Text style={{ fontSize: 11, fontWeight: '700', color: '#FFFFFF', marginLeft: 4 }}>
              + Spare Part
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => addItem('Accessories')}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              backgroundColor: '#F7F1E3',
              paddingHorizontal: 9,
              paddingVertical: 4,
              borderRadius: 7,
              borderWidth: 1,
              borderColor: '#C6A96B',
            }}
          >
            <Ionicons name="add-circle-outline" size={13} color="#0A192F" />
            <Text style={{ fontSize: 11, fontWeight: '700', color: '#0A192F', marginLeft: 4 }}>
              + Accessory
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {items.map((item, idx) => {
        const cat = item.category || 'Spare Parts';
        const baseVarieties = getVarietiesForCategory(cat);
        const customVars = cat === 'Accessories' ? customCatalog.vendorAcc : cat === 'Spare Parts' ? customCatalog.vendorSpare : [];
        const varietyOptions =
          baseVarieties.length > 0
            ? [baseVarieties[0], ...customVars, ...baseVarieties.slice(1)]
            : [];
        const isOtherCategory = cat === 'Other';
        const isOtherVariety = !isOtherCategory && item.variety?.startsWith('Other');
        const isOtherModel = item.mobileModel === 'Other (Custom Model)';

        return (
          <View
            key={idx}
            style={{
              backgroundColor: '#FFFFFF',
              borderWidth: 1,
              borderColor: '#CBD5E1',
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
              <Text style={{ fontSize: 11, fontWeight: '700', color: '#0A192F' }}>
                Material #{idx + 1}
              </Text>
              {items.length > 1 ? (
                <TouchableOpacity onPress={() => removeItem(idx)}>
                  <Ionicons name="close-circle-outline" size={17} color="#E11D48" />
                </TouchableOpacity>
              ) : null}
            </View>

            {/* Row 1: Category + Variety in column manner */}
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <View style={{ flex: 1 }}>
                <DropdownSelect
                  label="Category"
                  value={cat}
                  options={categoryOptions}
                  onSelect={(val) => {
                    const nextVars = getVarietiesForCategory(val);
                    const firstVar = nextVars.find((v) => !v.startsWith('Other')) || nextVars[0] || '';
                    updateItem(idx, {
                      category: val,
                      customCategory: val === 'Other' ? item.customCategory : '',
                      variety: firstVar,
                      itemName: '',
                    });
                  }}
                  searchable={false}
                />
              </View>
              <View style={{ flex: 1 }}>
                {isOtherCategory ? (
                  <InputField
                    label="Custom Category"
                    value={item.customCategory}
                    onChangeText={(v) => updateItem(idx, { customCategory: v })}
                    placeholder="e.g. Tools"
                    required
                  />
                ) : (
                  <DropdownSelect
                    label={cat === 'Accessories' ? 'Accessory' : 'Spare Part'}
                    value={item.variety}
                    options={varietyOptions}
                    onSelect={(val) => updateItem(idx, { variety: val })}
                    placeholder="Select variety"
                  />
                )}
              </View>
            </View>

            {isOtherCategory || isOtherVariety ? (
              <InputField
                label={isOtherCategory ? 'Material / Variety Name' : 'Specify Other Variety'}
                value={item.itemName}
                onChangeText={(v) => updateItem(idx, { itemName: v, ...(isOtherCategory ? { variety: v } : {}) })}
                placeholder="Enter exact material name"
                required
              />
            ) : null}

            {/* Row 2: Mobile Model + Qty + Amount in column manner */}
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <View style={{ flex: 1.6 }}>
                <DropdownSelect
                  label="Mobile Model"
                  value={item.mobileModel}
                  options={modelOptions}
                  onSelect={(val) =>
                    updateItem(idx, {
                      mobileModel: val,
                      customModel: val === 'Other (Custom Model)' ? item.customModel : '',
                    })
                  }
                  placeholder="Select model"
                />
              </View>
              <View style={{ flex: 0.7 }}>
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

            {isOtherModel ? (
              <InputField
                label="Specify Custom Mobile Model"
                value={item.customModel}
                onChangeText={(v) => updateItem(idx, { customModel: v })}
                placeholder="e.g. iQOO Z7 Pro / Redmi Note 11"
                required
              />
            ) : null}
          </View>
        );
      })}
    </View>
  );
}
