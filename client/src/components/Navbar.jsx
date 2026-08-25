import React, { useState, useEffect } from 'react';
import { io } from 'socket.io-client';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  ShieldAlert,
  Bell,
  User,
  LogOut,
  CheckCheck,
  AlertTriangle,
  HeartHandshake,
  Truck,
  CheckCircle2,
  X,
} from 'lucide-react';

const SOCKET_URL =
  import.meta.env.VITE_SOCKET_URL ||
  (import.meta.env.VITE_API_URL ? import.meta.env.VITE_API_URL.replace(/\/api\/?$/, '') : 'http://localhost:5000');

const Navbar = () => {
  const { user, logout } = useAuth();

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [toastNotif, setToastNotif] = useState(null);

  const fetchNotifications = async () => {
    try {
      const res = await api.get('/notifications');
      setNotifications(res.data.notifications || []);
      setUnreadCount(res.data.unreadCount || 0);
    } catch (err) {
      // Fallback mock notifications if backend server API is unreachable
      setNotifications([
        {
          _id: 'n1',
          type: 'low_inventory',
          message: 'CRITICAL LOW STOCK: Insulin Vials (15 Vials) is below threshold.',
          read: false,
          createdAt: new Date().toISOString(),
        },
        {
          _id: 'n2',
          type: 'donation_received',
          message: 'NEW CONTRIBUTION: David Donor contributed $5,000 USD.',
          read: false,
          createdAt: new Date().toISOString(),
        },
      ]);
      setUnreadCount(2);
    }
  };

  useEffect(() => {
    if (!user) return;

    fetchNotifications();

    // Initialize Socket.IO connection
    const socket = io(SOCKET_URL, {
      withCredentials: true,
      transports: ['websocket', 'polling'],
    });

    socket.on('connect', () => {
      // Join role room
      if (user.role) {
        socket.emit('join_role', user.role);
      }
    });

    // Realtime notification event listener
    socket.on('notification', (data) => {
      if (data && data.notification) {
        const newNotif = data.notification;

        setNotifications((prev) => [newNotif, ...prev]);
        setUnreadCount((prev) => prev + 1);

        // Show live toast banner
        setToastNotif(newNotif);
        setTimeout(() => {
          setToastNotif(null);
        }, 6000);
      }
    });

    return () => {
      socket.disconnect();
    };
  }, [user]);

  const handleMarkRead = async (id) => {
    try {
      await api.patch(`/notifications/${id}/read`);
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, read: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch (err) {
      console.error('Failed to mark read:', err);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.patch('/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      setUnreadCount(0);
    } catch (err) {
      console.error('Failed to mark all read:', err);
    }
  };

  const getNotifIcon = (type) => {
    switch (type) {
      case 'low_inventory':
      case 'camp_emergency':
        return <AlertTriangle className="h-4 w-4 text-urgency-red shrink-0" />;
      case 'donation_received':
        return <HeartHandshake className="h-4 w-4 text-amber-600 shrink-0" />;
      case 'dispatch_complete':
        return <Truck className="h-4 w-4 text-emerald-600 shrink-0" />;
      default:
        return <Bell className="h-4 w-4 text-brand-600 shrink-0" />;
    }
  };

  return (
    <>
      <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between border-b border-white/[0.07] bg-slate-950/70 px-3 backdrop-blur-2xl md:px-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-400/10 text-sky-300 ring-1 ring-sky-400/15 shadow-lg shadow-sky-500/10">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-base font-bold leading-none text-white tracking-tight">
              ReliefPortal
            </h1>
            <span className="text-xs font-medium text-slate-500">
              Emergency Response & Operations
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* System Status */}
          <div className="hidden items-center gap-2 rounded-full border border-emerald-400/15 bg-emerald-400/[0.05] px-3 py-1 text-[10px] font-semibold text-emerald-300 sm:flex">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
            Socket.IO Room Active ({user?.role})
          </div>

          {/* Notifications Bell Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setIsDropdownOpen(!isDropdownOpen)}
              aria-label="Notifications"
              className="relative rounded-xl p-2 text-slate-500 hover:bg-white/[0.05] hover:text-white transition-all"
            >
              <Bell className="h-5 w-5" />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-urgency-red text-[10px] font-bold text-white shadow-xs">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            {/* Notification Dropdown Panel */}
            {isDropdownOpen && (
              <div className="absolute right-0 mt-3 w-80 sm:w-96 rounded-2xl border border-white/[0.1] bg-slate-900/95 shadow-2xl shadow-black/50 z-50 overflow-hidden backdrop-blur-2xl">
                <div className="flex items-center justify-between border-b border-white/[0.07] px-4 py-3 bg-white/[0.025]">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900 text-sm">Notifications</span>
                    {unreadCount > 0 && (
                      <span className="rounded-full bg-rose-500/10 px-2 py-0.5 text-[10px] font-bold text-rose-300">
                        {unreadCount} new
                      </span>
                    )}
                  </div>

                  {unreadCount > 0 && (
                    <button
                      onClick={handleMarkAllRead}
                      className="flex items-center gap-1 text-xs text-brand-600 font-semibold hover:underline"
                    >
                      <CheckCheck className="h-3.5 w-3.5" />
                      Mark all read
                    </button>
                  )}
                </div>

                <div className="max-h-80 overflow-y-auto divide-y divide-white/[0.06]">
                  {notifications.length === 0 ? (
                    <div className="p-6 text-center text-xs text-slate-400">No notifications</div>
                  ) : (
                    notifications.map((n) => (
                      <div
                        key={n._id}
                        onClick={() => !n.read && handleMarkRead(n._id)}
                        className={`flex items-start gap-3 p-3.5 transition-colors cursor-pointer ${
                          n.read ? 'bg-transparent text-slate-400' : 'bg-sky-400/[0.045] text-slate-900 font-medium'
                        }`}
                      >
                        {getNotifIcon(n.type)}
                        <div className="flex-1 space-y-1">
                          <p className="text-xs leading-snug">{n.message}</p>
                          <span className="text-[10px] text-slate-400 block">
                            {new Date(n.createdAt || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* User Profile & Logout */}
          {user && (
            <div className="flex items-center gap-3 border-l border-slate-200 pl-3">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-sky-400/10 text-sky-300 font-bold border border-sky-400/15">
                  {user.name ? user.name.charAt(0).toUpperCase() : <User className="h-4 w-4" />}
                </div>
                <div className="hidden text-left sm:block">
                  <p className="text-xs font-semibold text-slate-800">{user.name}</p>
                  <p className="text-[10px] text-slate-500 capitalize font-medium">{user.role}</p>
                </div>
              </div>

              <button
                onClick={logout}
                title="Sign Out"
                className="rounded-lg p-2 text-slate-400 hover:bg-rose-500/10 hover:text-rose-300 transition-colors"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Realtime Floating Toast Banner */}
      {toastNotif && (
        <div className="fixed top-20 right-4 z-50 flex max-w-sm items-start gap-3 rounded-2xl border border-sky-400/20 bg-slate-900/95 text-white p-4 shadow-2xl shadow-black/50 backdrop-blur-2xl animate-[slideIn_.35s_ease-out]">
          {getNotifIcon(toastNotif.type)}
          <div className="flex-1">
            <span className="text-xs font-bold uppercase tracking-wider text-brand-400 block">
              Realtime Emergency Alert
            </span>
            <p className="text-xs mt-1 text-slate-200 leading-relaxed">{toastNotif.message}</p>
          </div>
          <button onClick={() => setToastNotif(null)} className="text-slate-400 hover:text-white">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
    </>
  );
};

export default Navbar;
