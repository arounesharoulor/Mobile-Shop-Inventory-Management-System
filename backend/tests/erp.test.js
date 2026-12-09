const { describe, it, before, after } = require('node:test');
const assert = require('node:assert');
const http = require('node:http');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../src/app');
const User = require('../src/models/User');
const Vendor = require('../src/models/Vendor');
const Customer = require('../src/models/Customer');
const Product = require('../src/models/Product');

let mongoServer;
let server;
let baseUrl;
let adminToken;
let employeeToken;
let vendorId;
let customerId;
let productId;
let purchasedMobileId;
let createdSaleId;
let createdInvoiceId;

const request = (method, path, body = null, token = null) => {
  return new Promise((resolve, reject) => {
    const url = new URL(baseUrl + path);
    const options = {
      method,
      hostname: url.hostname,
      port: url.port,
      path: url.pathname + url.search,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    };

    const req = http.request(options, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => {
        const buf = Buffer.concat(chunks);
        const contentType = res.headers['content-type'] || '';
        let data = buf.toString();
        if (contentType.includes('application/json')) {
          try {
            data = JSON.parse(data);
          } catch {}
        }
        resolve({ status: res.statusCode, headers: res.headers, data, buffer: buf });
      });
    });

    req.on('error', reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
};

describe('Mobile Shop ERP Backend Integration Tests', () => {
  before(async () => {
    process.env.NODE_ENV = 'test';
    process.env.JWT_SECRET = 'test_secret_key_123';
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());

    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const addr = server.address();
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });

    const admin = await User.create({
      name: 'Test Admin',
      email: 'admin@test.com',
      password: 'password123',
      phone: '9000000001',
      role: 'admin',
    });

    await User.create({
      name: 'Test Employee',
      email: 'emp@test.com',
      password: 'password123',
      phone: '9000000002',
      role: 'employee',
    });

    const vendor = await Vendor.create({
      fullName: 'Test Vendor',
      phone: '9111111111',
      verificationStatus: 'Verified',
      createdBy: admin._id,
    });
    vendorId = vendor._id.toString();

    const customer = await Customer.create({
      fullName: 'Test Customer',
      phone: '9222222222',
      createdBy: admin._id,
    });
    customerId = customer._id.toString();

    const product = await Product.create({
      name: 'Test Fast Charger',
      category: 'Chargers',
      brand: 'Anker',
      sku: 'CHG-TEST-01',
      purchasePrice: 500,
      sellingPrice: 1000,
      availableQuantity: 5,
      minimumStockLevel: 2,
      createdBy: admin._id,
    });
    productId = product._id.toString();
  });

  after(async () => {
    if (server) await new Promise((r) => server.close(r));
    await mongoose.disconnect();
    if (mongoServer) await mongoServer.stop();
  });

  it('logs in Admin and Employee via JWT', async () => {
    const resA = await request('POST', '/api/auth/login', {
      email: 'admin@test.com',
      password: 'password123',
    });
    assert.strictEqual(resA.status, 200);
    assert.ok(resA.data.token);
    adminToken = resA.data.token;

    const resE = await request('POST', '/api/auth/login', {
      email: 'emp@test.com',
      password: 'password123',
    });
    assert.strictEqual(resE.status, 200);
    assert.ok(resE.data.token);
    employeeToken = resE.data.token;
  });

  it('blocks Employee from Admin-only endpoints (403)', async () => {
    const endpoints = [
      ['GET', '/api/dashboard/admin'],
      ['GET', '/api/expenses'],
      ['GET', '/api/reports/profit-loss'],
      ['GET', '/api/users'],
    ];
    for (const [method, path] of endpoints) {
      const res = await request(method, path, null, employeeToken);
      assert.strictEqual(res.status, 403, `Expected 403 on ${path}, got ${res.status}`);
    }
  });

  it('hides purchasePrice from Employee on /api/products but shows to Admin', async () => {
    const empRes = await request('GET', '/api/products', null, employeeToken);
    assert.strictEqual(empRes.status, 200);
    assert.strictEqual(empRes.data.data[0].purchasePrice, undefined);
    assert.strictEqual(empRes.data.data[0].sellingPrice, 1000);

    const admRes = await request('GET', '/api/products', null, adminToken);
    assert.strictEqual(admRes.status, 200);
    assert.strictEqual(admRes.data.data[0].purchasePrice, 500);
  });

  it('enforces ownership checklist and unique IMEI on used mobile purchase', async () => {
    const badChecklist = await request(
      'POST',
      '/api/mobile-purchases',
      {
        vendor: vendorId,
        brand: 'Apple',
        model: 'iPhone 14',
        imei: '111222333444555',
        purchaseAmount: 30000,
        ownershipChecklist: { idProofVerified: false },
      },
      employeeToken
    );
    assert.strictEqual(badChecklist.status, 400);

    const goodPurchase = await request(
      'POST',
      '/api/mobile-purchases',
      {
        vendor: vendorId,
        brand: 'Apple',
        model: 'iPhone 14',
        imei: '111222333444555',
        purchaseAmount: 30000,
        expectedSellingPrice: 40000,
        ownershipChecklist: {
          idProofVerified: true,
          imeiMatchesBoxOrDevice: true,
          notStolenOrBlacklisted: true,
        },
      },
      employeeToken
    );
    assert.strictEqual(goodPurchase.status, 201);
    // Employee response must NOT contain purchaseAmount
    assert.strictEqual(goodPurchase.data.data.purchaseAmount, undefined);
    purchasedMobileId = goodPurchase.data.data.usedMobile;

    // Duplicate IMEI check
    const dupRes = await request(
      'POST',
      '/api/mobile-purchases',
      {
        vendor: vendorId,
        brand: 'Apple',
        model: 'iPhone 14',
        imei: '111222333444555',
        purchaseAmount: 30000,
        ownershipChecklist: {
          idProofVerified: true,
          imeiMatchesBoxOrDevice: true,
          notStolenOrBlacklisted: true,
        },
      },
      employeeToken
    );
    assert.strictEqual(dupRes.status, 400);
  });

  it('prevents selling a mobile not marked Ready for Sale, then allows after inspection', async () => {
    const failSale = await request(
      'POST',
      '/api/sales',
      {
        customer: customerId,
        items: [{ itemType: 'used_mobile', usedMobile: purchasedMobileId, quantity: 1 }],
      },
      employeeToken
    );
    assert.strictEqual(failSale.status, 400);

    // Inspect as No Repair Required -> auto sets Ready for Sale
    const inspRes = await request(
      'POST',
      '/api/inspections',
      {
        usedMobile: purchasedMobileId,
        inspectionStatus: 'No Repair Required',
        inspectionResult: 'All checks passed',
      },
      employeeToken
    );
    assert.strictEqual(inspRes.status, 201);

    // Now sell both accessory (qty 2) and used mobile
    const saleRes = await request(
      'POST',
      '/api/sales',
      {
        customer: customerId,
        items: [
          { itemType: 'product', product: productId, quantity: 2 },
          { itemType: 'used_mobile', usedMobile: purchasedMobileId, quantity: 1, unitSellingPrice: 40000 },
        ],
        paymentMethod: 'UPI',
      },
      employeeToken
    );
    assert.strictEqual(saleRes.status, 201);
    createdSaleId = saleRes.data.data.sale._id;
    createdInvoiceId = saleRes.data.data.invoice._id;
    assert.strictEqual(saleRes.data.data.sale.totalAmount, 42000);
    // Employee must not see unitCostPrice
    assert.strictEqual(saleRes.data.data.sale.items[0].unitCostPrice, undefined);

    // Verify product stock reduced from 5 -> 3
    const prod = await Product.findById(productId);
    assert.strictEqual(prod.availableQuantity, 3);
  });

  it('generates PDF invoice and calculates Admin dashboard KPIs accurately', async () => {
    const pdfRes = await request('GET', `/api/invoices/${createdInvoiceId}/pdf`, null, employeeToken);
    assert.strictEqual(pdfRes.status, 200);
    assert.ok(pdfRes.headers['content-type'].includes('application/pdf'));
    assert.ok(pdfRes.buffer.length > 500);

    const dashRes = await request('GET', '/api/dashboard/admin', null, adminToken);
    assert.strictEqual(dashRes.status, 200);
    assert.strictEqual(dashRes.data.data.kpis.totalSalesToday, 42000);
    assert.strictEqual(dashRes.data.data.kpis.totalUsedMobilesSold, 1);
    // Gross profit: (2000 - 1000) + (40000 - 30000) = 11000
    assert.strictEqual(dashRes.data.data.kpis.grossProfit, 11000);
  });

  it('cancels sale and reverses accessory stock and used mobile status', async () => {
    const cancelRes = await request(
      'POST',
      `/api/sales/${createdSaleId}/cancel`,
      { reason: 'Customer returned' },
      adminToken
    );
    assert.strictEqual(cancelRes.status, 200);

    const prod = await Product.findById(productId);
    assert.strictEqual(prod.availableQuantity, 5);

    const mobRes = await request('GET', `/api/used-mobiles/${purchasedMobileId}`, null, adminToken);
    assert.strictEqual(mobRes.data.data.mobile.status, 'Ready for Sale');
  });
});
