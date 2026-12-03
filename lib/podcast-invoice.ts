import { computeStudioPricing, formatExactInr } from '@/lib/podcast-studio';
import { site } from '@/lib/site';

export type InvoiceBooking = {
  id: string;
  package_name: string;
  package_price_inr: number;
  name: string;
  phone: string;
  alt_phone?: string | null;
  email: string;
  applicant_role: string;
  company_name?: string | null;
  company_address?: string | null;
  gstin?: string | null;
  gstin_valid?: boolean | null;
  show_name?: string | null;
  slot_duration: string;
  preferred_date: string;
  preferred_time: string;
  amount_paise?: number | null;
  razorpay_order_id?: string | null;
  razorpay_payment_id?: string | null;
  payment_status?: string | null;
  paid_at?: string | null;
  created_at: string;
};

function esc(value: string | null | undefined): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function fmtDate(d: string): string {
  const parsed = /^\d{4}-\d{2}-\d{2}$/.test(d) ? new Date(`${d}T00:00:00`) : new Date(d);
  if (Number.isNaN(parsed.getTime())) return d;
  return parsed.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

/** Opens a print-ready A4 GST Tax Invoice in a new tab (supports Print & Save as PDF). */
export function openPodcastGstInvoice(b: InvoiceBooking): boolean {
  const win = window.open('', '_blank', 'width=900,height=1050');
  if (!win) return false;

  const pricing = computeStudioPricing(b.package_price_inr);
  const totalInr = b.amount_paise ? b.amount_paise / 100 : pricing.totalInr;
  const gstInr = Number((totalInr - pricing.baseInr).toFixed(2));
  const cleanGstin = (b.gstin ?? '').trim().toUpperCase();
  const isInterState = Boolean(cleanGstin.length >= 2 && !cleanGstin.startsWith('29'));
  const halfGst = Number((gstInr / 2).toFixed(2));

  const invoiceNo = `INV-POD-${b.id.replace(/-/g, '').slice(0, 8).toUpperCase()}`;
  const invoiceDate = fmtDate(b.paid_at || b.created_at);
  const isPaid = b.payment_status === 'paid';
  const sellerGstin = (process.env.NEXT_PUBLIC_COMPANY_GSTIN || '').trim();

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${esc(invoiceNo)} — ${esc(site.name)} Tax Invoice</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 28px 20px 48px;
      background: #f3f4f8;
      color: #141624;
      font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", Roboto, sans-serif;
      -webkit-font-smoothing: antialiased;
    }
    .toolbar {
      max-width: 820px;
      margin: 0 auto 18px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
    }
    .toolbar span { font-size: 13px; color: #525870; }
    .toolbar button {
      padding: 10px 18px;
      border: 0;
      border-radius: 10px;
      background: linear-gradient(90deg, #7b39fc, #3a8bff);
      color: #fff;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
    }
    .sheet {
      max-width: 820px;
      margin: 0 auto;
      background: #fff;
      border: 1px solid #e2e5f0;
      border-radius: 14px;
      padding: 36px 40px;
      box-shadow: 0 20px 50px -30px rgba(15, 23, 42, .25);
    }
    .top {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 24px;
      padding-bottom: 22px;
      border-bottom: 2px solid #eceef6;
    }
    .brand h1 {
      margin: 0;
      font-size: 24px;
      letter-spacing: -.03em;
      color: #141624;
    }
    .brand .legal {
      margin: 4px 0 10px;
      font-size: 13px;
      font-weight: 600;
      color: #5b2bd0;
    }
    .brand p {
      margin: 2px 0;
      font-size: 12.5px;
      line-height: 1.5;
      color: #4b5066;
      max-width: 340px;
    }
    .meta {
      text-align: right;
    }
    .badge {
      display: inline-block;
      padding: 5px 12px;
      border-radius: 999px;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: .08em;
      text-transform: uppercase;
      background: #efeaff;
      color: #5b2bd0;
      margin-bottom: 10px;
    }
    .status {
      display: inline-block;
      margin-left: 6px;
      padding: 5px 10px;
      border-radius: 999px;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: .06em;
      text-transform: uppercase;
      background: ${isPaid ? '#dcfce7' : '#fef3c7'};
      color: ${isPaid ? '#166534' : '#92400e'};
    }
    .meta dl {
      margin: 0;
      display: grid;
      grid-template-columns: auto auto;
      gap: 5px 14px;
      font-size: 12.5px;
      justify-content: end;
    }
    .meta dt { color: #6b718a; }
    .meta dd { margin: 0; font-weight: 600; color: #141624; }
    .parties {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 24px;
      padding: 22px 0;
      border-bottom: 1px solid #eceef6;
    }
    .box h2 {
      margin: 0 0 8px;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: .1em;
      text-transform: uppercase;
      color: #6b718a;
    }
    .box strong {
      display: block;
      font-size: 15px;
      color: #141624;
      margin-bottom: 4px;
    }
    .box p {
      margin: 3px 0;
      font-size: 13px;
      line-height: 1.5;
      color: #3f4459;
    }
    .gstin-pill {
      display: inline-block;
      margin-top: 6px;
      padding: 4px 10px;
      border-radius: 6px;
      background: #f0fdf4;
      border: 1px solid #bbf7d0;
      color: #166534;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 12.5px;
      font-weight: 700;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 22px;
      font-variant-numeric: tabular-nums;
    }
    thead th {
      padding: 11px 12px;
      background: #f7f8fc;
      border-block: 1px solid #e2e5f0;
      font-size: 11.5px;
      font-weight: 700;
      letter-spacing: .06em;
      text-transform: uppercase;
      color: #525870;
      text-align: left;
    }
    thead th.num, tbody td.num { text-align: right; }
    tbody td {
      padding: 14px 12px;
      border-bottom: 1px solid #eceef6;
      font-size: 13.5px;
      color: #141624;
      vertical-align: top;
    }
    .subline {
      display: block;
      margin-top: 4px;
      font-size: 12px;
      color: #5f657d;
    }
    .totals {
      margin: 18px 0 0 auto;
      width: min(340px, 100%);
      font-variant-numeric: tabular-nums;
    }
    .totals div {
      display: flex;
      justify-content: space-between;
      padding: 6px 0;
      font-size: 13.5px;
      color: #3f4459;
    }
    .totals .grand {
      margin-top: 6px;
      padding-top: 10px;
      border-top: 2px solid #141624;
      font-size: 16px;
      font-weight: 700;
      color: #141624;
    }
    .foot {
      margin-top: 32px;
      padding-top: 16px;
      border-top: 1px solid #eceef6;
      display: flex;
      justify-content: space-between;
      gap: 20px;
      font-size: 12px;
      color: #6b718a;
      line-height: 1.55;
    }
    @media print {
      body { background: #fff; padding: 0; }
      .toolbar { display: none !important; }
      .sheet { box-shadow: none; border: 0; border-radius: 0; padding: 12px 0; max-width: 100%; }
    }
  </style>
</head>
<body>
  <div class="toolbar">
    <span>GST Tax Invoice · ${esc(invoiceNo)}</span>
    <button type="button" onclick="window.print()">Print / Save as PDF</button>
  </div>

  <main class="sheet">
    <header class="top">
      <div class="brand">
        <h1>${esc(site.name)}</h1>
        <div class="legal">${esc(site.legalName)}</div>
        <p>${esc(site.address)}</p>
        <p>Phone: ${esc(site.bookingPhone)} · Email: ${esc(site.email)}</p>
        <p>Place of Supply: Karnataka (29)${sellerGstin ? ` · GSTIN: <strong>${esc(sellerGstin)}</strong>` : ''}</p>
      </div>
      <div class="meta">
        <div>
          <span class="badge">Tax Invoice</span>
          <span class="status">${isPaid ? 'Paid' : esc(b.payment_status || 'Unpaid')}</span>
        </div>
        <dl>
          <dt>Invoice No.</dt><dd>${esc(invoiceNo)}</dd>
          <dt>Invoice Date</dt><dd>${esc(invoiceDate)}</dd>
          ${b.razorpay_payment_id ? `<dt>Payment ID</dt><dd>${esc(b.razorpay_payment_id)}</dd>` : ''}
          ${b.razorpay_order_id ? `<dt>Order ID</dt><dd>${esc(b.razorpay_order_id)}</dd>` : ''}
        </dl>
      </div>
    </header>

    <section class="parties">
      <div class="box">
        <h2>Billed To</h2>
        <strong>${esc(b.company_name || b.name)}</strong>
        ${b.company_name ? `<p>Attn: ${esc(b.name)} (${esc(b.applicant_role)})</p>` : `<p>${esc(b.applicant_role)}</p>`}
        ${b.company_address ? `<p>${esc(b.company_address)}</p>` : ''}
        <p>Phone: ${esc(b.phone)}${b.alt_phone ? ` · Alt: ${esc(b.alt_phone)}` : ''}</p>
        <p>Email: ${esc(b.email)}</p>
        ${cleanGstin ? `<span class="gstin-pill">GSTIN: ${esc(cleanGstin)}${b.gstin_valid ? ' ✓' : ''}</span>` : ''}
      </div>
      <div class="box">
        <h2>Studio Session Details</h2>
        <strong>${esc(b.package_name)}</strong>
        <p>Preferred Date: ${esc(fmtDate(b.preferred_date))}</p>
        <p>Time Slot: ${esc(b.preferred_time)}</p>
        <p>Duration: ${esc(b.slot_duration)}</p>
        ${b.show_name ? `<p>Show / Brand: ${esc(b.show_name)}</p>` : ''}
      </div>
    </section>

    <table>
      <thead>
        <tr>
          <th>Description of Services</th>
          <th>SAC</th>
          <th class="num">Taxable Value</th>
          <th class="num">GST (18%)</th>
          <th class="num">Amount</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>
            <strong>Podcast Studio — ${esc(b.package_name)}</strong>
            <span class="subline">${esc(b.slot_duration)} · ${esc(fmtDate(b.preferred_date))} (${esc(b.preferred_time)})</span>
          </td>
          <td>999612</td>
          <td class="num">${esc(formatExactInr(pricing.baseInr))}</td>
          <td class="num">${esc(formatExactInr(gstInr))}</td>
          <td class="num"><strong>${esc(formatExactInr(totalInr))}</strong></td>
        </tr>
      </tbody>
    </table>

    <div class="totals">
      <div><span>Taxable Value (Base Price)</span><span>${esc(formatExactInr(pricing.baseInr))}</span></div>
      ${
        isInterState
          ? `<div><span>IGST (18%)</span><span>${esc(formatExactInr(gstInr))}</span></div>`
          : `<div><span>CGST (9%)</span><span>${esc(formatExactInr(halfGst))}</span></div>
             <div><span>SGST (9%)</span><span>${esc(formatExactInr(Number((gstInr - halfGst).toFixed(2))))}</span></div>`
      }
      <div class="grand"><span>Total Payable</span><span>${esc(formatExactInr(totalInr))}</span></div>
    </div>

    <footer class="foot">
      <div>
        <strong>Declaration:</strong> This is a computer-generated GST tax invoice for studio production services rendered by ${esc(site.legalName)}.
      </div>
      <div style="text-align:right;white-space:nowrap;">
        <strong>For ${esc(site.legalName)}</strong><br />
        Authorized Signatory
      </div>
    </footer>
  </main>
</body>
</html>`;

  win.document.open();
  win.document.write(html);
  win.document.close();
  return true;
}
