import { Clock, RefreshCw } from 'lucide-react';

export default function UpdatedAtBadge({ lastUpdated, onRefresh, refreshing = false }) {
  const updatedAt = lastUpdated ? new Date(lastUpdated) : null;
  const updatedLabel = updatedAt && !Number.isNaN(updatedAt.getTime())
    ? updatedAt.toLocaleString('en-KE', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    })
    : null;

  return (
    <div className="flex flex-wrap items-center gap-2.5 text-xs">
      <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xs text-slate-700 dark:text-slate-200">
        <Clock className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
        <span className="font-semibold">Updated</span>
        {updatedLabel && <time className="text-slate-500 dark:text-slate-400" dateTime={updatedAt.toISOString()}>{updatedLabel}</time>}
      </div>

      {onRefresh && (
        <button
          type="button"
          onClick={onRefresh}
          disabled={refreshing}
          title={updatedLabel ? `Last updated ${updatedLabel}` : 'Refresh'}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-emerald-300 dark:hover:border-emerald-700 text-slate-600 dark:text-slate-300 hover:text-emerald-700 dark:hover:text-emerald-400 shadow-xs transition cursor-pointer disabled:opacity-60"
        >
          <RefreshCw className={`w-3.5 h-3.5 shrink-0 ${refreshing ? 'animate-spin text-emerald-700' : ''}`} />
          <span>{refreshing ? 'Updating…' : 'Refresh'}</span>
        </button>
      )}
    </div>
  );
}
