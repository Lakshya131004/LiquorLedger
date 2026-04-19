import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../utils/api';
import toast from 'react-hot-toast';
import { generateBillPDF } from '../utils/pdfGenerator';
import InvoicePrint from '../components/InvoicePrint';

const METHOD_LABEL = { cash: '💵 Cash', card: '💳 Card', upi: '📱 UPI', split: '⚡ Split' };

export default function BillView() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [bill, setBill] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showInvoice, setShowInvoice] = useState(false);

  useEffect(() => {
    api.get(`/bill/${id}`)
      .then(({ data }) => setBill(data.data))
      .catch(() => toast.error('Bill not found'))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return (
    <div className="flex justify-center items-center min-h-screen">
      <div className="w-8 h-8 border-2 border-amber-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  if (!bill) return (
    <div className="text-center py-16 text-gray-500">
      <p className="text-4xl mb-2">❌</p>
      <p>Bill not found</p>
      <button onClick={() => navigate(-1)} className="btn-secondary mt-4">Go Back</button>
    </div>
  );

  const isSplit     = bill.payments && bill.payments.length > 1;
  const hasDiscount = (bill.discountAmount || 0) > 0;
  const rawSubtotal = (bill.subtotal || 0) + (bill.discountAmount || 0);

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <button onClick={() => navigate(-1)} className="text-gray-400 hover:text-gray-200 flex items-center gap-2">
          ← Back
        </button>
        <div className="flex gap-2">
          <button onClick={() => setShowInvoice(true)} className="btn-secondary flex items-center gap-2">
            🖨️ Print Invoice
          </button>
          <button onClick={() => { generateBillPDF(bill); toast.success('PDF downloaded!'); }} className="btn-primary">
            📄 Download PDF
          </button>
        </div>
      </div>

      {showInvoice && (
        <InvoicePrint bill={bill} onClose={() => setShowInvoice(false)} />
      )}

      <div className="card">
        {/* Header */}
        <div className="text-center mb-6 pb-6 border-b border-gray-800">
          <div className="w-14 h-14 bg-amber-500 rounded-xl flex items-center justify-center text-2xl mx-auto mb-3">🍷</div>
          <h2 className="text-xl font-black text-amber-400">THE LIQUOR SHOP</h2>
          <p className="text-xs text-gray-500">Tax Invoice</p>
        </div>

        {/* Bill info */}
        <div className="grid grid-cols-2 gap-4 mb-6 text-sm">
          <div>
            <p className="text-gray-500">Bill Number</p>
            <p className="font-mono font-bold text-amber-400">{bill.billNumber}</p>
          </div>
          <div>
            <p className="text-gray-500">Date & Time</p>
            <p className="text-gray-200">{new Date(bill.createdAt).toLocaleString('en-IN')}</p>
          </div>
          {bill.customerName && (
            <div>
              <p className="text-gray-500">Customer</p>
              <p className="text-gray-200">{bill.customerName}</p>
            </div>
          )}
          {bill.customerPhone && (
            <div>
              <p className="text-gray-500">Phone</p>
              <p className="text-gray-200">{bill.customerPhone}</p>
            </div>
          )}
          <div>
            <p className="text-gray-500">Payment</p>
            {isSplit ? (
              <div className="space-y-1 mt-1">
                <span className="badge bg-amber-900/40 text-amber-400">⚡ Split</span>
                {bill.payments.map((p, i) => (
                  <div key={i} className="flex items-center gap-2 text-xs">
                    <span className="badge bg-gray-700 text-gray-300 capitalize">{p.method}</span>
                    <span className="text-gray-200 font-semibold">₹{Number(p.amount).toFixed(2)}</span>
                  </div>
                ))}
              </div>
            ) : (
              <span className="badge bg-gray-700 text-gray-300 capitalize">
                {METHOD_LABEL[bill.paymentMethod] || bill.paymentMethod}
              </span>
            )}
          </div>
          <div>
            <p className="text-gray-500">Cashier</p>
            <p className="text-gray-200">{bill.createdBy?.name || 'Staff'}</p>
          </div>
        </div>

        {/* Items */}
        <div className="overflow-x-auto mb-4">
          <table className="w-full text-sm">
            <thead className="table-header">
              <tr>
                {['#', 'Product', 'Vol', 'MRP', 'Qty', 'Subtotal'].map((h) => (
                  <th key={h} className="px-3 py-2 text-left text-xs">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {bill.items.map((item, i) => (
                <tr key={i} className="table-row">
                  <td className="px-3 py-2 text-gray-500">{i + 1}</td>
                  <td className="px-3 py-2">
                    <p className="text-gray-100">{item.productName}</p>
                    <p className="text-xs text-gray-500">{item.category}</p>
                  </td>
                  <td className="px-3 py-2 text-gray-400">{item.volume}</td>
                  <td className="px-3 py-2 text-gray-300">₹{item.mrp}</td>
                  <td className="px-3 py-2 text-gray-300">{item.quantity}</td>
                  <td className="px-3 py-2 font-semibold text-green-400">₹{item.subtotal?.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Totals */}
        <div className="bg-gray-800 rounded-xl p-4 space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-gray-400">Subtotal (MRP)</span>
            <span className="text-gray-200">₹{rawSubtotal.toFixed(2)}</span>
          </div>

          {hasDiscount && (
            <>
              <div className="flex justify-between text-green-400 font-semibold">
                <span className="flex items-center gap-2">
                  Discount
                  <span className="badge bg-green-900/40 text-green-400 text-xs">
                    {bill.discountType === 'percent' ? `${bill.discountValue}%` : 'Fixed'}
                  </span>
                  {bill.discountApprovedBy && (
                    <span className="badge bg-blue-900/40 text-blue-400 text-xs">🔐 Admin approved</span>
                  )}
                </span>
                <span>−₹{Number(bill.discountAmount).toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">After Discount</span>
                <span className="text-gray-200">₹{Number(bill.subtotal).toFixed(2)}</span>
              </div>
            </>
          )}

          <div className="flex justify-between">
            <span className="text-gray-400">GST ({bill.gstRate}%)</span>
            <span className="text-gray-200">₹{bill.gstAmount?.toFixed(2)}</span>
          </div>
          <div className="flex justify-between font-black text-base border-t border-gray-700 pt-2">
            <span className="text-gray-100">Total Amount</span>
            <span className="text-amber-400">₹{bill.totalAmount?.toFixed(2)}</span>
          </div>
        </div>

        <p className="text-center text-xs text-gray-600 mt-6">
          Thank you for your purchase! Please drink responsibly. 🍷
        </p>
      </div>
    </div>
  );
}
