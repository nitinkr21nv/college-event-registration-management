import React from 'react';
import { X, Award, Printer, CheckCircle2 } from 'lucide-react';
import { formatDate } from '../utils/formatters';

export function CertificateModal({ registration, user, onClose }) {
  if (!registration) return null;
  const ev = registration.event;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
      <div className="bg-white rounded-3xl max-w-2xl w-full overflow-hidden shadow-2xl border-4 border-amber-200/80 relative">
        <button
          onClick={onClose}
          className="no-print absolute top-4 right-4 p-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="p-8 sm:p-10 text-center bg-gradient-to-b from-amber-50/40 via-white to-indigo-50/30">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-white flex items-center justify-center mx-auto shadow-lg shadow-amber-500/20">
            <Award className="w-9 h-9" />
          </div>

          <p className="text-xs font-bold uppercase tracking-[0.25em] text-amber-600 mt-5">
            CampusPulse University Network
          </p>
          <h2 className="text-3xl font-extrabold text-slate-900 mt-2 tracking-tight">
            Certificate of Participation
          </h2>
          <p className="text-sm text-slate-500 mt-3">This is proudly presented to</p>

          <h3 className="text-2xl sm:text-3xl font-bold text-indigo-700 mt-2 border-b-2 border-indigo-100 inline-block pb-1 px-6">
            {user?.name}
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            {user?.department} • Student ID: {user?.studentId || 'CP-STUDENT'}
          </p>

          <p className="text-sm text-slate-600 mt-6 max-w-lg mx-auto leading-relaxed">
            for successfully attending and completing{' '}
            <span className="font-bold text-slate-900">{ev?.title}</span> ({ev?.category} •{' '}
            {ev?.learningHours} Learning Hours) held at <span className="font-semibold">{ev?.venue}</span> on{' '}
            <span className="font-semibold">{formatDate(ev?.date)}</span>.
          </p>

          <div className="grid grid-cols-3 gap-4 mt-8 pt-6 border-t border-slate-200 text-left text-xs">
            <div>
              <p className="text-slate-400 uppercase tracking-wider font-semibold">Organizer</p>
              <p className="font-bold text-slate-800 mt-1">{ev?.organizerName}</p>
            </div>
            <div className="text-center">
              <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Verified Credential
              </span>
            </div>
            <div className="text-right">
              <p className="text-slate-400 uppercase tracking-wider font-semibold">Certificate ID</p>
              <p className="font-mono font-bold text-slate-800 mt-1">
                {registration.certificateCode}
              </p>
            </div>
          </div>

          <div className="no-print flex justify-center gap-3 mt-8">
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-sm transition-colors"
            >
              <Printer className="w-4 h-4" />
              Print / Save PDF
            </button>
            <button
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-semibold"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
