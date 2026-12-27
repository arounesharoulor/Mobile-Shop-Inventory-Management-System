import AsyncStorage from '@react-native-async-storage/async-storage';

export const MOBILE_MODELS = [
  'Other (Custom Model)',
  // Apple
  'Apple iPhone 16 Pro Max',
  'Apple iPhone 16 Pro',
  'Apple iPhone 16 Plus',
  'Apple iPhone 16',
  'Apple iPhone 15 Pro Max',
  'Apple iPhone 15 Pro',
  'Apple iPhone 15',
  'Apple iPhone 14 Pro Max',
  'Apple iPhone 14 Pro',
  'Apple iPhone 14',
  'Apple iPhone 13 Pro Max',
  'Apple iPhone 13 Pro',
  'Apple iPhone 13',
  'Apple iPhone 12 Pro Max',
  'Apple iPhone 12',
  'Apple iPhone 11',
  'Apple iPhone XR / XS',
  // Samsung
  'Samsung Galaxy S24 Ultra',
  'Samsung Galaxy S24 / S24+',
  'Samsung Galaxy S23 Ultra',
  'Samsung Galaxy S23 / S23 FE',
  'Samsung Galaxy S22 / S21',
  'Samsung Galaxy Z Fold 5 / 6',
  'Samsung Galaxy Z Flip 5 / 6',
  'Samsung Galaxy A55 / A54',
  'Samsung Galaxy A35 / A34',
  'Samsung Galaxy A15 / A14',
  'Samsung Galaxy M34 / M14',
  // OnePlus
  'OnePlus 12 / 12R',
  'OnePlus 11 / 11R',
  'OnePlus 10 Pro / 10R',
  'OnePlus Nord 4 / Nord CE 4',
  'OnePlus Nord 3 / Nord CE 3',
  // Xiaomi / Redmi / POCO
  'Xiaomi 14 / 14 Ultra',
  'Xiaomi 13 Pro',
  'Redmi Note 13 Pro / Pro+',
  'Redmi Note 13 / 12',
  'Redmi 13C / 12 5G',
  'POCO X6 Pro / X6',
  'POCO F6 / M6 Pro',
  // Vivo & iQOO
  'Vivo X100 / X100 Pro',
  'Vivo V30 / V30 Pro',
  'Vivo V29 / V27',
  'Vivo T3 / T2 5G',
  'Vivo Y200 / Y28 / Y18',
  'iQOO Neo 9 Pro / Z9',
  // Oppo & Realme
  'Oppo Reno 12 / 12 Pro',
  'Oppo Reno 11 / 10',
  'Oppo F27 Pro+ / F25 Pro',
  'Oppo A79 / A59 / A38',
  'Realme GT 6 / 6T',
  'Realme 12 Pro / 12 Pro+',
  'Realme Narzo 70 / C67',
  // Google, Motorola, Nothing
  'Google Pixel 9 / 9 Pro',
  'Google Pixel 8 / 8a',
  'Google Pixel 7 / 7a',
  'Motorola Edge 50 Pro / Fusion',
  'Motorola G84 / G54 / G34',
  'Nothing Phone (2) / (2a)',
];

export const MOBILE_PROBLEMS = [
  'Other Problem',
  'Display Broken / Cracked Screen',
  'Touch Not Working / Ghost Touch',
  'Phone Not Turning On / Dead',
  'Battery Draining Fast / Swollen',
  'Charging Port / Not Charging',
  'Speaker / Ear Speaker Issue',
  'Microphone / Voice Not Audible',
  'Front / Rear Camera Problem',
  'Network / SIM Not Detecting',
  'Wi-Fi / Bluetooth Not Working',
  'Water / Liquid Damage',
  'Motherboard / IC Short',
  'Software / Bootloop / FRP Lock',
  'Back Glass / Body Frame Damage',
  'Fingerprint / Face ID Issue',
];

const CUSTOM_MODELS_KEY = 'erp_custom_mobile_models';
const CUSTOM_PROBLEMS_KEY = 'erp_custom_mobile_problems';
const CUSTOM_VENDOR_CATS_KEY = 'erp_custom_vendor_cats';
const CUSTOM_VENDOR_ACC_KEY = 'erp_custom_vendor_acc';
const CUSTOM_VENDOR_SPARE_KEY = 'erp_custom_vendor_spare';

export const loadCustomCatalog = async () => {
  try {
    const [mRaw, pRaw, vcRaw, vaRaw, vsRaw] = await Promise.all([
      AsyncStorage.getItem(CUSTOM_MODELS_KEY),
      AsyncStorage.getItem(CUSTOM_PROBLEMS_KEY),
      AsyncStorage.getItem(CUSTOM_VENDOR_CATS_KEY),
      AsyncStorage.getItem(CUSTOM_VENDOR_ACC_KEY),
      AsyncStorage.getItem(CUSTOM_VENDOR_SPARE_KEY),
    ]);
    return {
      models: mRaw ? JSON.parse(mRaw) : [],
      problems: pRaw ? JSON.parse(pRaw) : [],
      vendorCats: vcRaw ? JSON.parse(vcRaw) : [],
      vendorAcc: vaRaw ? JSON.parse(vaRaw) : [],
      vendorSpare: vsRaw ? JSON.parse(vsRaw) : [],
    };
  } catch {
    return { models: [], problems: [], vendorCats: [], vendorAcc: [], vendorSpare: [] };
  }
};

export const saveCustomCatalogItem = async (type, value) => {
  const clean = String(value || '').trim();
  if (
    !clean ||
    clean === 'Other (Custom Model)' ||
    clean === 'Other Problem' ||
    clean === 'Other' ||
    clean === 'Other Accessories' ||
    clean === 'Other Spare Part'
  ) {
    return [];
  }
  const keyMap = {
    model: CUSTOM_MODELS_KEY,
    problem: CUSTOM_PROBLEMS_KEY,
    vendor_cat: CUSTOM_VENDOR_CATS_KEY,
    vendor_acc: CUSTOM_VENDOR_ACC_KEY,
    vendor_spare: CUSTOM_VENDOR_SPARE_KEY,
  };
  const key = keyMap[type] || CUSTOM_PROBLEMS_KEY;
  const base = type === 'model' ? MOBILE_MODELS : type === 'problem' ? MOBILE_PROBLEMS : [];
  if (base.includes(clean)) return [];
  try {
    const raw = await AsyncStorage.getItem(key);
    const list = raw ? JSON.parse(raw) : [];
    if (!list.includes(clean)) {
      const next = [clean, ...list];
      await AsyncStorage.setItem(key, JSON.stringify(next));
      return next;
    }
    return list;
  } catch {
    return [];
  }
};
