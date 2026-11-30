import React, { useState, useEffect, useCallback } from 'react';
import {
  Plus,
  Users,
  Edit3,
  Ban,
  Calendar,
  MapPin,
  BarChart3,
  CheckCircle2,
} from 'lucide-react';
import { api } from '../api/client';
import { formatDate, CATEGORY_STYLES } from '../utils/formatters';
import { EventFormModal } from '../components/EventFormModal';
import { AttendeesModal } from '../components/AttendeesModal';

export function OrganizerDashboardPage({ user, onToast, onGlobalRefresh }) {
  const [stats, setStats] = useState(null);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [scope, setScope] = useState(user?.role === 'admin' ? 'all' : 'mine');

  const [editingEvent, setEditingEvent] = useState(null);
  const [showFormModal, setShowFormModal] = useState(false);
  const [attendeesEvent, setAttendeesEvent] = useState(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getOrganizerDashboard(scope);
      setStats(res.stats);
      setEvents(res.events || []);
    } catch (err) {
      onToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [scope, onToast]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleSaveEvent = async (payload, eventId) => {
    if (eventId) {
      await api.updateEvent(eventId, payload);
      onToast('Event updated successfully!', 'success');
    } else {
      await api.createEvent(payload);
      onToast('New event published!', 'success');
    }
    await loadDashboard();
    onGlobalRefresh();
  };

  const handleCancelEvent = async (event) => {
    if (!window.confirm(`Are you sure you want to cancel "${event.title}"? Registered students will be notified.`)) {
      return;
    }
    try {
      await api.cancelEvent(event._id);
      onToast(`Cancelled "${event.title}"`, 'info');
      await loadDashboard();
      onGlobalRefresh();
    } catch (err) {
      onToast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Organizer Studio</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Create events, track seat utilization, check in students, and export attendee rosters.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {user?.role === 'admin' && (
            <select
              value={scope}
              onChange={(e) => setScope(e.target.value)}
              className="px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700"
            >
              <option value="all">All Campus Events</option>
              <option value="mine">My Created Events</option>
            </select>
          )}

          <button
            onClick={() => {
              setEditingEvent(null);
              setShowFormModal(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-sm cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Create Event
          </button>
        </div>
      </div>

      {/* Organizer KPI Cards */}
      {stats && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-2xl border border-slate-200/80">
            <p className="text-xs font-medium text-slate-500">Managed Events</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{stats.totalEvents}</p>
            <p className="text-xs text-emerald-600 font-medium mt-1">
              {stats.upcomingEvents} upcoming • {stats.completedEvents} past
            </p>
          </div>
          <div className="bg-white p-5 rounded-2xl border border-slate-200/80">
            <p className="text-xs font-medium text-slate-500">Total Registrations</p>
            <p className="text-2xl font-bold text-blue-600 mt-1">{stats.totalRegistrations}</p>
            <p className="text-xs text-slate-400 mt-1">Across {stats.totalCapacity} total seats</p>
          </div>
          <div className="bg-white p-5 rounded-2xl border border-slate-200/80">
            <p className="text-xs font-medium text-slate-500">Open Available Seats</p>
            <p className="text-2xl font-bold text-indigo-600 mt-1">{stats.availableSeats}</p>
            <p className="text-xs text-slate-400 mt-1">Currently bookable</p>
          </div>
          <div className="bg-white p-5 rounded-2xl border border-slate-200/80">
            <p className="text-xs font-medium text-slate-500 flex items-center gap-1">
              <BarChart3 className="w-3.5 h-3.5 text-emerald-500" /> Seat Utilization
            </p>
            <p className="text-2xl font-bold text-emerald-600 mt-1">{stats.seatUtilizationRate}%</p>
            <p className="text-xs text-slate-400 mt-1">{stats.totalAttended} checked-in</p>
          </div>
        </div>
      )}

      {/* Managed Events Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900">
            Managed Events ({events.length})
          </h3>
        </div>

        {loading ? (
          <div className="p-12 text-center text-sm text-slate-500">Loading your events...</div>
        ) : events.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <p className="text-base font-bold text-slate-800">No events yet</p>
            <p className="text-sm text-slate-500">Click "Create Event" to launch your first campus event.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-400">
                  <th className="py-3 px-4">Event</th>
                  <th className="py-3 px-4">Schedule & Venue</th>
                  <th className="py-3 px-4">Seats</th>
                  <th className="py-3 px-4">Reg Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {events.map((ev) => {
                  const st = CATEGORY_STYLES[ev.category] || CATEGORY_STYLES.Technology;
                  const pct = Math.min(100, Math.round((ev.registeredCount / ev.maxCapacity) * 100));
                  return (
                    <tr key={ev._id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div
                            className="w-9 h-9 rounded-full text-white text-xs font-bold flex items-center justify-center shrink-0"
                            style={{ backgroundColor: ev.badgeColor || '#2563EB' }}
                          >
                            {ev.shortCode}
                          </div>
                          <div>
                            <p className="font-bold text-slate-900">{ev.title}</p>
                            <div className="flex items-center gap-2 mt-0.5">
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${st.bg} ${st.text}`}>
                                {ev.category}
                              </span>
                              <span className="text-xs text-slate-400">{ev.organizerName}</span>
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-xs text-slate-600">
                        <p className="font-semibold text-slate-800 inline-flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5 text-slate-400" />
                          {formatDate(ev.date)}
                        </p>
                        <p className="text-slate-400 flex items-center gap-1 mt-0.5">
                          <MapPin className="w-3.5 h-3.5" />
                          {ev.venue}
                        </p>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="w-32 space-y-1">
                          <div className="flex justify-between text-xs font-semibold">
                            <span className="text-slate-800">
                              {ev.registeredCount}/{ev.maxCapacity}
                            </span>
                            <span className="text-slate-400">{ev.availableSeats} left</span>
                          </div>
                          <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                pct >= 95 ? 'bg-rose-500' : 'bg-blue-600'
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <span
                          className={`px-2.5 py-1 rounded-full text-xs font-semibold capitalize ${
                            ev.registrationStatus === 'open'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : ev.registrationStatus === 'full'
                              ? 'bg-amber-50 text-amber-700 border border-amber-200'
                              : ev.registrationStatus === 'cancelled'
                              ? 'bg-rose-50 text-rose-700 border border-rose-200'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {ev.registrationStatus}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            onClick={() => setAttendeesEvent(ev)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold cursor-pointer"
                            title="View Registered Students"
                          >
                            <Users className="w-3.5 h-3.5" />
                            Attendees
                          </button>

                          <button
                            onClick={() => {
                              setEditingEvent(ev);
                              setShowFormModal(true);
                            }}
                            className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                            title="Edit Event"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>

                          {ev.status !== 'cancelled' && ev.status !== 'completed' && (
                            <button
                              onClick={() => handleCancelEvent(ev)}
                              className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 cursor-pointer"
                              title="Cancel Event"
                            >
                              <Ban className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showFormModal && (
        <EventFormModal
          event={editingEvent}
          onClose={() => setShowFormModal(false)}
          onSave={handleSaveEvent}
        />
      )}

      {attendeesEvent && (
        <AttendeesModal
          event={attendeesEvent}
          onClose={() => {
            setAttendeesEvent(null);
            loadDashboard();
          }}
          onToast={onToast}
        />
      )}
    </div>
  );
}
