import { Platform } from 'react-native';
import * as Print from 'expo-print';

const escapeHtml = (val) =>
  String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

export function buildInvoiceHtml(invoice) {
  const shopName = escapeHtml(invoice.shopDetails?.shopName || 'A2S Communications');
  const shopAddress = escapeHtml(invoice.shopDetails?.address || '');
  const shopPhone = escapeHtml(invoice.shopDetails?.phone || '');
  const invDate = invoice.invoiceDate
    ? new Date(invoice.invoiceDate).toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : new Date().toLocaleDateString('en-IN');

  const custName = escapeHtml(invoice.customerDetails?.name || 'Walk-in Customer');
  const custPhone = escapeHtml(invoice.customerDetails?.phone || '');
  const status = escapeHtml(invoice.paymentStatus || 'Paid');
  const statusColor =
    status.toLowerCase() === 'paid'
      ? '#059669'
      : status.toLowerCase() === 'partial'
      ? '#D97706'
      : '#E11D48';

  const rowsHtml = (invoice.items || [])
    .map(
      (i, idx) => `
      <tr>
        <td style="text-align:center;color:#64748B;">${idx + 1}</td>
        <td>
          <div style="font-weight:600;color:#0F172A;">${escapeHtml(i.name)}</div>
          <div style="font-size:11px;color:#64748B;margin-top:2px;">${escapeHtml(i.skuOrImei || '-')}</div>
        </td>
        <td style="text-align:center;">${i.quantity || 1}</td>
        <td style="text-align:right;">₹${Number(i.unitPrice || 0).toLocaleString('en-IN')}</td>
        <td style="text-align:right;font-weight:600;">₹${Number(i.total || 0).toLocaleString('en-IN')}</td>
      </tr>`
    )
    .join('');

  const subtotal = Number(invoice.subtotal ?? invoice.totalAmount ?? 0);
  const discount = Number(invoice.discount || 0);
  const tax = Number(invoice.taxAmount || 0);
  const total = Number(invoice.totalAmount || 0);
  const paid = Number(invoice.paidAmount || 0);
  const pending = Number(invoice.pendingAmount || 0);

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Invoice ${escapeHtml(invoice.invoiceNumber)}</title>
  <style>
    @page { size: A4; margin: 18mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
      color: #0F172A;
      margin: 0;
      padding: 24px;
      background: #FFFFFF;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      border-bottom: 2px solid #0F172A;
      padding-bottom: 16px;
      margin-bottom: 18px;
    }
    .shop-name { font-size: 22px; font-weight: 800; color: #0F172A; margin: 0 0 4px 0; }
    .shop-meta { font-size: 12px; color: #475569; margin: 0; line-height: 1.5; }
    .inv-badge { text-align: right; }
    .inv-title { font-size: 11px; font-weight: 700; letter-spacing: 1.2px; color: #2563EB; text-transform: uppercase; }
    .inv-num { font-size: 18px; font-weight: 800; color: #0F172A; margin: 2px 0; }
    .inv-date { font-size: 11.5px; color: #64748B; }
    .info-grid {
      display: flex;
      justify-content: space-between;
      background: #F8FAFC;
      border: 1px solid #E2E8F0;
      border-radius: 10px;
      padding: 12px 16px;
      margin-bottom: 18px;
    }
    .info-label { font-size: 10.5px; font-weight: 700; color: #64748B; text-transform: uppercase; margin-bottom: 4px; }
    .info-val { font-size: 13.5px; font-weight: 700; color: #0F172A; }
    .info-sub { font-size: 12px; color: #475569; margin-top: 2px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 18px; }
    th {
      background: #0F172A;
      color: #FFFFFF;
      font-size: 11px;
      font-weight: 600;
      text-transform: uppercase;
      padding: 10px 10px;
      text-align: left;
    }
    td {
      padding: 10px 10px;
      font-size: 12.5px;
      border-bottom: 1px solid #E2E8F0;
      vertical-align: top;
    }
    .summary-wrap { display: flex; justify-content: flex-end; }
    .summary-box {
      width: 270px;
      border: 1px solid #E2E8F0;
      border-radius: 10px;
      padding: 12px 14px;
      background: #F8FAFC;
    }
    .sum-row { display: flex; justify-content: space-between; font-size: 12.5px; color: #334155; margin-bottom: 6px; }
    .sum-total {
      display: flex;
      justify-content: space-between;
      font-size: 15px;
      font-weight: 800;
      color: #0F172A;
      border-top: 1.5px solid #CBD5E1;
      padding-top: 8px;
      margin-top: 6px;
      margin-bottom: 8px;
    }
    .footer {
      margin-top: 28px;
      padding-top: 12px;
      border-top: 1px dashed #CBD5E1;
      text-align: center;
      font-size: 11.5px;
      color: #64748B;
    }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <h1 class="shop-name">${shopName}</h1>
      <p class="shop-meta">${shopAddress}${shopAddress && shopPhone ? ' • ' : ''}${shopPhone}</p>
    </div>
    <div class="inv-badge">
      <div class="inv-title">Tax / Retail Invoice</div>
      <div class="inv-num">${escapeHtml(invoice.invoiceNumber)}</div>
      <div class="inv-date">${escapeHtml(invDate)}</div>
    </div>
  </div>

  <div class="info-grid">
    <div>
      <div class="info-label">Billed To</div>
      <div class="info-val">${custName}</div>
      ${custPhone ? `<div class="info-sub">Phone: ${custPhone}</div>` : ''}
    </div>
    <div style="text-align:right;">
      <div class="info-label">Payment Status</div>
      <div class="info-val" style="color:${statusColor};">${status}</div>
      ${invoice.paymentMethod ? `<div class="info-sub">Method: ${escapeHtml(invoice.paymentMethod)}</div>` : ''}
    </div>
  </div>

  <table>
    <thead>
      <tr>
        <th style="width:40px;text-align:center;">#</th>
        <th>Item / IMEI / SKU</th>
        <th style="width:60px;text-align:center;">Qty</th>
        <th style="width:100px;text-align:right;">Unit Price</th>
        <th style="width:110px;text-align:right;">Amount</th>
      </tr>
    </thead>
    <tbody>
      ${rowsHtml}
    </tbody>
  </table>

  <div class="summary-wrap">
    <div class="summary-box">
      <div class="sum-row"><span>Subtotal</span><span>₹${subtotal.toLocaleString('en-IN')}</span></div>
      ${discount > 0 ? `<div class="sum-row"><span>Discount</span><span>-₹${discount.toLocaleString('en-IN')}</span></div>` : ''}
      ${tax > 0 ? `<div class="sum-row"><span>Tax</span><span>₹${tax.toLocaleString('en-IN')}</span></div>` : ''}
      <div class="sum-total"><span>Grand Total</span><span>₹${total.toLocaleString('en-IN')}</span></div>
      <div class="sum-row" style="color:#059669;font-weight:600;"><span>Paid Amount</span><span>₹${paid.toLocaleString('en-IN')}</span></div>
      ${pending > 0 ? `<div class="sum-row" style="color:#E11D48;font-weight:700;"><span>Pending Due</span><span>₹${pending.toLocaleString('en-IN')}</span></div>` : ''}
    </div>
  </div>

  <div class="footer">
    Thank you for your business! Please retain this invoice for warranty and service reference.
  </div>
</body>
</html>`;
}

export async function printFormattedInvoice(invoice) {
  const html = buildInvoiceHtml(invoice);
  if (Platform.OS === 'web') {
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document;
    if (doc) {
      doc.open();
      doc.write(html);
      doc.close();
      setTimeout(() => {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
        setTimeout(() => {
          document.body.removeChild(iframe);
        }, 1000);
      }, 250);
    }
    return;
  }

  try {
    await Print.printAsync({ html });
  } catch {
    // Ignore print cancel on simulator/device
  }
}
