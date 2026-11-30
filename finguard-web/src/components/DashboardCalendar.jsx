import { useEffect, useMemo, useState } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Clock, CheckCircle2, AlertTriangle } from 'lucide-react';
import api from '../api/axios';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function toDateKey(dateInput) {
  if (!dateInput) return null;
  const d = typeof dateInput === 'string' && /^\d{4}-\d{2}-\d{2}/.test(dateInput)
    ? new Date(`${dateInput.slice(0, 10)}T00:00:00`)
    : new Date(dateInput);
  if (Number.isNaN(d.getTime())) return null;
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export default function DashboardCalendar({ mode = 'borrower', loans = [] }) {
  const [viewDate, setViewDate] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedKey, setSelectedKey] = useState(() => toDateKey(new Date()));
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadEvents() {
      setLoading(true);
      const collected = [];

      try {
        if (mode === 'borrower') {
          const sourceLoans = Array.isArray(loans) ? loans : [];
          for (const loan of sourceLoans) {
            const appKey = toDateKey(loan.createdAt || loan.appliedAt);
            if (appKey) {
              collected.push({
                date: appKey,
                type: 'application',
                title: `Loan #${loan.id} (${loan.status})`,
                subtitle: `KES ${Number(loan.requestedAmount || 0).toLocaleString()}`,
              });
            }
            if (loan.status === 'APPROVED') {
              try {
                const { data: sched } = await api.get(`/api/borrower/loans/${loan.id}/schedule`);
                for (const inst of sched?.installments || []) {
                  const dueKey = toDateKey(inst.dueDate);
                  if (dueKey) {
                    collected.push({
                      date: dueKey,
                      type: inst.status === 'PAID' ? 'paid' : inst.status === 'OVERDUE' ? 'overdue' : 'due',
                      title: `Loan #${loan.id} • Installment #${inst.installmentNumber}`,
                      subtitle: `KES ${Number(inst.totalDue ?? inst.amountDue ?? 0).toLocaleString()} (${inst.status})`,
                    });
                  }
                }
              } catch {
                // Schedule may not exist yet
              }
            }
          }
        } else {
          const [loansRes, delinqRes] = await Promise.allSettled([
            api.get('/api/loans?page=0&size=40'),
            api.get('/api/loans/delinquent'),
          ]);
          const staffLoans = loansRes.status === 'fulfilled' ? (loansRes.value.data?.content || []) : [];
          const delinqLoans = delinqRes.status === 'fulfilled'
            ? (Array.isArray(delinqRes.value.data) ? delinqRes.value.data : (delinqRes.value.data?.content || []))
            : [];
          const delinqIds = new Set(delinqLoans.map((l) => l.id));

          for (const loan of staffLoans) {
            const createdKey = toDateKey(loan.createdAt || loan.appliedAt);
            if (createdKey) {
              collected.push({
                date: createdKey,
                type: delinqIds.has(loan.id) ? 'overdue' : loan.status === 'APPROVED' ? 'paid' : 'application',
                title: `${loan.borrowerName || `Loan #${loan.id}`} (${loan.status})`,
                subtitle: `KES ${Number(loan.requestedAmount || 0).toLocaleString()}`,
              });
            }
            const nextDueKey = toDateKey(loan.nextDueDate || loan.disbursedAt);
            if (nextDueKey && nextDueKey !== createdKey) {
              collected.push({
                date: nextDueKey,
                type: delinqIds.has(loan.id) ? 'overdue' : 'due',
                title: `Loan #${loan.id} • ${loan.borrowerName || 'Repayment'}`,
                subtitle: `KES ${Number(loan.approvedAmount || loan.requestedAmount || 0).toLocaleString()}`,
              });
            }
          }
        }
      } finally {
        if (active) {
          setEvents(collected);
          setLoading(false);
        }
      }
    }

    loadEvents();
    return () => { active = false; };
  }, [mode, loans]);

  const eventsByDate = useMemo(() => {
    const map = {};
    for (const ev of events) {
      if (!map[ev.date]) map[ev.date] = [];
      map[ev.date].push(ev);
    }
    return map;
  }, [events]);

  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const firstDayOfWeek = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const todayKey = toDateKey(new Date());

  const cells = [];
  for (let i = 0; i < firstDayOfWeek; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) {
    const key = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    cells.push({ day: d, key });
  }

  const selectedEvents = eventsByDate[selectedKey] || [];
  const monthLabel = viewDate.toLocaleDateString('en-KE', { month: 'long', year: 'numeric' });

  const dotColor = (type) => {
    if (type === 'paid') return 'bg-emerald-500';
    if (type === 'overdue') return 'bg-rose-500';
    if (type === 'due') return 'bg-amber-500';
    return 'bg-indigo-500';
  };

  return (
    <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border border-indigo-100 dark:border-indigo-800">
            <CalendarIcon className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              {mode === 'borrower' ? 'Repayment & Loan Calendar' : 'Portfolio Activity & Due Calendar'}
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Click any date to inspect scheduled installments and milestones
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              const now = new Date();
              setViewDate(new Date(now.getFullYear(), now.getMonth(), 1));
              setSelectedKey(toDateKey(now));
            }}
            className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 hover:text-indigo-600 transition cursor-pointer"
          >
            Today
          </button>
          <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 rounded-lg p-0.5">
            <button
              type="button"
              onClick={() => setViewDate(new Date(year, month - 1, 1))}
              className="p-1 rounded-md text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700 transition cursor-pointer"
              aria-label="Previous month"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-2 text-xs font-semibold text-slate-800 dark:text-slate-200 min-w-[110px] text-center">
              {monthLabel}
            </span>
            <button
              type="button"
              onClick={() => setViewDate(new Date(year, month + 1, 1))}
              className="p-1 rounded-md text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700 transition cursor-pointer"
              aria-label="Next month"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-100 dark:divide-slate-800">
        {/* Monthly Grid */}
        <div className="lg:col-span-8 p-4 sm:p-5">
          <div className="grid grid-cols-7 gap-1 mb-2">
            {WEEKDAYS.map((w) => (
              <div key={w} className="text-center text-[11px] font-semibold text-slate-400 dark:text-slate-500 py-1">
                {w}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {cells.map((cell, idx) => {
              if (!cell) return <div key={`empty-${idx}`} className="h-11 sm:h-12" />;
              const dayEvents = eventsByDate[cell.key] || [];
              const isToday = cell.key === todayKey;
              const isSelected = cell.key === selectedKey;

              return (
                <button
                  key={cell.key}
                  type="button"
                  onClick={() => setSelectedKey(cell.key)}
                  className={`h-11 sm:h-12 rounded-xl flex flex-col items-center justify-center gap-1 text-xs font-medium transition cursor-pointer border ${
                    isSelected
                      ? 'bg-indigo-600 border-indigo-600 text-white shadow-sm'
                      : isToday
                      ? 'bg-indigo-50 dark:bg-indigo-950/50 border-indigo-200 dark:border-indigo-700 text-indigo-700 dark:text-indigo-300 font-bold'
                      : 'border-transparent hover:bg-slate-50 dark:hover:bg-slate-800/80 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <span>{cell.day}</span>
                  {dayEvents.length > 0 && (
                    <span className="flex items-center gap-0.5">
                      {dayEvents.slice(0, 3).map((ev, i) => (
                        <span
                          key={i}
                          className={`w-1.5 h-1.5 rounded-full ${isSelected ? 'bg-white' : dotColor(ev.type)}`}
                        />
                      ))}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-4 text-[11px] text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-amber-500" /> Upcoming Due</span>
            <span className="inline-flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-emerald-500" /> Paid / Approved</span>
            <span className="inline-flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-rose-500" /> Overdue</span>
            <span className="inline-flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-indigo-500" /> Application</span>
          </div>
        </div>

        {/* Selected Day Details */}
        <div className="lg:col-span-4 p-4 sm:p-5 bg-slate-50/60 dark:bg-slate-900/60 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {selectedKey}
              </span>
              {loading && <span className="text-[11px] text-indigo-500">Refreshing…</span>}
            </div>

            {selectedEvents.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400 dark:text-slate-500">
                No scheduled payments or loan events on this date.
              </div>
            ) : (
              <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                {selectedEvents.map((ev, i) => (
                  <div
                    key={i}
                    className="p-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 flex items-start gap-2.5 shadow-2xs"
                  >
                    {ev.type === 'paid' ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    ) : ev.type === 'overdue' ? (
                      <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                    ) : (
                      <Clock className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                    )}
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">{ev.title}</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">{ev.subtitle}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
