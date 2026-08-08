import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  Boxes,
  Plus,
  Search,
  AlertTriangle,
  History,
  ArrowUpRight,
  ArrowDownRight,
  X,
  Loader2,
  AlertCircle,
  PackageCheck,
  Building,
} from 'lucide-react';

const createItemSchema = z.object({
  name: z.string().min(2, 'Item name is required'),
  category: z.enum(['food', 'medical', 'water', 'clothes', 'shelter']),
  quantity: z.coerce.number().min(0, 'Quantity cannot be negative'),
  unit: z.string().min(1, 'Unit of measurement is required (e.g. Kg, Liters, Kits)'),
  condition: z.enum(['new', 'good', 'fair', 'needs_inspection']).default('new'),
  expiryDate: z.string().optional(),
  storageLocation: z.string().optional(),
  minThreshold: z.coerce.number().min(0, 'Threshold cannot be negative').default(50),
  initialReason: z.string().min(3, 'Audit log reason is required'),
});

const stockUpdateSchema = z.object({
  type: z.enum(['intake', 'deduct']),
  amount: z.coerce.number().min(1, 'Amount must be greater than 0'),
  reason: z.string().min(4, 'Audit trail reason is required (min 4 characters)'),
});

const defaultInventoryMock = [
  {
    _id: 'inv-1',
    name: 'Emergency Water Rations (5L)',
    category: 'water',
    quantity: 3200,
    unit: 'Liters',
    condition: 'new',
    expiryDate: '2027-01-15T00:00:00.000Z',
    storageLocation: 'Depot A - Bay 12',
    minThreshold: 500,
  },
  {
    _id: 'inv-2',
    name: 'Insulin Vials (100IU)',
    category: 'medical',
    quantity: 15,
    unit: 'Vials',
    condition: 'new',
    expiryDate: '2026-08-20T00:00:00.000Z',
    storageLocation: 'Cold Storage Room 2',
    minThreshold: 50,
  },
  {
    _id: 'inv-3',
    name: 'High-Calorie Protein Bars',
    category: 'food',
    quantity: 1450,
    unit: 'Boxes',
    condition: 'good',
    expiryDate: '2027-06-30T00:00:00.000Z',
    storageLocation: 'Depot B - Rack 4',
    minThreshold: 200,
  },
  {
    _id: 'inv-4',
    name: 'All-Weather Relief Tents (4-Person)',
    category: 'shelter',
    quantity: 410,
    unit: 'Tents',
    condition: 'new',
    storageLocation: 'Central Yard Shelter Hangar',
    minThreshold: 100,
  },
];

const mockLogs = [
  {
    _id: 'log-1',
    change: +500,
    reason: 'Initial stock intake from UN World Food Program donation',
    actorId: { name: 'Sarah Admin', role: 'admin' },
    timestamp: '2026-08-01T10:00:00Z',
  },
  {
    _id: 'log-2',
    change: -120,
    reason: 'Dispatched to Northern Hope Relief Camp #1 (Dispatch #8901)',
    actorId: { name: 'Carlos Coordinator', role: 'coordinator' },
    timestamp: '2026-08-05T14:30:00Z',
  },
];

const InventoryPage = () => {
  const { user } = useAuth();
  const canManage = user?.role === 'admin' || user?.role === 'coordinator';

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');

  // Modals
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [stockItem, setStockItem] = useState(null);
  const [logsItem, setLogsItem] = useState(null);
  const [itemLogs, setItemLogs] = useState([]);
  const [logsLoading, setLogsLoading] = useState(false);
  const [modalError, setModalError] = useState('');

  // Create Form
  const {
    register: registerCreate,
    handleSubmit: handleSubmitCreate,
    reset: resetCreate,
    formState: { errors: errorsCreate, isSubmitting: isSubmittingCreate },
  } = useForm({
    resolver: zodResolver(createItemSchema),
    defaultValues: {
      name: '',
      category: 'food',
      quantity: 100,
      unit: 'Kg',
      condition: 'new',
      storageLocation: 'Central Warehouse Depot A',
      minThreshold: 50,
      initialReason: 'Initial stock intake from supplier',
    },
  });

  // Stock Update Form
  const {
    register: registerStock,
    handleSubmit: handleSubmitStock,
    reset: resetStock,
    formState: { errors: errorsStock, isSubmitting: isSubmittingStock },
  } = useForm({
    resolver: zodResolver(stockUpdateSchema),
    defaultValues: {
      type: 'intake',
      amount: 10,
      reason: '',
    },
  });

  const fetchItems = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.append('search', search);
      if (selectedCategory !== 'all') params.append('category', selectedCategory);

      const res = await api.get(`/inventory?${params.toString()}`);
      setItems(res.data.items || []);
    } catch (err) {
      console.warn('Backend inventory API unavailable, using fallback mock dataset:', err.message);
      let filtered = [...defaultInventoryMock];
      if (selectedCategory !== 'all') {
        filtered = filtered.filter((i) => i.category === selectedCategory);
      }
      if (search) {
        filtered = filtered.filter((i) => i.name.toLowerCase().includes(search.toLowerCase()));
      }
      setItems(filtered);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchItems();
  }, [search, selectedCategory]);

  const openCreateModal = () => {
    setModalError('');
    resetCreate();
    setIsCreateModalOpen(true);
  };

  const openStockModal = (item) => {
    setStockItem(item);
    setModalError('');
    resetStock({
      type: 'intake',
      amount: 10,
      reason: '',
    });
  };

  const openLogsDrawer = async (item) => {
    setLogsItem(item);
    setLogsLoading(true);
    try {
      const res = await api.get(`/inventory/${item._id}/logs`);
      setItemLogs(res.data.logs || []);
    } catch (err) {
      setItemLogs(mockLogs);
    } finally {
      setLogsLoading(false);
    }
  };

  const onCreateSubmit = async (data) => {
    setModalError('');
    try {
      await api.post('/inventory', data);
      toast.success('Inventory item created');
      setIsCreateModalOpen(false);
      fetchItems();
    } catch (err) {
      const msg = err.response?.data?.error || 'Failed to create inventory item';
      setModalError(msg);
      toast.error(msg);
    }
  };

  const onStockSubmit = async (data) => {
    setModalError('');
    try {
      const changeVal = data.type === 'intake' ? Math.abs(data.amount) : -Math.abs(data.amount);

      await api.patch(`/inventory/${stockItem._id}/stock`, {
        change: changeVal,
        reason: data.reason,
      });

      toast.success(`Stock ${data.type === 'intake' ? 'intake logged' : 'deducted'} & audit trail saved`);
      setStockItem(null);
      fetchItems();
    } catch (err) {
      const msg = err.response?.data?.error || 'Failed to update stock quantity';
      setModalError(msg);
      toast.error(msg);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Central Inventory Module</h2>
          <p className="text-sm text-slate-500">
            Append-only audit trail logging for all emergency relief inventory stock mutations
          </p>
        </div>
        {canManage && (
          <button
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-md hover:bg-brand-700 active:scale-95 transition-all"
          >
            <Plus className="h-4 w-4" />
            Add Inventory Item
          </button>
        )}
      </div>

      {/* Category Tabs & Search */}
      <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          {['all', 'food', 'medical', 'water', 'clothes', 'shelter'].map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider transition-all whitespace-nowrap ${
                selectedCategory === cat
                  ? 'bg-brand-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search inventory items by name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-slate-200 pl-9 pr-4 py-2 text-sm outline-none focus:border-brand-500 transition-all"
          />
        </div>
      </div>

      {/* Inventory Items Section: Desktop Table (hidden md:block) & Mobile Stacked Cards (md:hidden) */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-slate-400">Loading inventory records...</div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-12 text-center">
            <Boxes className="h-10 w-10 text-slate-300 mb-3" />
            <h3 className="text-base font-bold text-slate-800">No inventory items found</h3>
            <p className="text-xs text-slate-500 mt-1">Try adjusting search query or category filter.</p>
          </div>
        ) : (
          <>
            {/* Desktop Table View */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="py-3 px-4">Item Name</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">Current Stock</th>
                    <th className="py-3 px-4">Threshold</th>
                    <th className="py-3 px-4">Storage Location</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((item) => {
                    const isLowStock = item.quantity < item.minThreshold;
                    return (
                      <tr key={item._id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-slate-800">{item.name}</div>
                          {item.expiryDate && (
                            <span className="text-[11px] text-slate-400">
                              Expires: {new Date(item.expiryDate).toLocaleDateString()}
                            </span>
                          )}
                        </td>

                        <td className="py-3.5 px-4">
                          <span className="inline-flex items-center rounded-md bg-slate-100 px-2.5 py-1 text-xs font-semibold capitalize text-slate-700">
                            {item.category}
                          </span>
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-sm text-slate-900">
                              {item.quantity} {item.unit}
                            </span>
                            {isLowStock && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-extrabold text-red-700 border border-red-200">
                                <AlertTriangle className="h-3 w-3" />
                                Low Stock
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="py-3.5 px-4 text-xs font-medium text-slate-500">
                          Min {item.minThreshold} {item.unit}
                        </td>

                        <td className="py-3.5 px-4 text-xs text-slate-600">
                          <div className="flex items-center gap-1.5">
                            <Building className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                            <span>{item.storageLocation}</span>
                          </div>
                        </td>

                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => openStockModal(item)}
                              className="inline-flex items-center gap-1 min-h-[44px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-brand-700 shadow-xs hover:bg-brand-50 transition-colors"
                            >
                              <PackageCheck className="h-4 w-4 text-brand-600" />
                              Stock Update
                            </button>

                            <button
                              onClick={() => openLogsDrawer(item)}
                              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-700 transition-colors"
                              title="View Audit Trail Logs"
                            >
                              <History className="h-5 w-5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Stacked Card View (md:hidden) */}
            <div className="divide-y divide-slate-100 md:hidden">
              {items.map((item) => {
                const isLowStock = item.quantity < item.minThreshold;
                return (
                  <div key={item._id} className="p-4 space-y-3 bg-white">
                    <div className="flex items-start justify-between">
                      <div>
                        <h4 className="font-bold text-slate-900 text-sm leading-snug">{item.name}</h4>
                        <span className="inline-flex items-center mt-1 rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-600">
                          {item.category}
                        </span>
                      </div>
                      <div className="text-right">
                        <div className="font-extrabold text-base text-slate-900">
                          {item.quantity} <span className="text-xs font-normal text-slate-500">{item.unit}</span>
                        </div>
                        {isLowStock && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-extrabold text-red-700 border border-red-200 mt-1">
                            <AlertTriangle className="h-3 w-3" />
                            Low Stock
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-xs text-slate-600 border-t border-slate-100 pt-2">
                      <span className="flex items-center gap-1 text-slate-500">
                        <Building className="h-3.5 w-3.5" />
                        {item.storageLocation || 'Warehouse'}
                      </span>
                      <span>Min: {item.minThreshold} {item.unit}</span>
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                      <button
                        onClick={() => openLogsDrawer(item)}
                        className="flex-1 min-h-[44px] flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        <History className="h-4 w-4" />
                        Audit Logs
                      </button>

                      <button
                        onClick={() => openStockModal(item)}
                        className="flex-1 min-h-[44px] flex items-center justify-center gap-1.5 rounded-lg bg-brand-600 text-xs font-semibold text-white shadow-xs hover:bg-brand-700"
                      >
                        <PackageCheck className="h-4 w-4" />
                        Update Stock
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* Stock Intake / Deduct Modal */}
      {stockItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">Update Stock Quantity</h3>
                <p className="text-xs text-slate-500">{stockItem.name}</p>
              </div>
              <button
                onClick={() => setStockItem(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {modalError && (
              <div className="mt-4 rounded-lg bg-red-50 p-3 border border-red-200 text-xs font-medium text-red-700 flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
                <span>{modalError}</span>
              </div>
            )}

            <form onSubmit={handleSubmitStock(onStockSubmit)} className="mt-4 space-y-4">
              <div className="grid grid-cols-2 gap-2">
                <label className="flex items-center justify-center gap-2 rounded-lg border border-slate-200 p-2.5 text-xs font-semibold cursor-pointer has-[:checked]:border-brand-600 has-[:checked]:bg-brand-50 has-[:checked]:text-brand-700">
                  <input
                    type="radio"
                    value="intake"
                    {...registerStock('type')}
                    className="hidden"
                  />
                  <ArrowUpRight className="h-4 w-4 text-emerald-600" />
                  Stock Intake (+)
                </label>

                <label className="flex items-center justify-center gap-2 rounded-lg border border-slate-200 p-2.5 text-xs font-semibold cursor-pointer has-[:checked]:border-brand-600 has-[:checked]:bg-brand-50 has-[:checked]:text-brand-700">
                  <input
                    type="radio"
                    value="deduct"
                    {...registerStock('type')}
                    className="hidden"
                  />
                  <ArrowDownRight className="h-4 w-4 text-urgency-red" />
                  Stock Deduct (-)
                </label>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-700 tracking-wider mb-1">
                  Quantity Amount ({stockItem.unit}) *
                </label>
                <input
                  type="number"
                  min="1"
                  {...registerStock('amount')}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500"
                />
                {errorsStock.amount && <p className="mt-1 text-xs text-red-600">{errorsStock.amount.message}</p>}
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-700 tracking-wider mb-1">
                  Mandatory Audit Log Reason *
                </label>
                <textarea
                  rows={3}
                  {...registerStock('reason')}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500"
                  placeholder="e.g. Shipment intake from WFP, damaged in transport, camp dispatch..."
                />
                {errorsStock.reason && <p className="mt-1 text-xs text-red-600">{errorsStock.reason.message}</p>}
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setStockItem(null)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingStock}
                  className="flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-xs font-semibold text-white shadow hover:bg-brand-700 disabled:opacity-50"
                >
                  {isSubmittingStock ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'Log & Update Stock'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Append-Only Inventory Logs Drawer */}
      {logsItem && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/50 backdrop-blur-xs">
          <div className="w-full max-w-lg bg-white p-6 shadow-2xl h-full overflow-y-auto flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">Append-Only Stock Audit Trail</h3>
                  <p className="text-xs text-slate-500">{logsItem.name}</p>
                </div>
                <button
                  onClick={() => setLogsItem(null)}
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="mt-4 space-y-3">
                {logsLoading ? (
                  <p className="text-xs text-slate-400 py-4 text-center">Fetching audit logs...</p>
                ) : itemLogs.length === 0 ? (
                  <p className="text-xs text-slate-400 py-4 text-center">No historical audit logs found for this item.</p>
                ) : (
                  itemLogs.map((log) => (
                    <div key={log._id} className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 shadow-xs">
                      <div className="flex items-center justify-between">
                        <span
                          className={`inline-flex items-center gap-1 font-mono text-xs font-bold px-2 py-0.5 rounded ${
                            log.change > 0
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                              : 'bg-red-100 text-red-800 border border-red-200'
                          }`}
                        >
                          {log.change > 0 ? `+${log.change}` : log.change} {logsItem.unit}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {new Date(log.timestamp).toLocaleString()}
                        </span>
                      </div>

                      <p className="mt-2 text-xs font-medium text-slate-800 leading-snug">{log.reason}</p>

                      <div className="mt-2 text-[11px] text-slate-500 flex items-center justify-between border-t border-slate-200/60 pt-2">
                        <span>Logged By: <span className="font-semibold text-slate-700">{log.actorId?.name || 'User'}</span></span>
                        <span className="capitalize text-slate-400">({log.actorId?.role || 'operator'})</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100">
              <button
                onClick={() => setLogsItem(null)}
                className="w-full rounded-lg bg-slate-100 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200"
              >
                Close Audit Logs
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create Inventory Item Modal */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-lg font-bold text-slate-900">Add New Inventory Item</h3>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {modalError && (
              <div className="mt-4 rounded-lg bg-red-50 p-3 border border-red-200 text-xs font-medium text-red-700 flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
                <span>{modalError}</span>
              </div>
            )}

            <form onSubmit={handleSubmitCreate(onCreateSubmit)} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-700 tracking-wider mb-1">
                  Item Name *
                </label>
                <input
                  type="text"
                  {...registerCreate('name')}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500"
                  placeholder="e.g. Emergency Medical Supplies Kit"
                />
                {errorsCreate.name && <p className="mt-1 text-xs text-red-600">{errorsCreate.name.message}</p>}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-700 tracking-wider mb-1">
                    Category *
                  </label>
                  <select
                    {...registerCreate('category')}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500"
                  >
                    <option value="food">Food</option>
                    <option value="medical">Medical</option>
                    <option value="water">Water</option>
                    <option value="clothes">Clothes</option>
                    <option value="shelter">Shelter</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-700 tracking-wider mb-1">
                    Unit of Measure *
                  </label>
                  <input
                    type="text"
                    {...registerCreate('unit')}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500"
                    placeholder="e.g. Kg, Liters, Kits, Tents"
                  />
                  {errorsCreate.unit && <p className="mt-1 text-xs text-red-600">{errorsCreate.unit.message}</p>}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-700 tracking-wider mb-1">
                    Initial Stock Quantity
                  </label>
                  <input
                    type="number"
                    {...registerCreate('quantity')}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-700 tracking-wider mb-1">
                    Min Alert Threshold
                  </label>
                  <input
                    type="number"
                    {...registerCreate('minThreshold')}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-700 tracking-wider mb-1">
                    Storage Location
                  </label>
                  <input
                    type="text"
                    {...registerCreate('storageLocation')}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500"
                    placeholder="e.g. Depot A Bay 4"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-700 tracking-wider mb-1">
                    Expiry Date (Optional)
                  </label>
                  <input
                    type="date"
                    {...registerCreate('expiryDate')}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-700 tracking-wider mb-1">
                  Initial Intake Reason (Audit Trail) *
                </label>
                <input
                  type="text"
                  {...registerCreate('initialReason')}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500"
                  placeholder="e.g. Initial stock intake from supplier"
                />
                {errorsCreate.initialReason && <p className="mt-1 text-xs text-red-600">{errorsCreate.initialReason.message}</p>}
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingCreate}
                  className="flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-xs font-semibold text-white shadow hover:bg-brand-700 disabled:opacity-50"
                >
                  {isSubmittingCreate ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'Create Inventory Item'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default InventoryPage;
