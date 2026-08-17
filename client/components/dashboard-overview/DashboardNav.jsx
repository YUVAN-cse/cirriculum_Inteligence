'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

function buildTabs(id) {
  return [
    { label: 'Overview', href: `/curricula/${id}` },
    { label: 'Builder', href: `/curricula/${id}/builder` },
    { label: 'Graph', href: `/curricula/${id}/graph` },
    { label: 'Linter', href: `/curricula/${id}/linter` },
    { label: 'Health', href: `/curricula/${id}/health` },
    { label: 'Industry', href: `/curricula/${id}/industry` },
    { label: 'Recommendations', href: `/curricula/${id}/recommendations` },
    { label: 'Simulation', href: `/curricula/${id}/simulate` }
  ];
}

export default function DashboardNav({ curriculumId }) {
  const pathname = usePathname();
  const tabs = buildTabs(curriculumId);

  return (
    <nav className="flex flex-wrap gap-1 border-b border-slate-200 pb-2">
      {tabs.map((tab) => {
        const isActive = pathname === tab.href;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
              isActive ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}