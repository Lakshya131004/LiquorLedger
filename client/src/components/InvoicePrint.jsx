import { useRef, useState } from 'react';
import { generateBillPDF } from '../utils/pdfGenerator';
import api from '../utils/api';
import toast from 'react-hot-toast';

const SHOP = {
  name:    'THE LIQUOR SHOP',
  tagline: 'Premium Spirits & Fine Wines',
  address: '123 Main Street, City Centre',
  city:    'Mumbai - 400001, Maharashtra',
  phone:   '+91 98765 43210',
  gst:     'GSTIN: 27AABCU9603R1ZX',
  fssai:   'FSSAI: 10015041000123',
};

const METHOD_LABEL = { cash: '💵 Cash', card: '💳 Card', upi: '📱 UPI', split: '⚡ Split' };

const paymentsHtml = (bill) => {
  if (bill.payments && bill.payments.length > 1) {
    return bill.payments
      .map((p) => `<div><span>${p.method.toUpperCase()}:</span> ₹${Number(p.amount).toFixed(2)}</div>`)
      .join('');
  }
  return `<div><span>Payment:</span> ${(bill.paymentMethod || 'cash').toUpperCase()}</div>`;
};

/* ── SMS / WhatsApp share modal ─────────────────────────── */
function ShareModal({ bill, onClose }) {
  const [phone, setPhone]       = useState(bill.customerPhone || '');
  const [channel, setChannel]   = useState('sms');
  const [sending, setSending]   = useState(false);

  const handleSend = async () => {
    if (!phone) { toast.error('Enter a phone number'); return; }
    setSending(true);
    try {
      const endpoint = channel === 'sms' ? '/sms/send' : '/sms/whatsapp';
      await api.post(endpoint, { billId: bill._id, phone });
      toast.success(`${channel === 'sms' ? 'SMS' : 'WhatsApp'} sent!`);
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send message');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-[60] p-4 animate-fade-in">
      <div className="bg-gray-900 border border-gray-700 rounded-2xl p-6 w-full max-w-sm shadow-2xl animate-bounce-in">
        <div className="text-center mb-5">
          <div className="text-3xl mb-2">📤</div>
          <h3 className="text-lg font-bold text-gray-100">Share Bill</h3>
          <p className="text-xs text-gray-500 mt-1">{bill.billNumber}</p>
        </div>

        <div className="space-y-4">
          {/* Channel toggle */}
          <div className="flex gap-2">
            {[
              { id: 'sms',       label: '📱 SMS' },
              { id: 'whatsapp',  label: '💬 WhatsApp' },
            ].map((c) => (
              <button
                key={c.id}
                onClick={() => setChannel(c.id)}
                className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${
                  channel === c.id ? 'bg-amber-500 text-gray-950' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>

          <div>
            <label className="label">Phone Number</label>
            <input
              className="input"
              type="tel"
              placeholder="+91 98765 43210"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              autoFocus
            />
            <p className="text-xs text-gray-600 mt-1">
              {channel === 'whatsapp' ? 'Must have WhatsApp installed' : 'Indian mobile number'}
            </p>
          </div>
        </div>

        <div className="flex gap-3 mt-5">
          <button onClick={onClose} className="btn-secondary flex-1 text-sm">Cancel</button>
          <button onClick={handleSend} disabled={sending} className="btn-primary flex-1 text-sm">
            {sending ? '⏳ Sending…' : `📤 Send ${channel === 'sms' ? 'SMS' : 'WhatsApp'}`}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ── Main InvoicePrint component ────────────────────────── */
export default function InvoicePrint({ bill, onClose }) {
  const printRef    = useRef(null);
  const [showShare, setShowShare] = useState(false);

  const fmt = (n) => `₹${Number(n || 0).toFixed(2)}`;

  const pointsDiscount = (bill.pointsRedeemed || 0) * 10;          // 1 pt = ₹10
  const rawSubtotal    = (bill.subtotal || 0) + (bill.discountAmount || 0) + pointsDiscount;
  const hasDiscount    = (bill.discountAmount || 0) > 0;
  const hasPoints      = (bill.pointsRedeemed || 0) > 0;
  const pointsEarned   = bill.pointsEarned  || 0;
  const isSplit        = bill.payments && bill.payments.length > 1;

  /* ── Print window ──────────────────────────────────────── */
  const handlePrint = () => {
    const win = window.open('', '_blank', 'width=820,height=960');
    win.document.write(`
      <!DOCTYPE html><html>
      <head>
        <title>Invoice - ${bill.billNumber}</title>
        <style>
          *{margin:0;padding:0;box-sizing:border-box}
          body{font-family:'Segoe UI',Arial,sans-serif;background:#fff;color:#111;font-size:13px}
          .wrap{max-width:720px;margin:0 auto;padding:24px}
          .header{background:linear-gradient(135deg,#b45309,#f59e0b);color:#fff;padding:20px 24px;border-radius:8px 8px 0 0}
          .header h1{font-size:24px;font-weight:900;letter-spacing:1px}
          .header p{font-size:11px;opacity:.85;margin-top:2px}
          .hrow{display:flex;justify-content:space-between;align-items:flex-start}
          .hright{text-align:right;font-size:11px}
          .strip{background:#1f2937;color:#f9fafb;padding:10px 24px;display:flex;flex-wrap:wrap;gap:16px;font-size:11px}
          .strip span{opacity:.7;margin-right:4px}
          .loyalty-bar{background:#312e81;color:#c7d2fe;padding:8px 24px;font-size:11px;display:flex;gap:24px}
          .items{padding:0 24px 16px}
          table{width:100%;border-collapse:collapse;margin-top:12px}
          thead tr{background:#f59e0b;color:#111}
          th{padding:8px 10px;text-align:left;font-size:11px;font-weight:700;text-transform:uppercase}
          td{padding:8px 10px;font-size:12px;border-bottom:1px solid #f3f4f6}
          tbody tr:nth-child(even){background:#fafafa}
          .tr{text-align:right}
          .totals{margin:0 24px 16px;display:flex;justify-content:flex-end}
          .tbox{background:#f9fafb;border:1px solid #e5e7eb;border-radius:6px;padding:14px 20px;min-width:270px}
          .trow{display:flex;justify-content:space-between;padding:4px 0;font-size:13px}
          .trow.disc{color:#16a34a;font-weight:600}
          .trow.pts{color:#6366f1;font-weight:600}
          .trow.div{border-top:1px solid #d1d5db;margin-top:8px;padding-top:10px}
          .trow.big{font-weight:900;font-size:16px;color:#b45309}
          .pay-block{margin:0 24px 16px;background:#f9fafb;border:1px solid #e5e7eb;border-radius:6px;padding:12px 16px}
          .pay-title{font-size:10px;font-weight:700;text-transform:uppercase;color:#6b7280;margin-bottom:6px}
          .pay-row{display:flex;gap:24px;flex-wrap:wrap}
          .pay-item{font-size:12px;font-weight:600}
          .footer{text-align:center;padding:16px 24px;background:#1f2937;color:#9ca3af;border-radius:0 0 8px 8px;font-size:11px}
          .footer p+p{margin-top:4px}
          @media print{body{print-color-adjust:exact;-webkit-print-color-adjust:exact}.no-print{display:none!important}@page{margin:10mm;size:A4}}
        </style>
      </head>
      <body><div class="wrap">
        <div class="header">
          <div class="hrow">
            <div>
              <h1>${SHOP.name}</h1>
              <p>${SHOP.tagline}</p>
              <p style="margin-top:6px">${SHOP.address}, ${SHOP.city}</p>
              <p>${SHOP.phone} | ${SHOP.gst}</p>
            </div>
            <div class="hright">
              <p style="font-size:18px;font-weight:900">TAX INVOICE</p>
              <p style="margin-top:4px;font-size:13px;font-weight:700">${bill.billNumber}</p>
              <p style="margin-top:4px">${new Date(bill.createdAt).toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short'})}</p>
            </div>
          </div>
        </div>

        <div class="strip">
          ${paymentsHtml(bill)}
          <div><span>Cashier:</span>${bill.createdBy?.name || 'Staff'}</div>
          ${bill.customerName  ? `<div><span>Customer:</span>${bill.customerName}</div>`  : ''}
          ${bill.customerPhone ? `<div><span>Phone:</span>${bill.customerPhone}</div>` : ''}
        </div>

        ${(hasPoints || pointsEarned > 0) ? `
        <div class="loyalty-bar">
          ${hasPoints ? `<span>⭐ Points Redeemed: ${bill.pointsRedeemed} pts (−₹${bill.pointsRedeemed * 10})</span>` : ''}
          ${pointsEarned > 0 ? `<span>🎁 Points Earned: +${pointsEarned} pts</span>` : ''}
        </div>` : ''}

        <div class="items">
          <table>
            <thead><tr><th>#</th><th>Product</th><th>Category</th><th>Vol</th><th class="tr">MRP</th><th class="tr">Qty</th><th class="tr">Amount</th></tr></thead>
            <tbody>
              ${bill.items.map((item, i) => `
                <tr>
                  <td>${i+1}</td>
                  <td><div style="font-weight:600">${item.productName}</div><div style="font-size:10px;color:#6b7280">${item.productBarcode||''}</div></td>
                  <td>${item.category}</td><td>${item.volume}</td>
                  <td class="tr">₹${Number(item.mrp).toFixed(2)}</td>
                  <td class="tr">${item.quantity}</td>
                  <td class="tr">₹${Number(item.subtotal).toFixed(2)}</td>
                </tr>`).join('')}
            </tbody>
          </table>
        </div>

        <div class="totals">
          <div class="tbox">
            <div class="trow"><span>Subtotal (MRP)</span><span>₹${rawSubtotal.toFixed(2)}</span></div>
            ${hasDiscount ? `
            <div class="trow disc">
              <span>Discount (${bill.discountType==='percent' ? bill.discountValue+'%' : 'Fixed'})</span>
              <span>−₹${Number(bill.discountAmount).toFixed(2)}</span>
            </div>` : ''}
            ${hasPoints ? `
            <div class="trow pts">
              <span>Points Redeemed (${bill.pointsRedeemed} pts × ₹10)</span>
              <span>−₹${(Number(bill.pointsRedeemed) * 10).toFixed(2)}</span>
            </div>` : ''}
            ${(hasDiscount || hasPoints) ? `<div class="trow"><span>After Discounts</span><span>₹${Number(bill.subtotal).toFixed(2)}</span></div>` : ''}
            <div class="trow"><span>GST @ ${bill.gstRate}%</span><span>₹${Number(bill.gstAmount).toFixed(2)}</span></div>
            <div class="trow div big"><span>TOTAL AMOUNT</span><span>₹${Number(bill.totalAmount).toFixed(2)}</span></div>
          </div>
        </div>

        ${isSplit ? `
        <div class="pay-block">
          <div class="pay-title">Payment Breakdown</div>
          <div class="pay-row">
            ${bill.payments.map((p) => `<div class="pay-item">${p.method.toUpperCase()}: ₹${Number(p.amount).toFixed(2)}</div>`).join('')}
          </div>
        </div>` : ''}

        <div class="footer">
          <p>Thank you for your purchase! Please visit again.</p>
          <p>Government Warning: Consumption of alcohol is injurious to health. Drink responsibly.</p>
          <p>${SHOP.fssai}</p>
        </div>
      </div>
      <script>window.onload=()=>{window.print()}</script>
      </body></html>
    `);
    win.document.close();
  };

  /* ── JSX preview ───────────────────────────────────────── */
  return (
    <>
      <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in">
        <div className="bg-gray-900 border border-gray-700 rounded-2xl w-full max-w-2xl shadow-2xl flex flex-col max-h-[95vh] animate-bounce-in">

          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-800 shrink-0">
            <h2 className="text-lg font-bold text-amber-400">🧾 Invoice Preview</h2>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowShare(true)}
                className="btn-secondary text-sm px-3 py-1.5 flex items-center gap-1.5"
              >📤 Share</button>
              <button
                onClick={() => { generateBillPDF(bill); toast.success('PDF downloaded!'); }}
                className="btn-secondary text-sm px-3 py-1.5 flex items-center gap-1.5"
              >📄 PDF</button>
              <button onClick={handlePrint} className="btn-primary text-sm px-3 py-1.5 flex items-center gap-1.5">
                🖨️ Print
              </button>
              <button onClick={onClose} className="text-gray-500 hover:text-gray-300 ml-1 text-xl leading-none">✕</button>
            </div>
          </div>

          {/* Scrollable body */}
          <div className="overflow-y-auto p-6" ref={printRef}>

            {/* Shop header */}
            <div className="bg-gradient-to-r from-amber-700 to-amber-500 rounded-t-xl p-5 text-gray-950">
              <div className="flex justify-between items-start">
                <div>
                  <h1 className="text-2xl font-black tracking-wide">{SHOP.name}</h1>
                  <p className="text-sm opacity-80">{SHOP.tagline}</p>
                  <p className="text-xs mt-2 opacity-75">{SHOP.address}, {SHOP.city}</p>
                  <p className="text-xs opacity-75">{SHOP.phone} · {SHOP.gst}</p>
                </div>
                <div className="text-right">
                  <p className="text-lg font-black">TAX INVOICE</p>
                  <p className="text-sm font-bold mt-1">{bill.billNumber}</p>
                  <p className="text-xs mt-1 opacity-75">
                    {new Date(bill.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
                  </p>
                </div>
              </div>
            </div>

            {/* Info strip */}
            <div className="bg-gray-800 flex flex-wrap gap-4 px-5 py-2.5 text-xs text-gray-400">
              {isSplit ? (
                <span className="flex items-center gap-2">
                  <span className="text-gray-500">Payment: </span>
                  <span className="text-amber-300 font-semibold">⚡ Split —</span>
                  {bill.payments.map((p, i) => (
                    <span key={i} className="text-gray-200">
                      {p.method.toUpperCase()} ₹{Number(p.amount).toFixed(2)}
                    </span>
                  ))}
                </span>
              ) : (
                <span>
                  <span className="text-gray-500">Payment: </span>
                  <span className="text-gray-200">{METHOD_LABEL[bill.paymentMethod] || bill.paymentMethod}</span>
                </span>
              )}
              <span><span className="text-gray-500">Cashier: </span><span className="text-gray-200">{bill.createdBy?.name || 'Staff'}</span></span>
              {bill.customerName  && <span><span className="text-gray-500">Customer: </span><span className="text-gray-200">{bill.customerName}</span></span>}
              {bill.customerPhone && <span><span className="text-gray-500">Phone: </span><span className="text-gray-200">{bill.customerPhone}</span></span>}
            </div>

            {/* Loyalty points banner */}
            {(hasPoints || pointsEarned > 0) && (
              <div className="bg-indigo-900/30 border-b border-indigo-800/40 px-5 py-2.5 flex flex-wrap gap-5 text-xs animate-slide-in">
                {hasPoints && (
                  <span className="text-indigo-300 font-semibold">
                    ⭐ {bill.pointsRedeemed} points redeemed (−₹{bill.pointsRedeemed * 10})
                  </span>
                )}
                {pointsEarned > 0 && (
                  <span className="text-indigo-400 font-semibold">
                    🎁 +{pointsEarned} points earned on this bill
                  </span>
                )}
              </div>
            )}

            {/* Items table */}
            <div className="border border-t-0 border-gray-700 overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-amber-500/20 text-amber-400">
                  <tr>
                    {['#', 'Product', 'Category', 'Vol', 'MRP', 'Qty', 'Amount'].map((h) => (
                      <th key={h} className="px-3 py-2 text-left text-xs font-semibold">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {bill.items.map((item, i) => (
                    <tr key={i} className="border-t border-gray-800 hover:bg-gray-800/40">
                      <td className="px-3 py-2.5 text-gray-500 text-xs">{i + 1}</td>
                      <td className="px-3 py-2.5">
                        <p className="font-medium text-gray-100">{item.productName}</p>
                        <p className="text-xs text-gray-600 font-mono">{item.productBarcode}</p>
                      </td>
                      <td className="px-3 py-2.5 text-gray-400">{item.category}</td>
                      <td className="px-3 py-2.5 text-gray-400">{item.volume}</td>
                      <td className="px-3 py-2.5 text-gray-300">{fmt(item.mrp)}</td>
                      <td className="px-3 py-2.5 text-center font-bold text-gray-200">{item.quantity}</td>
                      <td className="px-3 py-2.5 font-semibold text-green-400">{fmt(item.subtotal)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Totals + discount + payment breakdown */}
            <div className="border border-t-0 border-gray-700 rounded-b-xl p-4 bg-gray-800/50">
              <div className="flex flex-col sm:flex-row justify-between gap-4">

                {/* Payment breakdown (split) */}
                {isSplit && (
                  <div className="space-y-1.5">
                    <p className="text-xs text-gray-500 uppercase tracking-wider font-semibold mb-2">Payment Breakdown</p>
                    {bill.payments.map((p, i) => (
                      <div key={i} className="flex items-center gap-3 text-sm">
                        <span className="badge bg-gray-700 text-gray-300 capitalize">{p.method}</span>
                        <span className="font-semibold text-gray-200">{fmt(p.amount)}</span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Totals */}
                <div className="space-y-2 text-sm sm:min-w-56">
                  <div className="flex justify-between text-gray-400">
                    <span>Subtotal (MRP)</span>
                    <span className="text-gray-200">{fmt(rawSubtotal)}</span>
                  </div>
                  {hasDiscount && (
                    <div className="flex justify-between text-green-400 font-semibold animate-slide-in">
                      <span>Discount ({bill.discountType === 'percent' ? `${bill.discountValue}%` : 'Fixed'})</span>
                      <span>−{fmt(bill.discountAmount)}</span>
                    </div>
                  )}
                  {hasPoints && (
                    <div className="flex justify-between text-indigo-400 font-semibold animate-slide-in">
                      <span>Points Redeemed ({bill.pointsRedeemed} pts × ₹10)</span>
                      <span>−{fmt(bill.pointsRedeemed * 10)}</span>
                    </div>
                  )}
                  {(hasDiscount || hasPoints) && (
                    <div className="flex justify-between text-gray-400">
                      <span>After Discounts</span>
                      <span className="text-gray-200">{fmt(bill.subtotal)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-gray-400">
                    <span>GST ({bill.gstRate}%)</span>
                    <span className="text-gray-200">{fmt(bill.gstAmount)}</span>
                  </div>
                  <div className="flex justify-between font-black text-base border-t border-gray-600 pt-2">
                    <span className="text-gray-100">TOTAL</span>
                    <span className="text-amber-400 text-lg">{fmt(bill.totalAmount)}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="mt-4 text-center space-y-1">
              <p className="text-sm text-gray-400">🙏 Thank you for your purchase! Please visit again.</p>
              <p className="text-xs text-gray-600">⚠️ Alcohol consumption is injurious to health. Drink responsibly.</p>
            </div>
          </div>
        </div>
      </div>

      {showShare && <ShareModal bill={bill} onClose={() => setShowShare(false)} />}
    </>
  );
}
