import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  Switch,
  Platform,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import apiClient, { extractErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { MOBILE_MODELS, MOBILE_PROBLEMS, loadCustomCatalog, saveCustomCatalogItem } from '../constants/mobileCatalog';
import { printFormattedInvoice } from '../utils/invoicePrinter';
import {
  ScreenWrapper,
  SearchBar,
  StatusBadge,
  PrimaryButton,
  InputField,
  EmptyState,
  LoadingView,
  AppModal,
  DropdownSelect,
} from '../components/UI';

const fmtDate = (d) => {
  if (!d) return 'Pending';
  return new Date(d).toLocaleDateString('en-IN', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

export default function CustomersScreen({ navigation }) {
  const { isAdmin } = useAuth();
  const { showToast } = useToast();
  const [customers, setCustomers] = useState([]);
  const [activeTab, setActiveTab] = useState('all'); // 'all' | 'dues'
  const [dueDateFilter, setDueDateFilter] = useState('all'); // 'all' | 'today' | 'this_week' | 'this_month'
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [returnModal, setReturnModal] = useState(null);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editingRepairId, setEditingRepairId] = useState(null);
  const [editingUsedMobileId, setEditingUsedMobileId] = useState(null);
  const [editingSale, setEditingSale] = useState(null);
  const [customModels, setCustomModels] = useState([]);
  const [customProblems, setCustomProblems] = useState([]);

  const modelOptions = React.useMemo(
    () => [
      'Other (Custom Model)',
      ...customModels,
      ...MOBILE_MODELS.filter((m) => m !== 'Other (Custom Model)' && !customModels.includes(m)),
    ],
    [customModels]
  );
  const problemOptions = React.useMemo(
    () => [
      'Other Problem',
      ...customProblems,
      ...MOBILE_PROBLEMS.filter((p) => p !== 'Other Problem' && !customProblems.includes(p)),
    ],
    [customProblems]
  );

  React.useEffect(() => {
    loadCustomCatalog().then(({ models, problems }) => {
      setCustomModels(models);
      setCustomProblems(problems);
    });
  }, []);

  const [form, setForm] = useState({
    fullName: '',
    phone: '',
    alternativePhone: '',
    address: '',
    email: '',
    notes: '',
    includeRepair: true,
    mobileModel: '',
    customModel: '',
    imei: '',
    devicePassword: '',
    mobileProblem: '',
    problemNotes: '',
    customerServiceCharge: '',
    paidAmount: '',
    paymentMethod: 'Cash',
    repairStatus: 'Pending',
    includeUsedMobile: false,
    saleMobileModel: '',
    saleCustomModel: '',
    saleImei: '',
    saleRam: '',
    saleStorage: '',
    saleAadharNumber: '',
    saleDevicePassword: '',
    saleProblem: '',
    saleCustomProblem: '',
    salePurchaseAmount: '',
  });

  const [returnForm, setReturnForm] = useState({
    customerServiceCharge: '',
    paidAmount: '',
    paymentMethod: 'Cash',
    status: 'Delivered',
    notes: '',
  });

  const fetchCustomers = async (q = search) => {
    try {
      const res = await apiClient.get('/customers', { params: { search: q, limit: 100 } });
      setCustomers(res.data.data || []);
    } catch (err) {
      Alert.alert('Error', extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchCustomers();
      const timer = setInterval(() => fetchCustomers(), 10000);
      return () => clearInterval(timer);
    }, [search])
  );

  const openAdd = () => {
    setEditingId(null);
    setEditingRepairId(null);
    setEditingUsedMobileId(null);
    setEditingSale(null);
    setForm({
      fullName: '',
      phone: '',
      alternativePhone: '',
      address: '',
      email: '',
      notes: '',
      includeRepair: true,
      mobileModel: '',
      customModel: '',
      imei: '',
      devicePassword: '',
      mobileProblem: '',
      problemNotes: '',
      customerServiceCharge: '',
      paidAmount: '',
      paymentMethod: 'Cash',
      repairStatus: 'Pending',
      includeUsedMobile: false,
      saleMobileModel: '',
      saleCustomModel: '',
      saleImei: '',
      saleRam: '',
      saleStorage: '',
      saleAadharNumber: '',
      saleDevicePassword: '',
      saleProblem: '',
      saleCustomProblem: '',
      salePurchaseAmount: '',
    });
    setModalVisible(true);
  };

  const openEdit = (c) => {
    const r = c.latestRepair;
    const u = c.latestUsedMobile;
    const isKnownModel = r?.mobileModel && MOBILE_MODELS.includes(r.mobileModel);
    const isKnownProblem = r?.defectDescription && MOBILE_PROBLEMS.includes(r.defectDescription);
    const isKnownSaleModel = u?.fullModel && MOBILE_MODELS.includes(u.fullModel);
    const isKnownSaleProblem = u?.defectDescription && MOBILE_PROBLEMS.includes(u.defectDescription);
    setEditingId(c._id);
    setEditingRepairId(r?._id || null);
    setEditingUsedMobileId(u?._id || null);
    setEditingSale(c.latestSale || null);
    setForm({
      fullName: c.fullName || '',
      phone: c.phone || '',
      alternativePhone: c.alternativePhone || '',
      address: c.address || '',
      email: c.email || '',
      notes: c.notes || '',
      includeRepair: Boolean(r),
      mobileModel: r ? (isKnownModel ? r.mobileModel : 'Other (Custom Model)') : '',
      customModel: r && !isKnownModel ? r.mobileModel || '' : '',
      imei: r?.imei || '',
      devicePassword: r?.devicePassword || '',
      mobileProblem: r ? (isKnownProblem ? r.defectDescription : 'Other Problem') : '',
      problemNotes: r && !isKnownProblem ? r.defectDescription || '' : '',
      customerServiceCharge: r ? String(r.customerServiceCharge || 0) : '',
      paidAmount: r ? String(r.paidAmount || 0) : '',
      paymentMethod: r?.paymentMethod || c.latestSale?.paymentMethod || 'Cash',
      repairStatus: r?.status || 'Pending',
      includeUsedMobile: Boolean(u),
      saleMobileModel: u ? (isKnownSaleModel ? u.fullModel : 'Other (Custom Model)') : '',
      saleCustomModel: u && !isKnownSaleModel ? u.fullModel || '' : '',
      saleImei: u?.imei || '',
      saleRam: u?.ram || '',
      saleStorage: u?.storage || '',
      saleProblem: u?.defectDescription
        ? isKnownSaleProblem
          ? u.defectDescription
          : 'Other Problem'
        : '',
      saleCustomProblem:
        u?.defectDescription && !isKnownSaleProblem ? u.defectDescription : '',
      salePurchaseAmount: u?.purchaseCost !== undefined ? String(u.purchaseCost) : '',
    });
    setModalVisible(true);
  };

  const openReturnModal = (customer) => {
    const r = customer.latestRepair;
    if (!r) return;
    if (r.status !== 'Completed' && r.status !== 'Delivered') {
      Alert.alert(
        'Complete Repair First',
        "This phone's repair must be marked 'Completed' first before it can be delivered and billed."
      );
      return;
    }
    setReturnModal({ customer, repair: r });
    setReturnForm({
      customerServiceCharge: String(r.customerServiceCharge || ''),
      paidAmount: String(r.paidAmount || r.customerServiceCharge || ''),
      paymentMethod: r.paymentMethod || 'Cash',
      status: 'Delivered',
      notes: '',
    });
  };

  const handleSave = async () => {
    if (!form.fullName.trim() || !form.phone.trim()) {
      Alert.alert('Validation', 'Full name and phone number are required.');
      return;
    }

    const chosenModel =
      form.mobileModel === 'Other (Custom Model)' ? form.customModel.trim() : form.mobileModel;

    if (form.includeRepair && (!chosenModel || !form.mobileProblem)) {
      Alert.alert(
        'Repair Details Required',
        'Please select the Mobile Model and Mobile Problem (or turn off Mobile Repair Intake).'
      );
      return;
    }

    const chosenSaleModel =
      form.saleMobileModel === 'Other (Custom Model)'
        ? form.saleCustomModel.trim()
        : form.saleMobileModel;
    if (form.includeUsedMobile && !editingUsedMobileId && (!chosenSaleModel || !form.salePurchaseAmount)) {
      Alert.alert(
        'Used Mobile Details Required',
        'Please select Mobile Model and enter Purchase Cost (or turn off Used Mobile for Resale).'
      );
      return;
    }

    setSaving(true);
    try {
      const fullIssue = form.problemNotes.trim()
        ? form.mobileProblem === 'Other Problem'
          ? form.problemNotes.trim()
          : `${form.mobileProblem} — ${form.problemNotes.trim()}`
        : form.mobileProblem;

      let targetCustomerId = editingId;
      if (editingId) {
        await apiClient.put(`/customers/${editingId}`, {
          fullName: form.fullName,
          phone: form.phone,
          alternativePhone: form.alternativePhone,
          address: form.address,
          email: form.email,
          notes: form.notes,
        });

        if (editingRepairId && form.includeRepair) {
          await apiClient.put(`/repairs/${editingRepairId}`, {
            mobileModel: chosenModel,
            defectDescription: fullIssue,
            status: form.repairStatus,
            customerServiceCharge: Number(form.customerServiceCharge) || 0,
            paidAmount: Number(form.paidAmount) || 0,
            paymentMethod: form.paymentMethod || 'Cash',
            devicePassword: form.devicePassword || '',
            ...(form.imei.trim() ? { imei: form.imei.trim() } : {}),
            ...(form.repairStatus === 'Delivered' ? { repairCompletionDate: new Date().toISOString() } : {}),
          });
        } else if (!editingRepairId && form.includeRepair && chosenModel && form.mobileProblem) {
          await apiClient.post('/repairs', {
            isCustomerOwned: true,
            customer: editingId,
            mobileModel: chosenModel,
            imei: form.imei.trim() || `N/A-${Date.now().toString().slice(-6)}`,
            defectDescription: fullIssue,
            customerServiceCharge: Number(form.customerServiceCharge) || 0,
            paidAmount: Number(form.paidAmount) || 0,
            paymentMethod: form.paymentMethod || 'Cash',
            notes: form.notes || '',
          });
        }
      } else {
        const custRes = await apiClient.post('/customers', {
          fullName: form.fullName,
          phone: form.phone,
          alternativePhone: form.alternativePhone,
          address: form.address,
          email: form.email,
          notes: form.notes,
        });
        const newCust = custRes.data.data;
        targetCustomerId = newCust._id;

        if (form.mobileModel === 'Other (Custom Model)' && form.customModel.trim()) {
          const updated = await saveCustomCatalogItem('model', form.customModel.trim());
          if (updated.length) setCustomModels(updated);
        }
        if (form.mobileProblem === 'Other Problem' && form.problemNotes.trim()) {
          const updated = await saveCustomCatalogItem('problem', form.problemNotes.trim());
          if (updated.length) setCustomProblems(updated);
        }
        if (form.saleMobileModel === 'Other (Custom Model)' && form.saleCustomModel.trim()) {
          const updated = await saveCustomCatalogItem('model', form.saleCustomModel.trim());
          if (updated.length) setCustomModels(updated);
        }
        if (form.saleProblem === 'Other Problem' && form.saleCustomProblem.trim()) {
          const updated = await saveCustomCatalogItem('problem', form.saleCustomProblem.trim());
          if (updated.length) setCustomProblems(updated);
        }

        if (form.includeRepair && chosenModel && form.mobileProblem) {
          await apiClient.post('/repairs', {
            isCustomerOwned: true,
            customer: newCust._id,
            mobileModel: chosenModel,
            imei: form.imei.trim() || `N/A-${Date.now().toString().slice(-6)}`,
            defectDescription: fullIssue,
            repairStartDate: new Date().toISOString(),
            customerServiceCharge: Number(form.customerServiceCharge) || 0,
            paidAmount: Number(form.paidAmount) || 0,
            paymentMethod: form.paymentMethod || 'Cash',
            devicePassword: form.devicePassword || '',
            notes: form.notes || '',
          });
        }
      }

      if (form.includeUsedMobile && chosenSaleModel && targetCustomerId) {
        const parts = chosenSaleModel.split(' ');
        const brand = parts[0] || 'Mobile';
        const model = parts.slice(1).join(' ') || chosenSaleModel;
        const chosenSaleProblem =
          form.saleProblem === 'Other Problem' ? form.saleCustomProblem.trim() : form.saleProblem;

        if (editingUsedMobileId) {
          await apiClient.put(`/used-mobiles/${editingUsedMobileId}`, {
            brand,
            model,
            ...(form.saleImei.trim() ? { imei: form.saleImei.trim() } : {}),
            ...(form.saleRam.trim() ? { ram: form.saleRam.trim() } : {}),
            ...(form.saleStorage.trim() ? { storage: form.saleStorage.trim() } : {}),
            ...(chosenSaleProblem ? { defectDescription: chosenSaleProblem } : {}),
            ...(isAdmin && form.salePurchaseAmount !== ''
              ? { purchaseCost: Number(form.salePurchaseAmount) }
              : {}),
          });
        } else {
          const needsRepair = Boolean(chosenSaleProblem || form.saleProblem);
          await apiClient.post('/mobile-purchases', {
            sellerCustomer: targetCustomerId,
            brand,
            model,
            imei: form.saleImei.trim(),
            ram: form.saleRam.trim(),
            storage: form.saleStorage.trim(),
            aadharNumber: form.saleAadharNumber.trim(),
            devicePassword: form.saleDevicePassword.trim(),
            purchaseAmount: Number(form.salePurchaseAmount),
            needsRepair,
            defectDescription: chosenSaleProblem || 'Used mobile repair before resale',
            ownershipChecklist: {
              idProofVerified: true,
              imeiMatchesBoxOrDevice: true,
              notStolenOrBlacklisted: true,
              noFindMyOrFrpLock: true,
              sellerDeclarationSigned: true,
            },
          });
        }
      }

      setModalVisible(false);
      fetchCustomers();
      showToast(
        editingId
          ? 'Customer & mobile details updated.'
          : form.includeUsedMobile
          ? 'Customer & second-hand mobile saved.'
          : 'Customer & repair intake recorded.',
        'success'
      );
    } catch (err) {
      Alert.alert('Error', extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleCompleteReturn = async () => {
    if (!returnModal?.repair?._id) return;
    setSaving(true);
    try {
      const res = await apiClient.put(`/repairs/${returnModal.repair._id}`, {
        status: returnForm.status,
        repairCompletionDate: new Date().toISOString(),
        customerServiceCharge: Number(returnForm.customerServiceCharge) || 0,
        paidAmount: Number(returnForm.paidAmount) || 0,
        paymentMethod: returnForm.paymentMethod,
        notes: returnForm.notes || undefined,
      });
      const generatedInvoice = res.data?.invoice;
      setReturnModal(null);
      fetchCustomers();
      if (generatedInvoice) {
        showToast(
          `Invoice ${generatedInvoice.invoiceNumber} generated (₹${Number(
            generatedInvoice.totalAmount || 0
          ).toLocaleString('en-IN')})`,
          'success',
          'Delivered & Invoice Ready'
        );
        if (Platform.OS === 'web') {
          printFormattedInvoice(generatedInvoice);
        }
      } else {
        showToast('Mobile return date and payment recorded.', 'success', 'Updated');
      }
    } catch (err) {
      Alert.alert('Error', extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCustomer = (c) => {
    Alert.alert('Delete Customer', `Remove customer ${c.fullName}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await apiClient.delete(`/customers/${c._id}`);
            fetchCustomers();
          } catch (err) {
            Alert.alert('Error', extractErrorMessage(err));
          }
        },
      },
    ]);
  };

  const handleCollectSaleDue = async (saleObj) => {
    if (!saleObj?._id || !saleObj.pendingAmount) return;
    try {
      await apiClient.post('/payments/customer', {
        saleId: saleObj._id,
        amount: saleObj.pendingAmount,
        paymentMethod: 'Cash',
      });
      showToast(`Collected ₹${saleObj.pendingAmount} due`, 'success', 'Due Collected');
      fetchCustomers();
    } catch (err) {
      Alert.alert('Error', extractErrorMessage(err));
    }
  };

  const matchesDueDate = (dateStr) => {
    if (dueDateFilter === 'all' || !dateStr) return true;
    const d = new Date(dateStr);
    const now = new Date();
    if (dueDateFilter === 'today') return d.toDateString() === now.toDateString();
    if (dueDateFilter === 'this_week') {
      const start = new Date(now);
      start.setDate(now.getDate() - now.getDay());
      start.setHours(0, 0, 0, 0);
      return d >= start;
    }
    if (dueDateFilter === 'this_month') {
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    }
    return true;
  };

  const dueCustomers = customers
    .filter((c) => {
      const due =
        c.totalDueAmount ??
        ((c.latestRepair?.pendingAmount || 0) + (c.latestSale?.pendingAmount || 0));
      return due > 0 && matchesDueDate(c.dueDate || c.createdAt);
    })
    .sort((a, b) => {
      const dueA =
        a.totalDueAmount ??
        ((a.latestRepair?.pendingAmount || 0) + (a.latestSale?.pendingAmount || 0));
      const dueB =
        b.totalDueAmount ??
        ((b.latestRepair?.pendingAmount || 0) + (b.latestSale?.pendingAmount || 0));
      if (dueB !== dueA) return dueB - dueA; // Highest due = highest priority
      return new Date(a.dueDate || a.createdAt) - new Date(b.dueDate || b.createdAt);
    });

  const totalPendingDues = dueCustomers.reduce(
    (sum, c) =>
      sum +
      (c.totalDueAmount ??
        ((c.latestRepair?.pendingAmount || 0) + (c.latestSale?.pendingAmount || 0))),
    0
  );

  const COL_W = {
    customer: 150,
    phone: 110,
    model: 170,
    problem: 190,
    dateGiven: 105,
    dateReturned: 115,
    status: 120,
    paid: 105,
    actions: 155,
  };

  return (
    <ScreenWrapper>
      <View style={{ paddingHorizontal: 16, paddingTop: 12, flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <View style={{ flex: 1, marginRight: 8 }}>
            <Text maxFontSizeMultiplier={1.15} style={{ fontSize: 17, fontWeight: '800', color: '#0F172A' }} numberOfLines={1}>
              Customer & Repair Register
            </Text>
            <Text maxFontSizeMultiplier={1.15} style={{ fontSize: 11, color: '#64748B' }}>
              {customers.length} customers • Track drop-off, return dates & payments
            </Text>
          </View>
          <TouchableOpacity
            onPress={openAdd}
            style={{
              backgroundColor: '#0A192F',
              paddingHorizontal: 13,
              paddingVertical: 8,
              borderRadius: 10,
              flexDirection: 'row',
              alignItems: 'center',
            }}
          >
            <Ionicons name="add" size={16} color="#FFF" />
            <Text maxFontSizeMultiplier={1.15} style={{ color: '#FFF', fontWeight: '700', fontSize: 12, marginLeft: 4 }}>
              Add Customer
            </Text>
          </TouchableOpacity>
        </View>

        <SearchBar
          value={search}
          onChangeText={setSearch}
          placeholder="Search customer name, phone, or ID..."
        />

        {/* Segregate All Customers vs Dues & Pending */}
        <View style={{ flexDirection: 'row', backgroundColor: '#E2E8F0', padding: 3, borderRadius: 10, marginBottom: 10 }}>
          <TouchableOpacity
            onPress={() => setActiveTab('all')}
            style={{
              flex: 1,
              paddingVertical: 6.5,
              borderRadius: 8,
              alignItems: 'center',
              backgroundColor: activeTab === 'all' ? '#FFFFFF' : 'transparent',
            }}
          >
            <Text style={{ fontSize: 12, fontWeight: '600', color: '#0F172A' }}>
              All Customers ({customers.length})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setActiveTab('dues')}
            style={{
              flex: 1,
              paddingVertical: 6.5,
              borderRadius: 8,
              alignItems: 'center',
              backgroundColor: activeTab === 'dues' ? '#FFFFFF' : 'transparent',
            }}
          >
            <Text style={{ fontSize: 12, fontWeight: '600', color: dueCustomers.length > 0 ? '#E11D48' : '#0F172A' }}>
              Dues & Pending ({dueCustomers.length})
            </Text>
          </TouchableOpacity>
        </View>

        {activeTab === 'dues' ? (
          <View style={{ flex: 1 }}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 8, flexGrow: 0 }}>
              {[
                ['all', 'All Dates'],
                ['today', 'Today'],
                ['this_week', 'This Week'],
                ['this_month', 'This Month'],
              ].map(([k, lbl]) => (
                <TouchableOpacity
                  key={k}
                  onPress={() => setDueDateFilter(k)}
                  style={{
                    marginRight: 8,
                    paddingHorizontal: 11,
                    paddingVertical: 5.5,
                    borderRadius: 8,
                    borderWidth: 1,
                    backgroundColor: dueDateFilter === k ? '#0F172A' : '#FFFFFF',
                    borderColor: dueDateFilter === k ? '#0F172A' : '#E2E8F0',
                  }}
                >
                  <Text style={{ fontSize: 11, fontWeight: '600', color: dueDateFilter === k ? '#FFFFFF' : '#475569' }}>
                    {lbl}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <View
              style={{
                backgroundColor: '#FFF1F2',
                borderWidth: 1,
                borderColor: '#FECDD3',
                borderRadius: 12,
                paddingHorizontal: 14,
                paddingVertical: 10,
                marginBottom: 10,
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <View>
                <Text style={{ fontSize: 11, fontWeight: '600', color: '#9F1239' }}>
                  Total Customer Dues (Sorted by Highest Due Priority)
                </Text>
                <Text style={{ fontSize: 16, fontWeight: '800', color: '#E11D48', marginTop: 1 }}>
                  ₹{totalPendingDues.toLocaleString('en-IN')}
                </Text>
              </View>
              <Text style={{ fontSize: 11.5, fontWeight: '600', color: '#9F1239' }}>
                {dueCustomers.length} customer(s)
              </Text>
            </View>

            {dueCustomers.length === 0 ? (
              <EmptyState
                title="No pending dues"
                subtitle="All customers are settled for the selected date range."
              />
            ) : (
              <ScrollView showsVerticalScrollIndicator={false}>
                {dueCustomers.map((c, idx) => {
                  const dueAmt =
                    c.totalDueAmount ??
                    ((c.latestRepair?.pendingAmount || 0) + (c.latestSale?.pendingAmount || 0));
                  const priority =
                    dueAmt >= 5000
                      ? { label: 'High Priority', bg: '#FFE4E6', fg: '#9F1239' }
                      : dueAmt >= 1000
                      ? { label: 'Medium Priority', bg: '#F7F1E3', fg: '#92400E' }
                      : { label: 'Normal', bg: '#E5D5B0', fg: '#1E40AF' };
                  const hasRepairDue = (c.latestRepair?.pendingAmount || 0) > 0;
                  const hasSaleDue = (c.latestSale?.pendingAmount || 0) > 0;
                  return (
                    <View
                      key={c._id}
                      style={{
                        backgroundColor: '#FFFFFF',
                        borderWidth: 1,
                        borderColor: '#E2E8F0',
                        borderRadius: 12,
                        padding: 12,
                        marginBottom: 8,
                        flexDirection: 'row',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <TouchableOpacity
                        onPress={() => navigation.navigate('CustomerDetail', { id: c._id })}
                        style={{ flex: 1, marginRight: 10 }}
                      >
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                          <Text style={{ fontSize: 13, fontWeight: '700', color: '#0F172A' }}>
                            #{idx + 1} {c.fullName}
                          </Text>
                          <View style={{ backgroundColor: priority.bg, paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6 }}>
                            <Text style={{ fontSize: 10, fontWeight: '600', color: priority.fg }}>
                              {priority.label}
                            </Text>
                          </View>
                        </View>
                        <Text style={{ fontSize: 11.5, color: '#475569', marginTop: 2 }}>
                          {c.phone} • Date: {fmtDate(c.dueDate || c.createdAt)}
                        </Text>
                        <Text style={{ fontSize: 11, color: '#64748B', marginTop: 2 }}>
                          {hasRepairDue ? `Repair: ${c.latestRepair.mobileModel}` : ''}
                          {hasRepairDue && hasSaleDue ? ' | ' : ''}
                          {hasSaleDue ? `POS: ${c.latestSale.itemsSummary}` : ''}
                        </Text>
                      </TouchableOpacity>
                      <View style={{ alignItems: 'flex-end', gap: 6 }}>
                        <Text style={{ fontSize: 14, fontWeight: '800', color: '#E11D48' }}>
                          Due: ₹{dueAmt.toLocaleString('en-IN')}
                        </Text>
                        {hasRepairDue ? (
                          <TouchableOpacity
                            onPress={() => openReturnModal(c)}
                            style={{ backgroundColor: '#059669', paddingHorizontal: 9, paddingVertical: 5, borderRadius: 7 }}
                          >
                            <Text style={{ fontSize: 10.5, fontWeight: '600', color: '#FFF' }}>Pay Repair</Text>
                          </TouchableOpacity>
                        ) : isAdmin && hasSaleDue ? (
                          <TouchableOpacity
                            onPress={() => handleCollectSaleDue(c.latestSale)}
                            style={{ backgroundColor: '#059669', paddingHorizontal: 9, paddingVertical: 5, borderRadius: 7 }}
                          >
                            <Text style={{ fontSize: 10.5, fontWeight: '600', color: '#FFF' }}>Collect Due</Text>
                          </TouchableOpacity>
                        ) : null}
                      </View>
                    </View>
                  );
                })}
              </ScrollView>
            )}
          </View>
        ) : loading ? (
          <LoadingView />
        ) : customers.length === 0 ? (
          <EmptyState
            title="No customers found"
            subtitle="Tap Add Customer to log customer details, phone model, problem & payment."
          />
        ) : (
          <View
            style={{
              flex: 1,
              backgroundColor: '#FFFFFF',
              borderRadius: 14,
              borderWidth: 1,
              borderColor: '#E2E8F0',
              overflow: 'hidden',
              marginBottom: 10,
            }}
          >
            <ScrollView horizontal showsHorizontalScrollIndicator contentContainerStyle={{ flexGrow: 1 }}>
              <View style={{ flex: 1, minWidth: '100%' }}>
                {/* Table Header */}
                <View
                  style={{
                    flexDirection: 'row',
                    backgroundColor: '#0F172A',
                    paddingVertical: 10,
                    paddingHorizontal: 12,
                    alignItems: 'center',
                  }}
                >
                  {[
                    ['Customer', COL_W.customer],
                    ['Phone', COL_W.phone],
                    ['Mobile Model', COL_W.model],
                    ['Problem / Issue', COL_W.problem],
                    ['Date Given', COL_W.dateGiven],
                    ['Date Returned', COL_W.dateReturned],
                    ['Status', COL_W.status],
                    ['Money Paid', COL_W.paid],
                    ['Actions', COL_W.actions],
                  ].map(([title, w]) => (
                    <Text
                      key={title}
                      style={{
                        width: w,
                        fontSize: 11,
                        fontWeight: '600',
                        color: '#E2E8F0',
                        paddingRight: 8,
                      }}
                    >
                      {title}
                    </Text>
                  ))}
                </View>

                {/* Table Rows */}
                <ScrollView showsVerticalScrollIndicator>
                  {customers.map((item, idx) => {
                    const r = item.latestRepair;
                    const u = item.latestUsedMobile;
                    const s = item.latestSale;
                    const isEven = idx % 2 === 0;
                    const isReturned = r?.status === 'Delivered';
                    const displayModel = r?.mobileModel || u?.fullModel || s?.itemsSummary || '—';
                    const displayProblem =
                      r?.defectDescription ||
                      u?.defectDescription ||
                      (s ? `Invoice / Sale (${s.saleId})` : '—');
                    const displayDateGiven = r
                      ? fmtDate(r.repairStartDate)
                      : u
                      ? fmtDate(u.createdAt)
                      : s
                      ? fmtDate(s.saleDate)
                      : '—';
                    const displayStatus = r?.status || u?.status || s?.paymentStatus || null;
                    const typeLabel =
                      r && u
                        ? 'Repair + 2nd-Hand'
                        : r
                        ? 'Repair'
                        : u
                        ? '2nd-Hand Sale'
                        : s
                        ? 'Purchased'
                        : '';
                    const typeColor = r ? '#0A192F' : u ? '#7C3AED' : '#059669';
                    const paidValue = r
                      ? r.paidAmount || 0
                      : s
                      ? s.paidAmount || 0
                      : item.totalRepairPaid || 0;
                    const pendingValue = r ? r.pendingAmount || 0 : s ? s.pendingAmount || 0 : 0;

                    return (
                      <View
                        key={item._id}
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          paddingVertical: 10,
                          paddingHorizontal: 12,
                          backgroundColor: isEven ? '#FFFFFF' : '#F8FAFC',
                          borderBottomWidth: 1,
                          borderBottomColor: '#E2E8F0',
                        }}
                      >
                        <TouchableOpacity
                          onPress={() => navigation.navigate('CustomerDetail', { id: item._id })}
                          style={{ width: COL_W.customer, paddingRight: 8 }}
                        >
                          <Text style={{ fontSize: 12.5, fontWeight: '600', color: '#0A192F' }} numberOfLines={1}>
                            {item.fullName}
                          </Text>
                          <Text style={{ fontSize: 10, color: '#94A3B8' }} numberOfLines={1}>
                            {item.customerId}
                          </Text>
                        </TouchableOpacity>

                        <Text style={{ width: COL_W.phone, fontSize: 12, color: '#334155', paddingRight: 8 }} numberOfLines={1}>
                          {item.phone}
                        </Text>

                        <View style={{ width: COL_W.model, paddingRight: 8 }}>
                          <Text style={{ fontSize: 12, fontWeight: '500', color: '#0F172A' }} numberOfLines={1}>
                            {displayModel}
                          </Text>
                          {typeLabel ? (
                            <Text style={{ fontSize: 9.5, fontWeight: '500', color: typeColor, marginTop: 1 }}>
                              {typeLabel}
                            </Text>
                          ) : null}
                        </View>

                        <Text style={{ width: COL_W.problem, fontSize: 11.5, color: '#475569', paddingRight: 8 }} numberOfLines={2}>
                          {displayProblem}
                        </Text>

                        <View style={{ width: COL_W.dateGiven, paddingRight: 8, alignItems: 'flex-start' }}>
                          <View
                            style={{
                              backgroundColor: '#FEF3C7',
                              borderWidth: 1,
                              borderColor: '#F59E0B',
                              paddingHorizontal: 8,
                              paddingVertical: 3,
                              borderRadius: 6,
                            }}
                          >
                            <Text style={{ fontSize: 11, fontWeight: '700', color: '#92400E' }}>
                              {displayDateGiven}
                            </Text>
                          </View>
                        </View>

                        <View style={{ width: COL_W.dateReturned, paddingRight: 8, alignItems: 'flex-start' }}>
                          {r ? (
                            <View
                              style={{
                                backgroundColor: isReturned && r.repairCompletionDate ? '#ECFDF5' : '#FFF7ED',
                                borderWidth: 1,
                                borderColor: isReturned && r.repairCompletionDate ? '#10B981' : '#FB923C',
                                paddingHorizontal: 8,
                                paddingVertical: 3,
                                borderRadius: 6,
                              }}
                            >
                              <Text
                                style={{
                                  fontSize: 11,
                                  fontWeight: '700',
                                  color: isReturned && r.repairCompletionDate ? '#047857' : '#C2410C',
                                }}
                              >
                                {isReturned && r.repairCompletionDate ? fmtDate(r.repairCompletionDate) : 'Not Returned'}
                              </Text>
                            </View>
                          ) : (
                            <View
                              style={{
                                backgroundColor: s ? '#ECFDF5' : '#F1F5F9',
                                paddingHorizontal: 8,
                                paddingVertical: 3,
                                borderRadius: 6,
                              }}
                            >
                              <Text style={{ fontSize: 11, fontWeight: '700', color: s ? '#047857' : '#475569' }}>
                                {u ? 'Resale Stock' : s ? 'Delivered' : '—'}
                              </Text>
                            </View>
                          )}
                        </View>

                        <View style={{ width: COL_W.status, paddingRight: 8 }}>
                          {displayStatus ? <StatusBadge status={displayStatus} /> : <Text style={{ fontSize: 11, color: '#94A3B8' }}>No Order</Text>}
                        </View>

                        <View style={{ width: COL_W.paid, paddingRight: 8 }}>
                          <Text style={{ fontSize: 12, fontWeight: '600', color: '#059669' }}>
                            ₹{paidValue}
                          </Text>
                          {pendingValue > 0 ? (
                            <Text style={{ fontSize: 10, color: '#E11D48', fontWeight: '500' }}>
                              Due: ₹{pendingValue}
                            </Text>
                          ) : null}
                        </View>

                        <View style={{ width: COL_W.actions, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                          {isAdmin && r && (!isReturned || r.pendingAmount > 0) ? (
                            <TouchableOpacity
                              onPress={() => openReturnModal(item)}
                              style={{
                                backgroundColor: '#059669',
                                paddingHorizontal: 8,
                                paddingVertical: 5,
                                borderRadius: 7,
                              }}
                            >
                              <Text style={{ fontSize: 10.5, fontWeight: '600', color: '#FFFFFF' }}>
                                Return / Pay
                              </Text>
                            </TouchableOpacity>
                          ) : null}
                          <TouchableOpacity onPress={() => openEdit(item)} style={{ padding: 4 }}>
                            <Ionicons name="create-outline" size={16} color="#0A192F" />
                          </TouchableOpacity>
                          {isAdmin ? (
                            <TouchableOpacity onPress={() => handleDeleteCustomer(item)} style={{ padding: 4 }}>
                              <Ionicons name="trash-outline" size={16} color="#E11D48" />
                            </TouchableOpacity>
                          ) : null}
                        </View>
                      </View>
                    );
                  })}
                </ScrollView>
              </View>
            </ScrollView>
          </View>
        )}
      </View>

      {/* Add Customer & Mobile Repair Intake Modal */}
      <AppModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        title={editingId ? 'Edit Customer & Repair' : 'Add Customer & Repair Intake'}
        icon="person-add-outline"
      >
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}>
            <InputField
              label="Full Name"
              value={form.fullName}
              onChangeText={(v) => setForm({ ...form, fullName: v })}
              placeholder="Customer full name"
              required
            />
          </View>
          <View style={{ flex: 1 }}>
            <InputField
              label="Phone Number"
              value={form.phone}
              onChangeText={(v) => setForm({ ...form, phone: v })}
              placeholder="10-digit phone"
              keyboardType="phone-pad"
              required
            />
          </View>
        </View>
        <InputField
          label="Address"
          value={form.address}
          onChangeText={(v) => setForm({ ...form, address: v })}
          placeholder="Optional address"
        />

        {editingSale ? (
          <View
            style={{
              backgroundColor: '#ECFDF5',
              borderWidth: 1,
              borderColor: '#A7F3D0',
              borderRadius: 12,
              padding: 11,
              marginBottom: 12,
            }}
          >
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
              <Text style={{ fontSize: 12, fontWeight: '700', color: '#065F46' }}>
                POS Purchase Details ({editingSale.saleId})
              </Text>
              <StatusBadge status={editingSale.paymentStatus} />
            </View>
            <Text style={{ fontSize: 12, fontWeight: '600', color: '#0F172A' }}>
              {editingSale.itemsSummary}
            </Text>
            {editingSale.imei ? (
              <Text style={{ fontSize: 11, color: '#475569', marginTop: 2 }}>
                SKU / IMEI: {editingSale.imei}
              </Text>
            ) : null}
            <View style={{ flexDirection: 'row', gap: 14, marginTop: 6, flexWrap: 'wrap' }}>
              <Text style={{ fontSize: 11.5, color: '#334155' }}>
                Total: <Text style={{ fontWeight: '700' }}>₹{editingSale.totalAmount}</Text>
              </Text>
              <Text style={{ fontSize: 11.5, color: '#059669' }}>
                Paid: <Text style={{ fontWeight: '700' }}>₹{editingSale.paidAmount}</Text>
              </Text>
              {editingSale.pendingAmount > 0 ? (
                <Text style={{ fontSize: 11.5, color: '#E11D48' }}>
                  Due: <Text style={{ fontWeight: '700' }}>₹{editingSale.pendingAmount}</Text>
                </Text>
              ) : null}
            </View>
          </View>
        ) : null}

        <View
          style={{
            backgroundColor: '#F8FAFC',
            borderWidth: 1,
            borderColor: '#E2E8F0',
            borderRadius: 14,
            padding: 12,
            marginBottom: 14,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: form.includeRepair ? 12 : 0 }}>
            <View style={{ flex: 1, marginRight: 8 }}>
              <Text style={{ fontSize: 13, fontWeight: '700', color: '#0F172A' }}>
                Mobile Repair Intake
              </Text>
              <Text style={{ fontSize: 11, color: '#64748B' }}>
                Log or edit phone model, problem & payment
              </Text>
            </View>
            <Switch
              value={form.includeRepair}
              onValueChange={(v) => setForm({ ...form, includeRepair: v })}
            />
          </View>

          {form.includeRepair ? (
            <>
              <DropdownSelect
                label="Mobile Model"
                value={form.mobileModel}
                options={modelOptions}
                onSelect={(val) => setForm({ ...form, mobileModel: val })}
                placeholder="Search & select mobile model"
                required
              />
              {form.mobileModel === 'Other (Custom Model)' ? (
                <InputField
                  label="Enter Custom Model"
                  value={form.customModel}
                  onChangeText={(v) => setForm({ ...form, customModel: v })}
                  placeholder="e.g. Lava Blaze 5G"
                  required
                />
              ) : null}
              <DropdownSelect
                label="Mobile Problem / Issue"
                value={form.mobileProblem}
                options={problemOptions}
                onSelect={(val) => setForm({ ...form, mobileProblem: val })}
                placeholder="Select mobile problem"
                required
              />
              {form.mobileProblem === 'Other Problem' ? (
                <InputField
                  label="Specify Other Problem"
                  value={form.problemNotes}
                  onChangeText={(v) => setForm({ ...form, problemNotes: v })}
                  placeholder="Describe the exact problem"
                  required
                />
              ) : null}
              {editingRepairId ? (
                <DropdownSelect
                  label="Repair Status"
                  value={form.repairStatus}
                  options={
                    isAdmin
                      ? ['Pending', 'Under Inspection', 'Waiting for Spare Parts', 'Repair In Progress', 'Testing', 'Completed', 'Delivered', 'Cancelled']
                      : ['Pending', 'Under Inspection', 'Waiting for Spare Parts', 'Repair In Progress', 'Testing', 'Completed', 'Cancelled']
                  }
                  onSelect={(val) => setForm({ ...form, repairStatus: val })}
                  searchable={false}
                />
              ) : null}
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <View style={{ flex: 1 }}>
                  <InputField
                    label="Estimated Charge (₹)"
                    value={form.customerServiceCharge}
                    onChangeText={(v) => setForm({ ...form, customerServiceCharge: v })}
                    placeholder="e.g. 1500"
                    keyboardType="numeric"
                    editable={!editingId || isAdmin}
                  />
                </View>
                {(!editingId || isAdmin) ? (
                  <View style={{ flex: 1 }}>
                    <InputField
                      label="Money Paid (₹)"
                      value={form.paidAmount}
                      onChangeText={(v) => setForm({ ...form, paidAmount: v })}
                      placeholder="e.g. 500"
                      keyboardType="numeric"
                    />
                  </View>
                ) : null}
              </View>
              {(!editingId || isAdmin) ? (
                <View style={{ marginBottom: 10 }}>
                  <Text style={{ fontSize: 11, fontWeight: '600', color: '#475569', marginBottom: 5 }}>
                    Paid By
                  </Text>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                    {['Cash', 'GPay', 'UPI', 'Card'].map((pm) => {
                      const active = (form.paymentMethod || 'Cash') === pm;
                      return (
                        <TouchableOpacity
                          key={pm}
                          onPress={() => setForm({ ...form, paymentMethod: pm })}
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
                            {pm}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>
              ) : null}
              <InputField
                label="IMEI / Serial (Optional)"
                value={form.imei}
                onChangeText={(v) => setForm({ ...form, imei: v })}
                placeholder="15-digit IMEI"
                keyboardType="numeric"
              />
              <InputField
                label="Phone Password / PIN (Optional)"
                value={form.devicePassword}
                onChangeText={(v) => setForm({ ...form, devicePassword: v })}
                placeholder="Customer phone PIN / pattern to check issue"
              />
              <InputField
                label="Additional Issue Details"
                value={form.problemNotes}
                onChangeText={(v) => setForm({ ...form, problemNotes: v })}
                placeholder="Extra notes about the defect"
              />
            </>
          ) : null}
        </View>

        <View
          style={{
            backgroundColor: '#F8FAFC',
            borderWidth: 1,
            borderColor: '#E2E8F0',
            borderRadius: 14,
            padding: 12,
            marginBottom: 14,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: form.includeUsedMobile ? 12 : 0 }}>
            <View style={{ flex: 1, marginRight: 8 }}>
              <Text style={{ fontSize: 13, fontWeight: '700', color: '#0F172A' }}>
                Used Mobile for Second-Hand Sale
              </Text>
              <Text style={{ fontSize: 11, color: '#64748B' }}>
                Customer selling phone to shop (with defect if any)
              </Text>
            </View>
            <Switch
              value={form.includeUsedMobile}
              onValueChange={(v) => setForm({ ...form, includeUsedMobile: v })}
            />
          </View>

          {form.includeUsedMobile ? (
            <>
              <DropdownSelect
                label="Mobile Model"
                value={form.saleMobileModel}
                options={modelOptions}
                onSelect={(val) => setForm({ ...form, saleMobileModel: val })}
                placeholder="Search & select mobile model"
                required
              />
              {form.saleMobileModel === 'Other (Custom Model)' ? (
                <InputField
                  label="Custom Model"
                  value={form.saleCustomModel}
                  onChangeText={(v) => setForm({ ...form, saleCustomModel: v })}
                  required
                />
              ) : null}
              <InputField
                label="IMEI Number (Optional — can add later)"
                value={form.saleImei}
                onChangeText={(v) => setForm({ ...form, saleImei: v })}
                placeholder="15-digit IMEI (leave blank if unknown)"
                keyboardType="numeric"
              />
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <View style={{ flex: 1 }}>
                  <InputField
                    label="RAM (Optional)"
                    value={form.saleRam}
                    onChangeText={(v) => setForm({ ...form, saleRam: v })}
                    placeholder="e.g. 8GB"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <InputField
                    label="Storage (Optional)"
                    value={form.saleStorage}
                    onChangeText={(v) => setForm({ ...form, saleStorage: v })}
                    placeholder="e.g. 128GB"
                  />
                </View>
              </View>
              <InputField
                label="Seller Aadhar Card Number"
                value={form.saleAadharNumber}
                onChangeText={(v) => setForm({ ...form, saleAadharNumber: v })}
                placeholder="12-digit Aadhar number"
                keyboardType="numeric"
                required={!editingUsedMobileId}
              />
              <InputField
                label="Phone Password / PIN (Optional)"
                value={form.saleDevicePassword}
                onChangeText={(v) => setForm({ ...form, saleDevicePassword: v })}
                placeholder="Unlock PIN / Pattern to check phone (not mandatory)"
              />
              <DropdownSelect
                label="Mobile Defect / Problem (if any)"
                value={form.saleProblem}
                options={problemOptions}
                onSelect={(val) => setForm({ ...form, saleProblem: val })}
                placeholder="Select defect to send to Repair Orders"
              />
              {form.saleProblem === 'Other Problem' ? (
                <InputField
                  label="Specify Other Problem"
                  value={form.saleCustomProblem}
                  onChangeText={(v) => setForm({ ...form, saleCustomProblem: v })}
                  placeholder="Describe the mobile issue"
                  required
                />
              ) : null}
              {!editingUsedMobileId || isAdmin ? (
                <InputField
                  label="Purchase Cost (₹)"
                  value={form.salePurchaseAmount}
                  onChangeText={(v) => setForm({ ...form, salePurchaseAmount: v })}
                  keyboardType="numeric"
                  required={!editingUsedMobileId}
                />
              ) : null}
            </>
          ) : null}
        </View>

        <InputField
          label="Customer Notes"
          value={form.notes}
          onChangeText={(v) => setForm({ ...form, notes: v })}
          placeholder="Optional notes"
        />

        <PrimaryButton
          title={editingId ? 'Save Changes' : form.includeRepair ? 'Save Customer & Create Repair' : 'Save Customer'}
          onPress={handleSave}
          loading={saving}
        />
      </AppModal>

      {/* Return Phone & Record Payment Modal */}
      <AppModal
        visible={Boolean(returnModal)}
        onClose={() => setReturnModal(null)}
        title="Return Mobile & Record Payment"
        icon="checkmark-done-outline"
      >
        <View style={{ backgroundColor: '#F8FAFC', padding: 12, borderRadius: 12, marginBottom: 14, borderWidth: 1, borderColor: '#E2E8F0' }}>
          <Text style={{ fontSize: 13, fontWeight: '700', color: '#0F172A' }}>
            {returnModal?.customer?.fullName} ({returnModal?.customer?.phone})
          </Text>
          <Text style={{ fontSize: 12, color: '#475569', marginTop: 2 }}>
            {returnModal?.repair?.mobileModel} • {returnModal?.repair?.defectDescription}
          </Text>
          <Text style={{ fontSize: 11, color: '#64748B', marginTop: 4 }}>
            Given: {fmtDate(returnModal?.repair?.repairStartDate)} • Returning Today: {fmtDate(new Date())}
          </Text>
        </View>

        <InputField
          label="Total Repair Bill / Service Charge (₹)"
          value={returnForm.customerServiceCharge}
          onChangeText={(v) => setReturnForm({ ...returnForm, customerServiceCharge: v })}
          keyboardType="numeric"
          required
        />
        <InputField
          label="Total Money Paid (₹)"
          value={returnForm.paidAmount}
          onChangeText={(v) => setReturnForm({ ...returnForm, paidAmount: v })}
          keyboardType="numeric"
          required
        />

        <Text style={{ fontSize: 12, fontWeight: '600', color: '#334155', marginBottom: 6 }}>
          Payment Method
        </Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
          {['Cash', 'GPay', 'UPI', 'Card', 'Bank Transfer'].map((pm) => (
            <TouchableOpacity
              key={pm}
              onPress={() => setReturnForm({ ...returnForm, paymentMethod: pm })}
              style={{
                paddingHorizontal: 12,
                paddingVertical: 7,
                borderRadius: 9,
                borderWidth: 1,
                backgroundColor: returnForm.paymentMethod === pm ? '#0A192F' : '#FFFFFF',
                borderColor: returnForm.paymentMethod === pm ? '#0A192F' : '#CBD5E1',
              }}
            >
              <Text style={{ fontSize: 12, fontWeight: '600', color: returnForm.paymentMethod === pm ? '#FFFFFF' : '#334155' }}>
                {pm}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <InputField
          label="Return Notes"
          value={returnForm.notes}
          onChangeText={(v) => setReturnForm({ ...returnForm, notes: v })}
          placeholder="Optional handover notes"
        />

        <PrimaryButton
          title="Mark Returned & Save Payment"
          variant="success"
          icon="checkmark-circle-outline"
          onPress={handleCompleteReturn}
          loading={saving}
        />
      </AppModal>
    </ScreenWrapper>
  );
}
