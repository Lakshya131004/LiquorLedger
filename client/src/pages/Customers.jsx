import { useState, useEffect, useCallback } from 'react';
import api from '../utils/api';
import toast from 'react-hot-toast';
import { useDebounce } from '../hooks/useDebounce';

/* ── Add / Edit Customer Modal ───────────────────────────── */
function CustomerModal({ customer, onSaved, onClose }) {
  const isEdit = !!customer;
  const [form, setForm] = useState({
    name:    customer?.name    || '',
    phone:   customer?.phone   || '',
    email:   customer?.email   || '',
    address: customer?.address || '',
    notes:   customer?.notes   || '',
  });
  const [saving, setSaving] = useState(false);

  const handleChange = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const handleSubmit = async () => {
    if (!form.name.trim() || !form.phone.trim()) {
      toast.error('Name and phone are required'); return;
    }
    setSaving(true);
    try {
      if (isEdit) {
        const { data } = await api.put(`/customers/${customer._id}`, form);
        toast.success('Customer updated');
        onSaved(data.data);
      } else {
        const { data } = await api.post('/customers', form);
        toast.success('Customer created');
        onSaved(data.data);
      }
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in">
      <div className="bg-gray-900 border border-gray-700 rounded-2xl p-6 w-full max-w-md shadow-2xl animate-bounce-in">
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-lg font-bold text-gray-100">
            {isEdit ? '✏️ Edit Customer' : '➕ New Customer'}
          </h3>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-300 text-xl">✕</button>
        </div>

        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Name *</label>
              <input className="input" name="name" placeholder="Full name" value={form.name} onChange={handleChange} autoFocus />
            </div>
            <div>
              <label className="label">Phone *</label>
              <input className="input" name="phone" placeholder="+91 98765 43210" value={form.phone} onChange={handleChange} />
            </div>
          </div>
          <div>
            <label className="label">Email</label>
            <input className="input" name="email" type="email" placeholder="customer@email.com" value={form.email} onChange={handleChange} />
          </div>
          <div>
            <label className="label">Address</label>
            <input className="input" name="address" placeholder="Address" value={form.address} onChange={handleChange} />
          </div>
          <div>
            <label className="label">Notes</label>
            <textarea className="input resize-none" name="notes" rows={2} placeholder="Internal notes…"
              value={form.notes} onChange={handleChange} />
          </div>
        </div>

        <div className="flex gap-3 mt-5">
          <button onClick={onClose} className="btn-secondary flex-1 text-sm">Cancel</button>
          <button onClick={handleSubmit} disabled={saving} className="btn-primary flex-1 text-sm">
            {saving ? '⏳ Saving…' : isEdit ? '💾 Update' : '✅ Create'}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ── Customer Report / Detail Panel ─────────────────────── */
function CustomerReport({ customerId, onClose }) {
  const [data,    setData]    = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get(`/customers/${customerId}/report`)
      .then(({ data: d }) => setData(d.data))
      .catch(() => toast.error('Failed to load report'))
      .finally(() => setLoading(false));
  }, [customerId]);

  if (loading) return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 animate-fade-in">
      <div className="text-gray-400 text-center">
        <div className="w-10 h-10 border-2 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
        Loading report…
      </div>
    </div>
  );

  if (!data) return null;

  const { customer, totalSpent, totalDiscount, totalVisits, totalPointsEarned,
          totalPointsRedeemed, currentPoints, monthlyBreakdown, recentBills } = data;

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in">
      <div className="bg-gray-900 border border-gray-700 rounded-2xl w-full max-w-3xl shadow-2xl flex flex-col max-h-[92vh] animate-bounce-in">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-800 shrink-0">
          <div>
            <h3 className="text-lg font-bold text-gray-100">{customer.name}</h3>
            <p className="text-xs text-gray-500">{customer.phone}{customer.email ? ` · ${customer.email}` : ''}</p>
          </div>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-300 text-xl">✕</button>
        </div>

        <div className="overflow-y-auto p-6 space-y-6">

          {/* Stats strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'Total Spent',    value: `₹${totalSpent.toLocaleString('en-IN')}`,    color: 'text-amber-400' },
              { label: 'Total Visits',   value: totalVisits,                                   color: 'text-green-400' },
              { label: 'Current Points', value: `${currentPoints} pts`,                       color: 'text-indigo-400' },
              { label: 'Total Discount', value: `₹${totalDiscount.toLocaleString('en-IN')}`, color: 'text-green-400' },
            ].map((s) => (
              <div key={s.label} className="bg-gray-800 rounded-xl p-3 text-center">
                <p className={`text-xl font-black ${s.color}`}>{s.value}</p>
                <p className="text-xs text-gray-500 mt-0.5">{s.label}</p>
              </div>
            ))}
          </div>

          {/* Loyalty summary */}
          <div className="bg-indigo-900/20 border border-indigo-800/40 rounded-xl p-4">
            <h4 className="text-sm font-semibold text-indigo-300 mb-3">⭐ Loyalty Points</h4>
            <div className="grid grid-cols-3 gap-4 text-center text-sm">
              <div>
                <p className="text-xl font-black text-indigo-400">{totalPointsEarned}</p>
                <p className="text-xs text-gray-500 mt-0.5">Total Earned</p>
              </div>
              <div>
                <p className="text-xl font-black text-purple-400">{totalPointsRedeemed}</p>
                <p className="text-xs text-gray-500 mt-0.5">Total Redeemed</p>
              </div>
              <div>
                <p className="text-xl font-black text-green-400">{currentPoints}</p>
                <p className="text-xs text-gray-500 mt-0.5">Available</p>
              </div>
            </div>
          </div>

          {/* Monthly breakdown */}
          {monthlyBreakdown.length > 0 && (
            <div>
              <h4 className="text-sm font-semibold text-gray-300 mb-3">📅 Monthly Breakdown</h4>
              <div className="space-y-2">
                {monthlyBreakdown.slice(0, 6).map((m) => (
                  <div key={m.month} className="flex items-center gap-4 bg-gray-800/50 rounded-lg px-4 py-2.5 text-sm">
                    <span className="text-gray-400 w-20 shrink-0">{m.month}</span>
                    <div className="flex-1 bg-gray-700 rounded-full h-1.5">
                      <div
                        className="bg-amber-500 h-1.5 rounded-full"
                        style={{ width: `${Math.min(100, (m.spent / (totalSpent || 1)) * 100 * monthlyBreakdown.length)}%` }}
                      />
                    </div>
                    <span className="text-amber-400 font-semibold w-24 text-right">
                      ₹{m.spent.toLocaleString('en-IN')}
                    </span>
                    <span className="text-gray-500 text-xs w-16 text-right">{m.visits} visit{m.visits !== 1 ? 's' : ''}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Recent bills */}
          {recentBills.length > 0 && (
            <div>
              <h4 className="text-sm font-semibold text-gray-300 mb-3">🧾 Recent Bills</h4>
              <div className="space-y-2">
                {recentBills.slice(0, 10).map((b) => (
                  <div key={b._id} className="flex items-center justify-between bg-gray-800/50 rounded-lg px-4 py-2.5 text-sm">
                    <div>
                      <span className="font-mono text-xs text-amber-400">{b.billNumber}</span>
                      <span className="text-gray-500 text-xs ml-3">
                        {new Date(b.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      {b.pointsEarned > 0 && (
                        <span className="text-xs text-indigo-400">+{b.pointsEarned} pts</span>
                      )}
                      {b.discountAmount > 0 && (
                        <span className="text-xs text-green-400">-₹{b.discountAmount}</span>
                      )}
                      <span className="font-bold text-amber-400">₹{Number(b.totalAmount).toFixed(2)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   MAIN CUSTOMERS PAGE
═══════════════════════════════════════════════════════════ */
export default function Customers() {
  const [customers, setCustomers]   = useState([]);
  const [total, setTotal]           = useState(0);
  const [page, setPage]             = useState(1);
  const [loading, setLoading]       = useState(false);
  const [search, setSearch]         = useState('');
  const debouncedSearch             = useDebounce(search, 400);

  const [showModal, setShowModal]         = useState(false);
  const [editCustomer, setEditCustomer]   = useState(null);
  const [reportId, setReportId]           = useState(null);

  const LIMIT = 15;
  const pages = Math.ceil(total / LIMIT);

  const fetchCustomers = useCallback(async (p = 1, q = '') => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: p, limit: LIMIT });
      if (q.trim()) params.set('q', q.trim());
      const { data } = await api.get(`/customers?${params}`);
      setCustomers(data.data || []);
      setTotal(data.pagination?.total || 0);
    } catch {
      toast.error('Failed to load customers');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchCustomers(1, debouncedSearch); setPage(1); }, [debouncedSearch, fetchCustomers]);
  useEffect(() => { fetchCustomers(page, debouncedSearch); }, [page]); // eslint-disable-line

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Delete customer "${name}"?`)) return;
    try {
      await api.delete(`/customers/${id}`);
      toast.success('Customer deleted');
      fetchCustomers(page, debouncedSearch);
    } catch {
      toast.error('Delete failed');
    }
  };

  const handleSaved = () => fetchCustomers(page, debouncedSearch);

  const openAdd  = () => { setEditCustomer(null); setShowModal(true); };
  const openEdit = (c) => { setEditCustomer(c); setShowModal(true); };

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 animate-fade-in">

      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-black text-gray-100">👥 Customers</h1>
          <p className="text-gray-500 text-sm">CRM — loyalty points, purchase history</p>
        </div>
        <button onClick={openAdd} className="btn-primary flex items-center gap-2">
          ➕ Add Customer
        </button>
      </div>

      {/* Search */}
      <div className="card mb-4">
        <div className="relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">🔍</span>
          <input
            className="input pl-10"
            placeholder="Search by name, phone, or email…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
        {[
          { label: 'Total Customers', value: total, icon: '👥' },
          { label: 'Showing',         value: customers.length, icon: '📋' },
        ].map((s) => (
          <div key={s.label} className="card py-3 text-center">
            <p className="text-2xl font-black text-amber-400">{s.icon} {s.value}</p>
            <p className="text-xs text-gray-500 mt-1">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Table */}
      <div className="card p-0 overflow-hidden">
        {loading ? (
          <div className="py-16 text-center text-gray-500">
            <div className="w-8 h-8 border-2 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            Loading…
          </div>
        ) : customers.length === 0 ? (
          <div className="py-16 text-center text-gray-600">
            <p className="text-4xl mb-3">👥</p>
            <p>{search ? 'No customers match your search' : 'No customers yet. Add one to get started.'}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="table-header">
                <tr>
                  {['Customer', 'Phone', 'Email', 'Points', 'Total Spent', 'Visits', 'Actions'].map((h) => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-medium">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {customers.map((c) => (
                  <tr key={c._id} className="table-row">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-gray-100">{c.name}</p>
                      {c.address && <p className="text-xs text-gray-500 truncate max-w-[160px]">{c.address}</p>}
                    </td>
                    <td className="px-4 py-3 text-gray-300 text-sm font-mono">{c.phone}</td>
                    <td className="px-4 py-3 text-gray-400 text-sm">{c.email || '—'}</td>
                    <td className="px-4 py-3">
                      <span className={`badge ${c.loyaltyPoints > 0 ? 'bg-indigo-900/40 text-indigo-300' : 'bg-gray-800 text-gray-500'}`}>
                        ⭐ {c.loyaltyPoints}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-semibold text-amber-400">
                      ₹{Number(c.totalSpent || 0).toLocaleString('en-IN')}
                    </td>
                    <td className="px-4 py-3 text-gray-400 text-sm">{c.totalVisits || 0}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setReportId(c._id)}
                          className="text-xs px-2.5 py-1 bg-gray-700 hover:bg-indigo-700 text-gray-300 hover:text-white rounded-lg transition-colors"
                          title="View spending report"
                        >
                          📊 Report
                        </button>
                        <button
                          onClick={() => openEdit(c)}
                          className="text-xs px-2.5 py-1 bg-gray-700 hover:bg-amber-700 text-gray-300 hover:text-white rounded-lg transition-colors"
                          title="Edit customer"
                        >
                          ✏️
                        </button>
                        <button
                          onClick={() => handleDelete(c._id, c.name)}
                          className="text-xs px-2.5 py-1 bg-gray-700 hover:bg-red-900 text-gray-300 hover:text-red-400 rounded-lg transition-colors"
                          title="Delete customer"
                        >
                          🗑️
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pagination */}
      {pages > 1 && (
        <div className="flex items-center justify-center gap-2 mt-4">
          <button
            disabled={page === 1}
            onClick={() => setPage((p) => p - 1)}
            className="btn-secondary text-sm px-3 py-1.5 disabled:opacity-40"
          >← Prev</button>
          {Array.from({ length: Math.min(pages, 7) }, (_, i) => i + 1).map((p) => (
            <button
              key={p}
              onClick={() => setPage(p)}
              className={`w-8 h-8 rounded-lg text-sm font-medium transition-all ${
                p === page ? 'bg-amber-500 text-gray-950' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
              }`}
            >{p}</button>
          ))}
          <button
            disabled={page === pages}
            onClick={() => setPage((p) => p + 1)}
            className="btn-secondary text-sm px-3 py-1.5 disabled:opacity-40"
          >Next →</button>
        </div>
      )}

      {showModal && (
        <CustomerModal
          customer={editCustomer}
          onSaved={handleSaved}
          onClose={() => { setShowModal(false); setEditCustomer(null); }}
        />
      )}

      {reportId && (
        <CustomerReport customerId={reportId} onClose={() => setReportId(null)} />
      )}
    </div>
  );
}
