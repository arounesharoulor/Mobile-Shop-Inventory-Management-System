/**
 * Strips sensitive financial fields from API responses when the requester is an employee.
 * Ensures employees can NEVER access purchase cost, profit, margins, or repair expenses.
 */

const toPlain = (doc) => {
  if (!doc) return doc;
  return typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
};

const sanitizeProductForRole = (product, role) => {
  const obj = toPlain(product);
  if (role === 'admin' || !obj) return obj;
  delete obj.purchasePrice;
  return obj;
};

const sanitizeUsedMobileForRole = (mobile, role) => {
  const obj = toPlain(mobile);
  if (role === 'admin' || !obj) return obj;
  delete obj.purchaseCost;
  delete obj.repairExpenses;
  delete obj.otherDirectExpenses;
  delete obj.netProfit;
  return obj;
};

const sanitizeMobilePurchaseForRole = (purchase, role) => {
  const obj = toPlain(purchase);
  if (role === 'admin' || !obj) return obj;
  delete obj.purchaseAmount;
  delete obj.paidAmount;
  delete obj.pendingAmount;
  if (obj.usedMobile && typeof obj.usedMobile === 'object' && obj.usedMobile.imei !== undefined) {
    obj.usedMobile = sanitizeUsedMobileForRole(obj.usedMobile, role);
  }
  return obj;
};

const sanitizeRepairForRole = (repair, role) => {
  const obj = toPlain(repair);
  if (role === 'admin' || !obj) return obj;
  delete obj.labourCharges;
  delete obj.sparePartsCost;
  delete obj.totalRepairExpense;
  if (Array.isArray(obj.requiredSpareParts)) {
    obj.requiredSpareParts = obj.requiredSpareParts.map((part) => {
      const p = { ...part };
      delete p.unitCost;
      return p;
    });
  }
  return obj;
};

const sanitizeSaleForRole = (sale, role) => {
  const obj = toPlain(sale);
  if (role === 'admin' || !obj) return obj;
  if (Array.isArray(obj.items)) {
    obj.items = obj.items.map((item) => {
      const i = { ...item };
      delete i.unitCostPrice;
      return i;
    });
  }
  return obj;
};

const sanitizeSparePartForRole = (part, role) => {
  const obj = toPlain(part);
  if (role === 'admin' || !obj) return obj;
  delete obj.purchasePrice;
  return obj;
};

module.exports = {
  sanitizeProductForRole,
  sanitizeUsedMobileForRole,
  sanitizeMobilePurchaseForRole,
  sanitizeRepairForRole,
  sanitizeSaleForRole,
  sanitizeSparePartForRole,
};
