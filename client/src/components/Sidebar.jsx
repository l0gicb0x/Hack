import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Megaphone,
  Home,
  Boxes,
  Truck,
  Users,
  HeartHandshake,
  BarChart3,
} from 'lucide-react';

const navItems = [
  { name: 'Dashboard', path: '/', icon: LayoutDashboard },
  { name: 'Campaigns', path: '/campaigns', icon: Megaphone },
  { name: 'Relief Camps', path: '/camps', icon: Home },
  { name: 'Inventory', path: '/inventory', icon: Boxes },
  { name: 'Dispatches', path: '/dispatches', icon: Truck },
  { name: 'Volunteers', path: '/volunteers', icon: Users },
  { name: 'Donations', path: '/donations', icon: HeartHandshake },
  { name: 'Analytics', path: '/analytics', icon: BarChart3 },
];

const Sidebar = () => {
  return (
    <>
      {/* Desktop & Tablet Sidebar (Left fixed panel) */}
      <aside className="hidden md:flex md:w-64 flex-col border-r border-slate-200 bg-white min-h-[calc(100vh-4rem)] p-4 shrink-0">
        <div className="text-xs font-semibold uppercase tracking-wider text-slate-400 px-3 mb-2">
          Navigation
        </div>
        <nav className="flex flex-col gap-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === '/'}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-lg px-3 min-h-[44px] text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-brand-50 text-brand-700 font-semibold border-l-4 border-brand-600'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.name}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* Sidebar Footer Info */}
        <div className="mt-auto pt-4 border-t border-slate-100 px-3 text-xs text-slate-400">
          <p className="font-medium text-slate-600">NGO Relief v2.0</p>
          <p>Field Ready Mobile Edition</p>
        </div>
      </aside>

      {/* Mobile Bottom Navigation Bar with Min 44px Touch Targets */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 flex h-16 w-full items-center justify-around border-t border-slate-200 bg-white px-1 shadow-lg md:hidden">
        {navItems.slice(0, 5).map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/'}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center min-h-[44px] min-w-[44px] px-2 py-1 text-[11px] font-medium transition-colors ${
                  isActive ? 'text-brand-600 font-bold' : 'text-slate-500 hover:text-slate-800'
                }`
              }
            >
              <Icon className="h-5 w-5 mb-0.5" />
              <span className="truncate max-w-[64px]">{item.name}</span>
            </NavLink>
          );
        })}
      </nav>
    </>
  );
};

export default Sidebar;
