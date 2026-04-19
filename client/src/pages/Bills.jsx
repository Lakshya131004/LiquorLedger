import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../utils/api';
import toast from 'react-hot-toast';
import { generateBillPDF } from '../utils/pdfGenerator';
import InvoicePrint from '../components/InvoicePrint';

const fmt  = (n) => `₹${Number(n || 0).toFixed(2)}`;
const PAGE_SIZE = 15;

const METHOD_BADGE = {
  cash:  'bg-green-900/40 text-green-400',
  card:  'bg-blue-900/40 text-blue-400',
  upi:   'bg-purple-900/40 text-purple-400',
  split: 'bg-amber-900/40 text-amber-400',
};

export default function Bills() {
  const navigate = useNavigate();

  /* ── filters ─────────────────────────── */
  const today = new Date().toISOString().slice(0, 10);
  const [startDate, setStartDate] = useState('');
  const [endDate,   setEndDate]   = useState('');
  const [search,    setSearch]    = useState('');
  const [methodFilter, setMethodFilter] = useState('all');

  /* ── data ────────────────────────────── */
  const [bills,      setBills]      = useState([]);
  const [total,      setTotal]      = useState(0);
  const [page,       setPage]       = useState(1);
  const [loading,    setLoading]    = useState(false);
  const [stats,      setStats]      = useState(null);

  /* ── invoice modal ───────────────────── */
  const [selectedBill, setSelectedBill] = useState(null);

  /* ── fetch ───────────────────────────── */
  const fetchBills = useCallback(async (pg = 1) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: pg, limit: PAGE_SIZE });
      if (startDate) params.append('startDate', startDate);
      if (endDate)   params.append('endDate',   endDate);
      const { data } = await api.get(`/bill?${params}`);
      if (data.success) {
        // client-side filter for search + method (server doesn't support these yet)
        let rows = data.data || [];
        if (search.trim()) {
          const q = search.toLowerCase();
          rows = rows.filter(
            (b) =>
              b.billNumber?.toLowerCase().includes(q) ||
              b.customerName?.toLowerCase().includes(q) ||
              b.customerPhone?.includes(q)
          );
        }
        if (methodFilter !== 'all') {
          rows = rows.filter((b) => b.paymentMethod === methodFilter);
        }
        setBills(rows);
        setTotal(data.pagination?.total || rows.length);

        // derive quick stats from current page
        const s = rows.reduce(
          (acc, b) => ({
            sales:       acc.sales       + (b.totalAmount   || 0),
            gst:         acc.gst         + (b.gstAmount     || 0),
            discount:    acc.discount    + (b.discountAmount || 0),
            count:       acc.count       + 1,
          }),
          { sales: 0, gst: 0, discount: 0, count: 0 }
        );
        setStats(s);
      }
    } catch {
      toast.error('Failed to load bills');
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate, search, methodFilter]);

  useEffect(() => {
    setPage(1);
    fetchBills(1);
  }, [startDate, endDate, search, methodFilter]);

  const handlePageChange = (p) => {
    setPage(p);
    fetchBills(p);
  };

  const handleViewInvoice = async (bill) => {
    // fetch full bill if we only have a summary row
    if (!bill.items) {
      try {
        const { data } = await api.get(`/bill/${bill._id}`);
        setSelectedBill(data.data);
      } catch { toast.error('Could not load bill'); }
    } else {
      setSelectedBill(bill);
    }
  };

  const totalPages = Math.ceil(total / PAGE_SIZE);

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 animate-fade-in">

      {/* Page header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-black text-gray-100">🧾 All Bills</h1>
          <p className="text-gray-500 text-sm">View, search, and print every invoice</p>
        </div>
        <span className="badge bg-amber-900/30 text-amber-400">{total} bills</span>
      </div>

      {/* ── Stats strip ─────────────────────────── */}
      {stats && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {[
            { label: 'Total Sales',    value: fmt(stats.sales),    icon: '💰', color: 'text-green-400'  },
            { label: 'Transactions',   value: stats.count,         icon: '🧾', color: 'text-blue-400'   },
            { label: 'GST Collected',  value: fmt(stats.gst),      icon: '📋', color: 'text-purple-400' },
            { label: 'Total Discount', value: fmt(stats.discount), icon: '🏷️', color: 'text-amber-400'  },
          ].map((s) => (
            <div key={s.label} className="card flex items-center gap-4 py-3">
              <span className="text-2xl">{s.icon}</span>
              <div>
                <p className={`text-lg font-black ${s.color}`}>{s.value}</p>
                <p className="text-xs text-gray-500">{s.label}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── Filters ─────────────────────────────── */}
      <div className="card mb-6">
        <div className="flex flex-wrap gap-3 items-end">
          {/* Search */}
          <div className="relative flex-1 min-w-48">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm">🔍</span>
            <input
              className="input pl-9"
              placeholder="Bill no., customer name, phone…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          {/* Date range */}
          <div className="flex items-center gap-2">
            <div>
              <label className="label text-xs mb-1">From</label>
              <input type="date" className="input py-1.5 text-sm" max={today} value={startDate} onChange={(e) => setStartDate(e.target.value)} />
            </div>
            <span className="text-gray-600 mt-5">–</span>
            <div>
              <label className="label text-xs mb-1">To</label>
              <input type="date" className="input py-1.5 text-sm" max={today} value={endDate}   onChange={(e) => setEndDate(e.target.value)} />
            </div>
          </div>

          {/* Payment method filter */}
          <div>
            <label className="label text-xs mb-1">Payment</label>
            <select
              className="input py-1.5 text-sm"
              value={methodFilter}
              onChange={(e) => setMethodFilter(e.target.value)}
            >
              <option value="all">All Methods</option>
              <option value="cash">💵 Cash</option>
              <option value="card">💳 Card</option>
              <option value="upi">📱 UPI</option>
              <option value="split">⚡ Split</option>
            </select>
          </div>

          {/* Clear */}
          {(startDate || endDate || search || methodFilter !== 'all') && (
            <button
              onClick={() => { setStartDate(''); setEndDate(''); setSearch(''); setMethodFilter('all'); }}
              className="btn-secondary py-1.5 px-3 text-sm mt-5"
            >
              ✕ Clear
            </button>
          )}
        </div>
      </div>

      {/* ── Bills table ─────────────────────────── */}
      <div className="card p-0 overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-16">
            <div className="w-8 h-8 border-2 border-amber-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : bills.length === 0 ? (
          <div className="text-center py-16 text-gray-500">
            <p className="text-4xl mb-2">📭</p>
            <p>No bills found</p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="table-header">
                  <tr>
                    {['Bill No.', 'Date & Time', 'Customer', 'Items', 'Subtotal', 'Discount', 'GST', 'Total', 'Payment', 'Cashier', 'Actions'].map((h) => (
                      <th key={h} className="px-3 py-2.5 text-left text-xs font-medium whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {bills.map((b) => {
                    const isSplit     = b.payments && b.payments.length > 1;
                    const hasDiscount = (b.discountAmount || 0) > 0;
                    const rawSubtotal = (b.subtotal || 0) + (b.discountAmount || 0);

                    return (
                      <tr key={b._id} className="table-row">
                        {/* Bill number */}
                        <td className="px-3 py-3">
                          <button
                            onClick={() => navigate(`/bill/${b._id}`)}
                            className="font-mono text-xs text-amber-400 hover:text-amber-300 hover:underline"
                          >
                            {b.billNumber}
                          </button>
                        </td>

                        {/* Date & time */}
                        <td className="px-3 py-3 text-gray-400 text-xs whitespace-nowrap">
                          <p>{new Date(b.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</p>
                          <p className="text-gray-600">{new Date(b.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</p>
                        </td>

                        {/* Customer */}
                        <td className="px-3 py-3 text-gray-300 text-xs">
                          {b.customerName ? (
                            <>
                              <p>{b.customerName}</p>
                              {b.customerPhone && <p className="text-gray-600">{b.customerPhone}</p>}
                            </>
                          ) : (
                            <span className="text-gray-600">—</span>
                          )}
                        </td>

                        {/* Items count */}
                        <td className="px-3 py-3 text-center">
                          <span className="badge bg-gray-700 text-gray-300">{b.items?.length ?? '—'}</span>
                        </td>

                        {/* Subtotal (raw MRP) */}
                        <td className="px-3 py-3 text-gray-300 whitespace-nowrap">{fmt(rawSubtotal)}</td>

                        {/* Discount */}
                        <td className="px-3 py-3 whitespace-nowrap">
                          {hasDiscount ? (
                            <div className="text-green-400 text-xs font-semibold">
                              <p>−{fmt(b.discountAmount)}</p>
                              <p className="text-gray-600">
                                {b.discountType === 'percent' ? `${b.discountValue}%` : 'Fixed'}
                                {b.discountApprovedBy ? ' 🔐' : ''}
                              </p>
                            </div>
                          ) : (
                            <span className="text-gray-600 text-xs">—</span>
                          )}
                        </td>

                        {/* GST */}
                        <td className="px-3 py-3 text-purple-400 whitespace-nowrap">{fmt(b.gstAmount)}</td>

                        {/* Total */}
                        <td className="px-3 py-3 font-bold text-amber-400 whitespace-nowrap">{fmt(b.totalAmount)}</td>

                        {/* Payment method */}
                        <td className="px-3 py-3">
                          {isSplit ? (
                            <div className="space-y-0.5">
                              <span className={`badge text-xs ${METHOD_BADGE.split}`}>⚡ Split</span>
                              {b.payments.map((p, i) => (
                                <div key={i} className="text-xs text-gray-500">
                                  {p.method.toUpperCase()} ₹{Number(p.amount).toFixed(2)}
                                </div>
                              ))}
                            </div>
                          ) : (
                            <span className={`badge text-xs ${METHOD_BADGE[b.paymentMethod] || 'bg-gray-700 text-gray-300'}`}>
                              {b.paymentMethod}
                            </span>
                          )}
                        </td>

                        {/* Cashier */}
                        <td className="px-3 py-3 text-gray-400 text-xs">{b.createdBy?.name || 'Staff'}</td>

                        {/* Actions */}
                        <td className="px-3 py-3">
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => handleViewInvoice(b)}
                              className="btn-secondary px-2 py-1 text-xs flex items-center gap-1 whitespace-nowrap"
                              title="View / Print Invoice"
                            >
                              🖨️ Invoice
                            </button>
                            <button
                              onClick={async () => {
                                try {
                                  const { data } = await api.get(`/bill/${b._id}`);
                                  generateBillPDF(data.data);
                                  toast.success('PDF downloaded!');
                                } catch { toast.error('Download failed'); }
                              }}
                              className="btn-secondary px-2 py-1 text-xs flex items-center gap-1 whitespace-nowrap"
                              title="Download PDF"
                            >
                              📄
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between px-4 py-3 border-t border-gray-800 text-sm">
                <span className="text-gray-500 text-xs">
                  Page {page} of {totalPages} · {total} total bills
                </span>
                <div className="flex gap-1">
                  <button
                    onClick={() => handlePageChange(page - 1)}
                    disabled={page === 1}
                    className="btn-secondary px-3 py-1 text-xs disabled:opacity-40"
                  >
                    ← Prev
                  </button>
                  {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                    const p = Math.max(1, Math.min(page - 2, totalPages - 4)) + i;
                    return (
                      <button
                        key={p}
                        onClick={() => handlePageChange(p)}
                        className={`px-3 py-1 rounded-lg text-xs font-medium transition-all ${
                          p === page ? 'bg-amber-500 text-gray-950' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
                        }`}
                      >
                        {p}
                      </button>
                    );
                  })}
                  <button
                    onClick={() => handlePageChange(page + 1)}
                    disabled={page === totalPages}
                    className="btn-secondary px-3 py-1 text-xs disabled:opacity-40"
                  >
                    Next →
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Invoice modal */}
      {selectedBill && (
        <InvoicePrint
          bill={selectedBill}
          onClose={() => setSelectedBill(null)}
        />
      )}
    </div>
  );
}
