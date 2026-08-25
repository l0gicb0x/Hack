import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { ShieldAlert, LogIn, Loader2, UserCheck } from 'lucide-react';

const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

const demoAccounts = [
  { role: 'Admin', email: 'admin@ngo.org', password: 'password123', color: 'bg-purple-100 text-purple-700 hover:bg-purple-200' },
  { role: 'Coordinator', email: 'coordinator@ngo.org', password: 'password123', color: 'bg-blue-100 text-blue-700 hover:bg-blue-200' },
  { role: 'Volunteer', email: 'volunteer@ngo.org', password: 'password123', color: 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200' },
  { role: 'Donor', email: 'donor@ngo.org', password: 'password123', color: 'bg-amber-100 text-amber-700 hover:bg-amber-200' },
];

const LoginPage = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/';

  const [authError, setAuthError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const onSubmit = async (data) => {
    setAuthError('');
    setIsSubmitting(true);
    const result = await login(data.email, data.password);
    setIsSubmitting(false);

    if (result.success) {
      toast.success('Signed in successfully!');
      navigate(from, { replace: true });
    } else {
      setAuthError(result.error);
      toast.error(result.error || 'Authentication failed');
    }
  };

  const handleQuickFill = (account) => {
    setValue('email', account.email);
    setValue('password', account.password);
    setAuthError('');
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-slate-950 px-4 py-12 sm:px-6 lg:px-8">
      <div className="relative w-full max-w-md space-y-7 rounded-3xl border border-white/[0.1] bg-slate-900/65 p-7 shadow-2xl shadow-black/40 backdrop-blur-2xl sm:p-8">
        <div className="text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-sky-400/10 text-sky-300 shadow-lg shadow-sky-500/10 ring-1 ring-sky-400/20">
            <ShieldAlert className="h-8 w-8" />
          </div>
          <h2 className="mt-4 text-2xl font-extrabold tracking-tight text-white">
            Relief Operations Portal
          </h2>
          <p className="mt-1 text-sm text-slate-500">Sign in to your authorized account</p>
        </div>

        {authError && (
          <div className="rounded-xl bg-rose-500/10 p-4 border border-rose-400/15 text-sm text-rose-200 font-medium flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 shrink-0 text-red-600" />
            <span>{authError}</span>
          </div>
        )}

        <form className="mt-6 space-y-5" onSubmit={handleSubmit(onSubmit)}>
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
              Email Address
            </label>
            <input
              type="email"
              {...register('email')}
              className={`w-full rounded-lg border px-3.5 py-2.5 text-sm outline-none transition-all ${
                errors.email
                  ? 'border-rose-500 focus:ring-2 focus:ring-rose-400/10'
                  : 'border-white/[0.12] focus:border-sky-400/50 focus:ring-2 focus:ring-sky-400/10'
              }`}
              placeholder="name@ngo.org"
            />
            {errors.email && (
              <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
              Password
            </label>
            <input
              type="password"
              {...register('password')}
              className={`w-full rounded-lg border px-3.5 py-2.5 text-sm outline-none transition-all ${
                errors.password
                  ? 'border-rose-500 focus:ring-2 focus:ring-rose-400/10'
                  : 'border-white/[0.12] focus:border-sky-400/50 focus:ring-2 focus:ring-sky-400/10'
              }`}
              placeholder="••••••••"
            />
            {errors.password && (
              <p className="mt-1 text-xs text-red-600">{errors.password.message}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-sky-500/90 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-sky-500/15 hover:bg-sky-400 active:scale-[0.99] transition-all disabled:opacity-50"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Signing in...
              </>
            ) : (
              <>
                <LogIn className="h-4 w-4" />
                Sign In
              </>
            )}
          </button>
        </form>

        {/* Demo Quick-Fill Accounts */}
        <div className="pt-4 border-t border-white/[0.08]">
          <div className="flex items-center gap-1 text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
            <UserCheck className="h-3.5 w-3.5" />
            Quick Demo Logins
          </div>
          <div className="grid grid-cols-2 gap-2">
            {demoAccounts.map((account) => (
              <button
                key={account.role}
                type="button"
                onClick={() => handleQuickFill(account)}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${account.color}`}
              >
                {account.role} Demo
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
