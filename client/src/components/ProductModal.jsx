import { useState, useEffect } from 'react';
import api from '../utils/api';
import toast from 'react-hot-toast';

const CATEGORIES = ['Wine', 'Whisky', 'Scotch', 'Beer', 'Vodka', 'Rum', 'Gin', 'Brandy', 'Tequila', 'Other'];
const VOLUMES = ['180ml', '375ml', '500ml', '650ml', '750ml', '1L', '1.5L', '2L'];

const empty = {
  name: '', category: 'Whisky', brand: '', mrp: '', costPrice: '', stock: '', volume: '750ml',
  barcode: '', lowStockThreshold: 10, description: '',
};

export default function ProductModal({ product, onClose, onSave }) {
  const [form, setForm] = useState(product || empty);
  const [loading, setLoading] = useState(false);
  const isEdit = !!product;

  useEffect(() => {
    setForm(product || empty);
  }, [product]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (isEdit) {
        await api.put(`/products/${product._id}`, form);
        toast.success('Product updated!');
      } else {
        await api.post('/products', form);
        toast.success('Product added!');
      }
      onSave();
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save product');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in">
      <div className="bg-gray-900 border border-gray-700 rounded-2xl w-full max-w-lg shadow-2xl animate-bounce-in max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-gray-900 flex items-center justify-between p-6 pb-4 border-b border-gray-800">
          <h2 className="text-xl font-bold text-amber-400">
            {isEdit ? '✏️ Edit Product' : '➕ Add Product'}
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-red-400 text-xl">✕</button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="label">Product Name *</label>
              <input className="input" name="name" value={form.name} onChange={handleChange} placeholder="e.g. Royal Stag" required />
            </div>

            <div>
              <label className="label">Brand *</label>
              <input className="input" name="brand" value={form.brand} onChange={handleChange} placeholder="e.g. Seagram's" required />
            </div>

            <div>
              <label className="label">Category *</label>
              <select className="input" name="category" value={form.category} onChange={handleChange} required>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>

            <div>
              <label className="label">MRP (₹) *</label>
              <input className="input" name="mrp" type="number" min="0" step="0.01" value={form.mrp} onChange={handleChange} placeholder="e.g. 750" required />
            </div>

            <div>
              <label className="label">Stock Quantity *</label>
              <input className="input" name="stock" type="number" min="0" value={form.stock} onChange={handleChange} placeholder="e.g. 50" required />
            </div>

            <div>
              <label className="label">Volume *</label>
              <select className="input" name="volume" value={form.volume} onChange={handleChange}>
                {VOLUMES.map((v) => <option key={v} value={v}>{v}</option>)}
              </select>
            </div>

            <div>
              <label className="label">Cost Price (₹)</label>
              <input className="input" name="costPrice" type="number" min="0" step="0.01" value={form.costPrice} onChange={handleChange} placeholder="e.g. 600" />
            </div>

            <div>
              <label className="label">Low Stock Threshold</label>
              <input className="input" name="lowStockThreshold" type="number" min="0" value={form.lowStockThreshold} onChange={handleChange} />
            </div>

            <div className="col-span-2">
              <label className="label">Barcode *</label>
              <input className="input" name="barcode" value={form.barcode} onChange={handleChange} placeholder="e.g. 8901234567890" required />
            </div>

            <div className="col-span-2">
              <label className="label">Description</label>
              <textarea className="input resize-none" name="description" rows={2} value={form.description} onChange={handleChange} placeholder="Optional notes..." />
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary flex-1">Cancel</button>
            <button type="submit" disabled={loading} className="btn-primary flex-1">
              {loading ? '⏳ Saving...' : isEdit ? '💾 Update' : '➕ Add Product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
