import React, { useState, useEffect, useMemo } from 'react';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon } from 'lucide-react';
import { api } from '../api/client';
import { formatDateISO, CATEGORY_STYLES } from '../utils/formatters';

export function CalendarPage({ onSelectEvent, refreshTrigger }) {
  const [currentMonth, setCurrentMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      try {
        const res = await api.getEvents({ timeframe: 'all', limit: 200 });
        if (active) setEvents(res.events || []);
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [refreshTrigger]);

  const eventsByDate = useMemo(() => {
    const map = new Map();
    for (const ev of events) {
      const key = formatDateISO(ev.date);
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(ev);
    }
    return map;
  }, [events]);

  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();
  const firstDayOfWeek = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const cells = [];
  for (let i = 0; i < firstDayOfWeek; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(year, month, d));

  const todayKey = formatDateISO(new Date());

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Event Calendar</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Visual schedule of all upcoming and past college events.
          </p>
        </div>

        <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-xl p-1">
          <button
            onClick={() => setCurrentMonth(new Date(year, month - 1, 1))}
            className="p-2 rounded-lg hover:bg-slate-100 text-slate-600 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="px-3 text-sm font-bold text-slate-800 min-w-[140px] text-center">
            {currentMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
          </span>
          <button
            onClick={() => setCurrentMonth(new Date(year, month + 1, 1))}
            className="p-2 rounded-lg hover:bg-slate-100 text-slate-600 cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <button
            onClick={() => {
              const now = new Date();
              setCurrentMonth(new Date(now.getFullYear(), now.getMonth(), 1));
            }}
            className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold ml-1 cursor-pointer"
          >
            Today
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
            <div
              key={day}
              className="py-3 text-center text-xs font-bold uppercase tracking-wider text-slate-500"
            >
              {day}
            </div>
          ))}
        </div>

        {loading ? (
          <div className="p-16 text-center text-sm text-slate-500">Loading calendar events...</div>
        ) : (
          <div className="grid grid-cols-7 divide-x divide-y divide-slate-100">
            {cells.map((dateObj, idx) => {
              if (!dateObj) {
                return <div key={`empty-${idx}`} className="min-h-[110px] bg-slate-50/40" />;
              }
              const key = formatDateISO(dateObj);
              const dayEvents = eventsByDate.get(key) || [];
              const isToday = key === todayKey;

              return (
                <div
                  key={key}
                  className={`min-h-[110px] p-2 transition-colors ${
                    isToday ? 'bg-blue-50/40' : 'hover:bg-slate-50/60'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span
                      className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center ${
                        isToday ? 'bg-blue-600 text-white' : 'text-slate-600'
                      }`}
                    >
                      {dateObj.getDate()}
                    </span>
                    {dayEvents.length > 0 && (
                      <span className="text-[10px] font-semibold text-slate-400">
                        {dayEvents.length} evt
                      </span>
                    )}
                  </div>

                  <div className="space-y-1">
                    {dayEvents.slice(0, 3).map((ev) => {
                      const st = CATEGORY_STYLES[ev.category] || CATEGORY_STYLES.Technology;
                      return (
                        <button
                          key={ev._id}
                          onClick={() => onSelectEvent(ev)}
                          className={`w-full text-left px-1.5 py-1 rounded-md text-[11px] font-semibold truncate border ${st.bg} ${st.text} ${st.border} hover:opacity-80 cursor-pointer`}
                          title={`${ev.title} (${ev.startTime})`}
                        >
                          {ev.title}
                        </button>
                      );
                    })}
                    {dayEvents.length > 3 && (
                      <p className="text-[10px] text-slate-500 font-medium pl-1">
                        +{dayEvents.length - 3} more
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="flex items-center gap-2 text-xs text-slate-500">
        <CalendarIcon className="w-4 h-4 text-slate-400" />
        <span>Click any event pill on the calendar to view details and register.</span>
      </div>
    </div>
  );
}
