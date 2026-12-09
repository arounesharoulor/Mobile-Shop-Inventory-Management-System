/**
 * Development-only seed script.
 * Clearly separated from production; do not run against production databases.
 */
require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Customer = require('../models/Customer');
const Vendor = require('../models/Vendor');
const Product = require('../models/Product');
const SparePart = require('../models/SparePart');
const UsedMobile = require('../models/UsedMobile');
const MobilePurchase = require('../models/MobilePurchase');
const MobileInspection = require('../models/MobileInspection');
const RepairOrder = require('../models/RepairOrder');
const Sale = require('../models/Sale');
const Invoice = require('../models/Invoice');
const Expense = require('../models/Expense');
const ShopSettings = require('../models/ShopSettings');
const Notification = require('../models/Notification');

const seed = async () => {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Refusing to run development seed in production mode!');
  }

  await connectDB();

  await Promise.all([
    User.deleteMany({}),
    Customer.deleteMany({}),
    Vendor.deleteMany({}),
    Product.deleteMany({}),
    SparePart.deleteMany({}),
    UsedMobile.deleteMany({}),
    MobilePurchase.deleteMany({}),
    MobileInspection.deleteMany({}),
    RepairOrder.deleteMany({}),
    Sale.deleteMany({}),
    Invoice.deleteMany({}),
    Expense.deleteMany({}),
    ShopSettings.deleteMany({}),
    Notification.deleteMany({}),
  ]);

  const admin = await User.create({
    name: 'Arun Sharma',
    email: 'admin@mobileshop.com',
    password: 'password123',
    phone: '9876543210',
    role: 'admin',
    address: 'MG Road, Bengaluru',
    salary: 0,
  });

  const employee = await User.create({
    name: 'Rahul Verma',
    email: 'employee@mobileshop.com',
    password: 'password123',
    phone: '9876543211',
    role: 'employee',
    address: 'Indiranagar, Bengaluru',
    salary: 18000,
  });

  await ShopSettings.create({
    shopName: 'SmartMobile Hub & Repair ERP',
    address: '42 Tech Plaza, MG Road, Bengaluru 560001',
    phone: '+91 9876543210',
    email: 'support@smartmobilehub.com',
    gstNumber: '29ABCDE1234F1Z5',
    currencySymbol: '₹',
    defaultTaxRate: 0,
    invoicePrefix: 'INV',
    updatedBy: admin._id,
  });

  const [cust1, cust2] = await Customer.create([
    {
      fullName: 'Priya Nair',
      phone: '9988776655',
      address: 'Koramangala 4th Block',
      email: 'priya@example.com',
      createdBy: employee._id,
    },
    {
      fullName: 'Vikram Singh',
      phone: '9911223344',
      address: 'HSR Layout',
      createdBy: employee._id,
    },
  ]);

  const [vendor1, vendor2] = await Vendor.create([
    {
      fullName: 'Suresh Mobile Traders',
      phone: '9123456780',
      address: 'SP Road, Bengaluru',
      identificationType: 'PAN',
      identificationNumber: 'ABCDE1234F',
      verificationStatus: 'Verified',
      createdBy: admin._id,
    },
    {
      fullName: 'Kiran Telecom',
      phone: '9123456789',
      address: 'Jayanagar',
      identificationType: 'Aadhaar',
      identificationNumber: 'XXXX-XXXX-4521',
      verificationStatus: 'Verified',
      createdBy: employee._id,
    },
  ]);

  const [prod1, prod2, prod3] = await Product.create([
    {
      name: 'Spigen Ultra Hybrid Case (iPhone 15)',
      category: 'Mobile cases',
      brand: 'Spigen',
      sku: 'CASE-IP15-01',
      purchasePrice: 450,
      sellingPrice: 999,
      availableQuantity: 25,
      minimumStockLevel: 5,
      supplier: 'Suresh Mobile Traders',
      createdBy: admin._id,
    },
    {
      name: 'Anker 20W USB-C Fast Charger',
      category: 'Chargers',
      brand: 'Anker',
      sku: 'CHG-ANK-20W',
      purchasePrice: 650,
      sellingPrice: 1299,
      availableQuantity: 3,
      minimumStockLevel: 5,
      supplier: 'Kiran Telecom',
      createdBy: admin._id,
    },
    {
      name: '9H Edge Tempered Glass (Universal)',
      category: 'Tempered glass',
      brand: 'ShieldPro',
      sku: 'TG-UNIV-9H',
      purchasePrice: 45,
      sellingPrice: 249,
      availableQuantity: 60,
      minimumStockLevel: 10,
      createdBy: admin._id,
    },
  ]);

  const part1 = await SparePart.create({
    name: 'iPhone 13 OLED Display Assembly',
    category: 'Display',
    compatibleModels: 'iPhone 13',
    sku: 'PART-IP13-DISP',
    purchasePrice: 4200,
    sellingPrice: 6500,
    availableQuantity: 4,
    minimumStockLevel: 2,
    createdBy: admin._id,
  });

  const mob1 = await UsedMobile.create({
    imei: '356789012345671',
    brand: 'Apple',
    model: 'iPhone 13',
    ram: '4GB',
    storage: '128GB',
    colour: 'Midnight',
    physicalCondition: 'Good',
    batteryCondition: '86%',
    displayCondition: 'Scratched',
    vendor: vendor1._id,
    purchaseCost: 26000,
    repairExpenses: 5000,
    expectedSellingPrice: 38500,
    status: 'Ready for Sale',
  });

  const mob2 = await UsedMobile.create({
    imei: '356789012345672',
    brand: 'Samsung',
    model: 'Galaxy S23',
    ram: '8GB',
    storage: '256GB',
    colour: 'Phantom Black',
    physicalCondition: 'Mint',
    batteryCondition: '94%',
    displayCondition: 'Mint',
    vendor: vendor2._id,
    purchaseCost: 34000,
    expectedSellingPrice: 43000,
    status: 'Inspection Pending',
  });

  const pur1 = await MobilePurchase.create({
    vendor: vendor1._id,
    usedMobile: mob1._id,
    brand: 'Apple',
    model: 'iPhone 13',
    imei: mob1.imei,
    ram: '4GB',
    storage: '128GB',
    colour: 'Midnight',
    purchaseAmount: 26000,
    paidAmount: 26000,
    pendingAmount: 0,
    paymentMethod: 'UPI',
    paymentStatus: 'Paid',
    ownershipChecklist: {
      idProofVerified: true,
      imeiMatchesBoxOrDevice: true,
      noFindMyOrFrpLock: true,
      notStolenOrBlacklisted: true,
      sellerDeclarationSigned: true,
    },
    registeredBy: employee._id,
  });

  const pur2 = await MobilePurchase.create({
    vendor: vendor2._id,
    usedMobile: mob2._id,
    brand: 'Samsung',
    model: 'Galaxy S23',
    imei: mob2.imei,
    ram: '8GB',
    storage: '256GB',
    colour: 'Phantom Black',
    purchaseAmount: 34000,
    paidAmount: 24000,
    pendingAmount: 10000,
    paymentMethod: 'Bank Transfer',
    paymentStatus: 'Partial',
    ownershipChecklist: {
      idProofVerified: true,
      imeiMatchesBoxOrDevice: true,
      noFindMyOrFrpLock: true,
      notStolenOrBlacklisted: true,
      sellerDeclarationSigned: true,
    },
    registeredBy: employee._id,
  });

  mob1.purchaseRecord = pur1._id;
  mob2.purchaseRecord = pur2._id;
  await Promise.all([mob1.save(), mob2.save()]);

  await MobileInspection.create({
    usedMobile: mob1._id,
    imei: mob1.imei,
    defectCategories: ['Display problem'],
    defectDescription: 'Minor dead pixel line on bottom edge',
    inspectionResult: 'Display replacement needed',
    inspectionStatus: 'Repair Required',
    inspectedBy: employee._id,
  });

  await RepairOrder.create({
    isCustomerOwned: false,
    usedMobile: mob1._id,
    imei: mob1.imei,
    mobileModel: 'Apple iPhone 13',
    defectDescription: 'Replaced OLED display assembly',
    requiredSpareParts: [
      { sparePart: part1._id, name: part1.name, quantity: 1, unitCost: 4200 },
    ],
    technician: employee._id,
    labourCharges: 800,
    sparePartsCost: 4200,
    totalRepairExpense: 5000,
    status: 'Completed',
    createdBy: employee._id,
  });

  const sale1 = await Sale.create({
    customer: cust1._id,
    customerName: cust1.fullName,
    saleType: 'accessories',
    items: [
      {
        itemType: 'product',
        product: prod1._id,
        name: prod1.name,
        skuOrImei: prod1.sku,
        quantity: 2,
        unitSellingPrice: 999,
        unitCostPrice: 450,
        discount: 0,
        lineTotal: 1998,
      },
      {
        itemType: 'product',
        product: prod3._id,
        name: prod3.name,
        skuOrImei: prod3.sku,
        quantity: 1,
        unitSellingPrice: 249,
        unitCostPrice: 45,
        discount: 0,
        lineTotal: 249,
      },
    ],
    subtotal: 2247,
    discount: 0,
    taxRate: 0,
    taxAmount: 0,
    totalAmount: 2247,
    paidAmount: 2247,
    pendingAmount: 0,
    paymentMethod: 'UPI',
    paymentStatus: 'Paid',
    status: 'Completed',
    soldBy: employee._id,
  });

  const inv1 = await Invoice.create({
    sale: sale1._id,
    customer: cust1._id,
    customerDetails: { name: cust1.fullName, phone: cust1.phone, address: cust1.address },
    items: sale1.items.map((i) => ({
      name: i.name,
      skuOrImei: i.skuOrImei,
      quantity: i.quantity,
      unitPrice: i.unitSellingPrice,
      discount: i.discount,
      total: i.lineTotal,
    })),
    subtotal: 2247,
    totalAmount: 2247,
    paidAmount: 2247,
    pendingAmount: 0,
    paymentMethod: 'UPI',
    paymentStatus: 'Paid',
    createdBy: employee._id,
  });

  sale1.invoice = inv1._id;
  await sale1.save();

  await Expense.create({
    category: 'shop_operating',
    title: 'Shop Monthly Rent & Electricity',
    amount: 15000,
    paidAmount: 15000,
    paymentMethod: 'Bank Transfer',
    paymentStatus: 'Paid',
    recordedBy: admin._id,
  });

  await Notification.create({
    title: 'Low Stock Alert',
    message: `${prod2.name} (${prod2.sku}) has only ${prod2.availableQuantity} units left.`,
    type: 'low_stock',
    targetRole: 'all',
    relatedModel: 'Product',
    relatedId: prod2._id,
  });

  console.log('Seed completed successfully!');
  console.log('Admin login:    admin@mobileshop.com / password123');
  console.log('Employee login: employee@mobileshop.com / password123');
  await mongoose.disconnect();
};

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
