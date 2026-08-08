import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  Users,
  Plus,
  Search,
  Calendar,
  Clock,
  CheckCircle,
  UserCheck,
  Stethoscope,
  Car,
  Utensils,
  Truck,
  Boxes,
  X,
  Loader2,
  AlertCircle,
  ShieldAlert,
} from 'lucide-react';

const shiftSchema = z.object({
  campId: z.string().min(1, 'Please select a relief camp'),
  date: z.string().min(1, 'Date is required'),
  startTime: z.string().min(1, 'Start time is required'),
  endTime: z.string().min(1, 'End time is required'),
  roleNeeded: z.string().min(3, 'Role description is required'),
  requiredSkill: z.enum(['medical', 'driver', 'cook', 'logistics', 'distribution']),
  maxVolunteers: z.coerce.number().min(1).default(5),
});

const defaultVolunteersMock = [
  {
    _id: 'vol-1',
    userId: { name: 'Elena Volunteer', email: 'volunteer@ngo.org', phone: '+1 (555) 017-3342' },
    skills: ['medical', 'logistics'],
    availability: true,
    transport: true,
    experience: 'Advanced EMT',
  },
  {
    _id: 'vol-2',
    userId: { name: 'Marcus Driver', email: 'marcus@ngo.org', phone: '+1 (555) 443-8811' },
    skills: ['driver', 'logistics'],
    availability: true,
    transport: true,
    experience: 'Heavy Commercial Vehicle License',
  },
  {
    _id: 'vol-3',
    userId: { name: 'Sophia Chef', email: 'sophia@ngo.org', phone: '+1 (555) 991-0022' },
    skills: ['cook', 'distribution'],
    availability: true,
    transport: false,
    experience: 'Mass Kitchen Operations',
  },
];

const defaultShiftsMock = [
  {
    _id: 'shift-1',
    campId: { _id: 'camp-1', name: 'Northern Hope Relief Camp #1' },
    date: '2026-08-08T00:00:00Z',
    timeRange: { start: '2026-08-08T08:00:00Z', end: '2026-08-08T16:00:00Z' },
    roleNeeded: 'Triage Medical Specialist',
    requiredSkill: 'medical',
    maxVolunteers: 3,
    assignedVolunteers: [
      {
        _id: 'assign-1',
        volunteerId: { _id: 'vol-1', userId: { name: 'Elena Volunteer' } },
        status: 'assigned',
      },
    ],
  },
  {
    _id: 'shift-2',
    campId: { _id: 'camp-2', name: 'Bay Area Temporary Shelter' },
    date: '2026-08-08T00:00:00Z',
    timeRange: { start: '2026-08-08T12:00:00Z', end: '2026-08-08T20:00:00Z' },
    roleNeeded: 'Supply Convoy Driver',
    requiredSkill: 'driver',
    maxVolunteers: 2,
    assignedVolunteers: [],
  },
];

const VolunteersPage = () => {
  const { user } = useAuth();
  const canManage = user?.role === 'admin' || user?.role === 'coordinator';

  const [activeTab, setActiveTab] = useState('shifts');
  const [volunteers, setVolunteers] = useState([]);
  const [shifts, setShifts] = useState([]);
  const [campsList, setCampsList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Modals
  const [isShiftModalOpen, setIsShiftModalOpen] = useState(false);
  const [assignShift, setAssignShift] = useState(null);
  const [modalError, setModalError] = useState('');

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(shiftSchema),
    defaultValues: {
      campId: '',
      date: new Date().toISOString().split('T')[0],
      startTime: '08:00',
      endTime: '16:00',
      roleNeeded: '',
      requiredSkill: 'medical',
      maxVolunteers: 5,
    },
  });

  const fetchVolunteersData = async () => {
    setLoading(true);
    try {
      const volRes = await api.get('/volunteers');
      setVolunteers(volRes.data.volunteers || []);

      const shiftRes = await api.get('/volunteers/shifts');
      setShifts(shiftRes.data.shifts || []);

      const campRes = await api.get('/camps');
      setCampsList(campRes.data.camps || []);
    } catch (err) {
      console.warn('Backend volunteer API unavailable, using mock data:', err.message);
      setVolunteers(defaultVolunteersMock);
      setShifts(defaultShiftsMock);
      setCampsList([
        { _id: 'camp-1', name: 'Northern Hope Relief Camp #1' },
        { _id: 'camp-2', name: 'Bay Area Temporary Shelter' },
      ]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVolunteersData();
  }, []);

  const openCreateShiftModal = () => {
    setModalError('');
    reset({
      campId: campsList[0]?._id || '',
      date: new Date().toISOString().split('T')[0],
      startTime: '08:00',
      endTime: '16:00',
      roleNeeded: '',
      requiredSkill: 'medical',
      maxVolunteers: 5,
    });
    setIsShiftModalOpen(true);
  };

  const handleAssignVolunteer = async (volunteerId) => {
    setModalError('');
    try {
      await api.post(`/volunteers/shifts/${assignShift._id}/assign`, { volunteerId });
      toast.success('Volunteer assigned to shift');
      setAssignShift(null);
      fetchVolunteersData();
    } catch (err) {
      const errMsg = err.response?.data?.error || 'Failed to assign volunteer to shift';
      setModalError(errMsg);
      toast.error(errMsg);
    }
  };

  const onShiftSubmit = async (data) => {
    setModalError('');
    try {
      await api.post('/volunteers/shifts', data);
      toast.success('Shift created successfully');
      setIsShiftModalOpen(false);
      fetchVolunteersData();
    } catch (err) {
      const errMsg = err.response?.data?.error || 'Failed to create shift';
      setModalError(errMsg);
      toast.error(errMsg);
    }
  };

  const getSkillIcon = (skill) => {
    switch (skill) {
      case 'medical':
        return <Stethoscope className="h-3.5 w-3.5 text-red-600" />;
      case 'driver':
        return <Car className="h-3.5 w-3.5 text-blue-600" />;
      case 'cook':
        return <Utensils className="h-3.5 w-3.5 text-amber-600" />;
      case 'logistics':
        return <Boxes className="h-3.5 w-3.5 text-purple-600" />;
      case 'distribution':
        return <Truck className="h-3.5 w-3.5 text-emerald-600" />;
      default:
        return null;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Volunteer Management</h2>
          <p className="text-sm text-slate-500">
            Shift scheduling with skill-match filtering and double-booking conflict prevention
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1 shadow-xs">
            <button
              onClick={() => setActiveTab('shifts')}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-all ${
                activeTab === 'shifts' ? 'bg-brand-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Shift Roster
            </button>
            <button
              onClick={() => setActiveTab('directory')}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-all ${
                activeTab === 'directory' ? 'bg-brand-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Volunteer Directory
            </button>
          </div>

          {canManage && (
            <button
              onClick={openCreateShiftModal}
              className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-md hover:bg-brand-700 active:scale-95 transition-all"
            >
              <Plus className="h-4 w-4" />
              Create Shift
            </button>
          )}
        </div>
      </div>

      {/* TABS CONTENT */}
      {activeTab === 'shifts' ? (
        /* SHIFTS ROSTER VIEW */
        <div className="space-y-4">
          {loading ? (
            <div className="p-8 text-center text-slate-400">Loading shift rosters...</div>
          ) : shifts.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center">
              <Calendar className="h-10 w-10 text-slate-300 mb-3" />
              <h3 className="text-base font-bold text-slate-800">No shifts scheduled</h3>
              <p className="text-xs text-slate-500 mt-1">Create shifts to assign volunteers to relief camps.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {shifts.map((shift) => {
                const assignedCount = shift.assignedVolunteers?.length || 0;
                const isFull = assignedCount >= shift.maxVolunteers;

                return (
                  <div
                    key={shift._id}
                    className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-sm hover:shadow-md transition-all space-y-4"
                  >
                    <div>
                      {/* Shift Header */}
                      <div className="flex items-start justify-between">
                        <div>
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 bg-brand-50 px-2 py-0.5 rounded border border-brand-100 uppercase tracking-wider">
                            {shift.requiredSkill} Needed
                          </span>
                          <h3 className="mt-1 text-base font-bold text-slate-900">{shift.roleNeeded}</h3>
                          <p className="text-xs text-slate-500 font-medium">
                            {typeof shift.campId === 'object' ? shift.campId?.name : 'Relief Camp'}
                          </p>
                        </div>

                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                            isFull
                              ? 'bg-amber-100 text-amber-800 border border-amber-200'
                              : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                          }`}
                        >
                          {assignedCount} / {shift.maxVolunteers} Filled
                        </span>
                      </div>

                      {/* Time & Date */}
                      <div className="mt-3 flex items-center gap-4 text-xs text-slate-600 bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                        <div className="flex items-center gap-1.5 font-medium">
                          <Calendar className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                          <span>{new Date(shift.date).toLocaleDateString()}</span>
                        </div>
                        <div className="flex items-center gap-1.5 font-medium">
                          <Clock className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                          <span>
                            {new Date(shift.timeRange?.start).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} –{' '}
                            {new Date(shift.timeRange?.end).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                      </div>

                      {/* Assigned Volunteers List */}
                      <div className="mt-4">
                        <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 block mb-2">
                          Assigned Volunteers
                        </span>
                        {shift.assignedVolunteers && shift.assignedVolunteers.length > 0 ? (
                          <div className="space-y-1.5">
                            {shift.assignedVolunteers.map((assignment) => (
                              <div
                                key={assignment._id}
                                className="flex items-center justify-between text-xs bg-slate-100/70 px-3 py-1.5 rounded border border-slate-200"
                              >
                                <span className="font-medium text-slate-800">
                                  {assignment.volunteerId?.userId?.name || 'Volunteer'}
                                </span>
                                <span className="text-[10px] uppercase font-bold text-slate-500">
                                  {assignment.status}
                                </span>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400 italic">No volunteers assigned yet</span>
                        )}
                      </div>
                    </div>

                    {/* Footer Action */}
                    {canManage && !isFull && (
                      <div className="pt-3 border-t border-slate-100 flex justify-end">
                        <button
                          onClick={() => {
                            setModalError('');
                            setAssignShift(shift);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-700 shadow-xs transition-colors"
                        >
                          <UserCheck className="h-3.5 w-3.5" />
                          Assign Volunteer
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* VOLUNTEER DIRECTORY VIEW: Desktop Table (hidden md:block) & Mobile Stacked Cards (md:hidden) */
        <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          {/* Desktop Table View */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="py-3 px-4">Volunteer Name</th>
                  <th className="py-3 px-4">Skills & Capabilities</th>
                  <th className="py-3 px-4">Experience</th>
                  <th className="py-3 px-4">Transport</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {volunteers.map((vol) => (
                  <tr key={vol._id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-800">{vol.userId?.name || 'Volunteer'}</div>
                      <span className="text-xs text-slate-400">{vol.userId?.email}</span>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="flex flex-wrap gap-1.5">
                        {vol.skills?.map((sk) => (
                          <span
                            key={sk}
                            className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold capitalize text-slate-700 border border-slate-200"
                          >
                            {getSkillIcon(sk)}
                            {sk}
                          </span>
                        ))}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 text-xs font-medium text-slate-600">
                      {vol.experience || 'General Response'}
                    </td>

                    <td className="py-3.5 px-4 text-xs font-medium text-slate-600">
                      {vol.transport ? (
                        <span className="text-emerald-700 font-semibold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                          Has Vehicle
                        </span>
                      ) : (
                        <span className="text-slate-400">No Transport</span>
                      )}
                    </td>

                    <td className="py-3.5 px-4 text-xs">
                      {vol.availability ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-bold">
                          <CheckCircle className="h-3.5 w-3.5" />
                          Available
                        </span>
                      ) : (
                        <span className="text-slate-400">Unavailable</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Stacked Card View (md:hidden) */}
          <div className="divide-y divide-slate-100 md:hidden">
            {volunteers.map((vol) => (
              <div key={vol._id} className="p-4 space-y-2 bg-white">
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="font-bold text-slate-900 text-sm">{vol.userId?.name || 'Volunteer'}</h4>
                    <p className="text-xs text-slate-500">{vol.userId?.email}</p>
                  </div>
                  <div>
                    {vol.availability ? (
                      <span className="inline-flex items-center gap-1 text-emerald-700 text-xs font-bold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                        <CheckCircle className="h-3 w-3" />
                        Available
                      </span>
                    ) : (
                      <span className="text-slate-400 text-xs">Unavailable</span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap gap-1 pt-1">
                  {vol.skills?.map((sk) => (
                    <span
                      key={sk}
                      className="inline-flex items-center gap-1 rounded bg-slate-100 px-2 py-0.5 text-[11px] font-semibold capitalize text-slate-700"
                    >
                      {getSkillIcon(sk)}
                      {sk}
                    </span>
                  ))}
                </div>

                <div className="flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-100">
                  <span>Exp: {vol.experience || 'General'}</span>
                  <span>{vol.transport ? '🚙 Vehicle Ready' : 'Pedestrian'}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SKILL MATCHING ASSIGNMENT MODAL */}
      {assignShift && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">Assign Volunteer to Shift</h3>
                <p className="text-xs text-slate-500">
                  {assignShift.roleNeeded} (Skill Required: <span className="font-semibold text-brand-600 uppercase">{assignShift.requiredSkill}</span>)
                </p>
              </div>
              <button
                onClick={() => setAssignShift(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {modalError && (
              <div className="mt-4 rounded-lg bg-red-50 p-4 border border-red-200 text-xs font-medium text-red-800 flex items-start gap-2">
                <ShieldAlert className="h-5 w-5 shrink-0 text-red-600 mt-0.5" />
                <span>{modalError}</span>
              </div>
            )}

            <div className="mt-4 space-y-4">
              {/* Skill Matching Section (Top Section) */}
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 block mb-2">
                  Matching Volunteers (Has Skill: "{assignShift.requiredSkill}")
                </span>
                <div className="space-y-2">
                  {volunteers
                    .filter((v) => v.skills?.includes(assignShift.requiredSkill))
                    .map((vol) => (
                      <div
                        key={vol._id}
                        className="flex items-center justify-between bg-emerald-50/60 p-3 rounded-lg border border-emerald-200"
                      >
                        <div>
                          <p className="text-xs font-bold text-slate-900">{vol.userId?.name || 'Volunteer'}</p>
                          <p className="text-[11px] text-slate-500">{vol.experience}</p>
                        </div>
                        <button
                          onClick={() => handleAssignVolunteer(vol._id)}
                          className="rounded-lg bg-emerald-600 px-3 py-1 text-xs font-semibold text-white hover:bg-emerald-700 shadow-xs"
                        >
                          Assign Match
                        </button>
                      </div>
                    ))}
                  {volunteers.filter((v) => v.skills?.includes(assignShift.requiredSkill)).length === 0 && (
                    <p className="text-xs text-slate-400 italic">No volunteers directly matching skill "{assignShift.requiredSkill}"</p>
                  )}
                </div>
              </div>

              {/* Full List Section (Below Section) */}
              <div className="pt-3 border-t border-slate-100">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block mb-2">
                  All Other Volunteers
                </span>
                <div className="space-y-2">
                  {volunteers
                    .filter((v) => !v.skills?.includes(assignShift.requiredSkill))
                    .map((vol) => (
                      <div
                        key={vol._id}
                        className="flex items-center justify-between bg-slate-50 p-2.5 rounded-lg border border-slate-200"
                      >
                        <div>
                          <p className="text-xs font-semibold text-slate-800">{vol.userId?.name || 'Volunteer'}</p>
                          <span className="text-[10px] text-slate-400">Skills: {vol.skills?.join(', ')}</span>
                        </div>
                        <button
                          onClick={() => handleAssignVolunteer(vol._id)}
                          className="rounded-lg border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          Assign
                        </button>
                      </div>
                    ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CREATE SHIFT MODAL */}
      {isShiftModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-lg font-bold text-slate-900">Create New Volunteer Shift</h3>
              <button
                onClick={() => setIsShiftModalOpen(false)}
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

            <form onSubmit={handleSubmit(onShiftSubmit)} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-700 tracking-wider mb-1">
                  Relief Camp Location *
                </label>
                <select
                  {...register('campId')}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500"
                >
                  <option value="">Select Camp</option>
                  {campsList.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                {errors.campId && <p className="mt-1 text-xs text-red-600">{errors.campId.message}</p>}
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-700 tracking-wider mb-1">
                  Role Description *
                </label>
                <input
                  type="text"
                  {...register('roleNeeded')}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500"
                  placeholder="e.g. Triage Specialist, Food Distribution Leader"
                />
                {errors.roleNeeded && <p className="mt-1 text-xs text-red-600">{errors.roleNeeded.message}</p>}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-700 tracking-wider mb-1">
                    Required Skill Tag *
                  </label>
                  <select
                    {...register('requiredSkill')}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500"
                  >
                    <option value="medical">Medical</option>
                    <option value="driver">Driver</option>
                    <option value="cook">Cook</option>
                    <option value="logistics">Logistics</option>
                    <option value="distribution">Distribution</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-700 tracking-wider mb-1">
                    Max Volunteers Needed
                  </label>
                  <input
                    type="number"
                    {...register('maxVolunteers')}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-1">
                  <label className="block text-xs font-semibold uppercase text-slate-700 tracking-wider mb-1">
                    Shift Date *
                  </label>
                  <input
                    type="date"
                    {...register('date')}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-700 tracking-wider mb-1">
                    Start Time *
                  </label>
                  <input
                    type="time"
                    {...register('startTime')}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-700 tracking-wider mb-1">
                    End Time *
                  </label>
                  <input
                    type="time"
                    {...register('endTime')}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsShiftModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-xs font-semibold text-white shadow hover:bg-brand-700 disabled:opacity-50"
                >
                  {isSubmitting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'Create Shift'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default VolunteersPage;
