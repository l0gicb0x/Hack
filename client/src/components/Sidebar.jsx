import React from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Megaphone, Home, Boxes, Truck, Users, HeartHandshake, BarChart3, Radio } from 'lucide-react';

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

const Sidebar = () => (
  <>
    <aside className="sticky top-16 hidden h-[calc(100vh-4rem)] w-[228px] shrink-0 flex-col border-r border-white/[0.07] bg-slate-950/45 p-3 backdrop-blur-2xl md:flex">
      <div className="mb-3 rounded-xl border border-white/[0.07] bg-white/[0.025] p-3">
        <div className="flex items-center gap-2">
          <span className="relative flex h-8 w-8 items-center justify-center rounded-lg bg-sky-400/10 text-sky-300 ring-1 ring-sky-400/15"><Radio className="h-4 w-4" /><span className="absolute -right-0.5 -top-0.5 h-2 w-2 animate-pulse rounded-full bg-emerald-400 ring-2 ring-slate-950" /></span>
          <div><p className="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-300">Command Center</p><p className="text-[10px] text-slate-600">Live operations network</p></div>
        </div>
      </div>
      <p className="mb-2 px-2 text-[9px] font-bold uppercase tracking-[0.2em] text-slate-600">Workspace</p>
      <nav className="flex flex-col gap-1">
        {navItems.map(({ name, path, icon: Icon }) => (
          <NavLink key={path} to={path} end={path === '/'} className={({ isActive }) => `group relative flex min-h-10 items-center gap-3 rounded-xl px-3 text-xs font-semibold transition-all duration-200 ${isActive ? 'bg-sky-400/10 text-sky-200 shadow-[inset_0_0_20px_rgba(56,189,248,.04)] ring-1 ring-sky-400/15' : 'text-slate-500 hover:bg-white/[0.045] hover:text-slate-200'}`}>
            <Icon className={`h-4 w-4 shrink-0 transition-transform group-hover:scale-110 ${isActive ? 'text-sky-300' : ''}`} />
            <span>{name}</span>{isActive && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-sky-300 shadow-[0_0_10px_rgba(56,189,248,.8)]" />}
          </NavLink>
        ))}
      </nav>
      <div className="mt-auto rounded-xl border border-emerald-400/10 bg-emerald-400/[0.035] p-3">
        <div className="flex items-center gap-2"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" /><span className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">All systems operational</span></div>
        <p className="mt-1 text-[9px] text-slate-600">ReliefPortal · Field Edition 2.0</p>
      </div>
    </aside>

    <nav className="fixed bottom-2 left-2 right-2 z-40 flex h-[60px] items-center justify-around rounded-2xl border border-white/[0.1] bg-slate-950/80 px-1 shadow-2xl backdrop-blur-2xl md:hidden">
      {navItems.slice(0, 5).map(({ name, path, icon: Icon }) => (
        <NavLink key={path} to={path} end={path === '/'} className={({ isActive }) => `flex min-w-12 flex-col items-center justify-center rounded-xl px-2 py-1.5 text-[9px] font-semibold transition-all ${isActive ? 'bg-sky-400/10 text-sky-300' : 'text-slate-500'}`}>
          <Icon className="mb-0.5 h-4 w-4" /><span>{name}</span>
        </NavLink>
      ))}
    </nav>
  </>
);

export default Sidebar;
