import React, { useState, useEffect } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { calculatePriorityScore, severityColorMap } from '../utils/priorityScore';
import ReliefMap from '../components/ReliefMap';
import ConfirmModal from '../components/ConfirmModal';
import {
  Home,
  Plus,
  Search,
  MapPin,
  Users,
  Phone,
  Flame,
  X,
  Edit2,
  Trash2,
  Loader2,
  AlertCircle,
  Map as MapIcon,
  LayoutGrid,
} from 'lucide-react';

const needItemSchema = z.object({
  category: z.enum(['food', 'water', 'medicine', 'shelter', 'blankets']),
  severity: z.enum(['green', 'yellow', 'red']),
});

const campSchema = z.object({
  name: z.string().min(3, 'Camp name is required'),
  campaignId: z.string().min(1, 'Please select a campaign'),
  locationAddress: z.string().optional(),
  lat: z.coerce.number().default(0),
  lng: z.coerce.number().default(0),
  capacity: z.coerce.number().min(1, 'Capacity must be at least 1'),
  currentPopulation: z.coerce.number().min(0, 'Population cannot be negative'),
  contactName: z.string().optional(),
  contactPhone: z.string().optional(),
  status: z.enum(['active', 'full', 'closed']).default('active'),
  needs: z.array(needItemSchema).default([]),
});

const defaultCampsMock = [
  {
    _id: 'camp-1',
    name: 'Northern Hope Relief Camp #1',
    campaignId: { _id: 'c1', name: 'Northern Flood Relief 2026' },
    location: { address: 'Valley High School Grounds', lat: 34.12, lng: -118.30 },
    capacity: 500,
    currentPopulation: 460,
    contactPerson: { name: 'Dr. Robert Chen', phone: '+1 (555) 234-5678' },
    status: 'active',
    needs: [
      { category: 'medicine', severity: 'red' },
      { category: 'water', severity: 'red' },
      { category: 'food', severity: 'yellow' },
    ],
    priorityScore: 8,
    highestSeverity: 'red',
  },
  {
    _id: 'camp-2',
    name: 'Bay Area Temporary Shelter',
    campaignId: { _id: 'c2', name: 'Coastal Storm Recovery Phase 1' },
    location: { address: 'Community Center Gym B', lat: 37.78, lng: -122.40 },
    capacity: 300,
    currentPopulation: 180,
    contactPerson: { name: 'Maria Santos', phone: '+1 (555) 876-5432' },
    status: 'active',
    needs: [
      { category: 'blankets', severity: 'yellow' },
      { category: 'food', severity: 'yellow' },
    ],
    priorityScore: 4,
    highestSeverity: 'yellow',
  },
  {
    _id: 'camp-3',
    name: 'East Haven Primary Camp',
    campaignId: { _id: 'c1', name: 'Northern Flood Relief 2026' },
    location: { address: 'East Municipal Stadium', lat: 34.02, lng: -118.15 },
    capacity: 800,
    currentPopulation: 400,
    contactPerson: { name: 'Officer James Vance', phone: '+1 (555) 901-2345' },
    status: 'active',
    needs: [
      { category: 'food', severity: 'green' },
      { category: 'water', severity: 'green' },
    ],
    priorityScore: 2,
    highestSeverity: 'green',
  },
];

const CampsPage = () => {
  const { user } = useAuth();
  const canManage = user?.role === 'admin' || user?.role === 'coordinator';

  const [camps, setCamps] = useState([]);
  const [campaignsList, setCampaignsList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [severityFilter, setSeverityFilter] = useState('');
  const [viewMode, setViewMode] = useState('grid');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCamp, setEditingCamp] = useState(null);
  const [submitError, setSubmitError] = useState('');
  const [deleteTargetId, setDeleteTargetId] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(campSchema),
    defaultValues: {
      name: '',
      campaignId: '',
      locationAddress: '',
      lat: 0,
      lng: 0,
      capacity: 100,
      currentPopulation: 0,
      contactName: '',
      contactPhone: '',
      status: 'active',
      needs: [{ category: 'food', severity: 'yellow' }],
    },
  });

  const { fields: needFields, append: appendNeed, remove: removeNeed } = useFieldArray({
    control,
    name: 'needs',
  });

  const fetchCamps = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.append('search', search);
      if (severityFilter) params.append('severity', severityFilter);

      const res = await api.get(`/camps?${params.toString()}`);
      setCamps(res.data.camps || []);
    } catch (err) {
      console.warn('Backend camp API unavailable, falling back to mock camps:', err.message);
      let filtered = [...defaultCampsMock];
      if (severityFilter) {
        filtered = filtered.filter((c) => c.highestSeverity === severityFilter);
      }
      if (search) {
        filtered = filtered.filter((c) => c.name.toLowerCase().includes(search.toLowerCase()));
      }
      filtered.sort((a, b) => b.priorityScore - a.priorityScore);
      setCamps(filtered);
    } finally {
      setLoading(false);
    }
  };

  const fetchCampaignsDropdown = async () => {
    try {
      const res = await api.get('/campaigns?limit=100');
      setCampaignsList(res.data.campaigns || []);
    } catch (err) {
      setCampaignsList([
        { _id: 'c1', name: 'Northern Flood Relief 2026' },
        { _id: 'c2', name: 'Coastal Storm Recovery Phase 1' },
      ]);
    }
  };

  useEffect(() => {
    fetchCamps();
    fetchCampaignsDropdown();
  }, [search, severityFilter]);

  const openCreateModal = () => {
    setEditingCamp(null);
    setSubmitError('');
    reset({
      name: '',
      campaignId: campaignsList[0]?._id || '',
      locationAddress: '',
      lat: 34.05,
      lng: -118.25,
      capacity: 200,
      currentPopulation: 50,
      contactName: '',
      contactPhone: '',
      status: 'active',
      needs: [{ category: 'food', severity: 'yellow' }],
    });
    setIsModalOpen(true);
  };

  const openEditModal = (camp) => {
    setEditingCamp(camp);
    setSubmitError('');
    reset({
      name: camp.name,
      campaignId: typeof camp.campaignId === 'object' ? camp.campaignId._id : camp.campaignId,
      locationAddress: camp.location?.address || '',
      lat: camp.location?.lat || 0,
      lng: camp.location?.lng || 0,
      capacity: camp.capacity || 100,
      currentPopulation: camp.currentPopulation || 0,
      contactName: camp.contactPerson?.name || '',
      contactPhone: camp.contactPerson?.phone || '',
      status: camp.status || 'active',
      needs: camp.needs && camp.needs.length > 0 ? camp.needs : [{ category: 'food', severity: 'green' }],
    });
    setIsModalOpen(true);
  };

  const onSubmit = async (data) => {
    setSubmitError('');
    try {
      const payload = {
        name: data.name,
        campaignId: data.campaignId,
        location: {
          address: data.locationAddress,
          lat: data.lat,
          lng: data.lng,
        },
        capacity: data.capacity,
        currentPopulation: data.currentPopulation,
        contactPerson: {
          name: data.contactName,
          phone: data.contactPhone,
        },
        status: data.status,
        needs: data.needs,
      };

      if (editingCamp) {
        await api.put(`/camps/${editingCamp._id}`, payload);
        toast.success('Relief camp updated successfully');
      } else {
        await api.post('/camps', payload);
        toast.success('Relief camp registered successfully');
      }

      setIsModalOpen(false);
      fetchCamps();
    } catch (err) {
      const errMsg = err.response?.data?.error || 'Failed to save relief camp';
      setSubmitError(errMsg);
      toast.error(errMsg);
    }
  };

  const confirmDeleteCamp = async () => {
    if (!deleteTargetId) return;
    setIsDeleting(true);
    try {
      await api.delete(`/camps/${deleteTargetId}`);
      toast.success('Relief camp deleted');
      setDeleteTargetId(null);
      fetchCamps();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to delete relief camp');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Relief Camps Management</h2>
          <p className="text-sm text-slate-500">
            Real-time camp occupancy and computed priority score dispatch ordering
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* View Mode Toggle */}
          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1 shadow-xs">
            <button
              onClick={() => setViewMode('grid')}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-all ${
                viewMode === 'grid' ? 'bg-brand-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              Grid View
            </button>
            <button
              onClick={() => setViewMode('map')}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-all ${
                viewMode === 'map' ? 'bg-brand-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <MapIcon className="h-3.5 w-3.5" />
              Interactive Map
            </button>
          </div>

          {canManage && (
            <button
              onClick={openCreateModal}
              className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-md hover:bg-brand-700 active:scale-95 transition-all"
            >
              <Plus className="h-4 w-4" />
              Add Relief Camp
            </button>
          )}
        </div>
      </div>

      {/* Filter and Search controls */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search camp name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-slate-200 pl-9 pr-4 py-2 text-sm outline-none focus:border-brand-500 transition-all"
          />
        </div>

        <div className="flex items-center gap-3">
          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700 outline-none focus:border-brand-500 transition-all"
          >
            <option value="">All Urgency Levels</option>
            <option value="red">High Urgency (Red)</option>
            <option value="yellow">Moderate Urgency (Yellow)</option>
            <option value="green">Stable (Green)</option>
          </select>
        </div>
      </div>

      {/* INTERACTIVE MAP VIEW vs CARD GRID VIEW */}
      {viewMode === 'map' ? (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs text-slate-500 px-1">
            <span>Showing {camps.length} camps on OpenStreetMap</span>
            <span>Marker colors: <span className="text-red-600 font-bold">Red</span> (High) | <span className="text-amber-600 font-bold">Yellow</span> (Med) | <span className="text-emerald-600 font-bold">Green</span> (Low)</span>
          </div>
          <ReliefMap camps={camps} />
        </div>
      ) : loading ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-64 rounded-xl bg-slate-200 animate-pulse p-5"></div>
          ))}
        </div>
      ) : camps.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Home className="h-10 w-10 text-slate-300 mb-3" />
          <h3 className="text-base font-bold text-slate-800">No relief camps found</h3>
          <p className="text-xs text-slate-500 mt-1">Try adjusting search filters or add a new camp.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {camps.map((camp) => {
            const { highestSeverity, priorityScore } = camp.priorityScore !== undefined
              ? camp
              : calculatePriorityScore(camp.needs);

            const colors = severityColorMap[highestSeverity] || severityColorMap.green;
            const occupancyPct = Math.min(Math.round((camp.currentPopulation / camp.capacity) * 100), 100);

            return (
              <div
                key={camp._id}
                className={`flex flex-col justify-between rounded-xl border p-5 shadow-sm transition-all ${colors.card}`}
              >
                <div>
                  {/* Top Bar: Name & Priority Score Badge */}
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-bold text-slate-900 text-base leading-tight">{camp.name}</h3>
                      <p className="text-xs font-medium text-slate-500 mt-0.5">
                        {typeof camp.campaignId === 'object' ? camp.campaignId?.name : 'Campaign Reference'}
                      </p>
                    </div>

                    <div className="flex flex-col items-end gap-1">
                      <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold border ${colors.badge}`}>
                        <Flame className="h-3 w-3" />
                        Score: {priorityScore}
                      </span>
                    </div>
                  </div>

                  {/* Location & Contact Info */}
                  <div className="mt-4 space-y-1.5 text-xs text-slate-600">
                    <div className="flex items-center gap-1.5 font-medium text-slate-700">
                      <MapPin className="h-3.5 w-3.5 text-brand-600 shrink-0" />
                      <span className="truncate">{camp.location?.address || 'Coordinates set'}</span>
                    </div>
                    {camp.contactPerson?.name && (
                      <div className="flex items-center gap-1.5">
                        <Phone className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                        <span>
                          {camp.contactPerson.name} ({camp.contactPerson.phone || 'N/A'})
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Occupancy Progress Bar */}
                  <div className="mt-4">
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-700 mb-1">
                      <span className="flex items-center gap-1">
                        <Users className="h-3.5 w-3.5 text-slate-500" />
                        Occupancy
                      </span>
                      <span>
                        {camp.currentPopulation} / {camp.capacity} ({occupancyPct}%)
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className={`h-full transition-all duration-300 ${
                          occupancyPct >= 90
                            ? 'bg-urgency-red'
                            : occupancyPct >= 70
                            ? 'bg-urgency-yellow'
                            : 'bg-emerald-500'
                        }`}
                        style={{ width: `${occupancyPct}%` }}
                      ></div>
                    </div>
                  </div>

                  {/* Critical Needs Tags */}
                  <div className="mt-4 pt-3 border-t border-slate-200/60">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block mb-1.5">
                      Reported Camp Needs
                    </span>
                    {camp.needs && camp.needs.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {camp.needs.map((need, idx) => (
                          <span
                            key={idx}
                            className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold capitalize border ${
                              need.severity === 'red'
                                ? 'bg-red-100 text-red-800 border-red-200'
                                : need.severity === 'yellow'
                                ? 'bg-amber-100 text-amber-800 border-amber-200'
                                : 'bg-emerald-100 text-emerald-800 border-emerald-200'
                            }`}
                          >
                            <span className={`h-1.5 w-1.5 rounded-full ${severityColorMap[need.severity]?.dot}`}></span>
                            {need.category}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span className="text-xs text-slate-400 italic">No current needs logged</span>
                    )}
                  </div>
                </div>

                {/* Footer Controls */}
                {canManage && (
                  <div className="mt-5 pt-3 border-t border-slate-200/60 flex items-center justify-end gap-2">
                    <button
                      onClick={() => openEditModal(camp)}
                      className="rounded p-1.5 text-slate-500 hover:bg-slate-200/60 hover:text-brand-600 transition-colors"
                      title="Edit Camp"
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => setDeleteTargetId(camp._id)}
                      className="rounded p-1.5 text-slate-500 hover:bg-red-100 hover:text-red-600 transition-colors"
                      title="Delete Camp"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Delete Camp ConfirmModal */}
      <ConfirmModal
        isOpen={Boolean(deleteTargetId)}
        onClose={() => setDeleteTargetId(null)}
        onConfirm={confirmDeleteCamp}
        title="Delete Relief Camp"
        description="Are you sure you want to delete this relief camp? Dispatches assigned to this camp will remain in record."
        confirmText="Delete Camp"
        isDanger={true}
        isLoading={isDeleting}
      />

      {/* Create / Edit Camp Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-lg font-bold text-slate-900">
                {editingCamp ? 'Edit Relief Camp' : 'Add New Relief Camp'}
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
                  Camp Name *
                </label>
                <input
                  type="text"
                  {...register('name')}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500"
                  placeholder="e.g. Sector 4 Hope Relief Shelter"
                />
                {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name.message}</p>}
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-700 tracking-wider mb-1">
                  Assigned Campaign *
                </label>
                <select
                  {...register('campaignId')}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500"
                >
                  <option value="">Select Campaign</option>
                  {campaignsList.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                {errors.campaignId && <p className="mt-1 text-xs text-red-600">{errors.campaignId.message}</p>}
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-700 tracking-wider mb-1">
                  Location Address
                </label>
                <input
                  type="text"
                  {...register('locationAddress')}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500"
                  placeholder="e.g. High School Grounds"
                />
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
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-700 tracking-wider mb-1">
                    Max Capacity *
                  </label>
                  <input
                    type="number"
                    {...register('capacity')}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500"
                  />
                  {errors.capacity && <p className="mt-1 text-xs text-red-600">{errors.capacity.message}</p>}
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-700 tracking-wider mb-1">
                    Current Population
                  </label>
                  <input
                    type="number"
                    {...register('currentPopulation')}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-700 tracking-wider mb-1">
                    Contact Person Name
                  </label>
                  <input
                    type="text"
                    {...register('contactName')}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-700 tracking-wider mb-1">
                    Contact Phone
                  </label>
                  <input
                    type="text"
                    {...register('contactPhone')}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500"
                  />
                </div>
              </div>

              {/* Dynamic Camp Needs Section */}
              <div className="pt-3 border-t border-slate-100">
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-xs font-semibold uppercase text-slate-700 tracking-wider">
                    Needs & Urgency Matrix
                  </label>
                  <button
                    type="button"
                    onClick={() => appendNeed({ category: 'food', severity: 'yellow' })}
                    className="text-xs text-brand-600 font-semibold hover:underline flex items-center gap-1"
                  >
                    + Add Need
                  </button>
                </div>

                <div className="space-y-2">
                  {needFields.map((field, index) => (
                    <div key={field.id} className="flex items-center gap-2 bg-slate-50 p-2 rounded-lg border border-slate-200">
                      <select
                        {...register(`needs.${index}.category`)}
                        className="flex-1 rounded border border-slate-300 px-2 py-1 text-xs outline-none bg-white"
                      >
                        <option value="food">Food</option>
                        <option value="water">Water</option>
                        <option value="medicine">Medicine</option>
                        <option value="shelter">Shelter</option>
                        <option value="blankets">Blankets</option>
                      </select>

                      <select
                        {...register(`needs.${index}.severity`)}
                        className="w-28 rounded border border-slate-300 px-2 py-1 text-xs outline-none bg-white font-semibold"
                      >
                        <option value="red" className="text-red-700">Red (High)</option>
                        <option value="yellow" className="text-amber-700">Yellow (Med)</option>
                        <option value="green" className="text-emerald-700">Green (Low)</option>
                      </select>

                      <button
                        type="button"
                        onClick={() => removeNeed(index)}
                        className="text-slate-400 hover:text-red-600 p-1"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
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
                  {isSubmitting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'Save Camp'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default CampsPage;
