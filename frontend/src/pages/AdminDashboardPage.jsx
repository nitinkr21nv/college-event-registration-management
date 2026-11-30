import React, { useState, useEffect, useCallback } from 'react';
import { ShieldCheck, Users, Calendar, Ticket, Search } from 'lucide-react';
import { api } from '../api/client';
import { getInitials, CATEGORY_STYLES } from '../utils/formatters';

export function AdminDashboardPage({ currentUser, onToast }) {
  const [analytics, setAnalytics] = useState(null);
  const [users, setUsers] = useState([]);
  const [userSearch, setUserSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    try {
      const [anRes, usrRes] = await Promise.all([
        api.getAdminAnalytics(),
        api.getAdminUsers({ search: userSearch }),
      ]);
      setAnalytics(anRes.analytics);
      setUsers(usrRes.users || []);
    } catch (err) {
      onToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [userSearch, onToast]);

  useEffect(() => {
    const t = setTimeout(loadAdminData, 180);
    return () => clearTimeout(t);
  }, [loadAdminData]);

  const handleRoleChange = async (userId, newRole) => {
    try {
      await api.updateUserRole(userId, newRole);
      onToast(`Role updated to ${newRole}`, 'success');
      loadAdminData();
    } catch (err) {
      onToast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
          <ShieldCheck className="w-6 h-6 text-indigo-600" />
          Admin Console
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Platform-wide telemetry across all 60+ events, registrations, and user roles.
        </p>
      </div>

      {analytics && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80">
              <p className="text-xs text-slate-500 flex items-center gap-1.5">
                <Users className="w-4 h-4 text-blue-600" /> Total Users
              </p>
              <p className="text-2xl font-bold text-slate-900 mt-1">{analytics.users.total}</p>
              <p className="text-xs text-slate-400 mt-1">
                {analytics.users.byRole.student || 0} students • {analytics.users.byRole.organizer || 0} organizers
              </p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200/80">
              <p className="text-xs text-slate-500 flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-emerald-600" /> Total Events
              </p>
              <p className="text-2xl font-bold text-slate-900 mt-1">{analytics.events.total}</p>
              <p className="text-xs text-slate-400 mt-1">
                {analytics.events.upcoming} upcoming • {analytics.events.completed} past
              </p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200/80">
              <p className="text-xs text-slate-500 flex items-center gap-1.5">
                <Ticket className="w-4 h-4 text-purple-600" /> Total Registrations
              </p>
              <p className="text-2xl font-bold text-slate-900 mt-1">{analytics.registrations.total}</p>
              <p className="text-xs text-slate-400 mt-1">
                {analytics.registrations.byStatus.attended || 0} attended • {analytics.registrations.byStatus.cancelled || 0} cancelled
              </p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200/80">
              <p className="text-xs text-slate-500">Cancelled Events</p>
              <p className="text-2xl font-bold text-rose-600 mt-1">{analytics.events.cancelled}</p>
              <p className="text-xs text-slate-400 mt-1">With student alerts sent</p>
            </div>
          </div>

          {/* Category Breakdown + Top Popular Events */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white p-6 rounded-2xl border border-slate-200/80 space-y-4">
              <h3 className="text-sm font-bold text-slate-900">Events by Category</h3>
              <div className="space-y-3">
                {analytics.events.byCategory.map((c) => {
                  const pct = Math.round((c.count / analytics.events.total) * 100);
                  const st = CATEGORY_STYLES[c.category] || CATEGORY_STYLES.Technology;
                  return (
                    <div key={c.category} className="space-y-1">
                      <div className="flex justify-between text-xs font-semibold">
                        <span className="text-slate-700">{c.category}</span>
                        <span className="text-slate-500">
                          {c.count} events ({c.totalCapacity} seats)
                        </span>
                      </div>
                      <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                        <div className={`h-full rounded-full ${st.dot}`} style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-slate-200/80 space-y-4">
              <h3 className="text-sm font-bold text-slate-900">Most Popular Events</h3>
              <div className="space-y-3">
                {analytics.topEvents.map((ev) => (
                  <div
                    key={ev._id}
                    className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100"
                  >
                    <div className="min-w-0 pr-3">
                      <p className="text-sm font-bold text-slate-900 truncate">{ev.title}</p>
                      <p className="text-xs text-slate-500">{ev.category}</p>
                    </div>
                    <span className="px-3 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-700 shrink-0">
                      {ev.registeredCount} / {ev.maxCapacity}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}

      {/* User Role Management */}
      <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-bold text-slate-900">User & Role Directory ({users.length})</h3>
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
              placeholder="Search users by name or email..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        {loading && !users.length ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading users...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-400">
                  <th className="py-2.5 px-4">User</th>
                  <th className="py-2.5 px-4">Department</th>
                  <th className="py-2.5 px-4">Role</th>
                  <th className="py-2.5 px-4 text-right">Assign Role</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u._id} className="hover:bg-slate-50/60">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <div
                          className="w-8 h-8 rounded-full text-white text-xs font-bold flex items-center justify-center shrink-0"
                          style={{ backgroundColor: u.avatarColor || '#3B82F6' }}
                        >
                          {getInitials(u.name)}
                        </div>
                        <div>
                          <p className="font-semibold text-slate-900">{u.name}</p>
                          <p className="text-xs text-slate-500">{u.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600">{u.department}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${
                          u.role === 'admin'
                            ? 'bg-indigo-50 text-indigo-700'
                            : u.role === 'organizer'
                            ? 'bg-blue-50 text-blue-700'
                            : 'bg-emerald-50 text-emerald-700'
                        }`}
                      >
                        {u.role}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <select
                        disabled={u._id === currentUser?._id}
                        value={u.role}
                        onChange={(e) => handleRoleChange(u._id, e.target.value)}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs bg-white disabled:opacity-50"
                      >
                        <option value="student">student</option>
                        <option value="organizer">organizer</option>
                        <option value="admin">admin</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
