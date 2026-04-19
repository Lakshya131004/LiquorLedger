import { useState, useEffect, useRef, useCallback } from 'react';
import api from '../utils/api';
import toast from 'react-hot-toast';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useDebounce } from '../hooks/useDebounce';
import BarcodeScanner from '../components/BarcodeScanner';
import InvoicePrint from '../components/InvoicePrint';

/* ── Beep on successful add ─────────────────────────────── */
const successSound = () => {
  try {
    const ctx = new (window.AudioContext || /** @type {any} */ (window).webkitAudioContext)();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.connect(g); g.connect(ctx.destination);
    o.frequency.value = 880; o.type = 'sine';
    g.gain.setValueAtTime(0.3, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
    o.start(); o.stop(ctx.currentTime + 0.3);
  } catch {}
};

const METHOD_ICONS = { cash: '💵', card: '💳', upi: '📱' };

/* ═══════════════════════════════════════════════════════════
   ADMIN APPROVAL MODAL
═══════════════════════════════════════════════════════════ */
function AdminApprovalModal({ onApproved, onCancel }) {
  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState('');

  const handleVerify = async () => {
    if (!email || !password) { setError('Enter admin email and password'); return; }
    setLoading(true); setError('');
    try {
      const { data } = await api.post('/auth/verify-admin', { email, password });
      if (data.success) {
        toast.success(`Approved by ${data.adminName}`);
        onApproved(data.adminId);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Verification failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in">
      <div className="bg-gray-900 border border-amber-700/40 rounded-2xl p-6 w-full max-w-sm shadow-2xl animate-bounce-in">
        <div className="text-center mb-5">
          <div className="text-4xl mb-2">🔐</div>
          <h3 className="text-lg font-black text-amber-400">Admin Approval Required</h3>
          <p className="text-xs text-gray-500 mt-1">Discount above 10% requires admin authorisation</p>
        </div>
        <div className="space-y-3">
          <div>
            <label className="label">Admin Email</label>
            <input className="input" type="email" placeholder="admin@shop.com" value={email}
              onChange={(e) => setEmail(e.target.value)} autoFocus />
          </div>
          <div>
            <label className="label">Admin Password</label>
            <input className="input" type="password" placeholder="••••••••" value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleVerify()} />
          </div>
          {error && (
            <p className="text-xs text-red-400 bg-red-900/20 border border-red-800/50 rounded-lg px-3 py-2">
              ⚠️ {error}
            </p>
          )}
        </div>
        <div className="flex gap-3 mt-5">
          <button onClick={onCancel} className="btn-secondary flex-1 text-sm">Cancel</button>
          <button onClick={handleVerify} disabled={loading} className="btn-primary flex-1 text-sm">
            {loading ? '⏳ Verifying…' : '✅ Approve'}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   MAIN BILLING PAGE
═══════════════════════════════════════════════════════════ */
export default function Billing() {
  const { isAdmin } = useAuth();
  const {
    cart, addToCart, updateQuantity, removeFromCart, clearCart,
    gstRate, setGstRate,
    rawSubtotal, discountAmount,
    discountType,   setDiscountType,
    discountValue,  setDiscountValue,
    discountApprovedBy, setDiscountApprovedBy,
    resetDiscount,
  } = useCart();

  /* ── Product search ──────────────────────────────────── */
  const [search, setSearch]       = useState('');
  const [results, setResults]     = useState([]);
  const [searching, setSearching] = useState(false);
  const searchRef = useRef(null);
  const debouncedSearch = useDebounce(search, 350);

  /* ── Scanner ─────────────────────────────────────────── */
  const [showScanner, setShowScanner] = useState(false);

  /* ── CRM customer ────────────────────────────────────── */
  const [crmSearch, setCrmSearch]         = useState('');
  const [crmResults, setCrmResults]       = useState([]);
  const [crmSearching, setCrmSearching]   = useState(false);
  const [linkedCustomer, setLinkedCustomer] = useState(null);  // full customer object
  const [guestName, setGuestName]         = useState('');
  const [guestPhone, setGuestPhone]       = useState('');
  const [pointsToRedeem, setPointsToRedeem] = useState(0);
  const debouncedCrmSearch = useDebounce(crmSearch, 350);

  /* ── Payment state ───────────────────────────────────── */
  const [payMode, setPayMode] = useState('single');
  const [singleMethod, setSingleMethod] = useState('cash');
  const [splitPayments, setSplitPayments] = useState([
    { method: 'cash', amount: '' },
    { method: 'upi',  amount: '' },
  ]);

  /* ── Discount state ──────────────────────────────────── */
  const [showDiscountPanel, setShowDiscountPanel] = useState(false);
  const [pendingDiscountType,  setPendingDiscountType]  = useState('fixed');
  const [pendingDiscountValue, setPendingDiscountValue] = useState('');
  const [showAdminModal, setShowAdminModal] = useState(false);

  /* ── Checkout / Invoice ──────────────────────────────── */
  const [processing, setProcessing]   = useState(false);
  const [lastBill, setLastBill]       = useState(null);
  const [showSuccess, setShowSuccess] = useState(false);
  const [showInvoice, setShowInvoice] = useState(false);

  /* ── Loyalty points preview calc ─────────────────────── */
  // mirrors server-side: max 10% of post-discount subtotal, capped at available points
  const postDiscountSubtotal = rawSubtotal - discountAmount;
  const maxRedeemable = linkedCustomer
    ? Math.min(linkedCustomer.loyaltyPoints, Math.floor(postDiscountSubtotal / 100))
    : 0;
  const clampedRedeem  = Math.min(Math.floor(pointsToRedeem), maxRedeemable);
  const pointsDiscount = clampedRedeem * 10;                         // 1 pt = ₹10
  const previewBase    = parseFloat((postDiscountSubtotal - pointsDiscount).toFixed(2));
  const previewGst     = parseFloat((previewBase * gstRate / 100).toFixed(2));
  const previewTotal   = parseFloat((previewBase + previewGst).toFixed(2));

  /* ── Keyboard shortcuts ──────────────────────────────── */
  useEffect(() => {
    searchRef.current?.focus();
    const handler = (e) => {
      if (e.key === 'F2') { e.preventDefault(); searchRef.current?.focus(); }
      if (e.key === 'F5') { e.preventDefault(); setShowScanner(true); }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  /* ── Product search effect ───────────────────────────── */
  useEffect(() => {
    if (!debouncedSearch.trim()) { setResults([]); return; }
    setSearching(true);
    api.get(`/products/search?q=${encodeURIComponent(debouncedSearch)}`)
      .then(({ data }) => setResults(data.data || []))
      .catch(() => toast.error('Search failed'))
      .finally(() => setSearching(false));
  }, [debouncedSearch]);

  /* ── CRM customer search effect ─────────────────────── */
  useEffect(() => {
    if (!debouncedCrmSearch.trim()) { setCrmResults([]); return; }
    setCrmSearching(true);
    api.get(`/customers/search?phone=${encodeURIComponent(debouncedCrmSearch)}`)
      .then(({ data }) => setCrmResults(data.data || []))
      .catch(() => {})
      .finally(() => setCrmSearching(false));
  }, [debouncedCrmSearch]);

  /* ── Auto-fill split amounts when total changes ──────── */
  useEffect(() => {
    if (payMode === 'split') {
      setSplitPayments((prev) => {
        const second = Math.max(0, previewTotal - (parseFloat(prev[0].amount) || 0));
        return [prev[0], { ...prev[1], amount: second > 0 ? second.toFixed(2) : '' }];
      });
    }
  }, [previewTotal, payMode]);

  /* ── Handlers ────────────────────────────────────────── */
  const handleBarcodeScanned = useCallback(async (barcode) => {
    setShowScanner(false);
    try {
      const { data } = await api.get(`/products/barcode/${barcode}`);
      if (data.success) { addToCart(data.data, 1); toast.success(`Added: ${data.data.name}`); successSound(); }
    } catch { toast.error(`Product not found for barcode: ${barcode}`); }
  }, [addToCart]);

  const handleAddProduct = (product) => {
    if (product.stock === 0) { toast.error('Out of stock!'); return; }
    const inCart = cart.find((i) => i._id === product._id);
    if (inCart && inCart.quantity >= product.stock) {
      toast.error(`Only ${product.stock} units available`); return;
    }
    addToCart(product, 1);
    successSound();
    setSearch(''); setResults([]);
    searchRef.current?.focus();
  };

  const handleSelectCustomer = (customer) => {
    setLinkedCustomer(customer);
    setCrmSearch('');
    setCrmResults([]);
    setPointsToRedeem(0);
  };

  const handleUnlinkCustomer = () => {
    setLinkedCustomer(null);
    setCrmSearch('');
    setCrmResults([]);
    setPointsToRedeem(0);
  };

  /* ── Discount helpers ────────────────────────────────── */
  const STAFF_DISCOUNT_LIMIT_PCT = 10;

  const exceedsStaffLimit = (type, val) => {
    if (type === 'percent') return val > STAFF_DISCOUNT_LIMIT_PCT;
    if (rawSubtotal > 0) return val > (rawSubtotal * STAFF_DISCOUNT_LIMIT_PCT) / 100;
    return false;
  };

  const handleApplyDiscount = () => {
    const val = parseFloat(pendingDiscountValue);
    if (!val || val <= 0) { toast.error('Enter a valid discount value'); return; }
    if (pendingDiscountType === 'percent' && val > 100) { toast.error('Percentage cannot exceed 100%'); return; }
    if (pendingDiscountType === 'fixed'   && val > rawSubtotal) { toast.error('Discount cannot exceed subtotal'); return; }

    const needsApproval = !isAdmin && exceedsStaffLimit(pendingDiscountType, val);
    if (needsApproval) {
      setShowAdminModal(true);
    } else {
      setDiscountType(pendingDiscountType);
      setDiscountValue(val);
      setShowDiscountPanel(false);
      toast.success('Discount applied!');
    }
  };

  const handleAdminApproved = (adminId) => {
    setDiscountApprovedBy(adminId);
    setDiscountType(pendingDiscountType);
    setDiscountValue(parseFloat(pendingDiscountValue));
    setShowAdminModal(false);
    setShowDiscountPanel(false);
    toast.success('Discount applied with admin approval!');
  };

  const handleRemoveDiscount = () => {
    resetDiscount();
    setPendingDiscountValue('');
    setPendingDiscountType('fixed');
  };

  /* ── Split payment helpers ───────────────────────────── */
  const updateSplitMethod = (idx, method) => {
    setSplitPayments((prev) => prev.map((p, i) => i === idx ? { ...p, method } : p));
  };

  const updateSplitAmount = (idx, amount) => {
    setSplitPayments((prev) => {
      const updated = prev.map((p, i) => i === idx ? { ...p, amount } : p);
      const entered = parseFloat(amount) || 0;
      const other   = Math.max(0, parseFloat((previewTotal - entered).toFixed(2)));
      return updated.map((p, i) => i === (idx === 0 ? 1 : 0) ? { ...p, amount: other > 0 ? String(other) : '' } : p);
    });
  };

  const splitTotal = splitPayments.reduce((s, p) => s + (parseFloat(p.amount) || 0), 0);
  const splitValid  = Math.abs(splitTotal - previewTotal) < 0.5;

  /* ── Checkout ────────────────────────────────────────── */
  const handleCheckout = async () => {
    if (cart.length === 0) { toast.error('Cart is empty'); return; }

    if (payMode === 'split' && !splitValid) {
      toast.error(`Split amounts (₹${splitTotal.toFixed(2)}) must equal total (₹${previewTotal.toFixed(2)})`);
      return;
    }

    setProcessing(true);
    try {
      const payments = payMode === 'split'
        ? splitPayments.map((p) => ({ method: p.method, amount: parseFloat(parseFloat(p.amount).toFixed(2)) }))
        : [{ method: singleMethod, amount: previewTotal }];

      const { data } = await api.post('/bill', {
        items: cart.map((i) => ({ productId: i._id, quantity: i.quantity })),
        gstRate,
        payments,
        discountType,
        discountValue,
        discountApprovedBy,
        customerId:     linkedCustomer?._id || null,
        pointsToRedeem: clampedRedeem,
        customerName:   linkedCustomer?.name  || guestName,
        customerPhone:  linkedCustomer?.phone || guestPhone,
      });

      if (data.success) {
        successSound();
        setLastBill(data.data);
        setShowSuccess(true);
        clearCart();
        setLinkedCustomer(null);
        setGuestName(''); setGuestPhone('');
        setPointsToRedeem(0);
        setSingleMethod('cash');
        setPayMode('single');
        setSplitPayments([{ method: 'cash', amount: '' }, { method: 'upi', amount: '' }]);
        setTimeout(() => { setShowSuccess(false); setShowInvoice(true); }, 2500);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Checkout failed');
    } finally {
      setProcessing(false);
    }
  };

  /* ═══════════════════════════════════════════════════════
     RENDER
  ═══════════════════════════════════════════════════════ */
  return (
    <div className="max-w-7xl mx-auto px-4 py-6 animate-fade-in">
      {/* Page header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-black text-gray-100">POS Billing</h1>
          <p className="text-gray-500 text-sm">F2 = Search · F5 = Barcode scan</p>
        </div>
        <span className="badge bg-amber-900/30 text-amber-400">{cart.length} items in cart</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">

        {/* ── LEFT: Search + Cart ─────────────────────── */}
        <div className="lg:col-span-3 space-y-4">

          {/* Search bar */}
          <div className="card">
            <div className="flex gap-2">
              <div className="relative flex-1">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">🔍</span>
                <input
                  ref={searchRef}
                  className="input pl-10"
                  placeholder="Search product by name, brand, or barcode…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <button
                onClick={() => setShowScanner(true)}
                className="btn-secondary px-4 flex items-center gap-1.5 whitespace-nowrap"
                title="Scan barcode (F5)"
              >
                📷 Scan
              </button>
            </div>

            {(results.length > 0 || searching) && (
              <div className="mt-3 border border-gray-700 rounded-xl overflow-hidden animate-slide-in">
                {searching ? (
                  <div className="p-4 text-center text-gray-500 text-sm">Searching…</div>
                ) : results.map((p) => (
                  <button
                    key={p._id}
                    onClick={() => handleAddProduct(p)}
                    disabled={p.stock === 0}
                    className="w-full flex items-center justify-between px-4 py-3 hover:bg-gray-800 border-b border-gray-800 last:border-0 transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-left"
                  >
                    <div>
                      <p className="font-medium text-gray-100">{p.name}</p>
                      <p className="text-xs text-gray-500">{p.brand} · {p.volume} · {p.category}</p>
                    </div>
                    <div className="text-right ml-4 shrink-0">
                      <p className="font-bold text-amber-400">₹{p.mrp}</p>
                      <p className={`text-xs ${p.stock === 0 ? 'text-red-400' : p.stock <= 10 ? 'text-amber-400' : 'text-gray-500'}`}>
                        {p.stock === 0 ? 'Out of stock' : `Stock: ${p.stock}`}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Cart table */}
          <div className="card p-0 overflow-hidden">
            <div className="px-4 py-3 border-b border-gray-800 flex items-center justify-between">
              <h3 className="font-bold text-gray-200">🛒 Cart Items</h3>
              {cart.length > 0 && (
                <button onClick={clearCart} className="text-xs text-red-400 hover:text-red-300">Clear all</button>
              )}
            </div>
            {cart.length === 0 ? (
              <div className="py-16 text-center text-gray-600">
                <p className="text-4xl mb-2">🛒</p>
                <p>Cart is empty. Search and add products.</p>
              </div>
            ) : (
              <table className="w-full">
                <thead className="table-header">
                  <tr>
                    {['Product', 'MRP', 'Qty', 'Subtotal', ''].map((h) => (
                      <th key={h} className="px-4 py-2 text-left text-xs font-medium">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {cart.map((item) => (
                    <tr key={item._id} className="table-row animate-fade-in">
                      <td className="px-4 py-3">
                        <p className="font-medium text-gray-100 text-sm">{item.name}</p>
                        <p className="text-xs text-gray-500">{item.volume} · {item.category}</p>
                      </td>
                      <td className="px-4 py-3 text-green-400 font-semibold">₹{item.mrp}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => item.quantity > 1 ? updateQuantity(item._id, item.quantity - 1) : removeFromCart(item._id)}
                            className="w-7 h-7 bg-gray-700 hover:bg-gray-600 rounded text-sm flex items-center justify-center"
                          >−</button>
                          <span className="w-8 text-center text-sm font-bold">{item.quantity}</span>
                          <button
                            onClick={() => item.quantity < item.stock ? updateQuantity(item._id, item.quantity + 1) : toast.error('Max stock reached')}
                            className="w-7 h-7 bg-gray-700 hover:bg-gray-600 rounded text-sm flex items-center justify-center"
                          >+</button>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-bold text-amber-400">₹{(item.mrp * item.quantity).toFixed(2)}</td>
                      <td className="px-4 py-3">
                        <button onClick={() => removeFromCart(item._id)} className="text-red-400 hover:text-red-300 text-lg">×</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* ── RIGHT: Summary panel ─────────────────────── */}
        <div className="lg:col-span-2 space-y-4">

          {/* ── CRM CUSTOMER SECTION ── */}
          <div className="card space-y-3">
            <h3 className="font-bold text-gray-200">👤 Customer</h3>

            {linkedCustomer ? (
              /* Linked customer card */
              <div className="bg-indigo-900/20 border border-indigo-700/40 rounded-xl p-3 animate-slide-in">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="font-semibold text-indigo-300">{linkedCustomer.name}</p>
                    <p className="text-xs text-gray-400">{linkedCustomer.phone}</p>
                    {linkedCustomer.email && <p className="text-xs text-gray-500">{linkedCustomer.email}</p>}
                  </div>
                  <button onClick={handleUnlinkCustomer} className="text-gray-500 hover:text-red-400 text-sm ml-2">✕</button>
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <span className="badge bg-indigo-900/40 text-indigo-300">
                    ⭐ {linkedCustomer.loyaltyPoints} pts available
                  </span>
                  <span className="text-xs text-gray-500">
                    +{Math.floor(previewTotal / 100)} pts on this bill
                  </span>
                </div>

                {/* Points redemption */}
                {linkedCustomer.loyaltyPoints > 0 && maxRedeemable > 0 && (
                  <div className="mt-3 pt-3 border-t border-indigo-700/30 space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-xs text-gray-400">Redeem points (max {maxRedeemable})</label>
                      <span className="text-xs text-green-400 font-semibold">
                        {clampedRedeem > 0 ? `-₹${pointsDiscount}` : '₹0 off'}
                      </span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max={maxRedeemable}
                      value={Math.min(pointsToRedeem, maxRedeemable)}
                      onChange={(e) => setPointsToRedeem(Number(e.target.value))}
                      className="w-full accent-indigo-500"
                    />
                    <div className="flex gap-2">
                      <input
                        type="number"
                        min="0"
                        max={maxRedeemable}
                        className="input text-sm py-1.5 flex-1"
                        placeholder="0"
                        value={pointsToRedeem || ''}
                        onChange={(e) => {
                          const v = Math.min(Math.max(0, parseInt(e.target.value) || 0), maxRedeemable);
                          setPointsToRedeem(v);
                        }}
                      />
                      <button
                        onClick={() => setPointsToRedeem(maxRedeemable)}
                        className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs rounded-lg transition-colors"
                      >
                        Max
                      </button>
                      {pointsToRedeem > 0 && (
                        <button
                          onClick={() => setPointsToRedeem(0)}
                          className="px-3 py-1.5 bg-gray-700 hover:bg-gray-600 text-gray-300 text-xs rounded-lg transition-colors"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              /* Search / guest entry */
              <div className="space-y-2">
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm">🔍</span>
                  <input
                    className="input pl-9 text-sm"
                    placeholder="Search CRM customer by name or phone…"
                    value={crmSearch}
                    onChange={(e) => { setCrmSearch(e.target.value); setLinkedCustomer(null); }}
                  />
                </div>

                {(crmResults.length > 0 || crmSearching) && (
                  <div className="border border-gray-700 rounded-xl overflow-hidden animate-slide-in">
                    {crmSearching ? (
                      <div className="p-3 text-center text-gray-500 text-xs">Searching…</div>
                    ) : crmResults.map((c) => (
                      <button
                        key={c._id}
                        onClick={() => handleSelectCustomer(c)}
                        className="w-full flex items-center justify-between px-3 py-2.5 hover:bg-gray-800 border-b border-gray-800 last:border-0 transition-colors text-left"
                      >
                        <div>
                          <p className="text-sm font-medium text-gray-100">{c.name}</p>
                          <p className="text-xs text-gray-500">{c.phone}</p>
                        </div>
                        <span className="badge bg-indigo-900/40 text-indigo-300 text-xs shrink-0 ml-2">
                          ⭐ {c.loyaltyPoints}
                        </span>
                      </button>
                    ))}
                    {!crmSearching && crmResults.length === 0 && crmSearch.trim() && (
                      <div className="p-3 text-center text-gray-500 text-xs">No customer found</div>
                    )}
                  </div>
                )}

                {/* Guest name/phone */}
                <div className="grid grid-cols-2 gap-2">
                  <input className="input text-sm" placeholder="Guest name" value={guestName}
                    onChange={(e) => setGuestName(e.target.value)} />
                  <input className="input text-sm" placeholder="Phone (optional)" value={guestPhone}
                    onChange={(e) => setGuestPhone(e.target.value)} />
                </div>
                <p className="text-xs text-gray-600">Search above to link a CRM customer and earn/redeem loyalty points</p>
              </div>
            )}
          </div>

          {/* Bill summary */}
          <div className="card space-y-4">
            <h3 className="font-bold text-gray-200">🧾 Bill Summary</h3>

            {/* GST rate */}
            <div className="flex items-center justify-between text-sm">
              <label className="text-gray-400">GST Rate (%)</label>
              <input
                type="number" min="0" max="100"
                className="input w-24 text-center py-1.5 text-sm"
                value={gstRate}
                onChange={(e) => setGstRate(Number(e.target.value))}
              />
            </div>

            {/* ── DISCOUNT SECTION ── */}
            <div className="border border-gray-800 rounded-xl overflow-hidden">
              <div className="flex items-center justify-between px-3 py-2.5 bg-gray-800/50">
                <span className="text-sm font-medium text-gray-300">🏷️ Discount</span>
                {discountType === 'none' ? (
                  <button
                    onClick={() => setShowDiscountPanel(!showDiscountPanel)}
                    className="text-xs text-amber-400 hover:text-amber-300 font-medium"
                  >
                    {showDiscountPanel ? '✕ Cancel' : '+ Add Discount'}
                  </button>
                ) : (
                  <button onClick={handleRemoveDiscount} className="text-xs text-red-400 hover:text-red-300">
                    ✕ Remove
                  </button>
                )}
              </div>

              {discountType !== 'none' && (
                <div className="px-3 py-2 flex items-center justify-between bg-green-900/20 animate-slide-in">
                  <div className="flex items-center gap-2">
                    <span className="text-green-400 text-sm">✅</span>
                    <span className="text-sm text-green-300 font-medium">
                      {discountType === 'fixed' ? `₹${discountValue} off` : `${discountValue}% off`}
                    </span>
                    {discountApprovedBy && (
                      <span className="badge bg-blue-900/40 text-blue-400 text-xs">Admin approved</span>
                    )}
                  </div>
                  <span className="text-green-400 font-bold text-sm">-₹{discountAmount.toFixed(2)}</span>
                </div>
              )}

              {showDiscountPanel && discountType === 'none' && (
                <div className="px-3 py-3 space-y-3 border-t border-gray-800 animate-slide-in">
                  <div className="grid grid-cols-2 gap-2">
                    {['fixed', 'percent'].map((t) => (
                      <button
                        key={t}
                        onClick={() => setPendingDiscountType(t)}
                        className={`py-1.5 rounded-lg text-xs font-semibold capitalize transition-all ${
                          pendingDiscountType === t ? 'bg-amber-500 text-gray-950' : 'bg-gray-700 text-gray-400 hover:bg-gray-600'
                        }`}
                      >
                        {t === 'fixed' ? '₹ Fixed Amount' : '% Percentage'}
                      </button>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm">
                        {pendingDiscountType === 'fixed' ? '₹' : '%'}
                      </span>
                      <input
                        className="input pl-7 text-sm"
                        type="number" min="0"
                        placeholder={pendingDiscountType === 'fixed' ? 'e.g. 50' : 'e.g. 10'}
                        value={pendingDiscountValue}
                        onChange={(e) => setPendingDiscountValue(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleApplyDiscount()}
                      />
                    </div>
                    <button onClick={handleApplyDiscount} className="btn-primary px-3 text-sm whitespace-nowrap">
                      Apply
                    </button>
                  </div>
                  {!isAdmin && (
                    <p className="text-xs text-amber-600 flex items-center gap-1">
                      🔐 Discounts above 10% require admin approval
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Totals breakdown */}
            <div className="space-y-2 py-3 border-y border-gray-800 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-400">Subtotal (MRP)</span>
                <span className="text-gray-300">₹{rawSubtotal.toFixed(2)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between animate-slide-in">
                  <span className="text-green-400">
                    Discount ({discountType === 'percent' ? `${discountValue}%` : 'Fixed'})
                  </span>
                  <span className="text-green-400 font-semibold">−₹{discountAmount.toFixed(2)}</span>
                </div>
              )}
              {clampedRedeem > 0 && (
                <div className="flex justify-between animate-slide-in">
                  <span className="text-indigo-400">Points Redeemed ({clampedRedeem} pts × ₹10)</span>
                  <span className="text-indigo-400 font-semibold">−₹{pointsDiscount.toFixed(2)}</span>
                </div>
              )}
              {(discountAmount > 0 || clampedRedeem > 0) && (
                <div className="flex justify-between">
                  <span className="text-gray-400">After Discounts</span>
                  <span className="text-gray-200">₹{previewBase.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-gray-400">GST ({gstRate}%)</span>
                <span className="text-gray-300">₹{previewGst.toFixed(2)}</span>
              </div>
            </div>

            <div className="flex justify-between items-center">
              <span className="font-bold text-gray-200 text-lg">Total</span>
              <span className="font-black text-amber-400 text-2xl">₹{previewTotal.toFixed(2)}</span>
            </div>

            {/* ── PAYMENT METHOD ── */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="label mb-0">Payment Method</label>
                <div className="flex gap-1 bg-gray-800 p-0.5 rounded-lg text-xs">
                  {['single', 'split'].map((m) => (
                    <button
                      key={m}
                      onClick={() => setPayMode(m)}
                      className={`px-3 py-1 rounded-md font-medium capitalize transition-all ${
                        payMode === m ? 'bg-amber-500 text-gray-950' : 'text-gray-400 hover:text-gray-200'
                      }`}
                    >
                      {m === 'split' ? '⚡ Split' : '● Single'}
                    </button>
                  ))}
                </div>
              </div>

              {payMode === 'single' && (
                <div className="grid grid-cols-3 gap-2 animate-fade-in">
                  {['cash', 'card', 'upi'].map((m) => (
                    <button
                      key={m}
                      onClick={() => setSingleMethod(m)}
                      className={`py-2.5 rounded-lg text-sm font-medium capitalize transition-all ${
                        singleMethod === m ? 'bg-amber-500 text-gray-950' : 'bg-gray-700 text-gray-400 hover:bg-gray-600'
                      }`}
                    >
                      {METHOD_ICONS[m]} {m}
                    </button>
                  ))}
                </div>
              )}

              {payMode === 'split' && (
                <div className="space-y-2 animate-slide-in">
                  {splitPayments.map((sp, idx) => (
                    <div key={idx} className="flex gap-2 items-center">
                      <span className="text-xs text-gray-500 w-4 shrink-0">{idx + 1}.</span>
                      <div className="flex gap-1">
                        {['cash', 'card', 'upi'].map((m) => (
                          <button
                            key={m}
                            onClick={() => updateSplitMethod(idx, m)}
                            className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
                              sp.method === m ? 'bg-amber-500 text-gray-950' : 'bg-gray-700 text-gray-400 hover:bg-gray-600'
                            }`}
                          >
                            {METHOD_ICONS[m]}
                          </button>
                        ))}
                      </div>
                      <div className="relative flex-1">
                        <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-500 text-xs">₹</span>
                        <input
                          className="input pl-6 text-sm py-1.5"
                          type="number" min="0" placeholder="0.00"
                          value={sp.amount}
                          onChange={(e) => updateSplitAmount(idx, e.target.value)}
                        />
                      </div>
                      <span className="text-xs text-gray-600 capitalize shrink-0 w-8">{sp.method}</span>
                    </div>
                  ))}
                  <div className={`flex justify-between text-xs px-1 pt-1 border-t border-gray-800 ${splitValid ? 'text-green-400' : 'text-red-400'}`}>
                    <span>{splitValid ? '✅ Amounts balanced' : `⚠️ Remaining: ₹${(previewTotal - splitTotal).toFixed(2)}`}</span>
                    <span>₹{splitTotal.toFixed(2)} / ₹{previewTotal.toFixed(2)}</span>
                  </div>
                </div>
              )}
            </div>

            {/* Checkout button */}
            <button
              onClick={handleCheckout}
              disabled={cart.length === 0 || processing || (payMode === 'split' && !splitValid)}
              className="btn-primary w-full py-3 text-base flex items-center justify-center gap-2"
            >
              {processing
                ? <><div className="w-4 h-4 border-2 border-gray-950 border-t-transparent rounded-full animate-spin" /> Processing…</>
                : <><span>✅</span> Checkout ₹{previewTotal.toFixed(2)}</>
              }
            </button>
          </div>
        </div>
      </div>

      {/* Modals */}
      {showScanner && (
        <BarcodeScanner onScan={handleBarcodeScanned} onClose={() => setShowScanner(false)} />
      )}

      {showAdminModal && (
        <AdminApprovalModal
          onApproved={handleAdminApproved}
          onCancel={() => setShowAdminModal(false)}
        />
      )}

      {/* Success animation */}
      {showSuccess && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 animate-fade-in">
          <div className="text-center animate-bounce-in">
            <div className="relative w-32 h-32 mx-auto mb-6">
              <div className="absolute inset-0 rounded-full border-4 border-green-500 animate-ping opacity-30" />
              <div className="absolute inset-0 rounded-full border-4 border-green-500" />
              <div className="absolute inset-0 flex items-center justify-center text-6xl">✅</div>
            </div>
            <h2 className="text-3xl font-black text-green-400 mb-2">Bill Created!</h2>
            <p className="text-gray-400 text-lg font-mono">{lastBill?.billNumber}</p>
            <p className="text-amber-400 text-2xl font-black mt-3">₹{lastBill?.totalAmount?.toFixed(2)}</p>
            {lastBill?.pointsEarned > 0 && (
              <p className="text-indigo-400 text-sm mt-2">+{lastBill.pointsEarned} loyalty points earned!</p>
            )}
            <p className="text-gray-600 text-sm mt-4 animate-pulse">Opening invoice preview…</p>
          </div>
        </div>
      )}

      {/* Invoice preview */}
      {showInvoice && lastBill && (
        <InvoicePrint
          bill={lastBill}
          onClose={() => { setShowInvoice(false); setLastBill(null); }}
        />
      )}
    </div>
  );
}
