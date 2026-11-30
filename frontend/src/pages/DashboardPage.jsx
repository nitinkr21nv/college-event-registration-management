import React, { useEffect, useState } from 'react';
import {
  Calendar,
  Trophy,
  BookOpen,
  Star,
  Zap,
  ArrowRight,
  CalendarCheck,
  Sparkles,
} from 'lucide-react';
import { api } from '../api/client';
import { EventCard } from '../components/EventCard';

export function DashboardPage({
  user,
  stats,
  onNavigate,
  onSelectEvent,
  onRegister,
  onViewTicket,
  actionLoadingId,
  refreshTrigger,
}) {
  const [featuredEvents, setFeaturedEvents] = useState([]);
  const [upcomingEvents, setUpcomingEvents] = useState([]);
  const [totalEventsCount, setTotalEventsCount] = useState(60);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const loadDashboard = async () => {
      setLoading(true);
      try {
        const [featRes, upcRes] = await Promise.all([
          api.getEvents({ featured: 'true', timeframe: 'upcoming', limit: 6 }),
          api.getEvents({ timeframe: 'upcoming', sort: 'soonest', limit: 6 }),
        ]);
        if (!active) return;
        setFeaturedEvents(featRes.events || []);
        setUpcomingEvents(upcRes.events || []);
        setTotalEventsCount(upcRes.summary?.totalAll || 60);
      } catch {
        // Handled globally
      } finally {
        if (active) setLoading(false);
      }
    };
    loadDashboard();
    return () => {
      active = false;
    };
  }, [refreshTrigger]);

  const kpiCards = [
    {
      label: 'Registered Events',
      value: stats?.registeredEvents ?? 0,
      icon: Calendar,
      iconBg: 'bg-blue-500',
    },
    {
      label: 'Completed Events',
      value: stats?.completedEvents ?? 0,
      icon: Trophy,
      iconBg: 'bg-emerald-500',
    },
    {
      label: 'Learning Hours',
      value: `${stats?.learningHours ?? 0}h`,
      icon: BookOpen,
      iconBg: 'bg-orange-500',
    },
    {
      label: 'Certificates',
      value: stats?.certificates ?? 0,
      icon: Star,
      iconBg: 'bg-purple-500',
    },
  ];

  const roleTitle =
    user?.role === 'admin'
      ? 'Admin Dashboard'
      : user?.role === 'organizer'
      ? 'Organizer Overview'
      : 'Student Dashboard';

  return (
    <div className="space-y-6">
      {/* Page Greeting */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">{roleTitle}</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Welcome back, <span className="font-semibold text-slate-700">{user?.username || user?.name}</span>! Manage your events and activities.
          </p>
        </div>

        {(user?.role === 'organizer' || user?.role === 'admin') && (
          <button
            onClick={() => onNavigate('organizer')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            Open Organizer Studio
            <ArrowRight className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* 4 KPI Cards matching screenshot */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="bg-white rounded-2xl border border-slate-200/80 p-5 flex items-center justify-between shadow-xs hover:shadow-sm transition-shadow"
            >
              <div>
                <p className="text-xs font-medium text-slate-500">{card.label}</p>
                <p className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1.5">{card.value}</p>
              </div>
              <div
                className={`w-11 h-11 rounded-xl ${card.iconBg} text-white flex items-center justify-center shadow-sm shrink-0`}
              >
                <Icon className="w-5 h-5" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Purple Gradient Hero Banner matching screenshot */}
      <div className="rounded-2xl bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-600 p-6 sm:p-7 text-white flex items-center justify-between gap-6 shadow-lg shadow-indigo-600/15 relative overflow-hidden">
        <div className="space-y-3 relative z-10">
          <div className="flex items-center gap-2">
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight">
              Discover Amazing Events!
            </h2>
            <Sparkles className="w-5 h-5 text-amber-300" />
          </div>
          <p className="text-sm text-indigo-100 max-w-xl">
            Expand your knowledge and connect with fellow students across {totalEventsCount} curated campus workshops, hackathons, cultural nights, and sports leagues.
          </p>
          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <span className="px-3 py-1 rounded-full text-xs font-semibold bg-white/20 backdrop-blur-xs">
              5 New Events This Week
            </span>
            <span className="px-3 py-1 rounded-full text-xs font-semibold bg-white/20 backdrop-blur-xs">
              Trending Now
            </span>
            <button
              onClick={() => onNavigate('browse')}
              className="px-3.5 py-1 rounded-full text-xs font-bold bg-white text-indigo-700 hover:bg-indigo-50 transition-colors inline-flex items-center gap-1 cursor-pointer"
            >
              Explore All {totalEventsCount} Events <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="hidden sm:flex w-16 h-16 rounded-full bg-white/15 backdrop-blur-sm items-center justify-center shrink-0">
          <Zap className="w-8 h-8 text-white" />
        </div>
      </div>

      {/* Featured Events Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CalendarCheck className="w-5 h-5 text-slate-700" />
            <h3 className="text-base font-bold text-slate-900">Featured Events</h3>
          </div>
          <button
            onClick={() => onNavigate('browse')}
            className="text-xs font-semibold text-blue-600 hover:text-blue-700 inline-flex items-center gap-1 cursor-pointer"
          >
            View all events <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-36 rounded-2xl bg-white border border-slate-200 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="space-y-3.5">
            {featuredEvents.map((ev) => (
              <EventCard
                key={ev._id}
                event={ev}
                userRole={user?.role}
                onSelect={onSelectEvent}
                onRegister={onRegister}
                onViewTicket={onViewTicket}
                actionLoading={actionLoadingId === ev._id}
              />
            ))}
          </div>
        )}
      </div>

      {/* Coming Up Next Section */}
      {!loading && upcomingEvents.length > 0 && (
        <div className="space-y-4 pt-2">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900">Coming Up Soon</h3>
            <button
              onClick={() => onNavigate('calendar')}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-1 cursor-pointer"
            >
              Open Event Calendar <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {upcomingEvents.slice(0, 4).map((ev) => (
              <EventCard
                key={ev._id}
                event={ev}
                compact
                userRole={user?.role}
                onSelect={onSelectEvent}
                onRegister={onRegister}
                onViewTicket={onViewTicket}
                actionLoading={actionLoadingId === ev._id}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
