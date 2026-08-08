import React, { useState, useEffect } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import ConfirmModal from '../components/ConfirmModal';
import {
  Truck,
  Plus,
  Search,
  CheckCircle2,
  PackageCheck,
  Clock,
  Ban,
  X,
  Loader2,
  AlertCircle,
  Building,
  Box,
} from 'lucide-react';

const dispatchItemSchema = z.object({
  inventoryItemId: z.string().min(1, 'Please select an item'),
  quantity: z.coerce.number().min(1, 'Quantity must be at least 1'),
});

const dispatchSchema = z.object({
  campId: z.string().min(1, 'Please select destination relief camp'),
  items: z.array(dispatchItemSchema).min(1, 'Manifest must contain at least 1 item'),
  notes: z.string().optional(),
});

const defaultDispatchesMock = [
  {
    _id: 'disp-1',
    dispatchCode: 'DISP-8901',
    campId: { _id: 'camp-1', name: 'Northern Hope Relief Camp #1' },
    items: [
      { inventoryItemId: { name: 'Emergency Medical Supplies Kit', unit: 'Kits' }, quantity: 50 },
      { inventoryItemId: { name: 'Emergency Water Rations (5L)', unit: 'Liters' }, quantity: 200 },
    ],
    status: 'in_transit',
    stageTimestamps: {
      reservedAt: '2026-08-07T06:00:00Z',
      packedAt: '2026-08-07T07:15:00Z',
      inTransitAt: '2026-08-07T08:30:00Z',
    },
    createdBy: { name: 'Carlos Coordinator' },
  },
  {
    _id: 'disp-2',
    dispatchCode: 'DISP-8900',
    campId: { _id: 'camp-2', name: 'Bay Area Temporary Shelter' },
    items: [
      { inventoryItemId: { name: 'High-Calorie Protein Bars', unit: 'Boxes' }, quantity: 300 },
    ],
    status: 'delivered',
    stageTimestamps: {
      reservedAt: '2026-08-06T12:00:00Z',
      packedAt: '2026-08-06T14:00:00Z',
      inTransitAt: '2026-08-06T16:00:00Z',
      deliveredAt: '2026-08-07T06:15:00Z',
    },
    createdBy: { name: 'Sarah Admin' },
  },
];

const DispatchesPage = () => {
  const { user } = useAuth();
  const canManage = user?.role === 'admin' || user?.role === 'coordinator';

  const [dispatches, setDispatches] = useState([]);
  const [campsList, setCampsList] = useState([]);
  const [inventoryList, setInventoryList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [cancelDispatchTarget, setCancelDispatchTarget] = useState(null);
  const [isCancelling, setIsCancelling] = useState(false);

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(dispatchSchema),
    defaultValues: {
      campId: '',
      items: [{ inventoryItemId: '', quantity: 10 }],
      notes: '',
    },
  });

  const { fields: manifestFields, append: appendItem, remove: removeItem } = useFieldArray({
    control,
    name: 'items',
  });

  const fetchDispatches = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter) params.append('status', statusFilter);

      const res = await api.get(`/dispatches?${params.toString()}`);
      setDispatches(res.data.dispatches || []);
    } catch (err) {
      console.warn('Backend dispatch API unavailable, using mock dispatches:', err.message);
      let filtered = [...defaultDispatchesMock];
      if (statusFilter) {
        filtered = filtered.filter((d) => d.status === statusFilter);
      }
      setDispatches(filtered);
    } finally {
      setLoading(false);
    }
  };

  const fetchDropdownData = async () => {
    try {
      const campsRes = await api.get('/camps');
      setCampsList(campsRes.data.camps || []);

      const invRes = await api.get('/inventory');
      setInventoryList(invRes.data.items || []);
    } catch (err) {
      setCampsList([
        { _id: 'camp-1', name: 'Northern Hope Relief Camp #1' },
        { _id: 'camp-2', name: 'Bay Area Temporary Shelter' },
      ]);
      setInventoryList([
        { _id: 'inv-1', name: 'Emergency Water Rations (5L)', quantity: 3200, unit: 'Liters' },
        { _id: 'inv-2', name: 'Insulin Vials (100IU)', quantity: 15, unit: 'Vials' },
        { _id: 'inv-3', name: 'High-Calorie Protein Bars', quantity: 1450, unit: 'Boxes' },
      ]);
    }
  };

  useEffect(() => {
    fetchDispatches();
    fetchDropdownData();
  }, [statusFilter]);

  const openCreateModal = () => {
    setSubmitError('');
    reset({
      campId: campsList[0]?._id || '',
      items: [{ inventoryItemId: inventoryList[0]?._id || '', quantity: 10 }],
      notes: '',
    });
    setIsModalOpen(true);
  };

  const handleStatusUpdate = async (dispatchId, newStatus) => {
    try {
      await api.patch(`/dispatches/${dispatchId}/status`, { status: newStatus });
      toast.success(`Dispatch marked as ${newStatus.replace('_', ' ')}`);
      fetchDispatches();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to update dispatch status');
    }
  };

  const confirmCancelDispatch = async () => {
    if (!cancelDispatchTarget) return;
    setIsCancelling(true);
    try {
      await api.patch(`/dispatches/${cancelDispatchTarget._id}/status`, { status: 'cancelled' });
      toast.success('Dispatch cancelled & inventory stock restored');
      setCancelDispatchTarget(null);
      fetchDispatches();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to cancel dispatch');
    } finally {
      setIsCancelling(false);
    }
  };

  const onSubmit = async (data) => {
    setSubmitError('');
    try {
      await api.post('/dispatches', data);
      toast.success('Dispatch reserved & stock allocated!');
      setIsModalOpen(false);
      fetchDispatches();
    } catch (err) {
      const errMsg = err.response?.data?.error || 'Dispatch allocation failed';
      setSubmitError(errMsg);
      toast.error(errMsg);
    }
  };

  const renderStatusBadge = (status) => {
    switch (status) {
      case 'reserved':
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800 border border-amber-200">
            <Clock className="h-3.5 w-3.5" />
            Reserved
          </span>
        );
      case 'packed':
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-purple-50 px-3 py-1 text-xs font-bold text-purple-800 border border-purple-200">
            <PackageCheck className="h-3.5 w-3.5" />
            Packed
          </span>
        );
      case 'in_transit':
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-800 border border-blue-200">
            <Truck className="h-3.5 w-3.5" />
            In Transit
          </span>
        );
      case 'delivered':
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800 border border-emerald-200">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Delivered
          </span>
        );
      case 'cancelled':
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-3 py-1 text-xs font-bold text-red-800 border border-red-200">
            <Ban className="h-3.5 w-3.5" />
            Cancelled
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Allocation & Dispatch</h2>
          <p className="text-sm text-slate-500">
            Atomic conditional update stock reservations preventing negative inventory under high concurrence
          </p>
        </div>
        {canManage && (
          <button
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-md hover:bg-brand-700 active:scale-95 transition-all"
          >
            <Plus className="h-4 w-4" />
            New Dispatch Manifest
          </button>
        )}
      </div>

      {/* Filter and Search */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search dispatch code or camp name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-slate-200 pl-9 pr-4 py-2 text-sm outline-none focus:border-brand-500 transition-all"
          />
        </div>

        <div className="flex items-center gap-3">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700 outline-none focus:border-brand-500 transition-all"
          >
            <option value="">All Statuses</option>
            <option value="reserved">Reserved</option>
            <option value="packed">Packed</option>
            <option value="in_transit">In Transit</option>
            <option value="delivered">Delivered</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
      </div>

      {/* Dispatches List */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((n) => (
            <div key={n} className="h-44 rounded-xl bg-slate-200 animate-pulse"></div>
          ))}
        </div>
      ) : dispatches.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Truck className="h-10 w-10 text-slate-300 mb-3" />
          <h3 className="text-base font-bold text-slate-800">No dispatches found</h3>
          <p className="text-xs text-slate-500 mt-1">Create a new dispatch manifest to allocate stock for relief camps.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {dispatches.map((disp) => (
            <div
              key={disp._id}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm hover:shadow-md transition-all space-y-4"
            >
              {/* Top Row: Code, Camp, Status */}
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-3">
                  <span className="font-mono text-base font-extrabold text-slate-900 bg-slate-100 px-2.5 py-1 rounded border border-slate-200">
                    {disp.dispatchCode}
                  </span>
                  <div className="flex items-center gap-1.5 text-sm font-bold text-slate-800">
                    <Building className="h-4 w-4 text-brand-600 shrink-0" />
                    <span>{typeof disp.campId === 'object' ? disp.campId?.name : 'Destination Camp'}</span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  {renderStatusBadge(disp.status)}
                </div>
              </div>

              {/* Manifest Items List */}
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 block mb-2">
                  Allocated Items Manifest
                </span>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {disp.items.map((item, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <Box className="h-4 w-4 text-slate-400 shrink-0" />
                        <span className="font-medium text-slate-800 truncate">
                          {typeof item.inventoryItemId === 'object' ? item.inventoryItemId?.name : 'Item'}
                        </span>
                      </div>
                      <span className="font-bold text-slate-900 bg-white px-2 py-0.5 rounded border border-slate-200">
                        {item.quantity} {typeof item.inventoryItemId === 'object' ? item.inventoryItemId?.unit : 'units'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Status Action Buttons */}
              {disp.status !== 'delivered' && disp.status !== 'cancelled' && (
                <div className="pt-3 border-t border-slate-100 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <span className="text-[11px] text-slate-400">
                    Logged by {disp.createdBy?.name || 'Coordinator'}
                  </span>

                  <div className="flex flex-wrap items-center gap-2">
                    {disp.status === 'reserved' && (
                      <button
                        onClick={() => handleStatusUpdate(disp._id, 'packed')}
                        className="min-h-[44px] rounded-lg bg-purple-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-purple-700 transition-colors"
                      >
                        Mark Packed
                      </button>
                    )}

                    {disp.status === 'packed' && (
                      <button
                        onClick={() => handleStatusUpdate(disp._id, 'in_transit')}
                        className="min-h-[44px] rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-blue-700 transition-colors"
                      >
                        Mark In Transit
                      </button>
                    )}

                    {disp.status === 'in_transit' && (
                      <button
                        onClick={() => handleStatusUpdate(disp._id, 'delivered')}
                        className="min-h-[44px] rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-emerald-700 transition-colors"
                      >
                        Mark Delivered
                      </button>
                    )}

                    <button
                      onClick={() => setCancelDispatchTarget(disp)}
                      className="min-h-[44px] rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 transition-colors"
                    >
                      Cancel Dispatch & Restore Stock
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Headless UI Cancel Dispatch ConfirmModal */}
      <ConfirmModal
        isOpen={Boolean(cancelDispatchTarget)}
        onClose={() => setCancelDispatchTarget(null)}
        onConfirm={confirmCancelDispatch}
        title="Cancel Aid Dispatch"
        description="Are you sure you want to cancel this dispatch manifest? The allocated inventory stock will be automatically restored back to the warehouse."
        confirmText="Cancel Dispatch & Restore Stock"
        isDanger={true}
        isLoading={isCancelling}
      />

      {/* Create Dispatch Manifest Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-lg font-bold text-slate-900">New Dispatch Manifest</h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {submitError && (
              <div className="mt-4 rounded-lg bg-red-50 p-3 border border-red-200 text-xs font-medium text-red-700 flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
                <span>{submitError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-700 tracking-wider mb-1">
                  Destination Relief Camp *
                </label>
                <select
                  {...register('campId')}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500"
                >
                  <option value="">Select Destination Camp</option>
                  {campsList.map((camp) => (
                    <option key={camp._id} value={camp._id}>
                      {camp.name}
                    </option>
                  ))}
                </select>
                {errors.campId && <p className="mt-1 text-xs text-red-600">{errors.campId.message}</p>}
              </div>

              {/* Dynamic Manifest Item Rows */}
              <div className="pt-2">
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-xs font-semibold uppercase text-slate-700 tracking-wider">
                    Allocated Items Manifest *
                  </label>
                  <button
                    type="button"
                    onClick={() => appendItem({ inventoryItemId: inventoryList[0]?._id || '', quantity: 10 })}
                    className="text-xs text-brand-600 font-semibold hover:underline flex items-center gap-1"
                  >
                    + Add Item
                  </button>
                </div>

                <div className="space-y-2">
                  {manifestFields.map((field, index) => (
                    <div key={field.id} className="flex items-center gap-2 bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                      <select
                        {...register(`items.${index}.inventoryItemId`)}
                        className="flex-1 rounded border border-slate-300 px-2 py-1 text-xs outline-none bg-white"
                      >
                        <option value="">Select Inventory Item</option>
                        {inventoryList.map((inv) => (
                          <option key={inv._id} value={inv._id}>
                            {inv.name} (Available: {inv.quantity} {inv.unit})
                          </option>
                        ))}
                      </select>

                      <input
                        type="number"
                        min="1"
                        placeholder="Qty"
                        {...register(`items.${index}.quantity`)}
                        className="w-24 rounded border border-slate-300 px-2 py-1 text-xs outline-none bg-white font-semibold"
                      />

                      {manifestFields.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeItem(index)}
                          className="text-slate-400 hover:text-red-600 p-1"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-700 tracking-wider mb-1">
                  Dispatch Notes
                </label>
                <textarea
                  rows={2}
                  {...register('notes')}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500"
                  placeholder="Special handling instructions, convoy driver details..."
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-xs font-semibold text-white shadow hover:bg-brand-700 disabled:opacity-50"
                >
                  {isSubmitting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'Reserve Stock & Create Dispatch'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default DispatchesPage;
