import React, { useState, useEffect, useCallback } from 'react';
import {
  Search,
  Filter,
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  RotateCcw,
} from 'lucide-react';
import { api } from '../api/client';
import { EventCard } from '../components/EventCard';
import { CATEGORIES, LEVELS } from '../utils/formatters';

export function BrowseEventsPage({
  user,
  globalSearch,
  onSelectEvent,
  onRegister,
  onViewTicket,
  actionLoadingId,
  refreshTrigger,
}) {
  const [search, setSearch] = useState(globalSearch || '');
  const [category, setCategory] = useState('all');
  const [timeframe, setTimeframe] = useState('upcoming');
  const [level, setLevel] = useState('all');
  const [dateFilter, setDateFilter] = useState('');
  const [availableOnly, setAvailableOnly] = useState(false);
  const [sort, setSort] = useState('soonest');
  const [page, setPage] = useState(1);

  const [events, setEvents] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [summary, setSummary] = useState({ totalAll: 0, upcomingAll: 0, pastAll: 0, cancelledAll: 0, categories: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setSearch(globalSearch || '');
    setPage(1);
  }, [globalSearch]);

  const fetchEvents = useCallback(async () => {
    setLoading(true);
    try {
      const params = {
        search,
        category,
        level,
        date: dateFilter,
        sort,
        page,
        limit: 10,
      };
      if (timeframe === 'cancelled') {
        params.status = 'cancelled';
      } else {
        params.timeframe = timeframe;
      }
      if (availableOnly) params.availableOnly = 'true';

      const res = await api.getEvents(params);
      setEvents(res.events || []);
      setPagination(res.pagination || { page: 1, totalPages: 1, total: 0 });
      if (res.summary) setSummary(res.summary);
    } catch {
      // handled
    } finally {
      setLoading(false);
    }
  }, [search, category, timeframe, level, dateFilter, availableOnly, sort, page, refreshTrigger]);

  useEffect(() => {
    const t = setTimeout(fetchEvents, 180);
    return () => clearTimeout(t);
  }, [fetchEvents]);

  const resetFilters = () => {
    setSearch('');
    setCategory('all');
    setTimeframe('upcoming');
    setLevel('all');
    setDateFilter('');
    setAvailableOnly(false);
    setSort('soonest');
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Browse Campus Events</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Explore {summary.totalAll || 60} events across technology, cultural fests, hackathons, sports & workshops.
          </p>
        </div>

        <button
          onClick={resetFilters}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-600 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset Filters
        </button>
      </div>

      {/* Timeframe Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          { id: 'upcoming', label: `Upcoming (${summary.upcomingAll})` },
          { id: 'past', label: `Past Events (${summary.pastAll})` },
          { id: 'cancelled', label: `Cancelled (${summary.cancelledAll})` },
          { id: 'all', label: `All Events (${summary.totalAll})` },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => {
              setTimeframe(tab.id);
              setPage(1);
            }}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
              timeframe === tab.id
                ? 'bg-slate-900 text-white shadow-sm'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Search & Advanced Filters */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search by title, tags, venue, or organizer..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="md:col-span-2">
            <div className="relative">
              <CalendarIcon className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="date"
                value={dateFilter}
                onChange={(e) => {
                  setDateFilter(e.target.value);
                  setTimeframe('all');
                  setPage(1);
                }}
                title="Filter by exact date"
                className="w-full pl-9 pr-2.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div className="md:col-span-2">
            <select
              value={level}
              onChange={(e) => {
                setLevel(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Levels</option>
              {LEVELS.map((l) => (
                <option key={l} value={l}>{l}</option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="soonest">Sort: Soonest Date</option>
              <option value="popular">Sort: Most Popular</option>
              <option value="rating">Sort: Highest Rated</option>
              <option value="newest">Sort: Recently Added</option>
              <option value="date_desc">Sort: Latest Date First</option>
            </select>
          </div>
        </div>

        {/* Category Pills + Open Seats Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-1.5">
            <Filter className="w-3.5 h-3.5 text-slate-400 mr-1" />
            <button
              onClick={() => {
                setCategory('all');
                setPage(1);
              }}
              className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                category === 'all'
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              All Categories
            </button>
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => {
                  setCategory(cat);
                  setPage(1);
                }}
                className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                  category === cat
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={availableOnly}
              onChange={(e) => {
                setAvailableOnly(e.target.checked);
                setPage(1);
              }}
              className="rounded text-blue-600 focus:ring-blue-500"
            />
            Open Seats Only
          </label>
        </div>
      </div>

      {/* Results Header */}
      <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
        <span>
          Showing <span className="font-bold text-slate-800">{events.length}</span> of{' '}
          <span className="font-bold text-slate-800">{pagination.total}</span> matching events
        </span>
        <span>
          Page {pagination.page} of {pagination.totalPages}
        </span>
      </div>

      {/* Event List */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-36 rounded-2xl bg-white border border-slate-200 animate-pulse" />
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-2">
          <p className="text-base font-bold text-slate-800">No events match your filters</p>
          <p className="text-sm text-slate-500">
            Try clearing the date filter or switching to All Events.
          </p>
          <button
            onClick={resetFilters}
            className="mt-2 px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold cursor-pointer"
          >
            Clear All Filters
          </button>
        </div>
      ) : (
        <div className="space-y-3.5">
          {events.map((ev) => (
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

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-2">
          <button
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 disabled:opacity-40 hover:bg-slate-50 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" /> Prev
          </button>

          {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map((pNum) => (
            <button
              key={pNum}
              onClick={() => setPage(pNum)}
              className={`w-9 h-9 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                pNum === page
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {pNum}
            </button>
          ))}

          <button
            disabled={page >= pagination.totalPages}
            onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
            className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 disabled:opacity-40 hover:bg-slate-50 cursor-pointer"
          >
            Next <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
