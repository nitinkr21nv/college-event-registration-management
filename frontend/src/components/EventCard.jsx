import React from 'react';
import {
  Calendar,
  Clock,
  MapPin,
  Users,
  Star,
  CheckCircle2,
  Timer,
  AlertTriangle,
  Ban,
  Ticket,
} from 'lucide-react';
import { formatDate, formatCountdown, CATEGORY_STYLES } from '../utils/formatters';

export function EventCard({
  event,
  onSelect,
  onRegister,
  onCancelRegistration,
  onViewTicket,
  userRole = 'student',
  compact = false,
  actionLoading = false,
}) {
  const catStyle = CATEGORY_STYLES[event.category] || CATEGORY_STYLES.Technology;
  const countdown = formatCountdown(event.date);
  const regStatus = event.registrationStatus;
  const isRegistered = event.isRegistered;
  const isStudent = userRole === 'student';
  const fillPercent = Math.min(100, Math.round((event.registeredCount / event.maxCapacity) * 100));

  const renderActionButton = (e) => {
    if (regStatus === 'cancelled') {
      return (
        <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-rose-50 text-rose-600 border border-rose-200">
          <Ban className="w-3.5 h-3.5" />
          Cancelled
        </span>
      );
    }

    if (isRegistered) {
      return (
        <div className="flex items-center gap-2">
          {event.userRegistration?.ticketCode && onViewTicket && (
            <button
              onClick={(ev) => {
                ev.stopPropagation();
                onViewTicket(event);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors"
              title="View QR Ticket Pass"
            >
              <Ticket className="w-3.5 h-3.5" />
              Pass
            </button>
          )}
          <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <CheckCircle2 className="w-3.5 h-3.5" />
            {event.userRegistration?.status === 'attended' ? 'Attended' : 'Registered'}
          </span>
        </div>
      );
    }

    if (regStatus === 'completed') {
      return (
        <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-slate-100 text-slate-600">
          Event Ended
        </span>
      );
    }

    if (regStatus === 'closed') {
      return (
        <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
          <AlertTriangle className="w-3.5 h-3.5" />
          Deadline Passed
        </span>
      );
    }

    if (regStatus === 'full') {
      return (
        <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
          Event Full
        </span>
      );
    }

    if (!isStudent) {
      return (
        <button
          onClick={(ev) => {
            ev.stopPropagation();
            onSelect(event);
          }}
          className="px-4 py-2 rounded-lg text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-white transition-colors"
        >
          View Details
        </button>
      );
    }

    return (
      <button
        disabled={actionLoading}
        onClick={(ev) => {
          ev.stopPropagation();
          onRegister(event);
        }}
        className="px-4 py-2 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white shadow-sm shadow-blue-600/20 transition-all disabled:opacity-60 cursor-pointer"
      >
        {actionLoading ? 'Registering...' : 'Register Now'}
      </button>
    );
  };

  return (
    <div
      onClick={() => onSelect(event)}
      className="group bg-white rounded-2xl border border-slate-200/80 hover:border-blue-300 hover:shadow-md transition-all duration-200 p-5 cursor-pointer flex flex-col justify-between gap-4"
    >
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        {/* Left: Avatar + Main Info */}
        <div className="flex items-start gap-4 min-w-0">
          <div
            className="w-12 h-12 rounded-full flex items-center justify-center text-white font-bold text-sm shrink-0 shadow-sm"
            style={{ backgroundColor: event.badgeColor || '#2563EB' }}
          >
            {event.shortCode || 'EV'}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-base font-bold text-slate-900 group-hover:text-blue-600 transition-colors truncate">
                {event.title}
              </h3>
              {event.isFeatured && (
                <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded-full bg-indigo-50 text-indigo-600 border border-indigo-200">
                  Featured
                </span>
              )}
            </div>
            <p className="text-sm text-slate-500 mt-0.5 line-clamp-2">
              {event.subtitle || event.description}
            </p>

            {/* Metadata row */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 mt-3 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                {formatDate(event.date)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-slate-400" />
                {event.startTime} - {event.endTime}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-slate-400" />
                {event.venue}
              </span>
            </div>

            {/* Category, Level & Rating */}
            <div className="flex flex-wrap items-center gap-2 mt-3">
              <span
                className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${catStyle.bg} ${catStyle.text} ${catStyle.border}`}
              >
                {event.category}
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-600">
                {event.level}
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600 ml-1">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                {Number(event.rating || 4.7).toFixed(1)}
              </span>
            </div>

            {/* Tags */}
            {!compact && event.tags?.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-2.5">
                {event.tags.slice(0, 4).map((tag) => (
                  <span
                    key={tag}
                    className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-rose-50/80 text-rose-600 border border-rose-100"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Capacity, Countdown, Organizer, Action */}
        <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-start gap-2.5 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
          <div className="flex items-center gap-3 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1 font-medium">
              <Users className="w-3.5 h-3.5 text-slate-400" />
              <span className={event.isFull ? 'text-rose-600 font-semibold' : 'text-slate-700 font-semibold'}>
                {event.registeredCount}/{event.maxCapacity}
              </span>
            </span>
            <span className="inline-flex items-center gap-1 text-slate-500">
              <Timer className="w-3.5 h-3.5 text-slate-400" />
              {countdown}
            </span>
          </div>

          <div className="w-28 hidden sm:block">
            <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
                  fillPercent >= 95
                    ? 'bg-rose-500'
                    : fillPercent >= 75
                    ? 'bg-amber-500'
                    : 'bg-blue-500'
                }`}
                style={{ width: `${fillPercent}%` }}
              />
            </div>
          </div>

          <div className="flex items-center gap-3 sm:mt-2">
            <span className="text-xs text-slate-400 hidden md:inline">
              by <span className="text-slate-600 font-medium">{event.organizerName}</span>
            </span>
            {renderActionButton(event)}
          </div>
        </div>
      </div>
    </div>
  );
}
