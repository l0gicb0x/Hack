import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { mockDashboardSummary } from '../services/mockData';
import {
  Megaphone,
  Home,
  Users,
  HeartHandshake,
  AlertTriangle,
  Truck,
  TrendingUp,
  RefreshCw,
  Package,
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

const DashboardPage = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isLiveApi, setIsLiveApi] = useState(false);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      const res = await api.get('/dashboard/summary');
      if (res.data) {
        setData(res.data);
        setIsLiveApi(true);
      } else {
        setData(mockDashboardSummary);
        setIsLiveApi(false);
      }
    } catch (err) {
      console.warn('Backend dashboard API unavailable, falling back to mockData:', err.message);
      setData(mockDashboardSummary);
      setIsLiveApi(false);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const getStatusBadge = (status) => {
    switch (status) {
      case 'in_transit':
        return <span className="inline-flex items-center rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700 border border-blue-200">In Transit</span>;
      case 'delivered':
        return <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 border border-emerald-200">Delivered</span>;
      case 'packed':
        return <span className="inline-flex items-center rounded-full bg-purple-50 px-2.5 py-0.5 text-xs font-semibold text-purple-700 border border-purple-200">Packed</span>;
      case 'reserved':
        return <span className="inline-flex items-center rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700 border border-amber-200">Reserved</span>;
      default:
        return <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">{status}</span>;
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="h-8 w-48 rounded bg-slate-200 animate-pulse"></div>
          <div className="h-8 w-24 rounded bg-slate-200 animate-pulse"></div>
        </div>

        {/* Skeleton Stat Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-32 rounded-xl bg-slate-200 animate-pulse p-5"></div>
          ))}
        </div>

        {/* Skeleton Charts */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="h-80 rounded-xl bg-slate-200 animate-pulse"></div>
          <div className="h-80 rounded-xl bg-slate-200 animate-pulse"></div>
        </div>
      </div>
    );
  }

  const { stats, inventoryByCategory, campStatusDistribution, recentDispatches, lowStockItems } = data;

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Emergency Dashboard</h2>
          <p className="text-sm text-slate-500">Real-time situational overview of active relief operations</p>
        </div>
        <div className="flex items-center gap-3">
          <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold border ${
            isLiveApi
              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
              : 'border-amber-200 bg-amber-50 text-amber-700'
          }`}>
            <span className={`h-2 w-2 rounded-full ${isLiveApi ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`}></span>
            {isLiveApi ? 'Live API Feed' : 'Mock Data Mode'}
          </span>
          <button
            onClick={fetchDashboardData}
            title="Refresh Dashboard"
            className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50 active:scale-95 transition-all"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
        </div>
      </div>

      {/* Primary KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Active Campaigns */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:shadow-md">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Active Campaigns</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
              <Megaphone className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-extrabold text-slate-900">{stats.activeCampaigns}</p>
          <div className="mt-2 flex items-center text-xs text-slate-500">
            <TrendingUp className="mr-1 h-3.5 w-3.5 text-emerald-600" />
            <span className="font-medium text-emerald-600">2 active</span> emergency responses
          </div>
        </div>

        {/* Relief Camps */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:shadow-md">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Relief Camps</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
              <Home className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-extrabold text-slate-900">{stats.totalReliefCamps}</p>
          <div className="mt-2 flex items-center text-xs text-slate-500">
            <span className="font-semibold text-slate-700">{stats.totalRefugeesHoused.toLocaleString()}</span> refugees housed
          </div>
        </div>

        {/* Active Volunteers */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:shadow-md">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Active Volunteers</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-purple-50 text-purple-600">
              <Users className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-extrabold text-slate-900">{stats.activeVolunteers}</p>
          <div className="mt-2 flex items-center text-xs text-slate-500">
            <span className="font-semibold text-slate-700">5 medical</span> teams deployed
          </div>
        </div>

        {/* Total Donations */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:shadow-md">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Raised</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
              <HeartHandshake className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-extrabold text-slate-900">₹{stats.totalDonations.toLocaleString()}</p>
          <div className="mt-2 flex items-center text-xs text-slate-500">
            <span className="font-medium text-emerald-600">+12%</span> vs last campaign
          </div>
        </div>
      </div>

      {/* Analytics Charts Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Inventory Stock by Category (BarChart) */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">Current Inventory Stock</h3>
              <p className="text-xs text-slate-500">Breakdown of primary relief supplies in central warehouse</p>
            </div>
            <Package className="h-5 w-5 text-slate-400" />
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={inventoryByCategory} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderRadius: '8px', border: 'none', color: '#fff' }}
                  itemStyle={{ color: '#38bdf8' }}
                />
                <Bar dataKey="quantity" fill="#0284c7" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Camp Urgency Distribution (PieChart) */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">Camp Priority Severity</h3>
              <p className="text-xs text-slate-500">Distribution of camps based on current priority score</p>
            </div>
            <AlertTriangle className="h-5 w-5 text-urgency-yellow" />
          </div>
          <div className="h-64 w-full flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={campStatusDistribution}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={85}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {campStatusDistribution.map((entry, index) => (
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

      {/* Operations Overview Row: Recent Dispatches & Low Stock Warnings */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Recent Dispatches Table (2 cols on lg) */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">Recent Dispatches</h3>
              <p className="text-xs text-slate-500">Latest aid dispatches to active relief camps</p>
            </div>
            <Truck className="h-5 w-5 text-brand-600" />
          </div>

          {/* Desktop Table View (hidden md:block) */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase font-semibold text-slate-500">
                <tr>
                  <th className="py-2.5 px-3">Dispatch ID</th>
                  <th className="py-2.5 px-3">Destination Camp</th>
                  <th className="py-2.5 px-3">Items Manifest</th>
                  <th className="py-2.5 px-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentDispatches.map((disp) => (
                  <tr key={disp.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-3 font-mono text-xs font-semibold text-slate-800">{disp.id}</td>
                    <td className="py-3 px-3 font-medium text-slate-800">{disp.camp}</td>
                    <td className="py-3 px-3 text-xs text-slate-600 max-w-xs truncate">{disp.items}</td>
                    <td className="py-3 px-3">{getStatusBadge(disp.status)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Stacked Cards (md:hidden) */}
          <div className="divide-y divide-slate-100 md:hidden">
            {recentDispatches.map((disp) => (
              <div key={disp.id} className="py-3 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-slate-900 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                    {disp.id}
                  </span>
                  {getStatusBadge(disp.status)}
                </div>
                <p className="text-xs font-bold text-slate-800">{disp.camp}</p>
                <p className="text-[11px] text-slate-500 truncate">{disp.items}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Low Stock Alerts (1 col on lg) */}
        <div className="rounded-xl border border-red-200 bg-red-50/40 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-urgency-red" />
              Critical Stock Alerts
            </h3>
            <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-bold text-red-700">
              {lowStockItems.length} Items
            </span>
          </div>
          <p className="text-xs text-slate-500 mb-4">Items falling below minimum required safety thresholds</p>

          <div className="space-y-3">
            {lowStockItems.map((item) => (
              <div key={item.id} className="rounded-lg border border-red-200 bg-white p-3 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-sm text-slate-800">{item.item}</span>
                  <span className="text-xs font-bold text-red-600 bg-red-50 px-2 py-0.5 rounded border border-red-100">
                    {item.current} left
                  </span>
                </div>
                <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
                  <span>Category: {item.category}</span>
                  <span>Min Threshold: {item.threshold}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;
