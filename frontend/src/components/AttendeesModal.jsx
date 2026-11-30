import React, { useState, useEffect, useCallback } from 'react';
import { X, Search, Download, CheckCircle2, UserCheck, Users } from 'lucide-react';
import { api } from '../api/client';
import { formatDate, exportToCsv, getInitials } from '../utils/formatters';

export function AttendeesModal({ event, onClose, onToast }) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);

  const loadAttendees = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getEventRegistrations(event._id, {
        search,
        status: statusFilter,
      });
      setData(res);
    } catch (err) {
      onToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [event._id, search, statusFilter, onToast]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadAttendees();
    }, 200);
    return () => clearTimeout(timer);
  }, [loadAttendees]);

  const handleToggleAttendance = async (reg) => {
    const nextStatus = reg.status === 'attended' ? 'registered' : 'attended';
    setUpdatingId(reg._id);
    try {
      await api.updateAttendance(event._id, reg._id, nextStatus);
      onToast(`Marked ${reg.student?.name} as ${nextStatus}`, 'success');
      await loadAttendees();
    } catch (err) {
      onToast(err.message, 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleExport = () => {
    if (!data?.registrations?.length) return;
    const rows = data.registrations.map((r) => ({
      TicketCode: r.ticketCode,
      Name: r.student?.name || '',
      Email: r.student?.email || '',
      StudentID: r.student?.studentId || '',
      Department: r.student?.department || '',
      Year: r.student?.year || '',
      Status: r.status,
      RegisteredAt: formatDate(r.registeredAt),
      CertificateCode: r.certificateCode || '',
    }));
    exportToCsv(`${event.shortCode || 'event'}-attendees.csv`, rows);
    onToast('Attendee list exported to CSV!', 'success');
  };

  const summary = data?.summary;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
      <div className="bg-white rounded-3xl max-w-4xl w-full shadow-2xl border border-slate-200 overflow-hidden max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-300">
              Attendee Roster & Check-In
            </p>
            <h3 className="text-lg font-bold">{event.title}</h3>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Summary Strip */}
        {summary && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 bg-slate-50 border-b border-slate-200">
            <div className="bg-white p-3 rounded-xl border border-slate-200/80">
              <p className="text-xs text-slate-500">Total Registered</p>
              <p className="text-xl font-bold text-slate-900">
                {summary.totalRegistrations} <span className="text-xs font-normal text-slate-400">/ {summary.maxCapacity}</span>
              </p>
            </div>
            <div className="bg-white p-3 rounded-xl border border-slate-200/80">
              <p className="text-xs text-slate-500">Available Seats</p>
              <p className="text-xl font-bold text-blue-600">{summary.availableSeats}</p>
            </div>
            <div className="bg-white p-3 rounded-xl border border-slate-200/80">
              <p className="text-xs text-slate-500">Checked-In / Attended</p>
              <p className="text-xl font-bold text-emerald-600">{summary.attendedCount}</p>
            </div>
            <div className="bg-white p-3 rounded-xl border border-slate-200/80">
              <p className="text-xs text-slate-500">Status</p>
              <p className="text-sm font-bold uppercase tracking-wide text-indigo-700 mt-1">
                {summary.registrationStatus}
              </p>
            </div>
          </div>
        )}

        {/* Controls */}
        <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search student by name, email, or ticket ID..."
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex items-center gap-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Statuses</option>
              <option value="registered">Registered</option>
              <option value="attended">Attended</option>
              <option value="cancelled">Cancelled</option>
            </select>

            <button
              onClick={handleExport}
              disabled={!data?.registrations?.length}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold disabled:opacity-50"
            >
              <Download className="w-4 h-4" />
              Export CSV
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="flex-1 overflow-y-auto p-4">
          {loading ? (
            <div className="py-12 text-center text-slate-500 text-sm">Loading attendee list...</div>
          ) : !data?.registrations?.length ? (
            <div className="py-12 text-center text-slate-500 text-sm flex flex-col items-center gap-2">
              <Users className="w-8 h-8 text-slate-300" />
              No matching student registrations found.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase text-slate-400">
                    <th className="py-2.5 px-3">Student</th>
                    <th className="py-2.5 px-3">Department</th>
                    <th className="py-2.5 px-3">Ticket ID</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3 text-right">Check-In</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.registrations.map((reg) => (
                    <tr key={reg._id} className="hover:bg-slate-50/80">
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-3">
                          <div
                            className="w-8 h-8 rounded-full text-white text-xs font-bold flex items-center justify-center shrink-0"
                            style={{ backgroundColor: reg.student?.avatarColor || '#3B82F6' }}
                          >
                            {getInitials(reg.student?.name)}
                          </div>
                          <div>
                            <p className="font-semibold text-slate-900">{reg.student?.name}</p>
                            <p className="text-xs text-slate-500">{reg.student?.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-xs text-slate-600">
                        {reg.student?.department}
                        <span className="block text-slate-400">{reg.student?.studentId}</span>
                      </td>
                      <td className="py-3 px-3 font-mono text-xs text-slate-700">{reg.ticketCode}</td>
                      <td className="py-3 px-3">
                        <span
                          className={`px-2.5 py-1 rounded-full text-xs font-semibold capitalize ${
                            reg.status === 'attended'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : reg.status === 'cancelled'
                              ? 'bg-rose-50 text-rose-700 border border-rose-200'
                              : 'bg-blue-50 text-blue-700 border border-blue-200'
                          }`}
                        >
                          {reg.status}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right">
                        {reg.status !== 'cancelled' && (
                          <button
                            disabled={updatingId === reg._id}
                            onClick={() => handleToggleAttendance(reg)}
                            className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                              reg.status === 'attended'
                                ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                                : 'bg-slate-900 text-white hover:bg-slate-800'
                            }`}
                          >
                            {reg.status === 'attended' ? (
                              <>
                                <CheckCircle2 className="w-3.5 h-3.5" /> Attended
                              </>
                            ) : (
                              <>
                                <UserCheck className="w-3.5 h-3.5" /> Mark Attended
                              </>
                            )}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
