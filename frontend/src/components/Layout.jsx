import React, { useState } from 'react';
import {
  LayoutDashboard,
  CalendarDays,
  ClipboardList,
  Bell,
  Settings,
  GraduationCap,
  LogOut,
  Award,
  CalendarRange,
  Briefcase,
  ShieldCheck,
  Menu,
  X,
  Search,
} from 'lucide-react';
import { getInitials } from '../utils/formatters';

export function Layout({
  user,
  stats,
  activeTab,
  onTabChange,
  onLogout,
  globalSearch,
  onGlobalSearch,
  children,
}) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'browse', label: 'Browse Events', icon: CalendarDays },
    { id: 'registrations', label: 'My Registrations', icon: ClipboardList },
    { id: 'calendar', label: 'Event Calendar', icon: CalendarRange },
    { id: 'certificates', label: 'Certificates', icon: Award },
    {
      id: 'notifications',
      label: 'Notifications',
      icon: Bell,
      badge: stats?.unreadNotifications || 0,
    },
    { id: 'profile', label: 'Profile', icon: Settings },
  ];

  if (user?.role === 'organizer' || user?.role === 'admin') {
    navItems.push({ id: 'organizer', label: 'Organizer Studio', icon: Briefcase, divider: true });
  }
  if (user?.role === 'admin') {
    navItems.push({ id: 'admin', label: 'Admin Console', icon: ShieldCheck });
  }

  const handleSelect = (id) => {
    onTabChange(id);
    setMobileOpen(false);
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-white border-r border-slate-200/80 w-64">
      {/* Brand */}
      <div className="px-5 py-5 flex items-center gap-3 border-b border-slate-100">
        <div className="w-10 h-10 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-sm shadow-emerald-500/30 shrink-0">
          <GraduationCap className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <h1 className="text-sm font-bold text-slate-900 leading-tight">Mohandas</h1>
          <p className="text-xs text-slate-400 font-medium">Event System</p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <React.Fragment key={item.id}>
              {item.divider && (
                <div className="pt-3 pb-1 px-3">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Management
                  </p>
                </div>
              )}
              <button
                onClick={() => handleSelect(item.id)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all cursor-pointer ${
                  isActive
                    ? 'bg-emerald-50 text-emerald-700 font-semibold'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    className={`w-4 h-4 ${
                      isActive ? 'text-emerald-600' : 'text-slate-400'
                    }`}
                  />
                  {item.label}
                </span>
                {item.badge > 0 && (
                  <span className="px-2 py-0.5 text-[11px] font-bold rounded-full bg-rose-500 text-white">
                    {item.badge}
                  </span>
                )}
              </button>
            </React.Fragment>
          );
        })}
      </nav>

      {/* Bottom User Card */}
      <div className="p-3.5 border-t border-slate-100 bg-slate-50/60">
        <div className="flex items-center justify-between gap-2">
          <button
            onClick={() => handleSelect('profile')}
            className="flex items-center gap-2.5 min-w-0 text-left group cursor-pointer"
          >
            <div
              className="w-9 h-9 rounded-full text-white text-xs font-bold flex items-center justify-center shrink-0 shadow-sm"
              style={{ backgroundColor: user?.avatarColor || '#10B981' }}
            >
              {getInitials(user?.name)}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-slate-800 truncate group-hover:text-blue-600">
                {user?.username || user?.name}
              </p>
              <p className="text-[11px] text-slate-400 capitalize font-medium">{user?.role}</p>
            </div>
          </button>
          <button
            onClick={onLogout}
            title="Sign out"
            className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block sticky top-0 h-screen shrink-0">
        <SidebarContent />
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 h-full">
            <SidebarContent />
            <button
              onClick={() => setMobileOpen(false)}
              className="absolute top-4 right-3 p-1.5 rounded-lg bg-slate-100 text-slate-600"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar */}
        <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-8 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="relative max-w-md w-full hidden sm:block">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                value={globalSearch}
                onChange={(e) => {
                  onGlobalSearch(e.target.value);
                  if (activeTab !== 'browse' && e.target.value.trim()) {
                    onTabChange('browse');
                  }
                }}
                placeholder="Search 60+ events by title, category, venue..."
                className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-100/80 border border-transparent focus:bg-white focus:border-blue-300 text-sm focus:outline-none transition-all"
              />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden md:inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 capitalize">
              {user?.role} Portal
            </span>
            <button
              onClick={() => onTabChange('notifications')}
              className="relative p-2.5 rounded-xl hover:bg-slate-100 text-slate-600 transition-colors cursor-pointer"
              title="Notifications"
            >
              <Bell className="w-5 h-5" />
              {stats?.unreadNotifications > 0 && (
                <span className="absolute top-2 right-2 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white" />
              )}
            </button>
            <button
              onClick={() => onTabChange('profile')}
              className="w-9 h-9 rounded-full text-white text-xs font-bold flex items-center justify-center shadow-sm cursor-pointer"
              style={{ backgroundColor: user?.avatarColor || '#10B981' }}
            >
              {getInitials(user?.name)}
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
