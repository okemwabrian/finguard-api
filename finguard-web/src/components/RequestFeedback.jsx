import { useEffect, useState } from 'react';

export default function RequestFeedback({ loading }) {
  const [isSlow, setIsSlow] = useState(false);

  useEffect(() => {
    if (!loading) return undefined;

    const timer = window.setTimeout(() => setIsSlow(true), 3000);
    return () => window.clearTimeout(timer);
  }, [loading]);

  if (!loading) return null;

  return (
    <div className="space-y-4" aria-live="polite">
      <div className="h-24 animate-pulse rounded-xl bg-slate-200/70" />
      <div className="h-40 animate-pulse rounded-xl bg-slate-200/70" />
      {isSlow && <p className="text-center text-sm text-slate-500">Waking up server...</p>}
    </div>
  );
}
