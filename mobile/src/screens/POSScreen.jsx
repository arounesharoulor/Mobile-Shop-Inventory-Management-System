import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  Modal,
  Platform,
  Image,
  TextInput,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import apiClient, { extractErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { printFormattedInvoice } from '../utils/invoicePrinter';
import {
  ScreenWrapper,
  Card,
  SearchBar,
  PrimaryButton,
  InputField,
  AppModal,
  EmptyState,
} from '../components/UI';

const PAYMENT_METHODS = ['Cash', 'GPay', 'UPI', 'Card', 'Bank Transfer', 'Other'];

export default function POSScreen({ route, navigation }) {
  const { isAdmin, commonDivisions } = useAuth();
  const showAcc = isAdmin || commonDivisions?.accessories !== false;
  const showService = isAdmin || commonDivisions?.service !== false;
  const { showToast } = useToast();
  const [products, setProducts] = useState([]);
  const [readyMobiles, setReadyMobiles] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState('');
  const [itemTab, setItemTab] = useState('accessories'); // 'accessories' | 'mobiles'
  const [cart, setCart] = useState([]);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [newCustomerName, setNewCustomerName] = useState('');
  const [newCustomerPhone, setNewCustomerPhone] = useState('');
  const [discount, setDiscount] = useState('0');
  const [billType, setBillType] = useState('non_gst'); // 'non_gst' | 'gst'
  const [taxRate, setTaxRate] = useState('0');
  const [taxInclusive, setTaxInclusive] = useState(true);
  const [warranty, setWarranty] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [paidAmount, setPaidAmount] = useState('');
  const [paidManuallyEdited, setPaidManuallyEdited] = useState(false);
  const [checkoutModal, setCheckoutModal] = useState(false);
  const [manualModal, setManualModal] = useState(false);
  const [manualForm, setManualForm] = useState({ name: '', hsnSac: '', quantity: '1', unitSellingPrice: '' });
  const [editMobileModal, setEditMobileModal] = useState(null);
  const [editMobileForm, setEditMobileForm] = useState({
    brand: '',
    model: '',
    imei: '',
    ram: '',
    storage: '',
    expectedSellingPrice: '',
    purchaseCost: '',
  });
  const [savingMobile, setSavingMobile] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const loadPosData = async () => {
    try {
      const [pRes, mRes, cRes] = await Promise.all([
        apiClient.get('/products', { params: { search, limit: 50 } }),
        apiClient.get('/used-mobiles', { params: { readyForSale: 'true', search, limit: 50 } }),
        apiClient.get('/customers', { params: { limit: 100 } }),
      ]);
      const fetchedProducts = (pRes.data.data || []).filter((p) => p.availableQuantity > 0);
      const fetchedMobiles = mRes.data.data || [];
      setProducts(fetchedProducts);
      setReadyMobiles(fetchedMobiles);
      setCustomers(cRes.data.data || []);

      // Keep cart prices synced if Admin updated selling prices in the background
      setCart((prevCart) =>
        prevCart.map((item) => {
          if (item.itemType === 'used_mobile') {
            const fresh = fetchedMobiles.find((m) => m._id === item.usedMobile);
            if (fresh && fresh.expectedSellingPrice > 0 && item.unitSellingPrice === 0) {
              return { ...item, unitSellingPrice: fresh.expectedSellingPrice };
            }
          }
          return item;
        })
      );
    } catch {
      // Silent background refresh
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadPosData();
      const timer = setInterval(loadPosData, 10000);
      return () => clearInterval(timer);
    }, [search])
  );

  React.useEffect(() => {
    if (!showAcc && itemTab === 'accessories') setItemTab('mobiles');
    else if (!showService && itemTab === 'mobiles') setItemTab('accessories');
  }, [showAcc, showService, itemTab]);

  React.useEffect(() => {
    const p = route?.params?.prefillProduct;
    const m = route?.params?.prefillMobile;
    const shouldOpen = route?.params?.openCheckout;
    if (!p && !m) return;

    if (p) {
      setItemTab('accessories');
      setCart((prev) => {
        const existing = prev.find((i) => i.itemType === 'product' && i.product === p._id);
        if (existing) return prev;
        return [
          ...prev,
          {
            key: `prod-${p._id}`,
            itemType: 'product',
            product: p._id,
            name: p.name,
            skuOrImei: p.sku,
            quantity: 1,
            maxQty: p.availableQuantity,
            unitSellingPrice: p.sellingPrice,
          },
        ];
      });
      if (shouldOpen) {
        setPaidManuallyEdited(false);
        setPaidAmount(String(p.sellingPrice || 0));
        setCheckoutModal(true);
      }
    } else if (m) {
      setItemTab('mobiles');
      setCart((prev) => {
        const existing = prev.find((i) => i.itemType === 'used_mobile' && i.usedMobile === m._id);
        if (existing) return prev;
        return [
          ...prev,
          {
            key: `mob-${m._id}`,
            itemType: 'used_mobile',
            usedMobile: m._id,
            name: `${m.brand} ${m.model}`,
            skuOrImei: m.imei,
            quantity: 1,
            maxQty: 1,
            unitSellingPrice: m.expectedSellingPrice || 0,
          },
        ];
      });
      if (shouldOpen) {
        setPaidManuallyEdited(false);
        setPaidAmount(String(m.expectedSellingPrice || 0));
        setCheckoutModal(true);
      }
    }

    navigation?.setParams?.({
      prefillProduct: undefined,
      prefillMobile: undefined,
      openCheckout: undefined,
    });
  }, [route?.params?.prefillProduct, route?.params?.prefillMobile, route?.params?.openCheckout]);

  const addProductToCart = (product) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.itemType === 'product' && i.product === product._id);
      if (existing) {
        if (existing.quantity >= product.availableQuantity) {
          Alert.alert('Stock Limit', `Only ${product.availableQuantity} available in stock.`);
          return prev;
        }
        return prev.map((i) =>
          i.product === product._id ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [
        ...prev,
        {
          key: `prod-${product._id}`,
          itemType: 'product',
          product: product._id,
          name: product.name,
          skuOrImei: product.sku,
          quantity: 1,
          maxQty: product.availableQuantity,
          unitSellingPrice: product.sellingPrice,
        },
      ];
    });
  };

  const addMobileToCart = (mobile) => {
    setCart((prev) => {
      if (prev.some((i) => i.itemType === 'used_mobile' && i.usedMobile === mobile._id)) {
        Alert.alert('Already in Cart', 'This mobile is already added to the bill.');
        return prev;
      }
      return [
        ...prev,
        {
          key: `mob-${mobile._id}`,
          itemType: 'used_mobile',
          usedMobile: mobile._id,
          name: `${mobile.brand} ${mobile.model}`,
          skuOrImei: mobile.imei,
          quantity: 1,
          maxQty: 1,
          unitSellingPrice: mobile.expectedSellingPrice || 0,
        },
      ];
    });
  };

  const addManualToCart = () => {
    const itemName = manualForm.name.trim();
    const qty = Math.max(1, Number(manualForm.quantity) || 1);
    const rate = Math.max(0, Number(manualForm.unitSellingPrice) || 0);
    if (!itemName || rate <= 0) {
      Alert.alert('Validation', 'Please enter item description and rate.');
      return;
    }
    setCart((prev) => [
      ...prev,
      {
        key: `manual-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        itemType: 'manual',
        name: itemName,
        hsnSac: manualForm.hsnSac.trim(),
        skuOrImei: manualForm.hsnSac.trim(),
        quantity: qty,
        maxQty: 9999,
        unitSellingPrice: rate,
      },
    ]);
    setManualForm({ name: '', hsnSac: '', quantity: '1', unitSellingPrice: '' });
    setManualModal(false);
    showToast(`${itemName} added to bill`, 'success', 'Manual Item Added');
  };

  const removeFromCart = (key) => {
    setCart((prev) => prev.filter((i) => i.key !== key));
  };

  const decrementProductInCart = (product) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.itemType === 'product' && i.product === product._id);
      if (!existing) return prev;
      if (existing.quantity <= 1) {
        return prev.filter((i) => i.key !== existing.key);
      }
      return prev.map((i) =>
        i.key === existing.key ? { ...i, quantity: i.quantity - 1 } : i
      );
    });
  };

  const setProductQtyInCart = (product, qtyText) => {
    const clean = qtyText.replace(/[^0-9]/g, '');
    if (clean === '') {
      setCart((prev) => prev.filter((i) => !(i.itemType === 'product' && i.product === product._id)));
      return;
    }
    const desired = Math.max(0, Number(clean) || 0);
    if (desired === 0) {
      setCart((prev) => prev.filter((i) => !(i.itemType === 'product' && i.product === product._id)));
      return;
    }
    const capped = Math.min(desired, product.availableQuantity);
    if (desired > product.availableQuantity) {
      Alert.alert('Stock Limit', `Only ${product.availableQuantity} available in stock.`);
    }
    setCart((prev) => {
      const existing = prev.find((i) => i.itemType === 'product' && i.product === product._id);
      if (existing) {
        return prev.map((i) => (i.key === existing.key ? { ...i, quantity: capped } : i));
      }
      return [
        ...prev,
        {
          key: `prod-${product._id}`,
          itemType: 'product',
          product: product._id,
          name: product.name,
          skuOrImei: product.sku,
          quantity: capped,
          maxQty: product.availableQuantity,
          unitSellingPrice: product.sellingPrice,
        },
      ];
    });
  };

  const updateCartItemQty = (key, nextQty) => {
    setCart((prev) => {
      const target = prev.find((i) => i.key === key);
      if (!target) return prev;
      if (nextQty <= 0) {
        return prev.filter((i) => i.key !== key);
      }
      const capped = target.maxQty ? Math.min(nextQty, target.maxQty) : nextQty;
      if (target.maxQty && nextQty > target.maxQty) {
        Alert.alert('Stock Limit', `Only ${target.maxQty} available in stock.`);
      }
      return prev.map((i) => (i.key === key ? { ...i, quantity: capped } : i));
    });
  };

  const updateCartItemPrice = (key, priceStr) => {
    const val = Math.max(0, Number(priceStr) || 0);
    setCart((prev) => {
      const next = prev.map((i) => (i.key === key ? { ...i, unitSellingPrice: val } : i));
      const nextSub = next.reduce((sum, i) => sum + i.unitSellingPrice * i.quantity, 0);
      const nextTotal = Math.max(
        0,
        nextSub -
          discNum +
          Number(((Math.max(0, nextSub - discNum) * (Number(taxRate) || 0)) / 100).toFixed(2))
      );
      if (paidAmount === '' || paidAmount === '0' || Number(paidAmount) === totalAmount) {
        setPaidAmount(String(nextTotal));
      }
      return next;
    });
  };

  const subtotal = cart.reduce((sum, i) => sum + i.unitSellingPrice * i.quantity, 0);
  const discNum = Math.max(0, Number(discount) || 0);
  const taxableAfterDisc = Math.max(0, subtotal - discNum);
  const effectiveGstRate = billType === 'gst' ? Math.max(0, Number(taxRate) || 0) : 0;
  const taxNum =
    billType === 'gst' && effectiveGstRate > 0
      ? taxInclusive
        ? Number((taxableAfterDisc - taxableAfterDisc / (1 + effectiveGstRate / 100)).toFixed(2))
        : Number(((taxableAfterDisc * effectiveGstRate) / 100).toFixed(2))
      : 0;
  const totalAmount =
    billType === 'gst' && !taxInclusive
      ? Number((taxableAfterDisc + taxNum).toFixed(2))
      : Number(taxableAfterDisc.toFixed(2));

  React.useEffect(() => {
    if (!showAcc && itemTab === 'accessories') setItemTab('mobiles');
    else if (!showService && itemTab === 'mobiles') setItemTab('accessories');
  }, [showAcc, showService, itemTab]);

  React.useEffect(() => {
    if (checkoutModal && !paidManuallyEdited) {
      setPaidAmount(String(totalAmount));
    }
  }, [checkoutModal, totalAmount, paidManuallyEdited]);

  const printInvoiceHtml = async (invoice) => {
    await printFormattedInvoice(invoice);
  };

  const handleCheckout = async () => {
    if (cart.length === 0) return;
    const hasUsedMobile = cart.some((i) => i.itemType === 'used_mobile');
    if (hasUsedMobile && !selectedCustomer && (!newCustomerName.trim() || !newCustomerPhone.trim())) {
      Alert.alert(
        'Customer Details Required',
        'Please select a customer or enter Customer Name and Phone Number for mobile sales.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const paid = paidAmount !== '' ? Number(paidAmount) : totalAmount;
      const res = await apiClient.post('/sales', {
        customer: selectedCustomer?._id || undefined,
        customerName: selectedCustomer?.fullName || newCustomerName.trim() || 'Walk-in Customer',
        customerPhone: selectedCustomer ? undefined : newCustomerPhone.trim() || undefined,
        items: cart.map((i) => ({
          itemType: i.itemType,
          product: i.product,
          usedMobile: i.usedMobile,
          name: i.name,
          hsnSac: i.hsnSac || '',
          quantity: i.quantity,
          unitSellingPrice: i.unitSellingPrice,
        })),
        discount: discNum,
        billType,
        taxRate: billType === 'gst' ? Number(taxRate) || 18 : 0,
        taxInclusive,
        warranty: warranty.trim(),
        paidAmount: paid,
        paymentMethod,
      });

      const invoice = res.data.data.invoice;
      setCheckoutModal(false);
      setCart([]);
      setNewCustomerName('');
      setNewCustomerPhone('');
      setSelectedCustomer(null);
      setDiscount('0');
      setBillType('non_gst');
      setTaxRate('0');
      setTaxInclusive(true);
      setWarranty('');
      setPaidAmount('');
      loadPosData();
      showToast(`Invoice ${invoice.invoiceNumber} generated for ₹${invoice.totalAmount}`, 'success', 'Bill Generated');
      if (Platform.OS === 'web') {
        printInvoiceHtml(invoice);
      }
    } catch (err) {
      Alert.alert('Billing Error', extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (Platform.OS !== 'web') {
    return (
      <ScreenWrapper>
        <View style={{ flex: 1, paddingHorizontal: 16, justifyContent: 'center' }}>
          <EmptyState
            icon="desktop-outline"
            title="Web-Only Bill Generation"
            subtitle="POS & invoice bill generation is available on the Web view only. Admin can view all stored bills in More → Invoices."
          />
        </View>
      </ScreenWrapper>
    );
  }

  return (
    <ScreenWrapper>
      <View style={{ paddingHorizontal: 12, paddingTop: 8, flex: 1 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, gap: 8 }}>
          {Platform.OS === 'web' ? (
            <Text style={{ fontSize: 16, fontWeight: '700', color: '#0F172A', flex: 1 }}>POS Billing</Text>
          ) : (
            <Text style={{ fontSize: 11, fontWeight: '400', color: '#64748B', flex: 1 }}>
              Tap accessory to fetch price & add
            </Text>
          )}
          <TouchableOpacity
            onPress={() => setManualModal(true)}
            style={{
              backgroundColor: '#4F46E5',
              paddingHorizontal: 10,
              paddingVertical: 5.5,
              borderRadius: 8,
              flexDirection: 'row',
              alignItems: 'center',
            }}
          >
            <Ionicons name="create-outline" size={13} color="#FFF" />
            <Text style={{ color: '#FFF', fontWeight: '600', fontSize: 11, marginLeft: 4 }}>
              + Manual Bill
            </Text>
          </TouchableOpacity>
          {cart.length > 0 ? (
            <>
              <TouchableOpacity
                onPress={() => {
                  setPaidManuallyEdited(false);
                  setPaidAmount(String(totalAmount));
                  setCheckoutModal(true);
                }}
                style={{
                  backgroundColor: '#059669',
                  paddingHorizontal: 10,
                  paddingVertical: 5.5,
                  borderRadius: 8,
                  flexDirection: 'row',
                  alignItems: 'center',
                }}
              >
                <Ionicons name="cart-outline" size={13} color="#FFF" />
                <Text style={{ color: '#FFF', fontWeight: '600', fontSize: 11, marginLeft: 4 }}>
                  Checkout ({cart.length}) • ₹{totalAmount}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setCart([])}
                style={{
                  backgroundColor: '#FEE2E2',
                  borderWidth: 1,
                  borderColor: '#FCA5A5',
                  paddingHorizontal: 8,
                  paddingVertical: 5.5,
                  borderRadius: 8,
                  flexDirection: 'row',
                  alignItems: 'center',
                }}
              >
                <Ionicons name="arrow-undo-outline" size={12} color="#DC2626" />
                <Text style={{ color: '#DC2626', fontWeight: '700', fontSize: 11, marginLeft: 3 }}>
                  Revert
                </Text>
              </TouchableOpacity>
            </>
          ) : null}
        </View>

        <SearchBar value={search} onChangeText={setSearch} placeholder="Search mobile model, case, accessory, SKU, or IMEI..." />

        <View
          style={{
            flexDirection: 'row',
            backgroundColor: showAcc && showService ? '#FFFFFF' : 'transparent',
            borderWidth: showAcc && showService ? 1 : 0,
            borderColor: '#DCD7CD',
            padding: showAcc && showService ? 3 : 0,
            borderRadius: 10,
            marginBottom: 10,
            alignSelf: showAcc && showService ? 'stretch' : 'flex-start',
          }}
        >
          {showAcc ? (
            <TouchableOpacity
              onPress={() => setItemTab('accessories')}
              style={{
                flex: showAcc && showService ? 1 : undefined,
                paddingHorizontal: 16,
                paddingVertical: 7,
                borderRadius: 8,
                alignItems: 'center',
                backgroundColor: itemTab === 'accessories' ? '#0A192F' : 'transparent',
              }}
            >
              <Text style={{ fontSize: 11.5, fontWeight: '700', color: itemTab === 'accessories' ? '#C6A96B' : '#172C48' }}>
                Accessories ({products.length})
              </Text>
            </TouchableOpacity>
          ) : null}
          {showService ? (
            <TouchableOpacity
              onPress={() => setItemTab('mobiles')}
              style={{
                flex: showAcc && showService ? 1 : undefined,
                paddingHorizontal: 16,
                paddingVertical: 7,
                borderRadius: 8,
                alignItems: 'center',
                backgroundColor: itemTab === 'mobiles' ? '#0A192F' : 'transparent',
              }}
            >
              <Text style={{ fontSize: 11.5, fontWeight: '700', color: itemTab === 'mobiles' ? '#C6A96B' : '#172C48' }}>
                Ready Mobiles ({readyMobiles.length})
              </Text>
            </TouchableOpacity>
          ) : null}
        </View>

        <ScrollView showsVerticalScrollIndicator={false} style={{ flex: 1 }}>
          {itemTab === 'accessories' ? (
            products.length === 0 ? (
              <EmptyState title="No accessories in stock" subtitle="Add accessories in Stock / Inventory to sell them here." />
            ) : (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, paddingBottom: 12 }}>
                {products.map((p) => {
                  const inCart = cart.find((i) => i.itemType === 'product' && i.product === p._id);
                  return (
                    <Card
                      key={p._id}
                      onPress={() => addProductToCart(p)}
                      style={{
                        width: Platform.OS === 'web' ? 215 : '48%',
                        marginBottom: 0,
                        padding: 10,
                        ...(inCart ? { borderColor: '#4F46E5', backgroundColor: '#F5F7FF' } : {}),
                      }}
                    >
                      <View style={{ position: 'relative', marginBottom: 8 }}>
                        {p.image?.url ? (
                          <Image
                            source={{ uri: p.image.url }}
                            style={{
                              width: '100%',
                              height: 115,
                              borderRadius: 10,
                              backgroundColor: '#F8FAFC',
                              borderWidth: 1,
                              borderColor: '#E2E8F0',
                            }}
                            resizeMode="contain"
                          />
                        ) : (
                          <View
                            style={{
                              width: '100%',
                              height: 115,
                              borderRadius: 10,
                              backgroundColor: '#F1F5F9',
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}
                          >
                            <Ionicons name="cube-outline" size={32} color="#94A3B8" />
                          </View>
                        )}
                        <View
                          style={{
                            position: 'absolute',
                            top: 6,
                            right: 6,
                            backgroundColor: 'rgba(15, 23, 42, 0.78)',
                            paddingHorizontal: 6,
                            paddingVertical: 2,
                            borderRadius: 6,
                          }}
                        >
                          <Text style={{ fontSize: 9.5, fontWeight: '600', color: '#FFFFFF' }}>
                            Qty: {p.availableQuantity}
                          </Text>
                        </View>
                      </View>

                      <Text style={{ fontSize: 12.5, fontWeight: '700', color: '#0F172A' }} numberOfLines={2}>
                        {p.name}
                      </Text>
                      <Text style={{ fontSize: 10.5, color: '#64748B', marginTop: 2 }} numberOfLines={1}>
                        {p.compatibleModel ? p.compatibleModel : p.sku}
                      </Text>

                      <View
                        style={{
                          flexDirection: 'row',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          marginTop: 8,
                          paddingTop: 7,
                          borderTopWidth: 1,
                          borderTopColor: '#F1F5F9',
                        }}
                      >
                        <View>
                          <Text style={{ fontSize: 14, fontWeight: '800', color: '#0A192F' }}>
                            ₹{inCart ? p.sellingPrice * inCart.quantity : p.sellingPrice}
                          </Text>
                          {inCart && inCart.quantity > 1 ? (
                            <Text style={{ fontSize: 9.5, fontWeight: '600', color: '#475569' }}>
                              {inCart.quantity} × ₹{p.sellingPrice}
                            </Text>
                          ) : null}
                        </View>
                        {inCart ? (
                          <View
                            style={{
                              flexDirection: 'row',
                              alignItems: 'center',
                              backgroundColor: '#0A192F',
                              borderRadius: 8,
                              paddingHorizontal: 3,
                              paddingVertical: 2,
                              gap: 2,
                            }}
                          >
                            <TouchableOpacity
                              onPress={(e) => {
                                e?.stopPropagation?.();
                                decrementProductInCart(p);
                              }}
                              style={{ paddingHorizontal: 7, paddingVertical: 3 }}
                            >
                              <Text style={{ color: '#FCA5A5', fontSize: 14, fontWeight: '800' }}>−</Text>
                            </TouchableOpacity>
                            <TextInput
                              value={String(inCart.quantity)}
                              onChangeText={(txt) => setProductQtyInCart(p, txt)}
                              keyboardType="numeric"
                              onClick={(e) => e?.stopPropagation?.()}
                              style={{
                                width: 30,
                                textAlign: 'center',
                                color: '#FFFFFF',
                                fontSize: 12,
                                fontWeight: '800',
                                paddingVertical: 1,
                                ...(Platform.OS === 'web' ? { outlineStyle: 'none' } : {}),
                              }}
                            />
                            <TouchableOpacity
                              onPress={(e) => {
                                e?.stopPropagation?.();
                                addProductToCart(p);
                              }}
                              style={{ paddingHorizontal: 7, paddingVertical: 3 }}
                            >
                              <Text style={{ color: '#C6A96B', fontSize: 14, fontWeight: '800' }}>+</Text>
                            </TouchableOpacity>
                          </View>
                        ) : (
                          <View
                            style={{
                              backgroundColor: '#ECFDF5',
                              paddingHorizontal: 8,
                              paddingVertical: 4,
                              borderRadius: 7,
                            }}
                          >
                            <Text
                              style={{
                                fontSize: 10.5,
                                color: '#059669',
                                fontWeight: '700',
                              }}
                            >
                              + Add
                            </Text>
                          </View>
                        )}
                      </View>
                    </Card>
                  );
                })}
              </View>
            )
          ) : readyMobiles.length === 0 ? (
            <EmptyState
              title="No mobiles ready for sale"
              subtitle="Complete inspection or repair on a used mobile so it appears here."
            />
          ) : (
            readyMobiles.map((m) => {
              const inCart = cart.some((c) => c.key === `mob-${m._id}`);
              return (
                <Card
                  key={m._id}
                  onPress={() => (inCart ? removeFromCart(`mob-${m._id}`) : addMobileToCart(m))}
                >
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <View style={{ flex: 1, marginRight: 8 }}>
                      <Text style={{ fontSize: 12.5, fontWeight: '600', color: '#0F172A' }}>
                        {m.brand} {m.model}
                      </Text>
                      <Text style={{ fontSize: 11, color: '#64748B', marginTop: 1 }}>
                        IMEI: {m.imei}
                        {m.ram ? ` • ${m.ram}` : ''}
                        {m.storage ? ` • ${m.storage}` : ''}
                      </Text>
                      {isAdmin && m.purchaseCost !== undefined ? (
                        <Text style={{ fontSize: 10, color: '#64748B', marginTop: 1 }}>
                          Buy: ₹{m.purchaseCost} | Repair: ₹{m.repairExpenses || 0}
                        </Text>
                      ) : null}
                    </View>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <TouchableOpacity
                        onPress={(e) => {
                          e?.stopPropagation?.();
                          setEditMobileModal(m);
                          setEditMobileForm({
                            brand: m.brand || '',
                            model: m.model || '',
                            imei: m.imei || '',
                            ram: m.ram || '',
                            storage: m.storage || '',
                            expectedSellingPrice: m.expectedSellingPrice !== undefined ? String(m.expectedSellingPrice) : '',
                            purchaseCost: m.purchaseCost !== undefined ? String(m.purchaseCost) : '',
                          });
                        }}
                        style={{
                          width: 28,
                          height: 28,
                          borderRadius: 7,
                          backgroundColor: '#F7F1E3',
                          borderWidth: 1,
                          borderColor: '#E5D5B0',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Ionicons name="create-outline" size={14} color="#0A192F" />
                      </TouchableOpacity>
                      <View style={{ alignItems: 'flex-end' }}>
                        <Text style={{ fontSize: 12.5, fontWeight: '700', color: '#0A192F' }}>
                          ₹{m.expectedSellingPrice || 0}
                        </Text>
                        <Text style={{ fontSize: 10.5, color: inCart ? '#DC2626' : '#059669', fontWeight: '700' }}>
                          {inCart ? '↩ Revert' : '+ Add'}
                        </Text>
                      </View>
                    </View>
                  </View>
                </Card>
              );
            })
          )}
        </ScrollView>
      </View>

      {/* Edit Ready Mobile Modal */}
      <AppModal
        visible={Boolean(editMobileModal)}
        onClose={() => setEditMobileModal(null)}
        title="Edit Ready Mobile"
        icon="create-outline"
      >
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}>
            <InputField
              label="Brand"
              value={editMobileForm.brand}
              onChangeText={(v) => setEditMobileForm((p) => ({ ...p, brand: v }))}
              required
            />
          </View>
          <View style={{ flex: 1 }}>
            <InputField
              label="Model"
              value={editMobileForm.model}
              onChangeText={(v) => setEditMobileForm((p) => ({ ...p, model: v }))}
              required
            />
          </View>
        </View>
        <InputField
          label="IMEI Number"
          value={editMobileForm.imei}
          onChangeText={(v) => setEditMobileForm((p) => ({ ...p, imei: v }))}
          keyboardType="numeric"
        />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}>
            <InputField
              label="RAM"
              value={editMobileForm.ram}
              onChangeText={(v) => setEditMobileForm((p) => ({ ...p, ram: v }))}
              placeholder="e.g. 8GB"
            />
          </View>
          <View style={{ flex: 1 }}>
            <InputField
              label="Storage"
              value={editMobileForm.storage}
              onChangeText={(v) => setEditMobileForm((p) => ({ ...p, storage: v }))}
              placeholder="e.g. 128GB"
            />
          </View>
        </View>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}>
            <InputField
              label="Selling Price (₹)"
              value={editMobileForm.expectedSellingPrice}
              onChangeText={(v) => setEditMobileForm((p) => ({ ...p, expectedSellingPrice: v }))}
              keyboardType="numeric"
              required
            />
          </View>
          {isAdmin ? (
            <View style={{ flex: 1 }}>
              <InputField
                label="Purchase Cost (₹)"
                value={editMobileForm.purchaseCost}
                onChangeText={(v) => setEditMobileForm((p) => ({ ...p, purchaseCost: v }))}
                keyboardType="numeric"
              />
            </View>
          ) : null}
        </View>
        <PrimaryButton
          title="Save Changes"
          icon="checkmark-circle-outline"
          loading={savingMobile}
          onPress={async () => {
            if (!editMobileModal?._id || !editMobileForm.brand.trim() || !editMobileForm.model.trim()) {
              Alert.alert('Validation', 'Brand and Model are required.');
              return;
            }
            setSavingMobile(true);
            try {
              const payload = {
                brand: editMobileForm.brand.trim(),
                model: editMobileForm.model.trim(),
                ...(editMobileForm.imei.trim() ? { imei: editMobileForm.imei.trim() } : {}),
                ram: editMobileForm.ram.trim(),
                storage: editMobileForm.storage.trim(),
                expectedSellingPrice: Number(editMobileForm.expectedSellingPrice) || 0,
                ...(isAdmin && editMobileForm.purchaseCost !== ''
                  ? { purchaseCost: Number(editMobileForm.purchaseCost) || 0 }
                  : {}),
              };
              await apiClient.put(`/used-mobiles/${editMobileModal._id}`, payload);
              setCart((prev) =>
                prev.map((c) =>
                  c.key === `mob-${editMobileModal._id}`
                    ? {
                        ...c,
                        itemName: `${payload.brand} ${payload.model} (${payload.imei || editMobileModal.imei})`,
                        unitSellingPrice: payload.expectedSellingPrice,
                      }
                    : c
                )
              );
              setEditMobileModal(null);
              loadPosData();
              Alert.alert('Saved', 'Mobile details updated.');
            } catch (err) {
              Alert.alert('Error', extractErrorMessage(err));
            } finally {
              setSavingMobile(false);
            }
          }}
        />
      </AppModal>

      {/* Checkout Modal */}
      <AppModal visible={checkoutModal} onClose={() => setCheckoutModal(false)} title="Complete Sale & Invoice">
              <Text className="text-xs font-semibold text-slate-700 mb-1.5">
                Customer Details {cart.some((i) => i.itemType === 'used_mobile') ? '(Required for Mobile Sale) *' : '(Select or Enter New)'}
              </Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-3">
                <TouchableOpacity
                  onPress={() => setSelectedCustomer(null)}
                  className={`mr-2 px-3 py-1.5 rounded-xl border ${
                    !selectedCustomer ? 'bg-slate-900 border-slate-900' : 'bg-white border-slate-200'
                  }`}
                >
                  <Text className={`text-xs ${!selectedCustomer ? 'text-white font-semibold' : 'text-slate-700'}`}>
                    + New / Walk-in
                  </Text>
                </TouchableOpacity>
                {customers.map((c) => (
                  <TouchableOpacity
                    key={c._id}
                    onPress={() => setSelectedCustomer(c)}
                    className={`mr-2 px-3 py-1.5 rounded-xl border ${
                      selectedCustomer?._id === c._id
                        ? 'bg-blue-600 border-blue-600'
                        : 'bg-white border-slate-200'
                    }`}
                  >
                    <Text
                      className={`text-xs ${
                        selectedCustomer?._id === c._id ? 'text-white font-semibold' : 'text-slate-700'
                      }`}
                    >
                      {c.fullName} ({c.phone})
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              {!selectedCustomer ? (
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <View style={{ flex: 1 }}>
                    <InputField
                      label="Customer Name"
                      value={newCustomerName}
                      onChangeText={setNewCustomerName}
                      placeholder="Buyer full name"
                      required={cart.some((i) => i.itemType === 'used_mobile')}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <InputField
                      label="Customer Phone"
                      value={newCustomerPhone}
                      onChangeText={setNewCustomerPhone}
                      placeholder="10-digit phone"
                      keyboardType="phone-pad"
                      required={cart.some((i) => i.itemType === 'used_mobile')}
                    />
                  </View>
                </View>
              ) : null}

              <Text className="text-xs font-semibold text-slate-700 mb-1.5">Cart Items</Text>
              {cart.map((item) => (
                <View
                  key={item.key}
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    paddingVertical: 8,
                    borderBottomWidth: 1,
                    borderBottomColor: '#F1F5F9',
                    gap: 8,
                  }}
                >
                  <View style={{ flex: 1 }}>
                    <Text className="text-xs font-bold text-slate-900">{item.name}</Text>
                    <Text className="text-[11px] text-slate-500">
                      {item.skuOrImei ? `${item.skuOrImei} • ` : ''}Total: ₹{item.unitSellingPrice * item.quantity}
                    </Text>
                  </View>
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      borderWidth: 1,
                      borderColor: '#CBD5E1',
                      borderRadius: 8,
                      backgroundColor: '#F8FAFC',
                    }}
                  >
                    <TouchableOpacity
                      onPress={() => updateCartItemQty(item.key, item.quantity - 1)}
                      style={{ paddingHorizontal: 8, paddingVertical: 5 }}
                    >
                      <Text style={{ fontSize: 13, fontWeight: '800', color: '#DC2626' }}>−</Text>
                    </TouchableOpacity>
                    <TextInput
                      value={String(item.quantity)}
                      onChangeText={(txt) => {
                        const n = Number(txt.replace(/[^0-9]/g, ''));
                        if (txt === '') return;
                        updateCartItemQty(item.key, n);
                      }}
                      keyboardType="numeric"
                      style={{
                        width: 30,
                        textAlign: 'center',
                        fontSize: 12,
                        fontWeight: '700',
                        color: '#0F172A',
                        ...(Platform.OS === 'web' ? { outlineStyle: 'none' } : {}),
                      }}
                    />
                    <TouchableOpacity
                      onPress={() => updateCartItemQty(item.key, item.quantity + 1)}
                      style={{ paddingHorizontal: 8, paddingVertical: 5 }}
                    >
                      <Text style={{ fontSize: 13, fontWeight: '800', color: '#059669' }}>+</Text>
                    </TouchableOpacity>
                  </View>
                  <View style={{ width: 84 }}>
                    <InputField
                      value={String(item.unitSellingPrice)}
                      onChangeText={(v) => updateCartItemPrice(item.key, v)}
                      keyboardType="numeric"
                      placeholder="Price"
                    />
                  </View>
                  <TouchableOpacity onPress={() => removeFromCart(item.key)} className="p-1">
                    <Ionicons name="trash-outline" size={16} color="#EF4444" />
                  </TouchableOpacity>
                </View>
              ))}

              <Text style={{ fontSize: 11.5, fontWeight: '600', color: '#0F172A', marginTop: 12, marginBottom: 6 }}>
                Bill Type
              </Text>
              <View style={{ flexDirection: 'row', gap: 8, marginBottom: 10 }}>
                <TouchableOpacity
                  onPress={() => {
                    setBillType('non_gst');
                    setTaxRate('0');
                  }}
                  style={{
                    flex: 1,
                    paddingVertical: 9,
                    borderRadius: 9,
                    borderWidth: 1.5,
                    alignItems: 'center',
                    backgroundColor: billType === 'non_gst' ? '#0A192F' : '#FFFFFF',
                    borderColor: billType === 'non_gst' ? '#0A192F' : '#CBD5E1',
                  }}
                >
                  <Text style={{ fontSize: 12, fontWeight: '700', color: billType === 'non_gst' ? '#FFFFFF' : '#334155' }}>
                    Non-GST Bill
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => {
                    setBillType('gst');
                    if (!Number(taxRate)) setTaxRate('18');
                    if (!warranty) setWarranty('1 Year');
                  }}
                  style={{
                    flex: 1,
                    paddingVertical: 9,
                    borderRadius: 9,
                    borderWidth: 1.5,
                    alignItems: 'center',
                    backgroundColor: billType === 'gst' ? '#0A192F' : '#FFFFFF',
                    borderColor: billType === 'gst' ? '#0A192F' : '#CBD5E1',
                  }}
                >
                  <Text style={{ fontSize: 12, fontWeight: '700', color: billType === 'gst' ? '#C6A96B' : '#334155' }}>
                    GST Bill (Tax Invoice)
                  </Text>
                </TouchableOpacity>
              </View>

              {billType === 'gst' ? (
                <View style={{ backgroundColor: '#F8FAFC', borderRadius: 10, padding: 10, borderWidth: 1, borderColor: '#E2E8F0', marginBottom: 10 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <Text style={{ fontSize: 11.5, fontWeight: '600', color: '#0F172A' }}>GST Rate & Mode</Text>
                    <View style={{ flexDirection: 'row', gap: 4 }}>
                      {[
                        [true, 'Incl. GST'],
                        [false, 'Excl. GST'],
                      ].map(([val, lbl]) => (
                        <TouchableOpacity
                          key={lbl}
                          onPress={() => setTaxInclusive(val)}
                          style={{
                            paddingHorizontal: 8,
                            paddingVertical: 4,
                            borderRadius: 6,
                            backgroundColor: taxInclusive === val ? '#0A192F' : '#FFFFFF',
                            borderWidth: 1,
                            borderColor: taxInclusive === val ? '#0A192F' : '#CBD5E1',
                          }}
                        >
                          <Text style={{ fontSize: 10.5, fontWeight: '600', color: taxInclusive === val ? '#FFFFFF' : '#334155' }}>
                            {lbl}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>

                  <View style={{ flexDirection: 'row', gap: 6, marginBottom: 8 }}>
                    {['5', '12', '18', '28'].map((rate) => (
                      <TouchableOpacity
                        key={rate}
                        onPress={() => setTaxRate(rate)}
                        style={{
                          paddingHorizontal: 10,
                          paddingVertical: 5,
                          borderRadius: 7,
                          borderWidth: 1,
                          backgroundColor: taxRate === rate ? '#0A192F' : '#FFFFFF',
                          borderColor: taxRate === rate ? '#0A192F' : '#CBD5E1',
                        }}
                      >
                        <Text style={{ fontSize: 11, fontWeight: '600', color: taxRate === rate ? '#FFFFFF' : '#334155' }}>
                          {rate}%
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>

                  <Text style={{ fontSize: 11.5, fontWeight: '600', color: '#0F172A', marginBottom: 5 }}>Warranty</Text>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 6 }}>
                    {['1 Year', '6 Months', '3 Months', 'No Warranty'].map((w) => (
                      <TouchableOpacity
                        key={w}
                        onPress={() => setWarranty(w === 'No Warranty' ? '' : w)}
                        style={{
                          paddingHorizontal: 9,
                          paddingVertical: 4,
                          borderRadius: 6,
                          borderWidth: 1,
                          backgroundColor: (w === 'No Warranty' ? warranty === '' : warranty === w) ? '#0A192F' : '#FFFFFF',
                          borderColor: (w === 'No Warranty' ? warranty === '' : warranty === w) ? '#0A192F' : '#CBD5E1',
                        }}
                      >
                        <Text
                          style={{
                            fontSize: 10.5,
                            fontWeight: '600',
                            color: (w === 'No Warranty' ? warranty === '' : warranty === w) ? '#FFFFFF' : '#334155',
                          }}
                        >
                          {w}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                  <InputField
                    label="Warranty Text (on GST Bill)"
                    value={warranty}
                    onChangeText={setWarranty}
                    placeholder="e.g. 1 Year, 6 Months"
                  />
                </View>
              ) : null}

              <View className="flex-row gap-2 mt-1">
                <View className="flex-1">
                  <InputField
                    label="Discount (₹)"
                    value={discount}
                    onChangeText={setDiscount}
                    keyboardType="numeric"
                  />
                </View>
                {billType === 'gst' ? (
                  <View className="flex-1">
                    <InputField
                      label="GST (%)"
                      value={taxRate}
                      onChangeText={setTaxRate}
                      keyboardType="numeric"
                    />
                  </View>
                ) : null}
              </View>

              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                <Text style={{ fontSize: 11, fontWeight: '500', color: '#475569' }}>
                  Paid Amount (₹)
                </Text>
                {Number(paidAmount) !== totalAmount ? (
                  <TouchableOpacity
                    onPress={() => {
                      setPaidManuallyEdited(false);
                      setPaidAmount(String(totalAmount));
                    }}
                  >
                    <Text style={{ fontSize: 11, fontWeight: '600', color: '#0A192F' }}>
                      Match Total (₹{totalAmount})
                    </Text>
                  </TouchableOpacity>
                ) : null}
              </View>
              <InputField
                value={paidAmount}
                onChangeText={(v) => {
                  setPaidManuallyEdited(true);
                  setPaidAmount(v);
                }}
                keyboardType="numeric"
              />

              <Text style={{ fontSize: 11.5, fontWeight: '500', color: '#334155', marginBottom: 6 }}>Payment Method</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
                {PAYMENT_METHODS.map((pm) => (
                  <TouchableOpacity
                    key={pm}
                    onPress={() => setPaymentMethod(pm)}
                    style={{
                      paddingHorizontal: 10,
                      paddingVertical: 5,
                      borderRadius: 7,
                      borderWidth: 1,
                      backgroundColor: paymentMethod === pm ? '#0A192F' : '#FFFFFF',
                      borderColor: paymentMethod === pm ? '#0A192F' : '#CBD5E1',
                    }}
                  >
                    <Text style={{ fontSize: 11, fontWeight: paymentMethod === pm ? '600' : '400', color: paymentMethod === pm ? '#FFFFFF' : '#334155' }}>
                      {pm}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <View style={{ backgroundColor: '#0F172A', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, marginBottom: 12 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text style={{ fontSize: 11.5, color: '#CBD5E1' }}>Payable Total</Text>
                  <Text style={{ fontSize: 14, fontWeight: '700', color: '#FFFFFF' }}>₹{totalAmount}</Text>
                </View>
              </View>

              <PrimaryButton
                title="Confirm & Generate Invoice"
                variant="success"
                onPress={handleCheckout}
                loading={submitting}
                style={{ paddingVertical: 10 }}
              />
      </AppModal>

      {/* Manual Bill Item Modal */}
      <AppModal
        visible={manualModal}
        onClose={() => setManualModal(false)}
        title="Add Manual Bill Item"
        icon="create-outline"
      >
        <InputField
          label="Item Description"
          value={manualForm.name}
          onChangeText={(v) => setManualForm({ ...manualForm, name: v })}
          placeholder="e.g. Temper 6 D, Back Case, Earphones"
          required
        />
        <InputField
          label="HSN / SAC (Optional)"
          value={manualForm.hsnSac}
          onChangeText={(v) => setManualForm({ ...manualForm, hsnSac: v })}
          placeholder="e.g. 8517"
        />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}>
            <InputField
              label="Qty (Nos)"
              value={manualForm.quantity}
              onChangeText={(v) => setManualForm({ ...manualForm, quantity: v })}
              keyboardType="numeric"
              required
            />
          </View>
          <View style={{ flex: 1 }}>
            <InputField
              label="Rate (₹)"
              value={manualForm.unitSellingPrice}
              onChangeText={(v) => setManualForm({ ...manualForm, unitSellingPrice: v })}
              placeholder="e.g. 150"
              keyboardType="numeric"
              required
            />
          </View>
        </View>
        <PrimaryButton title="Add to Bill" onPress={addManualToCart} />
      </AppModal>
    </ScreenWrapper>
  );
}
