import { useState, useEffect } from 'react';
import api from '../utils/api';

export default function LowStockBanner() {
  const [lowStockItems, setLowStockItems] = useState([]);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    api.get('/reports/low-stock')
      .then(({ data }) => setLowStockItems(data.data || []))
      .catch(() => {});
  }, []);

  if (dismissed || lowStockItems.length === 0) return null;

  return (
    <div className="bg-amber-900/30 border border-amber-600/50 rounded-xl p-4 mb-6 animate-slide-in">
      <div className="flex items-start justify-between">
        <div className="flex items-start gap-3">
          <span className="text-2xl animate-pulse-slow">⚠️</span>
          <div>
            <p className="font-semibold text-amber-400">Low Stock Alert</p>
            <p className="text-sm text-gray-400 mt-0.5">
              {lowStockItems.length} product{lowStockItems.length > 1 ? 's' : ''} running low on stock
            </p>
            <div className="flex flex-wrap gap-2 mt-2">
              {lowStockItems.slice(0, 5).map((p) => (
                <span key={p._id} className="badge bg-red-900/50 text-red-300 border border-red-700/50">
                  {p.name} ({p.stock} left)
                </span>
              ))}
              {lowStockItems.length > 5 && (
                <span className="badge bg-gray-800 text-gray-400">+{lowStockItems.length - 5} more</span>
              )}
            </div>
          </div>
        </div>
        <button
          onClick={() => setDismissed(true)}
          className="text-gray-500 hover:text-gray-300 transition-colors ml-4"
        >
          ✕
        </button>
      </div>
    </div>
  );
}
