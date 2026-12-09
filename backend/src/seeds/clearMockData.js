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
const Payment = require('../models/Payment');
const Expense = require('../models/Expense');
const StockMovement = require('../models/StockMovement');
const Notification = require('../models/Notification');
const ActivityLog = require('../models/ActivityLog');
const ShopSettings = require('../models/ShopSettings');

const clearAll = async () => {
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
    Payment.deleteMany({}),
    Expense.deleteMany({}),
    StockMovement.deleteMany({}),
    Notification.deleteMany({}),
    ActivityLog.deleteMany({}),
    ShopSettings.deleteMany({}),
  ]);
  await ShopSettings.create({});
  console.log('All mock data cleared. Database is clean and ready for real accounts.');
  await mongoose.disconnect();
};

clearAll().catch((err) => {
  console.error('Clear failed:', err);
  process.exit(1);
});
