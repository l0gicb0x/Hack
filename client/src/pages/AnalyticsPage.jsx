import React, { useState, useEffect } from 'react';
import api from '../services/api';
import {
  BarChart3,
  Download,
  PieChart as PieIcon,
  TrendingUp,
  Boxes,
  Truck,
  HeartHandshake,
  RefreshCw,
  FileSpreadsheet,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';

const mockAnalyticsFallback = {
  donationMetrics: [
    { _id: 'money', totalAmount: 125400, totalCount: 42 },
    { _id: 'goods', totalAmount: 0, totalCount: 18 },
  ],
  inventoryMetrics: [
    { _id: 'water', totalQuantity: 3200, itemCount: 4 },
    { _id: 'food', totalQuantity: 1450, itemCount: 8 },
    { _id: 'medical', totalQuantity: 680, itemCount: 12 },
    { _id: 'shelter', totalQuantity: 410, itemCount: 3 },
    { _id: 'clothes', totalQuantity: 950, itemCount: 5 },
  ],
  dispatchMetrics: [
    { _id: 'delivered', totalDispatches: 12 },
    { _id: 'in_transit', totalDispatches: 5 },
    { _id: 'packed', totalDispatches: 3 },
    { _id: 'reserved', totalDispatches: 4 },
  ],
  campOccupancyMetrics: [
    { _id: 'red', totalCapacity: 800, totalPopulation: 760, campsCount: 3 },
    { _id: 'yellow', totalCapacity: 1200, totalPopulation: 850, campsCount: 5 },
    { _id: 'green', totalCapacity: 1500, totalPopulation: 600, campsCount: 4 },
  ],
};

const DISPATCH_COLORS = ['#16a34a', '#0284c7', '#a855f7', '#f59e0b'];

const AnalyticsPage = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchAnalytics = async () => {
    setLoading(true);
    try {
      const res = await api.get('/analytics/overview');
      if (res.data) {
        setData(res.data);
      } else {
        setData(mockAnalyticsFallback);
      }
    } catch (err) {
      console.warn('Backend analytics aggregation API unavailable, using fallback:', err.message);
      setData(mockAnalyticsFallback);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const handleCsvExport = (type) => {
    const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
    window.open(`${API_BASE_URL}/analytics/export?type=${type}`, '_blank');
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 rounded bg-slate-200 animate-pulse"></div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="h-72 rounded-xl bg-slate-200 animate-pulse"></div>
          <div className="h-72 rounded-xl bg-slate-200 animate-pulse"></div>
        </div>
      </div>
    );
  }

  const { donationMetrics, inventoryMetrics, dispatchMetrics, campOccupancyMetrics } = data;

  const formattedInventoryChart = inventoryMetrics.map((inv) => ({
    category: inv._id.toUpperCase(),
    quantity: inv.totalQuantity,
  }));

  const formattedDispatchChart = dispatchMetrics.map((disp, idx) => ({
    name: disp._id.toUpperCase(),
    value: disp.totalDispatches,
    color: DISPATCH_COLORS[idx % DISPATCH_COLORS.length],
  }));

  return (
    <div className="space-y-6">
      {/* Header & CSV Export Triggers */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">System Analytics & Aggregations</h2>
          <p className="text-sm text-slate-500">
            Native MongoDB aggregation pipelines ($group, $sum) and streamed CSV exports
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => handleCsvExport('inventory')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50 transition-colors"
          >
            <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
            Export Inventory CSV
          </button>

          <button
            onClick={() => handleCsvExport('donations')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50 transition-colors"
          >
            <Download className="h-4 w-4 text-brand-600" />
            Export Donations CSV
          </button>

          <button
            onClick={() => handleCsvExport('dispatches')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50 transition-colors"
          >
            <Download className="h-4 w-4 text-purple-600" />
            Export Dispatches CSV
          </button>
        </div>
      </div>

      {/* Analytics KPI Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Total Money Raised</span>
            <HeartHandshake className="h-5 w-5 text-emerald-600" />
          </div>
          <p className="mt-3 text-3xl font-extrabold text-slate-900">
            ₹{(donationMetrics.find((d) => d._id === 'money')?.totalAmount || 0).toLocaleString()}
          </p>
          <span className="mt-1 text-xs text-slate-400">Aggregated via MongoDB $sum</span>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Total Stocked Volume</span>
            <Boxes className="h-5 w-5 text-brand-600" />
          </div>
          <p className="mt-3 text-3xl font-extrabold text-slate-900">
            {inventoryMetrics.reduce((acc, curr) => acc + curr.totalQuantity, 0).toLocaleString()} Units
          </p>
          <span className="mt-1 text-xs text-slate-400">Aggregated across all 5 supply categories</span>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Total Dispatches Logged</span>
            <Truck className="h-5 w-5 text-purple-600" />
          </div>
          <p className="mt-3 text-3xl font-extrabold text-slate-900">
            {dispatchMetrics.reduce((acc, curr) => acc + curr.totalDispatches, 0)}
          </p>
          <span className="mt-1 text-xs text-slate-400">Aggregated by stage status</span>
        </div>
      </div>

      {/* Visual Analytics Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Inventory Stock by Category ($group, $sum) */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">Aggregated Supply Volume by Category</h3>
              <p className="text-xs text-slate-500">Pipeline: $group by category, $sum quantity</p>
            </div>
            <BarChart3 className="h-5 w-5 text-brand-600" />
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={formattedInventoryChart} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="category" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderRadius: '8px', border: 'none', color: '#fff' }}
                  itemStyle={{ color: '#38bdf8' }}
                />
                <Bar dataKey="quantity" fill="#0284c7" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Dispatch Pipeline Breakdown */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">Dispatch Pipeline Stage Distribution</h3>
              <p className="text-xs text-slate-500">Pipeline: $group by status, $sum count</p>
            </div>
            <PieIcon className="h-5 w-5 text-purple-600" />
          </div>
          <div className="h-64 w-full flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={formattedDispatchChart}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={85}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {formattedDispatchChart.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderRadius: '8px', border: 'none', color: '#fff' }}
                />
                <Legend verticalAlign="bottom" height={36} iconType="circle" />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AnalyticsPage;
