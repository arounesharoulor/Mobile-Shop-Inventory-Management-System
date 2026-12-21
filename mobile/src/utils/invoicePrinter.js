import { Platform } from 'react-native';
import * as Print from 'expo-print';

const escapeHtml = (val) =>
  String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

function numberToIndianWords(amount) {
  const num = Math.round(Number(amount) || 0);
  if (num === 0) return 'Rupees Zero Only';
  const ones = [
    '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
    'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen',
    'Seventeen', 'Eighteen', 'Nineteen',
  ];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  const twoDigits = (n) => {
    if (n < 20) return ones[n];
    return `${tens[Math.floor(n / 10)]}${n % 10 ? ` ${ones[n % 10]}` : ''}`;
  };

  const threeDigits = (n) => {
    if (n === 0) return '';
    if (n < 100) return twoDigits(n);
    return `${ones[Math.floor(n / 100)]} Hundred${n % 100 ? ` ${twoDigits(n % 100)}` : ''}`;
  };

  let n = num;
  const parts = [];
  if (n >= 10000000) {
    parts.push(`${twoDigits(Math.floor(n / 10000000))} Crore`);
    n %= 10000000;
  }
  if (n >= 100000) {
    parts.push(`${twoDigits(Math.floor(n / 100000))} Lakh`);
    n %= 100000;
  }
  if (n >= 1000) {
    parts.push(`${twoDigits(Math.floor(n / 1000))} Thousand`);
    n %= 1000;
  }
  if (n > 0) {
    parts.push(threeDigits(n));
  }
  return `Rupees ${parts.join(' ').trim()} Only`;
}

export function buildInvoiceHtml(invoice) {
  const rawName = invoice.shopDetails?.shopName || '';
  const isLegacyName =
    !rawName ||
    /smartmobile|mobile shop erp/i.test(rawName);
  const rawAddr = invoice.shopDetails?.address || '';
  const isLegacyAddr =
    !rawAddr ||
    /123 tech plaza/i.test(rawAddr);
  const rawPhone = invoice.shopDetails?.phone || '';
  const isLegacyPhone =
    !rawPhone ||
    /9876543210/.test(rawPhone);

  const shopName = escapeHtml(isLegacyName ? 'A2S COMMUNICATION' : rawName);
  const shopAddress = escapeHtml(
    isLegacyAddr
      ? 'No 165, Chinnasubrayapillai Street, Lobourte Street Corner, (Near Balaji Bookstall), Puducherry - 605 001'
      : rawAddr
  );
  const shopPhone = escapeHtml(isLegacyPhone ? '76677 27873' : rawPhone);
  const gstNumber = escapeHtml(invoice.shopDetails?.gstNumber || '34AVPPV4994C2ZX');

  const d = invoice.invoiceDate ? new Date(invoice.invoiceDate) : new Date();
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  const invDate = `${dd}-${mm}-${yyyy}`;

  const rawCustName = invoice.customerDetails?.name || 'Cash A/c';
  const custName = escapeHtml(rawCustName === 'Walk-in Customer' ? 'Cash A/c' : rawCustName);
  const custPhone = escapeHtml(invoice.customerDetails?.phone || '');
  const custAddress = escapeHtml(invoice.customerDetails?.address || '');

  const items = invoice.items || [];
  const totalQty = items.reduce((sum, i) => sum + (Number(i.quantity) || 1), 0);
  const subtotal = Number(invoice.subtotal || 0);
  const discount = Number(invoice.discount || 0);
  const taxRate = Number(invoice.taxRate || 0);
  const taxAmount = Number(invoice.taxAmount || 0);
  const isGst = invoice.billType === 'gst' || taxRate > 0;
  const isTaxInclusive = isGst && invoice.taxInclusive !== false && taxRate > 0;
  const netAmount = Number(invoice.totalAmount || 0);
  const taxableValue = isGst
    ? Math.max(0, Number((netAmount - taxAmount).toFixed(2)))
    : Math.max(0, subtotal - discount);
  const halfRate = taxRate / 2;
  const halfTax = taxAmount / 2;
  const paid = Number(invoice.paidAmount || 0);
  const pending = Number(invoice.pendingAmount || 0);
  const warranty = escapeHtml(invoice.warranty || '');
  const amountWords = escapeHtml(numberToIndianWords(netAmount));

  const rowsHtml = items
    .map((item, idx) => {
      const qty = Number(item.quantity || 1);
      const rawRate = Number(item.unitPrice || 0);
      const rawLineTotal = Number(item.total || rawRate * qty);
      const displayRate = isTaxInclusive ? rawRate / (1 + taxRate / 100) : rawRate;
      const displayBaseAmt = isTaxInclusive ? rawLineTotal / (1 + taxRate / 100) : rawLineTotal;
      const displayLineTotal = isGst && !isTaxInclusive ? rawLineTotal * (1 + taxRate / 100) : rawLineTotal;
      const hsn = escapeHtml(item.hsnSac || '');
      const descExtra = item.skuOrImei ? `<br/><span class="muted">IMEI / SN: ${escapeHtml(item.skuOrImei)}</span>` : '';
      if (!isGst) {
        return `
        <tr>
          <td class="c">${idx + 1}</td>
          <td>${escapeHtml(item.name)}${descExtra}</td>
          <td class="c">${qty} Nos</td>
          <td class="r">${rawRate.toFixed(2)}</td>
          <td class="r">${rawLineTotal.toFixed(2)}</td>
        </tr>`;
      }
      return `
      <tr>
        <td class="c">${idx + 1}</td>
        <td>${escapeHtml(item.name)}${descExtra}</td>
        <td class="c">${hsn}</td>
        <td class="r">${qty} Nos</td>
        <td class="r">${displayRate.toFixed(2)}</td>
        <td class="r">${displayBaseAmt.toFixed(2)}</td>
        <td class="r">${taxRate > 0 ? `${taxRate}` : ''}</td>
        <td class="r">${displayLineTotal.toFixed(2)}</td>
      </tr>`;
    })
    .join('');

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>TAX-INVOICE - ${escapeHtml(invoice.invoiceNumber)}</title>
  <style>
    @page { size: A4; margin: 8mm; }
    * { box-sizing: border-box; }
    body {
      font-family: "Segoe UI", Arial, Helvetica, sans-serif;
      color: #000000;
      font-weight: 600;
      margin: 0;
      padding: 8px;
      font-size: 12px;
      background: #FFFFFF;
    }
    .orig {
      text-align: right;
      font-style: italic;
      font-size: 11px;
      margin-bottom: 4px;
    }
    .sheet {
      border: 1.5px solid #000000;
      width: 100%;
      page-break-inside: avoid;
      break-inside: avoid;
    }
    .top-bar {
      display: flex;
      justify-content: space-between;
      padding: 6px 10px 2px 10px;
      font-size: 12px;
      font-weight: 700;
    }
    .shop-head {
      text-align: center;
      padding: 4px 12px 6px 12px;
      border-bottom: 1.5px solid #000000;
    }
    .shop-name {
      font-family: Georgia, "Times New Roman", serif;
      font-size: 22px;
      font-weight: 700;
      letter-spacing: 0.5px;
      text-transform: uppercase;
    }
    .shop-addr {
      font-size: 11px;
      margin-top: 3px;
      line-height: 1.35;
    }
    .doc-title {
      font-family: Georgia, "Times New Roman", serif;
      font-size: 14px;
      font-weight: 700;
      margin-top: 5px;
      letter-spacing: 0.8px;
    }
    .meta-row {
      display: flex;
      border-bottom: 1.5px solid #000000;
    }
    .meta-left {
      flex: 1.15;
      padding: 7px 10px;
      border-right: 1.5px solid #000000;
      min-height: 52px;
    }
    .meta-right {
      flex: 1;
      padding: 7px 10px;
      min-height: 52px;
    }
    .meta-line {
      display: flex;
      margin-bottom: 3px;
    }
    .meta-lbl {
      width: 82px;
      font-weight: 700;
    }
    table.items {
      width: 100%;
      border-collapse: collapse;
    }
    table.items th, table.items td {
      border-right: 1px solid #000000;
      padding: 6px 6px;
      vertical-align: top;
    }
    table.items th:last-child, table.items td:last-child {
      border-right: none;
    }
    table.items th {
      border-bottom: 1.5px solid #000000;
      font-weight: 700;
      text-align: center;
      font-size: 11.5px;
    }
    table.items tbody tr td {
      padding-top: 8px;
      padding-bottom: 8px;
    }
    table.items tr.spacer td {
      height: 14px;
    }
    table.items tr.total-row td {
      border-top: 1.5px solid #000000;
      border-bottom: 1.5px solid #000000;
      font-weight: 700;
      padding: 6px;
    }
    .c { text-align: center; }
    .r { text-align: right; }
    .muted { color: #1E293B; font-size: 11px; font-weight: 600; }
    table.tax-box {
      width: 100%;
      border-collapse: collapse;
      border-bottom: 1.5px solid #000000;
      font-size: 11px;
    }
    table.tax-box th, table.tax-box td {
      padding: 4px 6px;
      text-align: right;
    }
    table.tax-box th:first-child, table.tax-box td:first-child {
      text-align: center;
    }
    table.tax-box th {
      font-weight: 700;
      border-bottom: 1px dashed #333333;
    }
    .net-bar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 7px 10px;
      border-bottom: 1.5px solid #000000;
      font-weight: 700;
    }
    .net-amt {
      font-size: 16px;
      letter-spacing: 0.5px;
    }
    .words-bar {
      padding: 6px 10px;
      border-bottom: 1.5px solid #000000;
      font-weight: 700;
      font-size: 11.5px;
    }
    .pay-note {
      padding: 4px 10px;
      border-bottom: 1px solid #000000;
      font-size: 11px;
      display: flex;
      justify-content: space-between;
    }
    .sign-bar {
      padding: 14px 14px 10px 14px;
      text-align: right;
      min-height: 92px;
      page-break-inside: avoid;
      break-inside: avoid;
    }
    .sign-for {
      font-weight: 700;
      margin-bottom: 48px;
    }
    .sign-auth {
      font-weight: 700;
    }
  </style>
</head>
<body>
  <div class="orig">${isGst ? '(ORIGINAL)' : '(NON-GST BILL)'}</div>
  <div class="sheet">
    <div class="top-bar">
      <div>${isGst ? `GSTIN: ${gstNumber}` : 'ESTIMATE / BILL OF SUPPLY'}</div>
      <div>CELL : ${shopPhone}</div>
    </div>
    <div class="shop-head">
      <div class="shop-name">${shopName}</div>
      <div class="shop-addr">${shopAddress}</div>
      <div class="doc-title">${isGst ? 'TAX-INVOICE' : 'INVOICE / BILL'}</div>
    </div>

    <div class="meta-row">
      <div class="meta-left">
        <div><strong>To.</strong> ${custName}</div>
        ${custPhone ? `<div style="margin-top:2px;">Ph: ${custPhone}</div>` : ''}
        ${custAddress ? `<div style="margin-top:2px;">${custAddress}</div>` : ''}
      </div>
      <div class="meta-right">
        <div class="meta-line"><span class="meta-lbl">Bill No</span><span>: ${escapeHtml(invoice.invoiceNumber)}</span></div>
        <div class="meta-line"><span class="meta-lbl">Date</span><span>: ${invDate}</span></div>
        <div class="meta-line"><span class="meta-lbl">Mode</span><span>: ${escapeHtml(invoice.paymentMethod || 'Cash')} (${escapeHtml(invoice.paymentStatus || 'Paid')})</span></div>
        ${warranty ? `<div class="meta-line"><span class="meta-lbl">WARRANTY</span><span>: ${warranty}</span></div>` : ''}
      </div>
    </div>

    ${isGst ? `
    <table class="items">
      <thead>
        <tr>
          <th style="width:42px;">S.No</th>
          <th>Description</th>
          <th style="width:68px;">HSN/<br/>SAC</th>
          <th style="width:72px;">Qty</th>
          <th style="width:74px;">Rate</th>
          <th style="width:82px;">Amount ₹</th>
          <th style="width:52px;">Tax<br/>%</th>
          <th style="width:86px;">Total<br/>Amount ₹</th>
        </tr>
      </thead>
      <tbody>
        ${rowsHtml}
        ${discount > 0 ? `
        <tr>
          <td></td>
          <td class="r"><strong>Discount</strong></td>
          <td></td><td></td><td></td>
          <td class="r">-${discount.toFixed(2)}</td>
          <td></td>
          <td class="r">-${discount.toFixed(2)}</td>
        </tr>` : ''}
        <tr class="spacer"><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td></tr>
        <tr class="total-row">
          <td></td>
          <td class="r">Total</td>
          <td></td>
          <td class="r">${totalQty.toFixed(3)}</td>
          <td></td>
          <td class="r">${taxableValue.toFixed(2)}</td>
          <td></td>
          <td class="r">${netAmount.toFixed(2)}</td>
        </tr>
      </tbody>
    </table>

    <table class="tax-box">
      <thead>
        <tr>
          <th>Taxable Value</th>
          <th>CGST%</th>
          <th>AMT</th>
          <th>SGST%</th>
          <th>AMT</th>
          <th>NET%</th>
          <th>AMT</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>${taxableValue.toFixed(2)}</td>
          <td>${halfRate.toFixed(2)}</td>
          <td>${halfTax.toFixed(2)}</td>
          <td>${halfRate.toFixed(2)}</td>
          <td>${halfTax.toFixed(2)}</td>
          <td>${taxRate.toFixed(2)}</td>
          <td>${taxAmount.toFixed(2)}</td>
        </tr>
      </tbody>
    </table>` : `
    <table class="items">
      <thead>
        <tr>
          <th style="width:48px;">S.No</th>
          <th>Description</th>
          <th style="width:80px;">Qty</th>
          <th style="width:92px;">Rate ₹</th>
          <th style="width:104px;">Total Amount ₹</th>
        </tr>
      </thead>
      <tbody>
        ${rowsHtml}
        ${discount > 0 ? `
        <tr>
          <td></td>
          <td class="r"><strong>Discount</strong></td>
          <td></td><td></td>
          <td class="r">-${discount.toFixed(2)}</td>
        </tr>` : ''}
        <tr class="spacer"><td></td><td></td><td></td><td></td><td></td></tr>
        <tr class="total-row">
          <td></td>
          <td class="r">Total</td>
          <td class="c">${totalQty} Nos</td>
          <td></td>
          <td class="r">${netAmount.toFixed(2)}</td>
        </tr>
      </tbody>
    </table>`}

    <div class="net-bar">
      <div>E. &amp; O.E.</div>
      <div class="net-amt">Net Amount : &nbsp;&nbsp; ${netAmount.toFixed(2)}</div>
    </div>

    <div class="words-bar">${amountWords}</div>

    ${pending > 0 ? `
    <div class="pay-note">
      <span>Paid Amount: ₹${paid.toFixed(2)}</span>
      <span>Pending Balance: ₹${pending.toFixed(2)}</span>
    </div>` : ''}

    <div class="sign-bar">
      <div class="sign-for">For ${shopName}</div>
      <div class="sign-auth">Authorised Signatory</div>
    </div>
  </div>
</body>
</html>`;
}

export async function printFormattedInvoice(invoice) {
  const html = buildInvoiceHtml(invoice);
  if (Platform.OS === 'web') {
    const existing = document.getElementById('a2s-invoice-preview-overlay');
    if (existing) existing.remove();

    const overlay = document.createElement('div');
    overlay.id = 'a2s-invoice-preview-overlay';
    overlay.style.cssText =
      'position:fixed;inset:0;z-index:99999;background:rgba(10,25,47,0.78);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;padding:24px;box-sizing:border-box;font-family:system-ui,-apple-system,sans-serif;';

    const modal = document.createElement('div');
    modal.style.cssText =
      'width:100%;max-width:780px;max-height:86vh;background:#FFFFFF;border-radius:14px;overflow:hidden;display:flex;flex-direction:column;box-shadow:0 24px 60px rgba(0,0,0,0.35);';

    const header = document.createElement('div');
    header.style.cssText =
      'background:#0A192F;color:#FFFFFF;padding:12px 18px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-shrink:0;';

    const title = document.createElement('div');
    title.style.cssText = 'font-size:15px;font-weight:700;color:#FFFFFF;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;';
    title.textContent = `Invoice Preview — ${invoice?.invoiceNumber || 'Bill'}`;

    const actions = document.createElement('div');
    actions.style.cssText = 'display:flex;align-items:center;gap:8px;flex-shrink:0;';

    const iframe = document.createElement('iframe');
    iframe.style.cssText = 'width:100%;height:480px;max-height:calc(86vh - 54px);border:0;background:#FFFFFF;';

    const printBtn = document.createElement('button');
    printBtn.type = 'button';
    printBtn.textContent = 'Print / Save PDF';
    printBtn.style.cssText =
      'background:#C6A96B;color:#0A192F;border:none;border-radius:8px;padding:8px 14px;font-size:13px;font-weight:700;cursor:pointer;';
    printBtn.onclick = () => {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    };

    const downloadBtn = document.createElement('button');
    downloadBtn.type = 'button';
    downloadBtn.textContent = 'Download';
    downloadBtn.style.cssText =
      'background:rgba(255,255,255,0.14);color:#FFFFFF;border:1px solid rgba(255,255,255,0.25);border-radius:8px;padding:8px 12px;font-size:13px;font-weight:600;cursor:pointer;';
    downloadBtn.onclick = () => {
      const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${invoice?.invoiceNumber || 'invoice'}.html`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    };

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.textContent = 'Close';
    closeBtn.style.cssText =
      'background:rgba(239,68,68,0.18);color:#FCA5A5;border:1px solid rgba(239,68,68,0.35);border-radius:8px;padding:8px 12px;font-size:13px;font-weight:600;cursor:pointer;';
    closeBtn.onclick = () => overlay.remove();

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        overlay.remove();
        document.removeEventListener('keydown', onKeyDown);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    overlay.onclick = (e) => {
      if (e.target === overlay) {
        overlay.remove();
        document.removeEventListener('keydown', onKeyDown);
      }
    };

    actions.appendChild(printBtn);
    actions.appendChild(downloadBtn);
    actions.appendChild(closeBtn);
    header.appendChild(title);
    header.appendChild(actions);
    modal.appendChild(header);
    modal.appendChild(iframe);
    overlay.appendChild(modal);
    document.body.appendChild(overlay);

    const doc = iframe.contentWindow?.document;
    if (doc) {
      doc.open();
      doc.write(html);
      doc.close();
      setTimeout(() => {
        const contentH = doc.body?.scrollHeight;
        if (contentH) {
          const maxH = Math.floor(window.innerHeight * 0.86) - 56;
          iframe.style.height = `${Math.min(contentH + 12, maxH)}px`;
        }
      }, 30);
    }
    return;
  }

  try {
    await Print.printAsync({ html });
  } catch {
    // Ignore print cancel on simulator/device
  }
}
