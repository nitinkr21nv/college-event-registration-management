import React, { useState, useEffect } from 'react';
import { Award, BookOpen, Calendar, ExternalLink } from 'lucide-react';
import { api } from '../api/client';
import { formatDate } from '../utils/formatters';

export function CertificatesPage({ stats, onViewCertificate, refreshTrigger }) {
  const [certs, setCerts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      try {
        const res = await api.getMyRegistrations({ status: 'attended' });
        if (active) {
          setCerts((res.registrations || []).filter((r) => r.certificateCode));
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [refreshTrigger]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Earned Certificates & Credits
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Official participation credentials verified by Mohandas College event organizers.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-orange-500" />
            {stats?.learningHours || 0} Total Learning Hours
          </div>
          <div className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 flex items-center gap-2">
            <Award className="w-4 h-4 text-purple-600" />
            {certs.length} Certificates
          </div>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-44 rounded-2xl bg-white border border-slate-200 animate-pulse" />
          ))}
        </div>
      ) : certs.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-2">
          <Award className="w-10 h-10 text-slate-300 mx-auto" />
          <p className="text-base font-bold text-slate-800">No certificates issued yet</p>
          <p className="text-sm text-slate-500">
            Attend events and get checked in by the organizer to unlock verified certificates.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {certs.map((reg) => (
            <div
              key={reg._id}
              onClick={() => onViewCertificate(reg)}
              className="group bg-white rounded-2xl border border-slate-200/80 hover:border-indigo-300 hover:shadow-md transition-all p-5 flex flex-col justify-between gap-4 cursor-pointer"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 text-white flex items-center justify-center shadow-sm">
                    <Award className="w-6 h-6" />
                  </div>
                  <span className="font-mono text-[11px] font-bold text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-lg">
                    {reg.certificateCode}
                  </span>
                </div>

                <h3 className="text-base font-bold text-slate-900 mt-4 group-hover:text-indigo-600 transition-colors">
                  {reg.event?.title}
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Issued by {reg.event?.organizerName}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1 text-slate-500">
                  <Calendar className="w-3.5 h-3.5" />
                  {formatDate(reg.event?.date)}
                </span>
                <span className="inline-flex items-center gap-1 font-semibold text-indigo-600">
                  View & Print <ExternalLink className="w-3.5 h-3.5" />
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
