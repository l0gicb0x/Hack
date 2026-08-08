import React, { useState, useEffect } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import api from '../services/api';
import {
  HeartHandshake,
  Plus,
  Search,
  FileText,
  DollarSign,
  Package,
  ShieldCheck,
  Building,
  Truck,
  Download,
  X,
  Loader2,
  AlertCircle,
  Eye,
} from 'lucide-react';

const donationItemSchema = z.object({
  name: z.string().min(1, 'Item name is required'),
  quantity: z.coerce.number().min(1, 'Quantity must be at least 1'),
  unit: z.string().min(1, 'Unit is required'),
});

const donationSchema = z.object({
  donorName: z.string().min(2, 'Donor name is required'),
  anonymous: z.boolean().default(false),
  email: z.string().email('Please enter a valid email').or(z.literal('')),
  phone: z.string().optional(),
  type: z.enum(['money', 'goods']).default('money'),
  amount: z.coerce.number().optional().default(0),
  campaignId: z.string().min(1, 'Please select a campaign'),
  items: z.array(donationItemSchema).optional().default([]),
});

const defaultDonationsMock = [
  {
    _id: 'don-1',
    donationCode: 'DON-489123',
    donorId: { name: 'David Donor', anonymous: false },
    type: 'money',
    amount: 5000,
    items: [],
    campaignId: { name: 'Northern Flood Relief 2026' },
    dispatchId: {
      dispatchCode: 'DISP-8901',
      status: 'in_transit',
      campId: { name: 'Northern Hope Relief Camp #1' },
    },
    impactSummary: 'In Transit to Northern Hope Relief Camp #1',
    date: '2026-08-06T14:20:00Z',
    receiptFileName: 'Receipt-DON-489123.pdf',
  },
  {
    _id: 'don-2',
    donationCode: 'DON-102938',
    donorId: { name: 'Anonymous Donor', anonymous: true },
    type: 'goods',
    amount: 0,
    items: [
      { name: 'Water Filters', quantity: 20, unit: 'Units' },
      { name: 'First Aid Kits', quantity: 50, unit: 'Kits' },
    ],
    campaignId: { name: 'Coastal Storm Recovery Phase 1' },
    dispatchId: {
      dispatchCode: 'DISP-8900',
      status: 'delivered',
      campId: { name: 'Bay Area Temporary Shelter' },
    },
    impactSummary: 'Delivered to Bay Area Temporary Shelter',
    date: '2026-08-05T09:15:00Z',
    receiptFileName: 'Receipt-DON-102938.pdf',
  },
];

const DonationsPage = () => {
  const [donations, setDonations] = useState([]);
  const [campaignsList, setCampaignsList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const {
    register,
    control,
    handleSubmit,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(donationSchema),
    defaultValues: {
      donorName: '',
      anonymous: false,
      email: '',
      phone: '',
      type: 'money',
      amount: 100,
      campaignId: '',
      items: [{ name: 'Medical Supplies', quantity: 10, unit: 'Boxes' }],
    },
  });

  const donationType = watch('type');

  const { fields: itemFields, append: appendItem, remove: removeItem } = useFieldArray({
    control,
    name: 'items',
  });

  const fetchPublicDonations = async () => {
    setLoading(true);
    try {
      const res = await api.get('/public/donations');
      let data = res.data.donations || [];

      if (typeFilter) {
        data = data.filter((d) => d.type === typeFilter);
      }
      if (search) {
        data = data.filter(
          (d) =>
            d.donationCode.toLowerCase().includes(search.toLowerCase()) ||
            d.donorId?.name?.toLowerCase().includes(search.toLowerCase()) ||
            d.campaignId?.name?.toLowerCase().includes(search.toLowerCase())
        );
      }

      setDonations(data);
    } catch (err) {
      console.warn('Public API unavailable, using mock transparency feed:', err.message);
      setDonations(defaultDonationsMock);
    } finally {
      setLoading(false);
    }
  };

  const fetchCampaignsList = async () => {
    try {
      const res = await api.get('/campaigns');
      setCampaignsList(res.data.campaigns || []);
    } catch (err) {
      setCampaignsList([
        { _id: 'c1', name: 'Northern Flood Relief 2026' },
        { _id: 'c2', name: 'Coastal Storm Recovery Phase 1' },
      ]);
    }
  };

  useEffect(() => {
    fetchPublicDonations();
    fetchCampaignsList();
  }, [search, typeFilter]);

  const openCreateModal = () => {
    setSubmitError('');
    reset({
      donorName: '',
      anonymous: false,
      email: '',
      phone: '',
      type: 'money',
      amount: 250,
      campaignId: campaignsList[0]?._id || '',
      items: [{ name: 'Drinking Water Packs', quantity: 50, unit: 'Packs' }],
    });
    setIsModalOpen(true);
  };

  const onSubmit = async (data) => {
    setSubmitError('');
    try {
      await api.post('/donations', data);
      setIsModalOpen(false);
      fetchPublicDonations();
    } catch (err) {
      setSubmitError(err.response?.data?.error || 'Failed to record donation');
    }
  };

  const handleDownloadReceipt = (donationId) => {
    const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
    window.open(`${API_BASE_URL}/public/donations/${donationId}/receipt`, '_blank');
  };

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Public Transparency Portal</h2>
          <p className="text-sm text-slate-500">
            Unauthenticated public audit feed with real-time aid impact delivery tracing and PDF receipts
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-md hover:bg-brand-700 active:scale-95 transition-all"
        >
          <Plus className="h-4 w-4" />
          Make a Contribution
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search by receipt code, donor, or campaign..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-slate-200 pl-9 pr-4 py-2 text-sm outline-none focus:border-brand-500 transition-all"
          />
        </div>

        <div className="flex items-center gap-3">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700 outline-none focus:border-brand-500 transition-all"
          >
            <option value="">All Contribution Types</option>
            <option value="money">Financial Aid Only</option>
            <option value="goods">Material Goods Only</option>
          </select>
        </div>
      </div>

      {/* Public Donation Feed */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((n) => (
            <div key={n} className="h-40 rounded-xl bg-slate-200 animate-pulse"></div>
          ))}
        </div>
      ) : donations.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <HeartHandshake className="h-10 w-10 text-slate-300 mb-3" />
          <h3 className="text-base font-bold text-slate-800">No public contributions recorded</h3>
          <p className="text-xs text-slate-500 mt-1">Be the first to contribute to active emergency relief operations.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {donations.map((don) => (
            <div
              key={don._id}
              className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm hover:shadow-md transition-all sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="space-y-2 flex-1">
                {/* Reference & Donor */}
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-extrabold text-brand-700 bg-brand-50 px-2 py-0.5 rounded border border-brand-200">
                    {don.donationCode}
                  </span>

                  <span className="font-bold text-slate-900 text-sm">
                    {don.donorId?.anonymous ? 'Anonymous Donor' : don.donorId?.name || 'Supporter'}
                  </span>

                  {don.donorId?.anonymous && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                      <Eye className="h-3 w-3 text-slate-400" />
                      Anonymous
                    </span>
                  )}
                </div>

                {/* Amount / Goods Summary */}
                <div>
                  {don.type === 'money' ? (
                    <span className="text-lg font-extrabold text-emerald-600">
                      ₹{don.amount?.toLocaleString()} INR
                    </span>
                  ) : (
                    <div className="flex flex-wrap gap-1.5 mt-1">
                      {don.items?.map((item, idx) => (
                        <span
                          key={idx}
                          className="inline-flex items-center gap-1 rounded-md bg-purple-50 px-2 py-0.5 text-xs font-semibold text-purple-800 border border-purple-200"
                        >
                          <Package className="h-3 w-3" />
                          {item.name} ({item.quantity} {item.unit})
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Impact Delivery Tracing Badge */}
                <div className="flex items-center gap-2 pt-1">
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-800 border border-blue-200">
                    <Truck className="h-3.5 w-3.5 text-blue-600" />
                    <span>Impact Trace: {don.impactSummary || 'Allocated to Campaign'}</span>
                  </div>

                  <span className="text-xs text-slate-400">
                    Target: <span className="font-semibold text-slate-600">{don.campaignId?.name}</span>
                  </span>
                </div>
              </div>

              {/* Receipt Download Trigger */}
              <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-3 sm:border-t-0 sm:pt-0">
                <button
                  onClick={() => handleDownloadReceipt(don._id)}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50 transition-colors"
                >
                  <Download className="h-3.5 w-3.5 text-brand-600" />
                  PDF Receipt
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Contribution Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-lg font-bold text-slate-900">Make an Emergency Contribution</h3>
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
                  Donor Full Name *
                </label>
                <input
                  type="text"
                  {...register('donorName')}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500"
                  placeholder="e.g. David Miller"
                />
                {errors.donorName && <p className="mt-1 text-xs text-red-600">{errors.donorName.message}</p>}
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="anonymous-check"
                  {...register('anonymous')}
                  className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                />
                <label htmlFor="anonymous-check" className="text-xs font-semibold text-slate-700 cursor-pointer">
                  Hide name on public audit feed (Anonymous Donor)
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-700 tracking-wider mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    {...register('email')}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500"
                    placeholder="david@example.com"
                  />
                  {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>}
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-700 tracking-wider mb-1">
                    Phone (Optional)
                  </label>
                  <input
                    type="text"
                    {...register('phone')}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500"
                    placeholder="+1 (555) 019-2831"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-700 tracking-wider mb-1">
                  Target Relief Campaign *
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

              {/* Contribution Type Toggle */}
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-700 tracking-wider mb-1">
                  Contribution Type *
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <label className="flex items-center justify-center gap-2 rounded-lg border border-slate-200 p-2.5 text-xs font-semibold cursor-pointer has-[:checked]:border-brand-600 has-[:checked]:bg-brand-50 has-[:checked]:text-brand-700">
                    <input type="radio" value="money" {...register('type')} className="hidden" />
                    <DollarSign className="h-4 w-4 text-emerald-600" />
                    Financial Aid (₹)
                  </label>
                  <label className="flex items-center justify-center gap-2 rounded-lg border border-slate-200 p-2.5 text-xs font-semibold cursor-pointer has-[:checked]:border-brand-600 has-[:checked]:bg-brand-50 has-[:checked]:text-brand-700">
                    <input type="radio" value="goods" {...register('type')} className="hidden" />
                    <Package className="h-4 w-4 text-purple-600" />
                    Material Goods
                  </label>
                </div>
              </div>

              {donationType === 'money' ? (
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-700 tracking-wider mb-1">
                    Amount (INR ₹) *
                  </label>
                  <input
                    type="number"
                    min="1"
                    {...register('amount')}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500"
                  />
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-semibold uppercase text-slate-700 tracking-wider">
                      Material Goods Manifest *
                    </label>
                    <button
                      type="button"
                      onClick={() => appendItem({ name: '', quantity: 1, unit: 'Boxes' })}
                      className="text-xs text-brand-600 font-semibold hover:underline"
                    >
                      + Add Item
                    </button>
                  </div>

                  {itemFields.map((field, index) => (
                    <div key={field.id} className="flex items-center gap-2 bg-slate-50 p-2 rounded-lg border border-slate-200">
                      <input
                        type="text"
                        placeholder="Item Name"
                        {...register(`items.${index}.name`)}
                        className="flex-1 rounded border border-slate-300 px-2 py-1 text-xs outline-none bg-white"
                      />
                      <input
                        type="number"
                        min="1"
                        placeholder="Qty"
                        {...register(`items.${index}.quantity`)}
                        className="w-20 rounded border border-slate-300 px-2 py-1 text-xs outline-none bg-white font-semibold"
                      />
                      <input
                        type="text"
                        placeholder="Unit"
                        {...register(`items.${index}.unit`)}
                        className="w-20 rounded border border-slate-300 px-2 py-1 text-xs outline-none bg-white"
                      />
                      {itemFields.length > 1 && (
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
              )}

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
                  {isSubmitting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'Record Contribution & Issue Receipt'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default DonationsPage;
