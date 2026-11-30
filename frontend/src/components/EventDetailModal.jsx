import React, { useEffect, useState } from 'react';
import {
  X,
  Calendar,
  Clock,
  MapPin,
  Users,
  Star,
  BookOpen,
  CheckCircle2,
  Ticket,
  AlertTriangle,
  Ban,
  Sparkles,
} from 'lucide-react';
import { api } from '../api/client';
import { formatDate, formatCountdown, CATEGORY_STYLES } from '../utils/formatters';

export function EventDetailModal({
  eventId,
  initialEvent,
  userRole,
  onClose,
  onRegister,
  onCancelRegistration,
  onViewTicket,
}) {
  const [event, setEvent] = useState(initialEvent || null);
  const [loading, setLoading] = useState(!initialEvent);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res = await api.getEventById(eventId || initialEvent?._id);
        if (active) setEvent(res.event);
      } catch {
        // Keep initial event fallback
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [eventId, initialEvent?._id]);

  if (!event && loading) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
        <div className="bg-white rounded-3xl p-8 max-w-xl w-full text-center text-slate-500">
          Loading event details...
        </div>
      </div>
    );
  }

  if (!event) return null;

  const catStyle = CATEGORY_STYLES[event.category] || CATEGORY_STYLES.Technology;
  const fillPercent = Math.min(100, Math.round((event.registeredCount / event.maxCapacity) * 100));
  const isRegistered = event.isRegistered;
  const canCancel =
    isRegistered &&
    event.userRegistration?.status === 'registered' &&
    new Date(event.date) > new Date() &&
    event.status !== 'cancelled';

  const handleReg = async () => {
    setSubmitting(true);
    try {
      await onRegister(event);
      const res = await api.getEventById(event._id);
      setEvent(res.event);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = async () => {
    if (!event.userRegistration?._id) return;
    setSubmitting(true);
    try {
      await onCancelRegistration(event.userRegistration._id);
      const res = await api.getEventById(event._id);
      setEvent(res.event);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-2xl w-full shadow-2xl border border-slate-200 overflow-hidden my-auto max-h-[90vh] flex flex-col">
        {/* Header Banner */}
        <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-blue-900 p-6 text-white relative shrink-0">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex items-start gap-4 pr-10">
            <div
              className="w-14 h-14 rounded-2xl flex items-center justify-center text-white font-bold text-lg shrink-0 shadow-lg"
              style={{ backgroundColor: event.badgeColor || '#2563EB' }}
            >
              {event.shortCode || 'EV'}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-1.5">
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${catStyle.bg} ${catStyle.text}`}>
                  {event.category}
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-white/15 text-white">
                  {event.level}
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-300">
                  <Star className="w-3.5 h-3.5 fill-amber-300" />
                  {Number(event.rating || 4.7).toFixed(1)}
                </span>
              </div>
              <h2 className="text-xl sm:text-2xl font-bold leading-snug">{event.title}</h2>
              <p className="text-sm text-blue-100/90 mt-1">
                Hosted by <span className="font-semibold text-white">{event.organizerName}</span>
              </p>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-6">
          {/* Quick Meta Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
              <p className="text-[11px] font-semibold text-slate-400 uppercase flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" /> Date
              </p>
              <p className="text-sm font-bold text-slate-800 mt-1">{formatDate(event.date)}</p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
              <p className="text-[11px] font-semibold text-slate-400 uppercase flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" /> Time
              </p>
              <p className="text-sm font-bold text-slate-800 mt-1">
                {event.startTime} - {event.endTime}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
              <p className="text-[11px] font-semibold text-slate-400 uppercase flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5" /> Venue
              </p>
              <p className="text-sm font-bold text-slate-800 mt-1 truncate" title={event.venue}>
                {event.venue}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
              <p className="text-[11px] font-semibold text-slate-400 uppercase flex items-center gap-1">
                <BookOpen className="w-3.5 h-3.5" /> Credits
              </p>
              <p className="text-sm font-bold text-slate-800 mt-1">{event.learningHours}h Learning</p>
            </div>
          </div>

          {/* Seat & Deadline Tracker */}
          <div className="p-4 rounded-2xl bg-blue-50/60 border border-blue-100 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <span className="font-semibold text-slate-800 flex items-center gap-2">
                <Users className="w-4 h-4 text-blue-600" />
                {event.registeredCount} / {event.maxCapacity} Registered
                <span className="text-xs font-medium text-blue-700 bg-blue-100 px-2 py-0.5 rounded-full">
                  {event.availableSeats} seats left
                </span>
              </span>
              <span className="text-xs font-medium text-slate-600">
                Deadline: <span className="font-semibold text-slate-800">{formatDate(event.registrationDeadline)}</span> ({formatCountdown(event.date)})
              </span>
            </div>
            <div className="h-2 w-full bg-blue-100 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full ${
                  fillPercent >= 95 ? 'bg-rose-500' : 'bg-blue-600'
                }`}
                style={{ width: `${fillPercent}%` }}
              />
            </div>
          </div>

          {/* Description */}
          <div>
            <h4 className="text-sm font-bold text-slate-900 mb-1.5">About This Event</h4>
            <p className="text-sm text-slate-600 leading-relaxed">{event.description}</p>
            {event.prerequisites && (
              <p className="text-xs text-slate-500 mt-2.5 bg-slate-50 px-3 py-2 rounded-lg border border-slate-100">
                <span className="font-semibold text-slate-700">Prerequisites:</span> {event.prerequisites}
              </p>
            )}
          </div>

          {/* Agenda */}
          {event.agenda?.length > 0 && (
            <div>
              <h4 className="text-sm font-bold text-slate-900 mb-2">Session Schedule</h4>
              <div className="space-y-2">
                {event.agenda.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-3 text-sm bg-slate-50 px-3.5 py-2.5 rounded-xl border border-slate-100"
                  >
                    <span className="text-xs font-bold text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-lg min-w-[84px] text-center">
                      {item.time}
                    </span>
                    <span className="text-slate-700 font-medium">{item.topic}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Tags */}
          {event.tags?.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {event.tags.map((t) => (
                <span
                  key={t}
                  className="px-2.5 py-1 rounded-lg text-xs font-medium bg-rose-50 text-rose-600 border border-rose-100"
                >
                  #{t}
                </span>
              ))}
            </div>
          )}

          {/* Reviews */}
          {event.reviews?.length > 0 && (
            <div>
              <h4 className="text-sm font-bold text-slate-900 mb-2 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-amber-500" /> Student Feedback
              </h4>
              <div className="space-y-2">
                {event.reviews.slice(0, 3).map((rev, i) => (
                  <div key={i} className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-semibold text-slate-800">
                        {rev.student?.name || 'Student'}
                      </span>
                      <span className="inline-flex items-center gap-1 text-amber-600 font-bold">
                        <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                        {rev.feedbackRating}
                      </span>
                    </div>
                    <p className="text-slate-600">{rev.feedbackComment}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <button
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-sm font-semibold transition-colors"
          >
            Close
          </button>

          <div className="flex items-center gap-2.5">
            {isRegistered ? (
              <>
                {event.userRegistration?.ticketCode && onViewTicket && (
                  <button
                    onClick={() => onViewTicket(event)}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition-colors"
                  >
                    <Ticket className="w-4 h-4" />
                    View QR Pass
                  </button>
                )}
                {canCancel && (
                  <button
                    disabled={submitting}
                    onClick={handleCancel}
                    className="px-4 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-sm font-semibold transition-colors disabled:opacity-60"
                  >
                    {submitting ? 'Cancelling...' : 'Cancel Registration'}
                  </button>
                )}
                <span className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-100 text-emerald-800 text-sm font-semibold">
                  <CheckCircle2 className="w-4 h-4" />
                  {event.userRegistration?.status === 'attended' ? 'Attended' : 'Registered'}
                </span>
              </>
            ) : event.registrationStatus === 'cancelled' ? (
              <span className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-sm font-semibold">
                <Ban className="w-4 h-4" /> Event Cancelled
              </span>
            ) : event.registrationStatus === 'completed' ? (
              <span className="px-4 py-2.5 rounded-xl bg-slate-200 text-slate-600 text-sm font-semibold">
                Event Completed
              </span>
            ) : event.registrationStatus === 'closed' ? (
              <span className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-50 text-amber-700 border border-amber-200 text-sm font-semibold">
                <AlertTriangle className="w-4 h-4" /> Registration Deadline Passed
              </span>
            ) : event.registrationStatus === 'full' ? (
              <span className="px-4 py-2.5 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-sm font-semibold">
                Event Full (0 Seats Left)
              </span>
            ) : userRole === 'student' ? (
              <button
                disabled={submitting}
                onClick={handleReg}
                className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-sm transition-colors disabled:opacity-60"
              >
                {submitting ? 'Confirming Seat...' : 'Register Now'}
              </button>
            ) : (
              <span className="text-xs text-slate-500 font-medium">
                Sign in with a student account to register
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
