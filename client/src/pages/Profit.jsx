import { useState, useEffect, useRef } from 'react';
import api from '../utils/api';
import toast from 'react-hot-toast';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, LineChart, Line, Legend,
} from 'recharts';

// Count-up animation hook
const useCountUp = (target, duration = 1200, prefix = '₹') => {
  const [value, setValue] = useState(0);
  const rafRef = useRef(null);

  useEffect(() => {
    if (target === 0) { setValue(0); return; }
    const start = performance.now();
    const animate = (now) => {
      const elapsed = now - start;
      const progress = Math.min(elapsed / duration, 1);
      // Ease-out cubic
      const ease = 1 - Math.pow(1 - progress, 3);
      setValue(Math.floor(ease * target));
      if (progress < 1) rafRef.current = requestAnimationFrame(animate);
      else setValue(target);
    };
    rafRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafRef.current);
  }, [target, duration]);

  return `${prefix}${value.toLocaleString('en-IN')}`;
};

// Stat card with count-up
const StatCard = ({ label, value, icon, color, sub, prefix = '₹' }) => {
  const displayed = useCountUp(value, 1200, prefix);
  return (
    <div className={`card flex items-start gap-4 border-l-4 ${color} animate-slide-in`}>
      <span className="text-3xl mt-0.5">{icon}</span>
      <div>
        <p className="text-2xl font-black text-gray-100">{displayed}</p>
        <p className="text-sm font-medium text-gray-400">{label}</p>
        {sub && <p className="text-xs text-gray-600 mt-0.5">{sub}</p>}
      </div>
    </div>
  );
};

const RANGE_OPTS = [
  { value: 'today', label: 'Today' },
  { value: 'week', label: 'This Week' },
  { value: 'month', label: 'This Month' },
  { value: 'custom', label: 'Custom Date' },
];

const fmt = (n) => `₹${Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;

export default function Profit() {
  const [range, setRange] = useState('today');
  const [customDate, setCustomDate] = useState(new Date().toISOString().slice(0, 10));
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);

  const fetchProfit = async () => {
    setLoading(true);
    try {
      const params = range === 'custom'
        ? `?range=custom&date=${customDate}`
        : `?range=${range}`;
      const res = await api.get(`/reports/profit${params}`);
      setData(res.data.data);
    } catch {
      toast.error('Failed to load profit data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchProfit(); }, [range]);

  const profitMarginColor = (margin) => {
    if (margin >= 25) return 'text-green-400';
    if (margin >= 15) return 'text-amber-400';
    return 'text-red-400';
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-black text-gray-100 flex items-center gap-2">
            💹 Profit Dashboard
          </h1>
          <p className="text-gray-500 text-sm">Track earnings and margins across all products</p>
        </div>
        <button onClick={fetchProfit} className="btn-secondary flex items-center gap-2 text-sm">
          🔄 Refresh
        </button>
      </div>

      {/* Range selector */}
      <div className="flex flex-wrap items-center gap-3 mb-6">
        <div className="flex gap-1 bg-gray-900 p-1.5 rounded-xl border border-gray-800">
          {RANGE_OPTS.map((opt) => (
            <button
              key={opt.value}
              onClick={() => setRange(opt.value)}
              className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${
                range === opt.value ? 'bg-amber-500 text-gray-950' : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
        {range === 'custom' && (
          <div className="flex items-center gap-2 animate-slide-in">
            <input
              type="date"
              className="input w-44"
              value={customDate}
              max={new Date().toISOString().slice(0, 10)}
              onChange={(e) => setCustomDate(e.target.value)}
            />
            <button onClick={fetchProfit} className="btn-primary px-4 py-2 text-sm">Go</button>
          </div>
        )}
      </div>

      {loading ? (
        <div className="flex justify-center items-center py-24">
          <div className="w-10 h-10 border-2 border-amber-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : data ? (
        <div className="space-y-6">
          {/* Summary stat cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              label="Total Profit"
              value={Math.round(data.totalProfit)}
              icon="💰"
              color="border-green-500"
              sub={`From ${data.totalTransactions} bills`}
            />
            <StatCard
              label="Total Revenue"
              value={Math.round(data.totalRevenue)}
              icon="📈"
              color="border-blue-500"
            />
            <div className="card flex items-start gap-4 border-l-4 border-amber-500 animate-slide-in">
              <span className="text-3xl mt-0.5">📊</span>
              <div>
                <p className={`text-2xl font-black ${profitMarginColor(data.profitMargin)}`}>
                  {data.profitMargin}%
                </p>
                <p className="text-sm font-medium text-gray-400">Profit Margin</p>
                <p className="text-xs text-gray-600 mt-0.5">
                  {data.profitMargin >= 25 ? '🟢 Excellent' : data.profitMargin >= 15 ? '🟡 Good' : '🔴 Low'}
                </p>
              </div>
            </div>
            <StatCard
              label="Transactions"
              value={data.totalTransactions}
              icon="🧾"
              color="border-purple-500"
              prefix=""
            />
          </div>

          {/* Charts row */}
          {data.dailyTrend?.length > 0 && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Profit vs Revenue bar chart */}
              <div className="card animate-fade-in">
                <h3 className="font-bold text-gray-200 mb-4">📊 Profit vs Revenue</h3>
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart data={data.dailyTrend} margin={{ top: 5, right: 10, left: 10, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                    <XAxis dataKey="_id" stroke="#9ca3af" tick={{ fontSize: 11 }} />
                    <YAxis stroke="#9ca3af" tick={{ fontSize: 11 }} tickFormatter={(v) => `₹${v}`} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151', borderRadius: '8px' }}
                      formatter={(v, name) => [`₹${v.toFixed(2)}`, name === 'revenue' ? 'Revenue' : 'Profit']}
                    />
                    <Legend formatter={(v) => v === 'revenue' ? 'Revenue' : 'Profit'} />
                    <Bar dataKey="revenue" fill="#3b82f6" radius={[3, 3, 0, 0]} opacity={0.7} />
                    <Bar dataKey="profit" fill="#22c55e" radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Profit trend line chart */}
              <div className="card animate-fade-in">
                <h3 className="font-bold text-gray-200 mb-4">📈 Profit Trend</h3>
                <ResponsiveContainer width="100%" height={240}>
                  <LineChart data={data.dailyTrend}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                    <XAxis dataKey="_id" stroke="#9ca3af" tick={{ fontSize: 11 }} />
                    <YAxis stroke="#9ca3af" tick={{ fontSize: 11 }} tickFormatter={(v) => `₹${v}`} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151', borderRadius: '8px' }}
                      formatter={(v) => [`₹${v.toFixed(2)}`, 'Profit']}
                    />
                    <Line type="monotone" dataKey="profit" stroke="#22c55e" strokeWidth={2.5} dot={{ fill: '#22c55e', r: 4 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* Top profit products table */}
          {data.topProfitProducts?.length > 0 && (
            <div className="card p-0 overflow-hidden animate-fade-in">
              <div className="px-5 py-3 border-b border-gray-800 flex items-center justify-between">
                <h3 className="font-bold text-gray-200">🏆 Top Profitable Products</h3>
                <span className="badge bg-green-900/40 text-green-400">{data.topProfitProducts.length} products</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="table-header">
                    <tr>
                      {['#', 'Product', 'Category', 'MRP', 'Cost Price', 'Margin/Unit', 'Units Sold', 'Revenue', 'Profit'].map((h) => (
                        <th key={h} className="px-4 py-2.5 text-left text-xs font-medium">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {data.topProfitProducts.map((p, i) => {
                      const margin = p.mrp > 0 ? (((p.mrp - p.costPrice) / p.mrp) * 100).toFixed(1) : 0;
                      const isTop = i === 0;
                      const isHighMargin = Number(margin) >= 25;
                      return (
                        <tr
                          key={p.name}
                          className={`table-row animate-fade-in ${isTop ? 'bg-green-900/10' : isHighMargin ? 'bg-amber-900/5' : ''}`}
                        >
                          <td className="px-4 py-3">
                            <span className={`font-bold ${isTop ? 'text-amber-400' : 'text-gray-500'}`}>
                              {isTop ? '🥇' : `#${i + 1}`}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-medium text-gray-100">{p.name}</p>
                          </td>
                          <td className="px-4 py-3">
                            <span className="badge bg-gray-700 text-gray-300">{p.category}</span>
                          </td>
                          <td className="px-4 py-3 text-gray-300">{fmt(p.mrp)}</td>
                          <td className="px-4 py-3 text-gray-400">{fmt(p.costPrice)}</td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <span className={`font-semibold ${isHighMargin ? 'text-green-400' : 'text-amber-400'}`}>
                                {fmt(p.mrp - p.costPrice)}
                              </span>
                              <span className={`badge text-xs ${isHighMargin ? 'bg-green-900/40 text-green-400' : 'bg-amber-900/40 text-amber-400'}`}>
                                {margin}%
                              </span>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-blue-400 font-semibold">{p.unitsSold}</td>
                          <td className="px-4 py-3 text-gray-300">{fmt(p.revenue)}</td>
                          <td className="px-4 py-3">
                            <span className="font-black text-green-400">{fmt(p.profit)}</span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  {/* Footer total row */}
                  <tfoot className="bg-gray-800">
                    <tr>
                      <td colSpan={7} className="px-4 py-2.5 text-xs text-gray-500 font-medium uppercase">Total</td>
                      <td className="px-4 py-2.5 font-bold text-gray-200">
                        {fmt(data.topProfitProducts.reduce((s, p) => s + p.revenue, 0))}
                      </td>
                      <td className="px-4 py-2.5 font-black text-green-400">
                        {fmt(data.topProfitProducts.reduce((s, p) => s + p.profit, 0))}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          )}

          {/* No data */}
          {data.totalTransactions === 0 && (
            <div className="card text-center py-16 text-gray-500">
              <p className="text-4xl mb-3">📭</p>
              <p className="text-lg font-medium">No sales data for this period</p>
              <p className="text-sm mt-1">Try selecting a different date range</p>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
