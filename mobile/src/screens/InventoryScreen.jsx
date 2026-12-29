import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  Modal,
  TouchableOpacity,
  ScrollView,
  Alert,
  Platform,
  Image,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import apiClient, { extractErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { pickAndUploadBillImage } from '../utils/imageUpload';
import { MOBILE_MODELS } from '../constants/mobileCatalog';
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
  DropdownSelect,
} from '../components/UI';

const CATEGORIES = [
  'All',
  'Mobile cases',
  'Tempered glass',
  'Chargers',
  'Charging cables',
  'Earphones',
  'Headphones',
  'Bluetooth speakers',
  'Power banks',
  'Smart watches',
  'Adapters',
  'Other accessories',
];

export default function InventoryScreen({ navigation, route }) {
  const { isAdmin, commonDivisions } = useAuth();
  const showAcc = isAdmin || commonDivisions?.accessories !== false;
  const showService = isAdmin || commonDivisions?.service !== false;
  const [tab, setTab] = useState(showAcc ? 'accessories' : 'mobiles'); // 'accessories' | 'mobiles'

  React.useEffect(() => {
    if (!showAcc && tab === 'accessories') setTab('mobiles');
    else if (!showService && tab === 'mobiles') setTab('accessories');
  }, [showAcc, showService, tab]);
  const [products, setProducts] = useState([]);
  const [mobiles, setMobiles] = useState([]);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [addModal, setAddModal] = useState(false);
  const [restockModal, setRestockModal] = useState(null);
  const [restockQty, setRestockQty] = useState('5');
  const [restockNotes, setRestockNotes] = useState('');
  const [editProductModal, setEditProductModal] = useState(null);
  const [editProductForm, setEditProductForm] = useState({
    name: '',
    category: '',
    brand: '',
    compatibleModel: '',
    purchasePrice: '',
    sellingPrice: '',
    minimumStockLevel: '',
  });

  React.useEffect(() => {
    if (route?.params?.openAddModal) {
      setTab('accessories');
      setAddModal(true);
      navigation.setParams?.({ openAddModal: false });
    }
  }, [route?.params?.openAddModal]);
  const [priceModal, setPriceModal] = useState(null);
  const [priceInput, setPriceInput] = useState('');
  const [imeiInput, setImeiInput] = useState('');
  const [sellMobileModal, setSellMobileModal] = useState(null);
  const [sellForm, setSellForm] = useState({
    customerName: '',
    customerPhone: '',
    sellingPrice: '',
    paymentMethod: 'Cash',
  });
  const [saving, setSaving] = useState(false);
  const [uploadingIdx, setUploadingIdx] = useState(null);
  const [addMode, setAddMode] = useState('single'); // 'single' | 'bulk'
  const [bulkModelsText, setBulkModelsText] = useState('');
  const [bulkSelectedModels, setBulkSelectedModels] = useState([]);
  const [bulkBuyPrice, setBulkBuyPrice] = useState('');
  const [bulkSellPrice, setBulkSellPrice] = useState('');
  const [bulkQty, setBulkQty] = useState('5');
  const [bulkMinStock, setBulkMinStock] = useState('3');

  const QUICK_BULK_MODELS = [
    'Apple iPhone 16',
    'Apple iPhone 15',
    'Apple iPhone 14',
    'Apple iPhone 13',
    'Samsung Galaxy S24',
    'Samsung Galaxy A55',
    'OnePlus 12 / 12R',
    'Vivo V30',
    'Redmi Note 13',
    'Realme 12 Pro',
  ];

  const getBulkModelsList = () => {
    const typed = bulkModelsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    return Array.from(new Set([...bulkSelectedModels, ...typed]));
  };

  const handleSaveBulkDirect = async () => {
    const resolvedCategory =
      form.category === 'Add New Type...' ? form.customCategory.trim() : form.category;
    const allModels = getBulkModelsList();
    if (!form.name.trim() || !resolvedCategory) {
      Alert.alert('Validation', 'Product name and category are required.');
      return;
    }
    if (allModels.length === 0) {
      Alert.alert('Select Models', 'Tap at least one phone model or type comma-separated models.');
      return;
    }
    if (!bulkSellPrice) {
      Alert.alert('Validation', 'Please enter Selling Price (Sell ₹).');
      return;
    }
    setSaving(true);
    try {
      await apiClient.post('/products/bulk', {
        baseName: form.name.trim(),
        category: resolvedCategory,
        brand: form.brand.trim(),
        supplier: form.supplier.trim(),
        variants: allModels.map((m) => ({
          compatibleModel: m,
          purchasePrice: Number(bulkBuyPrice) || 0,
          sellingPrice: Number(bulkSellPrice),
          availableQuantity: Number(bulkQty) || 5,
          minimumStockLevel: Number(bulkMinStock) || 3,
        })),
      });
      setAddModal(false);
      setBulkSelectedModels([]);
      setBulkModelsText('');
      setBulkBuyPrice('');
      setBulkSellPrice('');
      setForm({
        name: '',
        category: 'Mobile cases',
        customCategory: '',
        brand: '',
        supplier: '',
        variants: [createEmptyVariant()],
      });
      loadData();
      Alert.alert('Added!', `${allModels.length} accessories added to inventory.`);
    } catch (err) {
      Alert.alert('Error', extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const createEmptyVariant = (prev = null) => ({
    compatibleModel: '',
    customModel: '',
    sku: '',
    purchasePrice: prev?.purchasePrice || '',
    sellingPrice: prev?.sellingPrice || '',
    availableQuantity: prev?.availableQuantity || '1',
    minimumStockLevel: prev?.minimumStockLevel || '5',
    imageUrl: '',
    imagePublicId: '',
  });

  const [form, setForm] = useState({
    name: '',
    category: 'Mobile cases',
    customCategory: '',
    brand: '',
    supplier: '',
    variants: [createEmptyVariant()],
  });

  const loadData = async () => {
    try {
      if (tab === 'accessories') {
        const res = await apiClient.get('/products', {
          params: {
            search,
            category: selectedCategory === 'All' ? '' : selectedCategory,
            lowStock: lowStockOnly ? 'true' : '',
            limit: 100,
          },
        });
        setProducts(res.data.data || []);
      } else {
        const res = await apiClient.get('/used-mobiles', {
          params: { search, limit: 100 },
        });
        setMobiles(res.data.data || []);
      }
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
    }, [tab, search, selectedCategory, lowStockOnly])
  );

  const updateVariant = (idx, patch) => {
    setForm((prev) => ({
      ...prev,
      variants: prev.variants.map((v, i) => (i === idx ? { ...v, ...patch } : v)),
    }));
  };

  const addVariantRow = () => {
    setForm((prev) => ({
      ...prev,
      variants: [...prev.variants, createEmptyVariant(prev.variants[prev.variants.length - 1])],
    }));
  };

  const removeVariantRow = (idx) => {
    setForm((prev) => ({
      ...prev,
      variants: prev.variants.length > 1 ? prev.variants.filter((_, i) => i !== idx) : prev.variants,
    }));
  };

  const handleOpenRestock = (item) => {
    setRestockModal(item);
    setRestockQty('5');
    setRestockNotes('');
  };

  const handleOpenEditProduct = (item) => {
    setEditProductModal(item);
    setEditProductForm({
      name: item.name || '',
      category: item.category || '',
      brand: item.brand || '',
      compatibleModel: item.compatibleModel || '',
      purchasePrice: item.purchasePrice !== undefined ? String(item.purchasePrice) : '',
      sellingPrice: item.sellingPrice !== undefined ? String(item.sellingPrice) : '',
      minimumStockLevel: item.minimumStockLevel !== undefined ? String(item.minimumStockLevel) : '5',
    });
  };

  const handleSaveEditProduct = async () => {
    if (!editProductModal?._id) return;
    if (!editProductForm.name.trim()) {
      Alert.alert('Validation', 'Accessory name is required.');
      return;
    }
    if (!editProductForm.sellingPrice || Number(editProductForm.sellingPrice) < 0) {
      Alert.alert('Validation', 'Please enter a valid selling price.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: editProductForm.name.trim(),
        category: editProductForm.category.trim() || editProductModal.category,
        brand: editProductForm.brand.trim(),
        compatibleModel: editProductForm.compatibleModel.trim(),
        sellingPrice: Number(editProductForm.sellingPrice),
        minimumStockLevel: Number(editProductForm.minimumStockLevel) || 5,
      };
      if (isAdmin && editProductForm.purchasePrice !== '') {
        payload.purchasePrice = Number(editProductForm.purchasePrice) || 0;
      }
      await apiClient.put(`/products/${editProductModal._id}`, payload);
      setEditProductModal(null);
      loadData();
      Alert.alert('Saved', `${payload.name} updated successfully.`);
    } catch (err) {
      Alert.alert('Error', extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmRestock = async () => {
    if (!restockModal?._id) return;
    const qty = Number(restockQty);
    if (Number.isNaN(qty) || qty === 0) {
      Alert.alert('Validation', 'Please enter a valid non-zero quantity (e.g. 5 or -1).');
      return;
    }
    setSaving(true);
    try {
      await apiClient.post('/inventory/adjust', {
        itemType: 'product',
        itemId: restockModal._id,
        quantityChange: qty,
        movementType: qty > 0 ? 'purchase' : 'adjustment',
        notes: restockNotes.trim() || 'Restocked from Inventory',
      });
      setRestockModal(null);
      loadData();
      Alert.alert('Updated', `${restockModal.name} stock updated (${qty > 0 ? '+' : ''}${qty}).`);
    } catch (err) {
      Alert.alert('Error', extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handlePickVariantImage = async (idx) => {
    setUploadingIdx(idx);
    try {
      const uploaded = await pickAndUploadBillImage();
      if (uploaded) {
        updateVariant(idx, {
          imageUrl: uploaded.url,
          imagePublicId: uploaded.publicId || '',
        });
      }
    } catch (err) {
      Alert.alert('Upload Failed', extractErrorMessage(err));
    } finally {
      setUploadingIdx(null);
    }
  };

  const handleCreateProduct = async () => {
    const resolvedCategory =
      form.category === 'Add New Type...' ? form.customCategory.trim() : form.category;
    if (!form.name.trim() || !resolvedCategory) {
      Alert.alert('Validation', 'Product name and category are required.');
      return;
    }

    for (let i = 0; i < form.variants.length; i++) {
      const v = form.variants[i];
      if (!v.sellingPrice) {
        Alert.alert('Validation', `Variant #${i + 1}: Selling Price is required.`);
        return;
      }
    }

    setSaving(true);
    try {
      await apiClient.post('/products/bulk', {
        baseName: form.name.trim(),
        category: resolvedCategory,
        brand: form.brand.trim(),
        supplier: form.supplier.trim(),
        variants: form.variants.map((v) => {
          const modelStr =
            v.compatibleModel === 'Other (Custom Model)'
              ? v.customModel.trim()
              : v.compatibleModel.trim();
          return {
            compatibleModel: modelStr,
            sku: v.sku.trim(),
            purchasePrice: Number(v.purchasePrice) || 0,
            sellingPrice: Number(v.sellingPrice),
            availableQuantity: Number(v.availableQuantity) || 0,
            minimumStockLevel: Number(v.minimumStockLevel) || 5,
            image: v.imageUrl ? { url: v.imageUrl, publicId: v.imagePublicId } : undefined,
          };
        }),
      });
      setAddModal(false);
      setForm({
        name: '',
        category: 'Mobile cases',
        customCategory: '',
        brand: '',
        supplier: '',
        variants: [createEmptyVariant()],
      });
      loadData();
      Alert.alert('Saved', `${form.variants.length} accessory variant(s) added to inventory.`);
    } catch (err) {
      Alert.alert('Error', extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleRestock = async (productId, delta) => {
    try {
      await apiClient.post('/inventory/adjust', {
        itemType: 'product',
        itemId: productId,
        quantityChange: delta,
        movementType: 'adjustment',
        notes: 'Quick stock adjustment from app',
      });
      loadData();
    } catch (err) {
      Alert.alert('Error', extractErrorMessage(err));
    }
  };

  const handleRequestRestock = async (product) => {
    try {
      await apiClient.post('/inventory/restock-request', {
        productId: product._id,
      });
      Alert.alert('Notified Admin', `Restock request sent to Admin for ${product.name}.`);
    } catch (err) {
      Alert.alert('Error', extractErrorMessage(err));
    }
  };

  const handleUpdateExpectedPrice = async () => {
    if (!priceModal) return;
    setSaving(true);
    try {
      await apiClient.put(`/used-mobiles/${priceModal._id}`, {
        ...(priceInput ? { expectedSellingPrice: Number(priceInput) } : {}),
        ...(imeiInput.trim() ? { imei: imeiInput.trim() } : {}),
      });
      setPriceModal(null);
      loadData();
      Alert.alert('Updated', 'Mobile price and IMEI updated.');
    } catch (err) {
      Alert.alert('Error', extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleSellUsedMobile = async () => {
    if (!sellMobileModal || !sellForm.customerName.trim() || !sellForm.customerPhone.trim() || !sellForm.sellingPrice) {
      Alert.alert('Validation', 'Customer name, phone number, and selling price are required.');
      return;
    }
    setSaving(true);
    try {
      const price = Number(sellForm.sellingPrice);
      const res = await apiClient.post('/sales', {
        customerName: sellForm.customerName.trim(),
        customerPhone: sellForm.customerPhone.trim(),
        items: [
          {
            itemType: 'used_mobile',
            usedMobile: sellMobileModal._id,
            quantity: 1,
            unitSellingPrice: price,
          },
        ],
        paidAmount: price,
        paymentMethod: sellForm.paymentMethod,
      });
      setSellMobileModal(null);
      loadData();
      Alert.alert(
        'Sold & Customer Saved',
        `Invoice ${res.data.data.invoice.invoiceNumber} generated. Customer details saved!`
      );
    } catch (err) {
      Alert.alert('Sale Error', extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScreenWrapper>
      <View style={{ paddingHorizontal: 14, paddingTop: 10, flex: 1 }}>
        {(Platform.OS === 'web' || tab === 'accessories') ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
            {Platform.OS === 'web' ? (
              <Text style={{ fontSize: 17, fontWeight: '800', color: '#0F172A', flex: 1, marginRight: 8 }} numberOfLines={1}>
                Inventory
              </Text>
            ) : (
              <Text style={{ fontSize: 12, fontWeight: '500', color: '#64748B', flex: 1 }}>
                Accessories & used phones
              </Text>
            )}
            {tab === 'accessories' ? (
              <TouchableOpacity
                onPress={() => setAddModal(true)}
                style={{
                  backgroundColor: '#0A192F',
                  paddingHorizontal: 12,
                  paddingVertical: 7,
                  borderRadius: 9,
                  flexDirection: 'row',
                  alignItems: 'center',
                }}
              >
                <Ionicons name="add" size={15} color="#C6A96B" />
                <Text style={{ color: '#FFF', fontWeight: '700', fontSize: 12, marginLeft: 4 }}>
                  Add Accessories
                </Text>
              </TouchableOpacity>
            ) : null}
          </View>
        ) : null}

        <View
          style={{
            flexDirection: 'row',
            backgroundColor: showAcc && showService ? '#FFFFFF' : 'transparent',
            borderWidth: showAcc && showService ? 1 : 0,
            borderColor: '#DCD7CD',
            padding: showAcc && showService ? 4 : 0,
            borderRadius: 12,
            marginBottom: 12,
            alignSelf: showAcc && showService ? 'stretch' : 'flex-start',
          }}
        >
          {showAcc ? (
            <TouchableOpacity
              onPress={() => setTab('accessories')}
              style={{
                flex: showAcc && showService ? 1 : undefined,
                paddingHorizontal: 18,
                paddingVertical: 8,
                borderRadius: 9,
                alignItems: 'center',
                backgroundColor: tab === 'accessories' ? '#0A192F' : 'transparent',
              }}
            >
              <Text style={{ fontSize: 12, fontWeight: '700', color: tab === 'accessories' ? '#C6A96B' : '#172C48' }}>
                Accessories
              </Text>
            </TouchableOpacity>
          ) : null}
          {showService ? (
            <TouchableOpacity
              onPress={() => setTab('mobiles')}
              style={{
                flex: showAcc && showService ? 1 : undefined,
                paddingHorizontal: 18,
                paddingVertical: 8,
                borderRadius: 9,
                alignItems: 'center',
                backgroundColor: tab === 'mobiles' ? '#0A192F' : 'transparent',
              }}
            >
              <Text style={{ fontSize: 12, fontWeight: '700', color: tab === 'mobiles' ? '#C6A96B' : '#172C48' }}>
                Used Mobiles
              </Text>
            </TouchableOpacity>
          ) : null}
        </View>

        <SearchBar
          value={search}
          onChangeText={setSearch}
          placeholder={tab === 'accessories' ? 'Search name, SKU, brand...' : 'Search model, IMEI...'}
        />

        {tab === 'accessories' ? (
          <View style={{ marginBottom: 8 }}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 6 }}>
              <TouchableOpacity
                onPress={() => setLowStockOnly(!lowStockOnly)}
                style={{
                  marginRight: 8,
                  paddingHorizontal: 12,
                  paddingVertical: 6,
                  borderRadius: 999,
                  borderWidth: 1,
                  backgroundColor: lowStockOnly ? '#E11D48' : '#FFFFFF',
                  borderColor: lowStockOnly ? '#E11D48' : '#DCD7CD',
                }}
              >
                <Text style={{ fontSize: 11, fontWeight: '600', color: lowStockOnly ? '#FFFFFF' : '#E11D48' }}>
                  Low Stock Only
                </Text>
              </TouchableOpacity>
              {CATEGORIES.map((cat) => (
                <TouchableOpacity
                  key={cat}
                  onPress={() => setSelectedCategory(cat)}
                  style={{
                    marginRight: 8,
                    paddingHorizontal: 12,
                    paddingVertical: 6,
                    borderRadius: 999,
                    borderWidth: 1,
                    backgroundColor: selectedCategory === cat ? '#0A192F' : '#FFFFFF',
                    borderColor: selectedCategory === cat ? '#0A192F' : '#DCD7CD',
                  }}
                >
                  <Text
                    style={{
                      fontSize: 11,
                      fontWeight: '600',
                      color: selectedCategory === cat ? '#C6A96B' : '#172C48',
                    }}
                  >
                    {cat}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        ) : null}

        {loading ? (
          <LoadingView />
        ) : tab === 'accessories' ? (
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 16 }}>
            {products.length === 0 ? (
              <EmptyState title="No accessories found" />
            ) : (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Platform.OS === 'web' ? 12 : 10 }}>
                {products.map((item) => {
                  const isLow = item.availableQuantity <= item.minimumStockLevel;
                  const unitProfit =
                    item.purchasePrice !== undefined
                      ? (item.sellingPrice || 0) - (item.purchasePrice || 0)
                      : null;
                  return (
                    <Card
                      key={item._id}
                      onPress={() => handleOpenRestock(item)}
                      style={{
                        width: Platform.OS === 'web' ? 210 : '48.3%',
                        marginBottom: 0,
                        padding: Platform.OS === 'web' ? 10 : 9,
                        borderRadius: 14,
                        borderColor: '#DCD7CD',
                      }}
                    >
                      <View
                        style={{
                          position: 'relative',
                          marginBottom: 7,
                          backgroundColor: '#F7F5F0',
                          borderRadius: 10,
                          padding: Platform.OS === 'web' ? 8 : 6,
                          borderWidth: 1,
                          borderColor: '#EAE7DF',
                        }}
                      >
                        {item.image?.url ? (
                          <Image
                            source={{ uri: item.image.url }}
                            style={{
                              width: '100%',
                              height: Platform.OS === 'web' ? 102 : 62,
                              marginTop: Platform.OS === 'web' ? 0 : 16,
                              borderRadius: 8,
                            }}
                            resizeMode="contain"
                          />
                        ) : (
                          <View
                            style={{
                              width: '100%',
                              height: Platform.OS === 'web' ? 102 : 62,
                              marginTop: Platform.OS === 'web' ? 0 : 16,
                              borderRadius: 8,
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}
                          >
                            <Ionicons name="cube-outline" size={24} color="#94A3B8" />
                          </View>
                        )}
                        {Platform.OS === 'web' ? (
                          <View
                            style={{
                              position: 'absolute',
                              top: 8,
                              left: 8,
                              paddingHorizontal: 7,
                              paddingVertical: 2.5,
                              borderRadius: 6,
                              backgroundColor: 'rgba(15, 23, 42, 0.72)',
                            }}
                          >
                            <Text style={{ fontSize: 9, fontWeight: '600', color: '#FFFFFF' }} numberOfLines={1}>
                              {item.category}
                            </Text>
                          </View>
                        ) : null}
                        <View
                          style={{
                            position: 'absolute',
                            top: 6,
                            right: 6,
                            paddingHorizontal: 7,
                            paddingVertical: 2,
                            borderRadius: 999,
                            backgroundColor: isLow ? '#FFE4E6' : '#DCFCE7',
                            borderWidth: 1,
                            borderColor: isLow ? '#FECDD3' : '#BBF7D0',
                          }}
                        >
                          <Text
                            style={{
                              fontSize: 9.5,
                              fontWeight: '700',
                              color: isLow ? '#BE123C' : '#15803D',
                            }}
                          >
                            Qty: {item.availableQuantity}
                          </Text>
                        </View>
                      </View>

                      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 4 }}>
                        <Text
                          style={{
                            flex: 1,
                            fontSize: Platform.OS === 'web' ? 12.5 : 11.5,
                            fontWeight: '700',
                            color: '#0A192F',
                            textTransform: 'capitalize',
                            letterSpacing: -0.2,
                          }}
                          numberOfLines={1}
                        >
                          {item.name}
                        </Text>
                        <TouchableOpacity
                          onPress={() => handleOpenEditProduct(item)}
                          hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                          style={{
                            width: 22,
                            height: 22,
                            borderRadius: 6,
                            backgroundColor: '#F7F1E3',
                            borderWidth: 1,
                            borderColor: '#E5D5B0',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <Ionicons name="create-outline" size={12} color="#0A192F" />
                        </TouchableOpacity>
                      </View>
                      <Text style={{ fontSize: 10, color: '#64748B', marginTop: 1 }} numberOfLines={1}>
                        {item.compatibleModel ? `Fits: ${item.compatibleModel}` : `SKU: ${item.sku}`}
                      </Text>
                      {isAdmin && item.purchasePrice !== undefined ? (
                        Platform.OS === 'web' ? (
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6, flexWrap: 'wrap' }}>
                            <View style={{ backgroundColor: '#F1F5F9', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 5 }}>
                              <Text style={{ fontSize: 10, fontWeight: '600', color: '#475569' }}>
                                Buy ₹{item.purchasePrice}
                              </Text>
                            </View>
                            <View
                              style={{
                                backgroundColor: unitProfit >= 0 ? '#ECFDF5' : '#FFF1F2',
                                paddingHorizontal: 6,
                                paddingVertical: 2,
                                borderRadius: 5,
                              }}
                            >
                              <Text style={{ fontSize: 10, fontWeight: '700', color: unitProfit >= 0 ? '#059669' : '#E11D48' }}>
                                Margin ₹{unitProfit}
                              </Text>
                            </View>
                          </View>
                        ) : (
                          <Text style={{ fontSize: 10, fontWeight: '600', color: unitProfit >= 0 ? '#059669' : '#E11D48', marginTop: 3 }} numberOfLines={1}>
                            Buy ₹{item.purchasePrice} • Margin ₹{unitProfit}
                          </Text>
                        )
                      ) : null}

                      <View
                        style={{
                          flexDirection: 'row',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          marginTop: 7,
                          paddingTop: 7,
                          borderTopWidth: 1,
                          borderTopColor: '#EAE7DF',
                        }}
                      >
                        <Text style={{ fontSize: Platform.OS === 'web' ? 15 : 14, fontWeight: '800', color: '#0A192F' }}>
                          ₹{item.sellingPrice}
                        </Text>
                        <View style={{ flexDirection: 'row', gap: 4, alignItems: 'center' }}>
                          {Platform.OS === 'web' && item.availableQuantity > 0 ? (
                            <TouchableOpacity
                              onPress={() =>
                                navigation.navigate('POS', { prefillProduct: item, openCheckout: true })
                              }
                              style={{
                                backgroundColor: '#0A192F',
                                paddingHorizontal: 8,
                                paddingVertical: 5,
                                borderRadius: 7,
                                flexDirection: 'row',
                                alignItems: 'center',
                              }}
                            >
                              <Ionicons name="cart-outline" size={11} color="#C6A96B" />
                              <Text style={{ color: '#FFFFFF', fontSize: 10.5, fontWeight: '700', marginLeft: 3 }}>
                                Sell
                              </Text>
                            </TouchableOpacity>
                          ) : null}
                          {isAdmin ? (
                            <View
                              style={{
                                flexDirection: 'row',
                                alignItems: 'center',
                                backgroundColor: '#F7F5F0',
                                borderWidth: 1,
                                borderColor: '#DCD7CD',
                                borderRadius: 7,
                                padding: 2,
                                gap: 3,
                              }}
                            >
                              <TouchableOpacity
                                onPress={() => handleRestock(item._id, -1)}
                                style={{
                                  backgroundColor: '#FFFFFF',
                                  width: 22,
                                  height: 22,
                                  borderRadius: 5,
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                }}
                              >
                                <Text style={{ fontWeight: '700', color: '#0A192F', fontSize: 12 }}>-</Text>
                              </TouchableOpacity>
                              <TouchableOpacity
                                onPress={() => handleRestock(item._id, 1)}
                                style={{
                                  backgroundColor: '#0A192F',
                                  width: 22,
                                  height: 22,
                                  borderRadius: 5,
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                }}
                              >
                                <Text style={{ fontWeight: '700', color: '#C6A96B', fontSize: 12 }}>+</Text>
                              </TouchableOpacity>
                            </View>
                          ) : (
                            <TouchableOpacity
                              onPress={() => handleRequestRestock(item)}
                              style={{
                                backgroundColor: isLow ? '#E11D48' : '#0A192F',
                                paddingHorizontal: 8,
                                paddingVertical: 5,
                                borderRadius: 7,
                                flexDirection: 'row',
                                alignItems: 'center',
                              }}
                            >
                              <Ionicons name="notifications-outline" size={11} color={isLow ? '#FFFFFF' : '#C6A96B'} />
                              <Text style={{ color: '#FFFFFF', fontSize: 10, fontWeight: '700', marginLeft: 3 }}>
                                Restock
                              </Text>
                            </TouchableOpacity>
                          )}
                        </View>
                      </View>
                    </Card>
                  );
                })}
              </View>
            )}
          </ScrollView>
        ) : (
          <FlatList
            data={mobiles}
            keyExtractor={(item) => item._id}
            ListHeaderComponent={
              <View
                style={{
                  backgroundColor: '#F7F1E3',
                  borderWidth: 1,
                  borderColor: '#BFDBFE',
                  borderRadius: 10,
                  padding: 10,
                  marginBottom: 10,
                }}
              >
                <Text style={{ fontSize: 11, fontWeight: '700', color: '#1E40AF', marginBottom: 3 }}>
                  Used Mobile Sale Flow Cycle
                </Text>
                <Text style={{ fontSize: 11, color: '#1E3A8A', lineHeight: 16 }}>
                  1. Intake (Customers / Buy Used Mobile) → 2. Inspections / Repair Orders → 3. Ready for Sale (Admin sets Price) → 4. Sold (POS / Direct Sale)
                </Text>
              </View>
            }
            ListEmptyComponent={<EmptyState title="No used mobiles in inventory" />}
            renderItem={({ item }) => (
              <Card>
                <View className="flex-row justify-between items-start">
                  <View className="flex-1">
                    <Text className="text-sm font-bold text-slate-900">
                      {item.brand} {item.model}
                    </Text>
                    <Text className="text-xs text-slate-500 mt-0.5">
                      IMEI: {item.imei} • {item.ram} / {item.storage}
                    </Text>
                    <Text className="text-xs font-semibold text-blue-600 mt-1">
                      Expected Price: ₹{item.expectedSellingPrice || 0}
                    </Text>
                  </View>
                  <View style={{ alignItems: 'flex-end', gap: 6 }}>
                    <StatusBadge status={item.status} />
                    {item.status === 'Ready for Sale' ? (
                      <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                        {isAdmin ? (
                          <TouchableOpacity
                            onPress={() => {
                              setPriceInput(String(item.expectedSellingPrice || ''));
                              setImeiInput(item.imei || '');
                              setPriceModal(item);
                            }}
                            style={{
                              backgroundColor: '#0A192F',
                              paddingHorizontal: 9,
                              paddingVertical: 5,
                              borderRadius: 8,
                            }}
                          >
                            <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '700' }}>
                              Set Price / IMEI
                            </Text>
                          </TouchableOpacity>
                        ) : null}
                        <TouchableOpacity
                          onPress={() => {
                            setSellForm({
                              customerName: '',
                              customerPhone: '',
                              sellingPrice: String(item.expectedSellingPrice || ''),
                              paymentMethod: 'Cash',
                            });
                            setSellMobileModal(item);
                          }}
                          style={{
                            backgroundColor: '#059669',
                            paddingHorizontal: 10,
                            paddingVertical: 5,
                            borderRadius: 8,
                          }}
                        >
                          <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '700' }}>
                            Sell to Customer
                          </Text>
                        </TouchableOpacity>
                      </View>
                    ) : null}
                  </View>
                </View>
                {isAdmin && item.purchaseCost !== undefined ? (
                  <View className="mt-2 pt-2 border-t border-slate-100 flex-row justify-between">
                    <Text className="text-[11px] text-slate-500">
                      Buy: ₹{item.purchaseCost} | Repair: ₹{item.repairExpenses || 0}
                    </Text>
                    {item.status === 'Sold' ? (
                      <Text
                        className={`text-xs font-bold ${
                          item.netProfit >= 0 ? 'text-emerald-600' : 'text-rose-600'
                        }`}
                      >
                        Net Profit: ₹{item.netProfit}
                      </Text>
                    ) : null}
                  </View>
                ) : null}
              </Card>
            )}
          />
        )}
      </View>

      {/* Add Accessories Modal (Single + Bulk) */}
      <AppModal visible={addModal} onClose={() => setAddModal(false)} title="Add Accessories">
        {/* Clean Mode Switcher: Single vs Bulk */}
        <View
          style={{
            flexDirection: 'row',
            backgroundColor: '#EAE7DF',
            padding: 3,
            borderRadius: 10,
            marginBottom: 12,
          }}
        >
          {[
            ['single', 'Single Accessory'],
            ['bulk', 'Bulk Add (Many)'],
          ].map(([key, label]) => {
            const active = addMode === key;
            return (
              <TouchableOpacity
                key={key}
                onPress={() => setAddMode(key)}
                style={{
                  flex: 1,
                  paddingVertical: 7,
                  borderRadius: 8,
                  alignItems: 'center',
                  backgroundColor: active ? '#0A192F' : 'transparent',
                }}
              >
                <Text style={{ fontSize: 12, fontWeight: '700', color: active ? '#C6A96B' : '#172C48' }}>
                  {label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <InputField
          label={addMode === 'bulk' ? 'Base Accessory Name' : 'Accessory Name'}
          value={form.name}
          onChangeText={(v) => setForm({ ...form, name: v })}
          placeholder="e.g. Silicone Case, Tempered Glass, 20W Charger"
          required
        />

        <Text style={{ fontSize: 11.5, fontWeight: '600', color: '#475569', marginBottom: 6 }}>
          Category *
        </Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, minHeight: 38, marginBottom: 12 }}>
          {[...CATEGORIES.filter((c) => c !== 'All'), 'Add New Type...'].map((cat) => {
            const active = form.category === cat;
            return (
              <TouchableOpacity
                key={cat}
                onPress={() => setForm({ ...form, category: cat })}
                style={{
                  marginRight: 7,
                  paddingHorizontal: 11,
                  paddingVertical: 6,
                  borderRadius: 999,
                  borderWidth: 1,
                  backgroundColor: active ? '#0A192F' : '#FFFFFF',
                  borderColor: active ? '#0A192F' : '#DCD7CD',
                }}
              >
                <Text style={{ fontSize: 11, fontWeight: '600', color: active ? '#C6A96B' : '#172C48' }}>
                  {cat}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
        {form.category === 'Add New Type...' ? (
          <InputField
            label="New Accessory Type Name"
            value={form.customCategory}
            onChangeText={(v) => setForm({ ...form, customCategory: v })}
            placeholder="e.g. Neckbands, Car Holders"
            required
          />
        ) : null}

        {addMode === 'bulk' ? (
          <View>
            <Text style={{ fontSize: 11.5, fontWeight: '700', color: '#0A192F', marginBottom: 4 }}>
              Select Phone Models ({getBulkModelsList().length} selected)
            </Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
              {QUICK_BULK_MODELS.map((m) => {
                const active = bulkSelectedModels.includes(m);
                return (
                  <TouchableOpacity
                    key={m}
                    onPress={() =>
                      setBulkSelectedModels((prev) =>
                        prev.includes(m) ? prev.filter((x) => x !== m) : [...prev, m]
                      )
                    }
                    style={{
                      paddingHorizontal: 10,
                      paddingVertical: 5,
                      borderRadius: 999,
                      backgroundColor: active ? '#0A192F' : '#F7F5F0',
                      borderWidth: 1,
                      borderColor: active ? '#0A192F' : '#DCD7CD',
                    }}
                  >
                    <Text style={{ fontSize: 11, fontWeight: '600', color: active ? '#C6A96B' : '#172C48' }}>
                      {active ? '✓ ' : '+ '}
                      {m}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <InputField
              label="Extra Models (comma-separated, optional)"
              value={bulkModelsText}
              onChangeText={setBulkModelsText}
              placeholder="e.g. Oppo Reno 12, Poco X6, Moto Edge 50"
            />
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <View style={{ flex: 1 }}>
                <InputField label="Sell Price (₹) *" value={bulkSellPrice} onChangeText={setBulkSellPrice} keyboardType="numeric" placeholder="250" />
              </View>
              <View style={{ flex: 1 }}>
                <InputField label="Qty Each" value={bulkQty} onChangeText={setBulkQty} keyboardType="numeric" placeholder="5" />
              </View>
            </View>
            <Text style={{ fontSize: 11.5, fontWeight: '600', color: '#334155', marginBottom: 5 }}>
              Low Stock Alert At
            </Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 6 }}>
              {['2', '3', '5', '10'].map((n) => {
                const active = bulkMinStock === n;
                return (
                  <TouchableOpacity
                    key={n}
                    onPress={() => setBulkMinStock(n)}
                    style={{
                      paddingHorizontal: 11,
                      paddingVertical: 5,
                      borderRadius: 999,
                      borderWidth: 1,
                      backgroundColor: active ? '#0A192F' : '#FFFFFF',
                      borderColor: active ? '#0A192F' : '#CBD5E1',
                    }}
                  >
                    <Text style={{ fontSize: 11, fontWeight: '700', color: active ? '#C6A96B' : '#334155' }}>
                      {n}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <InputField
              label="Custom Low Stock Number"
              value={bulkMinStock}
              onChangeText={(val) => setBulkMinStock(val.replace(/[^0-9]/g, ''))}
              keyboardType="numeric"
              placeholder="Enter custom number (replaces option)"
            />
            <PrimaryButton
              title={`Save All (${getBulkModelsList().length}) Accessories`}
              icon="flash-outline"
              onPress={handleSaveBulkDirect}
              loading={saving}
              style={{ marginTop: 4 }}
            />
          </View>
        ) : (
          <View>
            {form.variants.slice(0, 1).map((v, idx) => (
              <View key={idx}>
                <DropdownSelect
                  label="Mobile Model (Optional)"
                  value={v.compatibleModel}
                  options={MOBILE_MODELS}
                  onSelect={(val) => updateVariant(idx, { compatibleModel: val })}
                  placeholder="Select phone model (or leave blank)"
                />
                {v.compatibleModel === 'Other (Custom Model)' ? (
                  <InputField
                    label="Custom Model Name"
                    value={v.customModel}
                    onChangeText={(val) => updateVariant(idx, { customModel: val })}
                    placeholder="e.g. Universal, 1m Type-C"
                  />
                ) : null}

                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <View style={{ flex: 1 }}>
                    <InputField
                      label="Sell Price (₹)"
                      value={v.sellingPrice}
                      onChangeText={(val) => updateVariant(idx, { sellingPrice: val })}
                      keyboardType="numeric"
                      required
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <InputField
                      label="Quantity"
                      value={v.availableQuantity}
                      onChangeText={(val) => updateVariant(idx, { availableQuantity: val })}
                      keyboardType="numeric"
                    />
                  </View>
                </View>

                <Text style={{ fontSize: 11.5, fontWeight: '600', color: '#334155', marginBottom: 5 }}>
                  Low Stock Alert At
                </Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 6 }}>
                  {['2', '3', '5', '10'].map((n) => {
                    const active = String(v.minimumStockLevel) === n;
                    return (
                      <TouchableOpacity
                        key={n}
                        onPress={() => updateVariant(idx, { minimumStockLevel: n })}
                        style={{
                          paddingHorizontal: 11,
                          paddingVertical: 5,
                          borderRadius: 999,
                          borderWidth: 1,
                          backgroundColor: active ? '#0A192F' : '#FFFFFF',
                          borderColor: active ? '#0A192F' : '#CBD5E1',
                        }}
                      >
                        <Text style={{ fontSize: 11, fontWeight: '700', color: active ? '#C6A96B' : '#334155' }}>
                          {n}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
                <InputField
                  label="Custom Low Stock Number"
                  value={v.minimumStockLevel}
                  onChangeText={(val) => updateVariant(idx, { minimumStockLevel: val.replace(/[^0-9]/g, '') })}
                  keyboardType="numeric"
                  placeholder="Enter custom number (replaces option)"
                />

                <TouchableOpacity
                  onPress={() => handlePickVariantImage(idx)}
                  disabled={uploadingIdx === idx}
                  style={{
                    borderWidth: 1.5,
                    borderStyle: 'dashed',
                    borderColor: v.imageUrl ? '#10B981' : '#94A3B8',
                    backgroundColor: v.imageUrl ? '#ECFDF5' : '#FFFFFF',
                    borderRadius: 9,
                    padding: 9,
                    alignItems: 'center',
                    flexDirection: 'row',
                    justifyContent: 'center',
                    gap: 6,
                    marginBottom: 10,
                  }}
                >
                  <Ionicons
                    name={v.imageUrl ? 'checkmark-circle' : 'camera-outline'}
                    size={16}
                    color={v.imageUrl ? '#059669' : '#0A192F'}
                  />
                  <Text style={{ fontSize: 11.5, fontWeight: '600', color: v.imageUrl ? '#065F46' : '#1E293B' }}>
                    {uploadingIdx === idx
                      ? 'Uploading photo...'
                      : v.imageUrl
                      ? 'Photo Attached (Tap to change)'
                      : 'Upload Photo (Optional)'}
                  </Text>
                </TouchableOpacity>
                {v.imageUrl ? (
                  <Image
                    source={{ uri: v.imageUrl }}
                    style={{ width: '100%', height: 90, borderRadius: 8, marginBottom: 10 }}
                    resizeMode="cover"
                  />
                ) : null}
              </View>
            ))}

            <PrimaryButton
              title="Save Accessory"
              icon="checkmark-circle-outline"
              onPress={handleCreateProduct}
              loading={saving}
            />
          </View>
        )}
      </AppModal>

      {/* Restock Any Product Modal (Admin & Common Login) */}
      <AppModal
        visible={Boolean(restockModal)}
        onClose={() => setRestockModal(null)}
        title="Restock Product"
        icon="cube-outline"
      >
        <View
          style={{
            backgroundColor: '#0A192F',
            padding: 13,
            borderRadius: 12,
            marginBottom: 12,
          }}
        >
          <Text style={{ fontSize: 14, fontWeight: '800', color: '#FFFFFF' }} numberOfLines={2}>
            {restockModal?.name}
          </Text>
          <Text style={{ fontSize: 11.5, color: '#C6A96B', fontWeight: '600', marginTop: 3 }}>
            Current Stock: {restockModal?.availableQuantity ?? 0} • Min Alert: {restockModal?.minimumStockLevel ?? 5}
          </Text>
        </View>

        <Text style={{ fontSize: 11.5, fontWeight: '600', color: '#475569', marginBottom: 6 }}>
          Quick Add Quantity
        </Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
          {['1', '5', '10', '20', '50'].map((q) => {
            const active = restockQty === q;
            return (
              <TouchableOpacity
                key={q}
                onPress={() => setRestockQty(q)}
                style={{
                  paddingHorizontal: 12,
                  paddingVertical: 6,
                  borderRadius: 999,
                  backgroundColor: active ? '#0A192F' : '#F7F1E3',
                  borderWidth: 1,
                  borderColor: active ? '#0A192F' : '#E5D5B0',
                }}
              >
                <Text style={{ fontSize: 11.5, fontWeight: '700', color: active ? '#C6A96B' : '#0A192F' }}>
                  +{q}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <InputField
          label="Quantity to Add (or negative to deduct)"
          value={restockQty}
          onChangeText={setRestockQty}
          keyboardType="numeric"
          placeholder="e.g. 10"
          required
        />
        <InputField
          label="Note (Optional)"
          value={restockNotes}
          onChangeText={setRestockNotes}
          placeholder="e.g. New stock arrived from supplier"
        />
        <PrimaryButton
          title="Update Stock"
          icon="checkmark-circle-outline"
          onPress={handleConfirmRestock}
          loading={saving}
        />
      </AppModal>

      {/* Edit Saved Accessory Modal */}
      <AppModal
        visible={Boolean(editProductModal)}
        onClose={() => setEditProductModal(null)}
        title="Edit Accessory"
        icon="create-outline"
      >
        <InputField
          label="Accessory Name"
          value={editProductForm.name}
          onChangeText={(t) => setEditProductForm((p) => ({ ...p, name: t }))}
          placeholder="e.g. Type-C Fast Cable"
          required
        />
        <InputField
          label="Category"
          value={editProductForm.category}
          onChangeText={(t) => setEditProductForm((p) => ({ ...p, category: t }))}
          placeholder="e.g. Chargers & Cables"
        />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}>
            <InputField
              label="Brand"
              value={editProductForm.brand}
              onChangeText={(t) => setEditProductForm((p) => ({ ...p, brand: t }))}
              placeholder="e.g. Samsung"
            />
          </View>
          <View style={{ flex: 1 }}>
            <InputField
              label="Fits Model"
              value={editProductForm.compatibleModel}
              onChangeText={(t) => setEditProductForm((p) => ({ ...p, compatibleModel: t }))}
              placeholder="e.g. iPhone 15"
            />
          </View>
        </View>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}>
            <InputField
              label="Sell Price (₹)"
              value={editProductForm.sellingPrice}
              onChangeText={(t) => setEditProductForm((p) => ({ ...p, sellingPrice: t }))}
              keyboardType="numeric"
              placeholder="250"
              required
            />
          </View>
          {isAdmin ? (
            <View style={{ flex: 1 }}>
              <InputField
                label="Buy Price (₹)"
                value={editProductForm.purchasePrice}
                onChangeText={(t) => setEditProductForm((p) => ({ ...p, purchasePrice: t }))}
                keyboardType="numeric"
                placeholder="150"
              />
            </View>
          ) : null}
        </View>
        <InputField
          label="Low Stock Alert Qty"
          value={editProductForm.minimumStockLevel}
          onChangeText={(t) => setEditProductForm((p) => ({ ...p, minimumStockLevel: t }))}
          keyboardType="numeric"
          placeholder="5"
        />
        <PrimaryButton
          title="Save Changes"
          icon="checkmark-circle-outline"
          onPress={handleSaveEditProduct}
          loading={saving}
        />
      </AppModal>

      {/* Sell Used Mobile to Customer Modal */}
      <AppModal
        visible={Boolean(sellMobileModal)}
        onClose={() => setSellMobileModal(null)}
        title="Sell Used Mobile to Customer"
        icon="cart-outline"
      >
        <View style={{ backgroundColor: '#F8FAFC', padding: 12, borderRadius: 12, marginBottom: 12, borderWidth: 1, borderColor: '#E2E8F0' }}>
          <Text style={{ fontSize: 13.5, fontWeight: '700', color: '#0F172A' }}>
            {sellMobileModal?.brand} {sellMobileModal?.model}
          </Text>
          <Text style={{ fontSize: 11.5, color: '#64748B', marginTop: 2 }}>
            IMEI: {sellMobileModal?.imei}
          </Text>
        </View>
        <InputField
          label="Customer Name"
          value={sellForm.customerName}
          onChangeText={(v) => setSellForm({ ...sellForm, customerName: v })}
          placeholder="Full name (auto-saved to Customers)"
          required
        />
        <InputField
          label="Customer Phone"
          value={sellForm.customerPhone}
          onChangeText={(v) => setSellForm({ ...sellForm, customerPhone: v })}
          placeholder="10-digit phone"
          keyboardType="phone-pad"
          required
        />
        <InputField
          label="Final Selling Price (₹)"
          value={sellForm.sellingPrice}
          onChangeText={(v) => setSellForm({ ...sellForm, sellingPrice: v })}
          keyboardType="numeric"
          required
        />
        <PrimaryButton
          title="Complete Sale & Generate Invoice"
          variant="success"
          onPress={handleSellUsedMobile}
          loading={saving}
        />
      </AppModal>

      {/* Set Expected Sale Price / Update IMEI in Inventory */}
      <AppModal
        visible={Boolean(priceModal)}
        onClose={() => setPriceModal(null)}
        title="Set Sale Price & IMEI"
        icon="pricetag-outline"
      >
        <Text style={{ fontSize: 13, fontWeight: '700', color: '#0F172A', marginBottom: 4 }}>
          {priceModal?.brand} {priceModal?.model}
        </Text>
        <Text style={{ fontSize: 11.5, color: '#64748B', marginBottom: 12 }}>
          Current IMEI: {priceModal?.imei}
        </Text>
        <InputField
          label="IMEI Number"
          value={imeiInput}
          onChangeText={setImeiInput}
          placeholder="Enter 15-digit IMEI"
          keyboardType="numeric"
        />
        <InputField
          label="Expected Sale Price (₹)"
          value={priceInput}
          onChangeText={setPriceInput}
          placeholder="e.g. 19500"
          keyboardType="numeric"
        />
        <PrimaryButton
          title="Save Details"
          onPress={handleUpdateExpectedPrice}
          loading={saving}
        />
      </AppModal>
    </ScreenWrapper>
  );
}
