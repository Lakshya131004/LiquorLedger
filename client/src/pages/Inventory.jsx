import { useState, useEffect, useCallback } from 'react';
import api from '../utils/api';
import toast from 'react-hot-toast';
import { useDebounce } from '../hooks/useDebounce';
import ProductModal from '../components/ProductModal';
import LowStockBanner from '../components/LowStockBanner';

const CATEGORY_COLORS = {
  Wine: 'bg-red-900/40 text-red-300',
  Whisky: 'bg-amber-900/40 text-amber-300',
  Scotch: 'bg-yellow-900/40 text-yellow-300',
  Beer: 'bg-green-900/40 text-green-300',
  Vodka: 'bg-blue-900/40 text-blue-300',
  Rum: 'bg-orange-900/40 text-orange-300',
  Gin: 'bg-teal-900/40 text-teal-300',
  Brandy: 'bg-purple-900/40 text-purple-300',
  Tequila: 'bg-lime-900/40 text-lime-300',
  Other: 'bg-gray-700 text-gray-300',
};

export default function Inventory() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [modalProduct, setModalProduct] = useState(null); // null=closed, {}=add, product=edit
  const [showModal, setShowModal] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [stats, setStats] = useState({ total: 0, lowStock: 0, outOfStock: 0, totalValue: 0 });

  const debouncedSearch = useDebounce(search, 400);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      let data;
      if (debouncedSearch.trim()) {
        const res = await api.get(`/products/search?q=${encodeURIComponent(debouncedSearch)}`);
        data = res.data.data;
      } else {
        const params = categoryFilter ? `?category=${categoryFilter}` : '';
        const res = await api.get(`/products${params}`);
        data = res.data.data;
      }
      setProducts(data);
      setStats({
        total: data.length,
        lowStock: data.filter((p) => p.stock <= p.lowStockThreshold && p.stock > 0).length,
        outOfStock: data.filter((p) => p.stock === 0).length,
        totalValue: data.reduce((s, p) => s + p.mrp * p.stock, 0),
      });
    } catch {
      toast.error('Failed to load products');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, categoryFilter]);

  useEffect(() => { fetchProducts(); }, [fetchProducts]);

  const handleDelete = async (id) => {
    try {
      await api.delete(`/products/${id}`);
      toast.success('Product deleted');
      setDeleteConfirm(null);
      fetchProducts();
    } catch {
      toast.error('Failed to delete');
    }
  };

  const openAdd = () => { setModalProduct(null); setShowModal(true); };
  const openEdit = (p) => { setModalProduct(p); setShowModal(true); };

  const CATEGORIES = ['Wine', 'Whisky', 'Scotch', 'Beer', 'Vodka', 'Rum', 'Gin', 'Brandy', 'Tequila', 'Other'];

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-black text-gray-100">Inventory</h1>
          <p className="text-gray-500 text-sm">Manage your product stock</p>
        </div>
        <button onClick={openAdd} className="btn-primary flex items-center gap-2">
          <span>➕</span> Add Product
        </button>
      </div>

      <LowStockBanner />

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Total Products', value: stats.total, icon: '📦', color: 'text-blue-400' },
          { label: 'Low Stock', value: stats.lowStock, icon: '⚠️', color: 'text-amber-400' },
          { label: 'Out of Stock', value: stats.outOfStock, icon: '❌', color: 'text-red-400' },
          { label: 'Inventory Value', value: `₹${stats.totalValue.toLocaleString('en-IN')}`, icon: '💰', color: 'text-green-400' },
        ].map((s) => (
          <div key={s.label} className="card flex items-center gap-4">
            <span className="text-3xl">{s.icon}</span>
            <div>
              <p className={`text-xl font-black ${s.color}`}>{s.value}</p>
              <p className="text-xs text-gray-500">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">🔍</span>
          <input
            className="input pl-10"
            placeholder="Search by name, brand, barcode..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            autoFocus
          />
        </div>
        <select
          className="input sm:w-48"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
        >
          <option value="">All Categories</option>
          {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      {/* Table */}
      <div className="card p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="table-header">
              <tr>
                {['Product', 'Category', 'Brand', 'Volume', 'MRP', 'Cost', 'Margin', 'Stock', 'Barcode', 'Actions'].map((h) => (
                  <th key={h} className="px-4 py-3 text-left font-medium">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={10} className="text-center py-16 text-gray-500">
                  <div className="flex flex-col items-center gap-2">
                    <div className="w-8 h-8 border-2 border-amber-500 border-t-transparent rounded-full animate-spin" />
                    Loading products...
                  </div>
                </td></tr>
              ) : products.length === 0 ? (
                <tr><td colSpan={10} className="text-center py-16 text-gray-500">
                  <p className="text-4xl mb-2">📦</p>
                  <p>No products found</p>
                </td></tr>
              ) : products.map((p) => {
                const isLow = p.stock <= p.lowStockThreshold && p.stock > 0;
                const isOut = p.stock === 0;
                return (
                  <tr key={p._id} className={`table-row animate-fade-in ${isOut ? 'bg-red-900/10' : isLow ? 'bg-amber-900/10' : ''}`}>
                    <td className="px-4 py-3">
                      <p className="font-medium text-gray-100">{p.name}</p>
                      {p.description && <p className="text-xs text-gray-500 truncate max-w-[150px]">{p.description}</p>}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`badge ${CATEGORY_COLORS[p.category] || 'bg-gray-700 text-gray-300'}`}>
                        {p.category}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-300">{p.brand}</td>
                    <td className="px-4 py-3 text-gray-400 text-sm">{p.volume}</td>
                    <td className="px-4 py-3 font-semibold text-green-400">₹{p.mrp.toLocaleString('en-IN')}</td>
                    <td className="px-4 py-3 text-gray-400">
                      {p.costPrice > 0 ? `₹${p.costPrice.toLocaleString('en-IN')}` : <span className="text-gray-700">—</span>}
                    </td>
                    <td className="px-4 py-3">
                      {p.costPrice > 0 ? (() => {
                        const margin = (((p.mrp - p.costPrice) / p.mrp) * 100).toFixed(1);
                        return (
                          <span className={`badge ${Number(margin) >= 25 ? 'bg-green-900/40 text-green-400' : Number(margin) >= 15 ? 'bg-amber-900/40 text-amber-400' : 'bg-red-900/40 text-red-400'}`}>
                            {margin}%
                          </span>
                        );
                      })() : <span className="text-gray-700 text-xs">—</span>}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`badge ${isOut ? 'bg-red-900/50 text-red-300' : isLow ? 'bg-amber-900/50 text-amber-300' : 'bg-green-900/50 text-green-300'}`}>
                        {isOut ? '❌ Out' : isLow ? `⚠️ ${p.stock}` : `✅ ${p.stock}`}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-500 text-xs font-mono">{p.barcode}</td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        <button onClick={() => openEdit(p)} className="text-xs px-3 py-1.5 bg-amber-900/30 hover:bg-amber-900/50 text-amber-400 rounded-lg transition-colors">
                          Edit
                        </button>
                        <button onClick={() => setDeleteConfirm(p)} className="text-xs px-3 py-1.5 bg-red-900/30 hover:bg-red-900/50 text-red-400 rounded-lg transition-colors">
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Product Modal */}
      {showModal && (
        <ProductModal
          product={modalProduct}
          onClose={() => setShowModal(false)}
          onSave={fetchProducts}
        />
      )}

      {/* Delete Confirm */}
      {deleteConfirm && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 animate-fade-in">
          <div className="bg-gray-900 border border-gray-700 rounded-2xl p-6 max-w-sm w-full mx-4 animate-bounce-in">
            <h3 className="text-lg font-bold text-red-400 mb-2">🗑️ Delete Product?</h3>
            <p className="text-gray-400 text-sm mb-4">
              Are you sure you want to delete <strong className="text-gray-200">{deleteConfirm.name}</strong>? This action cannot be undone.
            </p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteConfirm(null)} className="btn-secondary flex-1">Cancel</button>
              <button onClick={() => handleDelete(deleteConfirm._id)} className="btn-danger flex-1">Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
