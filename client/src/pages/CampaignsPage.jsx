import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import ConfirmModal from '../components/ConfirmModal';
import {
  Megaphone,
  Plus,
  Search,
  MapPin,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Edit2,
  Trash2,
  X,
  Loader2,
  AlertCircle,
} from 'lucide-react';

const campaignSchema = z
  .object({
    name: z.string().min(3, 'Campaign name must be at least 3 characters'),
    locationAddress: z.string().min(3, 'Location address is required'),
    lat: z.coerce.number().optional().default(0),
    lng: z.coerce.number().optional().default(0),
    description: z.string().optional(),
    status: z.enum(['active', 'closed']).default('active'),
    startDate: z.string().min(1, 'Start date is required'),
    endDate: z.string().min(1, 'End date is required'),
  })
  .refine(
    (data) => new Date(data.endDate) >= new Date(data.startDate),
    {
      message: 'End date must be on or after start date',
      path: ['endDate'],
    }
  );

const CampaignsPage = () => {
  const { user } = useAuth();
  const canManage = user?.role === 'admin' || user?.role === 'coordinator';

  const [campaigns, setCampaigns] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 6, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  
  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCampaign, setEditingCampaign] = useState(null);
  const [submitError, setSubmitError] = useState('');
  const [deleteTargetId, setDeleteTargetId] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(campaignSchema),
    defaultValues: {
      name: '',
      locationAddress: '',
      lat: 0,
      lng: 0,
      description: '',
      status: 'active',
      startDate: new Date().toISOString().split('T')[0],
      endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    },
  });

  const fetchCampaigns = async (page = 1) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page,
        limit: pagination.limit,
      });
      if (search) params.append('search', search);
      if (statusFilter) params.append('status', statusFilter);

      const res = await api.get(`/campaigns?${params.toString()}`);
      setCampaigns(res.data.campaigns || []);
      setPagination(res.data.pagination || { page: 1, limit: 6, total: 0, totalPages: 1 });
    } catch (err) {
      console.warn('Failed to fetch campaigns from backend, using fallback mock campaigns:', err.message);
      setCampaigns([
        {
          _id: 'c1',
          name: 'Northern Flood Relief 2026',
          location: { address: 'River Basin Region, Sector 4', lat: 34.05, lng: -118.25 },
          description: 'Emergency food, shelter, and medical distribution for displaced families in the northern valley.',
          status: 'active',
          startDate: '2026-08-01T00:00:00.000Z',
          endDate: '2026-09-15T00:00:00.000Z',
          createdBy: { name: 'Carlos Coordinator', email: 'coordinator@ngo.org' },
        },
        {
          _id: 'c2',
          name: 'Coastal Storm Recovery Phase 1',
          location: { address: 'Bay City Harbor District', lat: 37.77, lng: -122.41 },
          description: 'Rapid response medical aid and drinking water distribution.',
          status: 'active',
          startDate: '2026-07-15T00:00:00.000Z',
          endDate: '2026-08-30T00:00:00.000Z',
          createdBy: { name: 'Sarah Admin', email: 'admin@ngo.org' },
        },
      ]);
      setPagination({ page: 1, limit: 6, total: 2, totalPages: 1 });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCampaigns(1);
  }, [search, statusFilter]);

  const openCreateModal = () => {
    setEditingCampaign(null);
    setSubmitError('');
    reset({
      name: '',
      locationAddress: '',
      lat: 0,
      lng: 0,
      description: '',
      status: 'active',
      startDate: new Date().toISOString().split('T')[0],
      endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    });
    setIsModalOpen(true);
  };

  const openEditModal = (camp) => {
    setEditingCampaign(camp);
    setSubmitError('');
    reset({
      name: camp.name,
      locationAddress: camp.location?.address || '',
      lat: camp.location?.lat || 0,
      lng: camp.location?.lng || 0,
      description: camp.description || '',
      status: camp.status || 'active',
      startDate: new Date(camp.startDate).toISOString().split('T')[0],
      endDate: new Date(camp.endDate).toISOString().split('T')[0],
    });
    setIsModalOpen(true);
  };

  const onSubmit = async (data) => {
    setSubmitError('');
    try {
      const payload = {
        name: data.name,
        location: {
          address: data.locationAddress,
          lat: data.lat,
          lng: data.lng,
        },
        description: data.description,
        status: data.status,
        startDate: data.startDate,
        endDate: data.endDate,
      };

      if (editingCampaign) {
        await api.put(`/campaigns/${editingCampaign._id}`, payload);
        toast.success('Campaign updated successfully');
      } else {
        await api.post('/campaigns', payload);
        toast.success('Campaign created successfully');
      }

      setIsModalOpen(false);
      fetchCampaigns(pagination.page);
    } catch (err) {
      const errMsg = err.response?.data?.error || err.response?.data?.errors?.[0]?.message || 'Failed to save campaign';
      setSubmitError(errMsg);
      toast.error(errMsg);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTargetId) return;
    setIsDeleting(true);
    try {
      await api.delete(`/campaigns/${deleteTargetId}`);
      toast.success('Campaign deleted');
      setDeleteTargetId(null);
      fetchCampaigns(pagination.page);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to delete campaign');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Primary Action */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Campaign Management</h2>
          <p className="text-sm text-slate-500">Coordinate regional relief missions and active disaster response projects</p>
        </div>
        {canManage && (
          <button
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-md hover:bg-brand-700 active:scale-95 transition-all"
          >
            <Plus className="h-4 w-4" />
            Create Campaign
          </button>
        )}
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search campaigns by title or location..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-slate-200 pl-9 pr-4 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100 transition-all"
          />
        </div>

        <div className="flex items-center gap-3">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700 outline-none focus:border-brand-500 transition-all"
          >
            <option value="">All Statuses</option>
            <option value="active">Active Only</option>
            <option value="closed">Closed Only</option>
          </select>
        </div>
      </div>

      {/* Campaign Cards List */}
      {loading ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-56 rounded-xl bg-slate-200 animate-pulse p-5"></div>
          ))}
        </div>
      ) : campaigns.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Megaphone className="h-10 w-10 text-slate-300 mb-3" />
          <h3 className="text-base font-bold text-slate-800">No campaigns found</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-sm">
            {search || statusFilter ? 'Try clearing filters to view all active campaigns.' : 'Get started by creating your first relief campaign.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {campaigns.map((camp) => (
            <div
              key={camp._id}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-sm hover:shadow-md transition-all"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-bold text-slate-900 text-base leading-snug">{camp.name}</h3>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide border ${
                      camp.status === 'active'
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                        : 'border-slate-200 bg-slate-100 text-slate-600'
                    }`}
                  >
                    {camp.status}
                  </span>
                </div>

                <div className="mt-3 space-y-1.5 text-xs text-slate-600">
                  <div className="flex items-center gap-1.5 font-medium text-slate-700">
                    <MapPin className="h-3.5 w-3.5 text-brand-600 shrink-0" />
                    <span className="truncate">{camp.location?.address}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    <span>
                      {new Date(camp.startDate).toLocaleDateString()} – {new Date(camp.endDate).toLocaleDateString()}
                    </span>
                  </div>
                </div>

                <p className="mt-3 text-xs text-slate-500 line-clamp-3 leading-relaxed">
                  {camp.description || 'No description provided.'}
                </p>
              </div>

              <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between">
                <span className="text-[11px] text-slate-400">
                  By {camp.createdBy?.name || 'Coordinator'}
                </span>

                {canManage && (
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => openEditModal(camp)}
                      className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-brand-600 transition-colors"
                      title="Edit Campaign"
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => setDeleteTargetId(camp._id)}
                      className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 transition-colors"
                      title="Delete Campaign"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Headless UI Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={Boolean(deleteTargetId)}
        onClose={() => setDeleteTargetId(null)}
        onConfirm={confirmDelete}
        title="Delete Relief Campaign"
        description="Are you sure you want to permanently delete this relief campaign? All associated camps will lose campaign tagging."
        confirmText="Delete Campaign"
        isDanger={true}
        isLoading={isDeleting}
      />

      {/* Server-side Pagination Bar */}
      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
          <p className="text-xs text-slate-500">
            Showing Page <span className="font-semibold text-slate-800">{pagination.page}</span> of{' '}
            <span className="font-semibold text-slate-800">{pagination.totalPages}</span> ({pagination.total} total)
          </p>

          <div className="flex items-center gap-2">
            <button
              onClick={() => fetchCampaigns(pagination.page - 1)}
              disabled={!pagination.hasPrevPage}
              className="flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 transition-all"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Previous
            </button>
            <button
              onClick={() => fetchCampaigns(pagination.page + 1)}
              disabled={!pagination.hasNextPage}
              className="flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 transition-all"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Create / Edit Campaign Modal Dialog */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-lg font-bold text-slate-900">
                {editingCampaign ? 'Edit Campaign' : 'Create New Campaign'}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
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
                  Campaign Title *
                </label>
                <input
                  type="text"
                  {...register('name')}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
                  placeholder="e.g. Northern Valley Flood Relief 2026"
                />
                {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name.message}</p>}
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-700 tracking-wider mb-1">
                  Location Address *
                </label>
                <input
                  type="text"
                  {...register('locationAddress')}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
                  placeholder="e.g. Sector 4, River Basin Region"
                />
                {errors.locationAddress && <p className="mt-1 text-xs text-red-600">{errors.locationAddress.message}</p>}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-700 tracking-wider mb-1">
                    Latitude
                  </label>
                  <input
                    type="number"
                    step="any"
                    {...register('lat')}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500"
                    placeholder="34.05"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-700 tracking-wider mb-1">
                    Longitude
                  </label>
                  <input
                    type="number"
                    step="any"
                    {...register('lng')}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500"
                    placeholder="-118.25"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-700 tracking-wider mb-1">
                    Start Date *
                  </label>
                  <input
                    type="date"
                    {...register('startDate')}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500"
                  />
                  {errors.startDate && <p className="mt-1 text-xs text-red-600">{errors.startDate.message}</p>}
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-700 tracking-wider mb-1">
                    End Date *
                  </label>
                  <input
                    type="date"
                    {...register('endDate')}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500"
                  />
                  {errors.endDate && <p className="mt-1 text-xs text-red-600">{errors.endDate.message}</p>}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-700 tracking-wider mb-1">
                  Status
                </label>
                <select
                  {...register('status')}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500"
                >
                  <option value="active">Active</option>
                  <option value="closed">Closed</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-700 tracking-wider mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  {...register('description')}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500"
                  placeholder="Outline the main relief goals, target population, and key contacts..."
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
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    'Save Campaign'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default CampaignsPage;
