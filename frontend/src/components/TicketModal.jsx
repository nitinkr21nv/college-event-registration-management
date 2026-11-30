import React, { useMemo } from 'react';
import { X, Calendar, Clock, MapPin, Printer, ShieldCheck, User } from 'lucide-react';
import { formatDate } from '../utils/formatters';

function QRPattern({ code = 'MOH-EVT-0000' }) {
  const grid = useMemo(() => {
    const size = 21;
    const matrix = Array.from({ length: size }, () => Array(size).fill(false));

    const drawFinder = (r0, c0) => {
      for (let r = 0; r < 7; r++) {
        for (let c = 0; c < 7; c++) {
          const border = r === 0 || r === 6 || c === 0 || c === 6;
          const inner = r >= 2 && r <= 4 && c >= 2 && c <= 4;
          matrix[r0 + r][c0 + c] = border || inner;
        }
      }
    };

    drawFinder(0, 0);
    drawFinder(0, size - 7);
    drawFinder(size - 7, 0);

    let hash = 2166136261;
    for (let i = 0; i < code.length; i++) {
      hash ^= code.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }

    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const inFinder =
          (r < 8 && c < 8) || (r < 8 && c >= size - 8) || (r >= size - 8 && c < 8);
        if (!inFinder) {
          hash ^= (r * 31 + c * 17) & 0xff;
          hash = Math.imul(hash, 16777619);
          matrix[r][c] = (hash >>> 0) % 3 !== 0;
        }
      }
    }
    return matrix;
  }, [code]);

  return (
    <svg viewBox="0 0 21 21" className="w-40 h-40 p-2 bg-white rounded-xl border border-slate-200 shadow-sm">
      {grid.map((row, r) =>
        row.map((cell, c) =>
          cell ? <rect key={`${r}-${c}`} x={c} y={r} width="1" height="1" fill="#0f172a" /> : null
        )
      )}
    </svg>
  );
}

export function TicketModal({ registration, event, user, onClose }) {
  if (!registration && !event) return null;
  const ev = event || registration?.event;
  const ticketCode = registration?.ticketCode || event?.userRegistration?.ticketCode;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
      <div className="bg-white rounded-3xl max-w-md w-full overflow-hidden shadow-2xl border border-slate-200">
        <div className="bg-gradient-to-r from-blue-600 to-indigo-600 p-5 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-6 h-6 text-emerald-300" />
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-100">
                CampusPulse Event Pass
              </p>
              <h3 className="text-base font-bold">Official Entry Ticket</h3>
            </div>
          </div>
          <button
            onClick={onClose}
            className="no-print p-1.5 rounded-full hover:bg-white/20 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="text-center">
            <span className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
              {registration?.status === 'attended' ? 'Checked In & Verified' : 'Confirmed Seat'}
            </span>
            <h4 className="text-lg font-bold text-slate-900 mt-3">{ev?.title}</h4>
            <p className="text-xs text-slate-500 mt-1">Organized by {ev?.organizerName}</p>
          </div>

          <div className="flex flex-col items-center justify-center py-2">
            <QRPattern code={ticketCode} />
            <p className="mt-2.5 font-mono text-sm font-bold tracking-wider text-slate-800 bg-slate-100 px-3 py-1 rounded-lg">
              {ticketCode}
            </p>
          </div>

          <div className="border-t border-dashed border-slate-200 pt-4 space-y-2.5 text-sm">
            <div className="flex items-center justify-between text-slate-600">
              <span className="inline-flex items-center gap-2 text-slate-400">
                <User className="w-4 h-4" /> Attendee
              </span>
              <span className="font-semibold text-slate-900">{user?.name}</span>
            </div>
            <div className="flex items-center justify-between text-slate-600">
              <span className="inline-flex items-center gap-2 text-slate-400">
                <Calendar className="w-4 h-4" /> Date
              </span>
              <span className="font-semibold text-slate-900">{formatDate(ev?.date)}</span>
            </div>
            <div className="flex items-center justify-between text-slate-600">
              <span className="inline-flex items-center gap-2 text-slate-400">
                <Clock className="w-4 h-4" /> Time
              </span>
              <span className="font-semibold text-slate-900">
                {ev?.startTime} - {ev?.endTime}
              </span>
            </div>
            <div className="flex items-center justify-between text-slate-600">
              <span className="inline-flex items-center gap-2 text-slate-400">
                <MapPin className="w-4 h-4" /> Venue
              </span>
              <span className="font-semibold text-slate-900">{ev?.venue}</span>
            </div>
          </div>

          <div className="no-print flex gap-3 pt-2">
            <button
              onClick={() => window.print()}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold transition-colors"
            >
              <Printer className="w-4 h-4" />
              Print Pass
            </button>
            <button
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-semibold transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
