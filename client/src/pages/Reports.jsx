import { useState, useEffect } from 'react';
import api from '../utils/api';
import toast from 'react-hot-toast';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts';

const fmt = (n) => `₹${Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;

export default function Reports() {
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().slice(0, 10));
  const [dailyData, setDailyData] = useState(null);
  const [summaryData, setSummaryData] = useState([]);
  const [lowStock, setLowStock] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('daily');

  useEffect(() => {
    fetchDailyReport();
    fetchSummary();
    fetchLowStock();
  }, []);

  useEffect(() => {
    if (activeTab === 'daily') fetchDailyReport();
  }, [selectedDate]);

  const fetchDailyReport = async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/reports/daily?date=${selectedDate}`);
      setDailyData(data.data);
    } catch {
      toast.error('Failed to load daily report');
    } finally {
      setLoading(false);
    }
  };

  const fetchSummary = async () => {
    try {
      const { data } = await api.get('/reports/summary');
      setSummaryData(data.data || []);
    } catch {}
  };

  const fetchLowStock = async () => {
    try {
      const { data } = await api.get('/reports/low-stock');
      setLowStock(data.data || []);
    } catch {}
  };

  const tabs = [
    { id: 'daily', label: 'Daily Report', icon: '📅' },
    { id: 'trend', label: 'Sales Trend', icon: '📈' },
    { id: 'lowstock', label: 'Low Stock', icon: '⚠️' },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 animate-fade-in">
      <div className="mb-6">
        <h1 className="text-2xl font-black text-gray-100">Reports & Analytics</h1>
        <p className="text-gray-500 text-sm">Business insights and performance metrics</p>
      </div>

      {/* Tab navigation */}
      <div className="flex gap-2 mb-6 bg-gray-900 p-1.5 rounded-xl border border-gray-800 w-fit">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              activeTab === tab.id ? 'bg-amber-500 text-gray-950' : 'text-gray-400 hover:text-gray-200'
            }`}
          >
            {tab.icon} {tab.label}
          </button>
        ))}
      </div>

      {/* Daily Report Tab */}
      {activeTab === 'daily' && (
        <div className="space-y-6 animate-fade-in">
          {/* Date picker */}
          <div className="flex items-center gap-3">
            <input
              type="date"
              className="input w-48"
              value={selectedDate}
              max={new Date().toISOString().slice(0, 10)}
              onChange={(e) => setSelectedDate(e.target.value)}
            />
            <button onClick={fetchDailyReport} className="btn-primary px-4 py-2">Refresh</button>
          </div>

          {loading ? (
            <div className="flex justify-center py-16">
              <div className="w-8 h-8 border-2 border-amber-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : dailyData ? (
            <>
              {/* Summary cards */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: 'Total Sales', value: fmt(dailyData.totalSales), icon: '💰', color: 'text-green-400' },
                  { label: 'Transactions', value: dailyData.totalTransactions, icon: '🧾', color: 'text-blue-400' },
                  { label: 'GST Collected', value: fmt(dailyData.totalGST), icon: '📋', color: 'text-purple-400' },
                  { label: 'Avg Bill Value', value: dailyData.totalTransactions > 0 ? fmt(dailyData.totalSales / dailyData.totalTransactions) : '₹0', icon: '📊', color: 'text-amber-400' },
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

              {/* Top products */}
              {dailyData.topProducts?.length > 0 && (
                <div className="card">
                  <h3 className="font-bold text-gray-200 mb-4">🏆 Top Selling Products</h3>
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="table-header">
                        <tr>
                          <th className="px-4 py-2 text-left text-xs">#</th>
                          <th className="px-4 py-2 text-left text-xs">Product</th>
                          <th className="px-4 py-2 text-left text-xs">Units Sold</th>
                          <th className="px-4 py-2 text-left text-xs">Revenue</th>
                        </tr>
                      </thead>
                      <tbody>
                        {dailyData.topProducts.map((p, i) => (
                          <tr key={p.name} className="table-row">
                            <td className="px-4 py-2 text-amber-400 font-bold">#{i + 1}</td>
                            <td className="px-4 py-2 text-gray-200">{p.name}</td>
                            <td className="px-4 py-2">
                              <span className="badge bg-blue-900/40 text-blue-300">{p.quantity} units</span>
                            </td>
                            <td className="px-4 py-2 text-green-400 font-semibold">{fmt(p.revenue)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Bills list */}
              {dailyData.bills?.length > 0 && (
                <div className="card">
                  <h3 className="font-bold text-gray-200 mb-4">🧾 Bills ({dailyData.bills.length})</h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="table-header">
                        <tr>
                          {['Bill No.', 'Time', 'Items', 'Subtotal', 'GST', 'Total', 'Payment'].map((h) => (
                            <th key={h} className="px-3 py-2 text-left text-xs font-medium">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {dailyData.bills.map((b) => (
                          <tr key={b._id} className="table-row">
                            <td className="px-3 py-2 font-mono text-xs text-amber-400">{b.billNumber}</td>
                            <td className="px-3 py-2 text-gray-400">{new Date(b.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</td>
                            <td className="px-3 py-2 text-gray-300">{b.items.length}</td>
                            <td className="px-3 py-2 text-gray-300">{fmt(b.subtotal)}</td>
                            <td className="px-3 py-2 text-purple-400">{fmt(b.gstAmount)}</td>
                            <td className="px-3 py-2 font-bold text-green-400">{fmt(b.totalAmount)}</td>
                            <td className="px-3 py-2">
                              <span className="badge bg-gray-700 text-gray-300 capitalize">{b.paymentMethod}</span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {dailyData.totalTransactions === 0 && (
                <div className="card text-center py-12 text-gray-500">
                  <p className="text-4xl mb-2">📭</p>
                  <p>No transactions on this date</p>
                </div>
              )}
            </>
          ) : null}
        </div>
      )}

      {/* Sales Trend Tab */}
      {activeTab === 'trend' && (
        <div className="space-y-6 animate-fade-in">
          <div className="card">
            <h3 className="font-bold text-gray-200 mb-4">📈 Sales Trend (Last 7 Days)</h3>
            {summaryData.length === 0 ? (
              <div className="text-center py-12 text-gray-500">No data available</div>
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={summaryData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                  <XAxis dataKey="_id" stroke="#9ca3af" tick={{ fontSize: 12 }} />
                  <YAxis stroke="#9ca3af" tick={{ fontSize: 12 }} tickFormatter={(v) => `₹${v}`} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151', borderRadius: '8px' }}
                    formatter={(v) => [`₹${v.toFixed(2)}`, 'Sales']}
                  />
                  <Bar dataKey="totalSales" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>

          <div className="card">
            <h3 className="font-bold text-gray-200 mb-4">📊 Transaction Count</h3>
            {summaryData.length === 0 ? (
              <div className="text-center py-12 text-gray-500">No data available</div>
            ) : (
              <ResponsiveContainer width="100%" height={250}>
                <LineChart data={summaryData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                  <XAxis dataKey="_id" stroke="#9ca3af" tick={{ fontSize: 12 }} />
                  <YAxis stroke="#9ca3af" tick={{ fontSize: 12 }} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151', borderRadius: '8px' }}
                  />
                  <Line type="monotone" dataKey="transactions" stroke="#a78bfa" strokeWidth={2} dot={{ fill: '#a78bfa' }} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* Summary table */}
          <div className="card p-0 overflow-hidden">
            <div className="px-4 py-3 border-b border-gray-800">
              <h3 className="font-bold text-gray-200">Sales Summary</h3>
            </div>
            <table className="w-full text-sm">
              <thead className="table-header">
                <tr>
                  {['Date', 'Transactions', 'Total Sales', 'GST'].map((h) => (
                    <th key={h} className="px-4 py-2 text-left text-xs font-medium">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {summaryData.map((row) => (
                  <tr key={row._id} className="table-row">
                    <td className="px-4 py-2 text-amber-400 font-mono">{row._id}</td>
                    <td className="px-4 py-2 text-blue-400">{row.transactions}</td>
                    <td className="px-4 py-2 text-green-400 font-semibold">{fmt(row.totalSales)}</td>
                    <td className="px-4 py-2 text-purple-400">{fmt(row.totalGST)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Low Stock Tab */}
      {activeTab === 'lowstock' && (
        <div className="animate-fade-in">
          <div className="card p-0 overflow-hidden">
            <div className="px-4 py-3 border-b border-gray-800 flex items-center gap-2">
              <h3 className="font-bold text-gray-200">⚠️ Low Stock Products</h3>
              <span className="badge bg-red-900/40 text-red-300">{lowStock.length} items</span>
            </div>
            {lowStock.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                <p className="text-4xl mb-2">✅</p>
                <p>All products are well stocked!</p>
              </div>
            ) : (
              <table className="w-full text-sm">
                <thead className="table-header">
                  <tr>
                    {['Product', 'Category', 'Brand', 'Volume', 'Current Stock', 'Threshold'].map((h) => (
                      <th key={h} className="px-4 py-2 text-left text-xs font-medium">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {lowStock.map((p) => (
                    <tr key={p._id} className={`table-row ${p.stock === 0 ? 'bg-red-900/20' : 'bg-amber-900/10'}`}>
                      <td className="px-4 py-3 font-medium text-gray-100">{p.name}</td>
                      <td className="px-4 py-3 text-gray-400">{p.category}</td>
                      <td className="px-4 py-3 text-gray-400">{p.brand}</td>
                      <td className="px-4 py-3 text-gray-400">{p.volume}</td>
                      <td className="px-4 py-3">
                        <span className={`badge ${p.stock === 0 ? 'bg-red-900/50 text-red-300' : 'bg-amber-900/50 text-amber-300'}`}>
                          {p.stock === 0 ? '❌ Out of Stock' : `⚠️ ${p.stock} units`}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-gray-500">{p.lowStockThreshold} units</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
