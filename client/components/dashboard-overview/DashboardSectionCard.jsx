import Link from 'next/link';
import { Button } from '@/components/ui/button';

export default function DashboardSectionCard({
  title,
  loading,
  error,
  onRetry,
  actionHref,
  actionLabel,
  children,
  highlight
}) {
  return (
    <div className={`rounded-lg border p-4 ${highlight ? 'border-red-300 bg-red-50' : 'border-slate-200'}`}>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-slate-700">{title}</h2>
        {actionHref && (
          <Button asChild size="sm" variant="ghost">
            <Link href={actionHref}>{actionLabel}</Link>
          </Button>
        )}
      </div>

      {loading && <p className="py-6 text-center text-sm text-slate-400">Loading…</p>}

      {!loading && error && (
        <div className="flex flex-col items-center gap-2 py-6 text-center text-sm text-slate-500">
          <p>{error}</p>
          {onRetry && (
            <Button size="sm" variant="outline" onClick={onRetry}>
              Retry
            </Button>
          )}
        </div>
      )}

      {!loading && !error && children}
    </div>
  );
}