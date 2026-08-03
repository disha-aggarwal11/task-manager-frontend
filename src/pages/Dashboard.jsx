import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Layers, LogOut, CheckCircle2, Clock, Plus, BarChart3, Bell, User } from 'lucide-react';
import Button from '../components/Button';

const Dashboard = () => {
  const navigate = useNavigate();
  const userString = localStorage.getItem('user');
  const user = userString ? JSON.parse(userString) : null;

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-[#07090e] text-slate-100 font-sans selection:bg-indigo-500 selection:text-white">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 bg-slate-900/80 backdrop-blur-md border-b border-slate-800 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-500 to-purple-500 p-0.5 flex items-center justify-center shadow-md shadow-indigo-500/20">
            <div className="w-full h-full bg-slate-950 rounded-[10px] flex items-center justify-center">
              <Layers className="w-4 h-4 text-indigo-400" />
            </div>
          </div>
          <span className="font-bold text-xl text-white tracking-tight">Stitch Task Manager</span>
        </div>

        <div className="flex items-center space-x-4">
          <div className="hidden sm:flex items-center space-x-2 text-xs bg-slate-800/80 px-3 py-1.5 rounded-full border border-slate-700">
            <User className="w-3.5 h-3.5 text-indigo-400" />
            <span className="text-slate-300">{user?.email || 'Logged in user'}</span>
          </div>

          <button className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-colors">
            <Bell className="w-5 h-5" />
          </button>

          <Button
            variant="ghost"
            onClick={handleLogout}
            icon={LogOut}
            className="text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 py-2 text-xs"
          >
            Logout
          </Button>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto p-6 md:p-8 space-y-8">
        {/* Welcome Section */}
        <div className="bg-gradient-to-r from-indigo-900/40 via-purple-900/20 to-slate-900 border border-slate-800 p-6 md:p-8 rounded-3xl relative overflow-hidden">
          <div className="relative z-10 space-y-2">
            <h1 className="text-2xl md:text-3xl font-extrabold text-white">
              Welcome back to your Task Dashboard 👋
            </h1>
            <p className="text-slate-400 text-sm max-w-xl">
              Here is what's happening with your sprints, tasks, and team productivity today.
            </p>
          </div>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          <div className="bg-slate-900/80 border border-slate-800 p-5 rounded-2xl flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Tasks</p>
              <h3 className="text-2xl font-bold text-white mt-1">24</h3>
            </div>
            <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
              <BarChart3 className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-slate-900/80 border border-slate-800 p-5 rounded-2xl flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">In Progress</p>
              <h3 className="text-2xl font-bold text-amber-400 mt-1">8</h3>
            </div>
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
              <Clock className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-slate-900/80 border border-slate-800 p-5 rounded-2xl flex items-center justify-between sm:col-span-2 lg:col-span-1">
            <div>
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Completed</p>
              <h3 className="text-2xl font-bold text-emerald-400 mt-1">16</h3>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
        </div>

        {/* Task List Header */}
        <div className="flex items-center justify-between pt-4">
          <h2 className="text-lg font-bold text-white">Active Tasks</h2>
          <Button variant="primary" icon={Plus} className="py-2 text-xs font-semibold">
            New Task
          </Button>
        </div>

        {/* Task List */}
        <div className="space-y-3">
          <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-xl flex items-center justify-between hover:border-slate-700 transition-colors">
            <div className="flex items-center space-x-3">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400"></span>
              <div>
                <h4 className="text-sm font-semibold text-slate-200">Connect Spring Boot /auth/login API</h4>
                <p className="text-xs text-slate-400">Authentication & Token handling</p>
              </div>
            </div>
            <span className="text-xs font-medium px-2.5 py-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-md">
              Completed
            </span>
          </div>

          <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-xl flex items-center justify-between hover:border-slate-700 transition-colors">
            <div className="flex items-center space-x-3">
              <span className="w-2.5 h-2.5 rounded-full bg-indigo-400"></span>
              <div>
                <h4 className="text-sm font-semibold text-slate-200">Design System & Component Library</h4>
                <p className="text-xs text-slate-400">Reusable input, password & button components</p>
              </div>
            </div>
            <span className="text-xs font-medium px-2.5 py-1 bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 rounded-md">
              Active
            </span>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;
