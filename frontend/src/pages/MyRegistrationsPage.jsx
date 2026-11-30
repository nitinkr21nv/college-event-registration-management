import React, { useState, useEffect, useCallback } from 'react';
import {
  Calendar,
  MapPin,
  Clock,
  Ticket,
  Award,
  Star,
  Search,
  XCircle,
  ClipboardList,
} from 'lucide-react';
import { api } from '../api/client';
import { formatDate, CATEGORY_STYLES } from '../utils/formatters';

export function MyRegistrationsPage({
  onSelectEvent,
  onViewTicket,
  onViewCertificate,
  onCancelRegistration,
  onToast,
  refreshTrigger,
}) {
  const [timeframe, setTimeframe] = useState('upcoming');
  const [search, setSearch] = useState('');
  const [registrations, setRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reviewingReg, setReviewingReg] = useState(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = { search };
      if (timeframe === 'cancelled') params.status = 'cancelled';
      else if (timeframe !== 'all') params.timeframe = timeframe;
      const res = await api.getMyRegistrations(params);
      setRegistrations(res.registrations || []);
    } catch (err) {
      onToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [timeframe, search, refreshTrigger, onToast]);

  useEffect(() => {
    const t = setTimeout(load, 180);
    return () => clearTimeout(t);
  }, [load]);

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!reviewingReg) return;
    try {
      await api.submitFeedback(reviewingReg._id, { rating, comment });
      onToast('Feedback submitted! Thank you.', 'success');
      setReviewingReg(null);
      setComment('');
      load();
    } catch (err) {
      onToast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">My Registrations</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Access your QR event passes, manage upcoming bookings, and review past events.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by event or ticket ID..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'upcoming', label: 'Upcoming' },
          { id: 'past', label: 'Past & Attended' },
          { id: 'cancelled', label: 'Cancelled' },
          { id: 'all', label: 'All History' },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTimeframe(t.id)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
              timeframe === t.id
                ? 'bg-slate-900 text-white shadow-sm'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-28 rounded-2xl bg-white border border-slate-200 animate-pulse" />
          ))}
        </div>
      ) : registrations.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-2">
          <ClipboardList className="w-10 h-10 text-slate-300 mx-auto" />
          <p className="text-base font-bold text-slate-800">No registrations found</p>
          <p className="text-sm text-slate-500">
            Browse upcoming campus events to reserve your seat!
          </p>
        </div>
      ) : (
        <div className="space-y-3.5">
          {registrations.map((reg) => {
            const ev = reg.event;
            if (!ev) return null;
            const catStyle = CATEGORY_STYLES[ev.category] || CATEGORY_STYLES.Technology;
            const isUpcoming = new Date(ev.date) > new Date() && ev.status !== 'cancelled';
            const canCancel = reg.status === 'registered' && isUpcoming;

            return (
              <div
                key={reg._id}
                className="bg-white rounded-2xl border border-slate-200/80 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-blue-200 transition-colors"
              >
                <div
                  onClick={() => onSelectEvent(ev)}
                  className="flex items-start gap-4 cursor-pointer min-w-0 flex-1"
                >
                  <div
                    className="w-12 h-12 rounded-full flex items-center justify-center text-white font-bold text-sm shrink-0"
                    style={{ backgroundColor: ev.badgeColor || '#2563EB' }}
                  >
                    {ev.shortCode || 'EV'}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-bold text-slate-900 hover:text-blue-600 transition-colors">
                        {ev.title}
                      </h3>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${catStyle.bg} ${catStyle.text} ${catStyle.border}`}
                      >
                        {ev.category}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold capitalize ${
                          reg.status === 'attended'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : reg.status === 'cancelled'
                            ? 'bg-rose-50 text-rose-700 border border-rose-200'
                            : 'bg-blue-50 text-blue-700 border border-blue-200'
                        }`}
                      >
                        {reg.status}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-2 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        {formatDate(ev.date)}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        {ev.startTime} - {ev.endTime}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        {ev.venue}
                      </span>
                      <span className="font-mono font-semibold text-slate-700 bg-slate-100 px-2 py-0.5 rounded">
                        {reg.ticketCode}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {reg.status !== 'cancelled' && (
                    <button
                      onClick={() => onViewTicket(ev, reg)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold transition-colors cursor-pointer"
                    >
                      <Ticket className="w-3.5 h-3.5" />
                      QR Pass
                    </button>
                  )}

                  {reg.certificateCode && (
                    <button
                      onClick={() => onViewCertificate(reg)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-semibold transition-colors cursor-pointer"
                    >
                      <Award className="w-3.5 h-3.5" />
                      Certificate
                    </button>
                  )}

                  {reg.status === 'attended' && !reg.feedbackRating && (
                    <button
                      onClick={() => {
                        setReviewingReg(reg);
                        setRating(5);
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
                    >
                      <Star className="w-3.5 h-3.5 text-amber-500" />
                      Rate Event
                    </button>
                  )}

                  {canCancel && (
                    <button
                      onClick={() => onCancelRegistration(reg._id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold transition-colors cursor-pointer"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Feedback Modal */}
      {reviewingReg && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <form
            onSubmit={handleSubmitReview}
            className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4"
          >
            <h3 className="text-lg font-bold text-slate-900">
              Rate {reviewingReg.event?.title}
            </h3>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-2">Rating</label>
              <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    className={`p-2 rounded-xl border ${
                      rating >= star
                        ? 'bg-amber-50 border-amber-300 text-amber-500'
                        : 'border-slate-200 text-slate-300'
                    }`}
                  >
                    <Star className={`w-5 h-5 ${rating >= star ? 'fill-amber-400' : ''}`} />
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Review Comment
              </label>
              <textarea
                rows={3}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Share your experience with future attendees..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReviewingReg(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold"
              >
                Submit Review
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
