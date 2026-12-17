const PDFDocument = require('pdfkit');
const Invoice = require('../models/Invoice');
const { getPagination, getDateRangeFilter } = require('../utils/pagination');

// @desc    Get all invoices
// @route   GET /api/invoices
// @access  Employee / Admin
const getInvoices = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const { paymentStatus, search } = req.query;
    const dateFilter = getDateRangeFilter(req.query, 'invoiceDate');

    const filter = { ...dateFilter };
    if (paymentStatus) filter.paymentStatus = paymentStatus;
    if (req.user.role === 'employee') {
      filter.createdBy = req.user._id;
    }
    if (search) {
      filter.$or = [
        { invoiceNumber: { $regex: search, $options: 'i' } },
        { 'customerDetails.name': { $regex: search, $options: 'i' } },
        { 'customerDetails.phone': { $regex: search, $options: 'i' } },
      ];
    }

    const [invoices, total] = await Promise.all([
      Invoice.find(filter)
        .populate('customer', 'fullName phone')
        .populate('createdBy', 'name')
        .populate('sale', 'saleId saleType')
        .populate('repairOrder', 'repairId mobileModel')
        .sort({ invoiceDate: -1 })
        .skip(skip)
        .limit(limit),
      Invoice.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: invoices,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get single invoice
// @route   GET /api/invoices/:id
// @access  Employee / Admin
const getInvoiceById = async (req, res, next) => {
  try {
    const invoice = await Invoice.findById(req.params.id)
      .populate('customer', 'fullName phone address')
      .populate('createdBy', 'name employeeId');

    if (!invoice) {
      return res.status(404).json({ success: false, message: 'Invoice not found' });
    }

    res.json({ success: true, data: invoice });
  } catch (err) {
    next(err);
  }
};

// @desc    Generate PDF for an invoice
// @route   GET /api/invoices/:id/pdf
// @access  Employee / Admin
const getInvoicePdf = async (req, res, next) => {
  try {
    const invoice = await Invoice.findById(req.params.id);
    if (!invoice) {
      return res.status(404).json({ success: false, message: 'Invoice not found' });
    }

    const doc = new PDFDocument({ margin: 40, size: 'A4' });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename=${invoice.invoiceNumber}.pdf`
    );
    doc.pipe(res);

    // Header
    doc.fontSize(20).font('Helvetica-Bold').text(invoice.shopDetails?.shopName || 'A2S Communications');
    doc.fontSize(10).font('Helvetica').text(invoice.shopDetails?.address || '');
    doc.text(`Phone: ${invoice.shopDetails?.phone || ''}`);
    if (invoice.shopDetails?.gstNumber) {
      doc.text(`GSTIN: ${invoice.shopDetails.gstNumber}`);
    }

    doc.moveDown();
    doc.fontSize(14).font('Helvetica-Bold').text(`INVOICE: ${invoice.invoiceNumber}`);
    doc.fontSize(10).font('Helvetica').text(`Date: ${new Date(invoice.invoiceDate).toLocaleString()}`);
    doc.text(`Payment Method: ${invoice.paymentMethod} | Status: ${invoice.paymentStatus}`);

    doc.moveDown();
    doc.font('Helvetica-Bold').text('Bill To:');
    doc.font('Helvetica').text(invoice.customerDetails?.name || 'Walk-in Customer');
    if (invoice.customerDetails?.phone) doc.text(`Phone: ${invoice.customerDetails.phone}`);
    if (invoice.customerDetails?.address) doc.text(`Address: ${invoice.customerDetails.address}`);

    doc.moveDown();
    // Table Header
    const startY = doc.y;
    doc.font('Helvetica-Bold');
    doc.text('Item', 40, startY, { width: 220 });
    doc.text('SKU/IMEI', 260, startY, { width: 100 });
    doc.text('Qty', 360, startY, { width: 40, align: 'right' });
    doc.text('Price', 410, startY, { width: 65, align: 'right' });
    doc.text('Total', 485, startY, { width: 70, align: 'right' });
    doc.moveTo(40, startY + 15).lineTo(555, startY + 15).stroke();

    let y = startY + 22;
    doc.font('Helvetica');
    for (const item of invoice.items || []) {
      doc.text(item.name || '', 40, y, { width: 215 });
      doc.text(item.skuOrImei || '-', 260, y, { width: 95 });
      doc.text(String(item.quantity || 1), 360, y, { width: 40, align: 'right' });
      doc.text((item.unitPrice || 0).toFixed(2), 410, y, { width: 65, align: 'right' });
      doc.text((item.total || 0).toFixed(2), 485, y, { width: 70, align: 'right' });
      y += 20;
    }

    doc.moveTo(40, y + 5).lineTo(555, y + 5).stroke();
    y += 15;

    doc.font('Helvetica').text(`Subtotal: ${(invoice.subtotal || 0).toFixed(2)}`, 380, y, { align: 'right', width: 175 });
    y += 15;
    if (invoice.discount > 0) {
      doc.text(`Discount: -${(invoice.discount || 0).toFixed(2)}`, 380, y, { align: 'right', width: 175 });
      y += 15;
    }
    if (invoice.taxAmount > 0) {
      doc.text(`Tax (${invoice.taxRate}%): ${(invoice.taxAmount || 0).toFixed(2)}`, 380, y, { align: 'right', width: 175 });
      y += 15;
    }
    doc.font('Helvetica-Bold').fontSize(12).text(`Total: ${(invoice.totalAmount || 0).toFixed(2)}`, 380, y, { align: 'right', width: 175 });
    y += 18;
    doc.fontSize(10).font('Helvetica').text(`Paid: ${(invoice.paidAmount || 0).toFixed(2)}`, 380, y, { align: 'right', width: 175 });
    y += 15;
    doc.text(`Pending Balance: ${(invoice.pendingAmount || 0).toFixed(2)}`, 380, y, { align: 'right', width: 175 });

    doc.end();
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getInvoices,
  getInvoiceById,
  getInvoicePdf,
};
