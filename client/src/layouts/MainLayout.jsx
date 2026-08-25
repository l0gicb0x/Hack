import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';

const MainLayout = () => {
  const [pointer, setPointer] = useState({ x: -300, y: -300 });
  return (
  <div onMouseMove={(e) => setPointer({ x: e.clientX, y: e.clientY })} className="relative min-h-screen overflow-hidden bg-slate-950 text-slate-100">
    <div className="pointer-events-none fixed inset-0 -z-0 overflow-hidden">
      <div className="absolute h-72 w-72 rounded-full bg-sky-400/[0.045] blur-3xl transition-[left,top] duration-300" style={{ left: pointer.x - 144, top: pointer.y - 144 }} />
      <div className="absolute -left-32 top-24 h-80 w-80 rounded-full bg-sky-500/10 blur-3xl animate-[pulse_8s_ease-in-out_infinite]" />
      <div className="absolute -right-32 top-1/3 h-96 w-96 rounded-full bg-indigo-500/10 blur-3xl animate-[pulse_11s_ease-in-out_infinite]" />
      <div className="absolute left-1/3 bottom-[-12rem] h-96 w-96 rounded-full bg-cyan-400/5 blur-3xl animate-[pulse_13s_ease-in-out_infinite]" />
    </div>
    <div className="relative z-10 flex min-h-screen flex-col">
      <Navbar />
      <div className="flex min-h-0 flex-1">
        <Sidebar />
        <main className="min-w-0 flex-1 overflow-y-auto p-3 pb-20 sm:p-4 md:p-5 md:pb-6">
          <div className="mx-auto max-w-[1500px]">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  </div>
  );
};

export default MainLayout;
