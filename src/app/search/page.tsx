'use client';

import React, { useState } from 'react';
import { AppShell } from '@/components/AppShell';
import { Search as SearchIcon, FileText, Receipt, Repeat, ShieldCheck, Laptop, Bell, Users } from 'lucide-react';

type ResultsMap = Record<string, Array<{ id: string; [k: string]: unknown }>>;

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  documents: FileText,
  bills: Receipt,
  subscriptions: Repeat,
  purchases: ShieldCheck,
  assets: Laptop,
  reminders: Bell,
  members: Users,
};

function displayName(item: Record<string, unknown>): string {
  return (
    (item.name as string) ||
    (item.title as string) ||
    (item.serviceName as string) ||
    (item.productName as string) ||
    (item.id as string)
  );
}

export default function SearchPage() {
  const [q, setQ] = useState('');
  const [results, setResults] = useState<ResultsMap | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    if (!q.trim()) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(q.trim())}`);
      if (res.ok) {
        const data = await res.json();
        setResults(data.results);
      }
    } finally {
      setLoading(false);
    }
  }

  const totalResults = results
    ? Object.values(results).reduce((sum, arr) => sum + arr.length, 0)
    : 0;

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold">Search</h1>
          <p className="text-sm text-zinc-500">Search across all your documents, bills, subscriptions, assets, and more.</p>
        </div>

        <form onSubmit={handleSearch} className="flex gap-2">
          <div className="relative flex-1">
            <SearchIcon className="h-4 w-4 absolute left-3 top-3 text-zinc-400" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search everything... (e.g. 'insurance', 'Netflix', 'passport')"
              className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-sm"
              autoFocus
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium disabled:opacity-50"
          >
            {loading ? 'Searching...' : 'Search'}
          </button>
        </form>

        {results && (
          <div className="space-y-4">
            <p className="text-sm text-zinc-500">
              {totalResults === 0
                ? `No results for "${q}".`
                : `Found ${totalResults} result${totalResults > 1 ? 's' : ''} across your workspace.`}
            </p>

            {Object.entries(results).map(([section, items]) => {
              if (!items || items.length === 0) return null;
              const Icon = ICON_MAP[section] || FileText;
              return (
                <div key={section}>
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-2 flex items-center gap-1.5">
                    <Icon className="h-3.5 w-3.5" />
                    {section} ({items.length})
                  </h2>
                  <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 divide-y divide-zinc-100 dark:divide-zinc-800">
                    {items.map((item) => (
                      <div key={item.id} className="px-4 py-3 text-sm">
                        <span className="font-medium">{displayName(item as Record<string, unknown>)}</span>
                        {typeof (item as Record<string, unknown>).category === 'string' && (
                          <span className="ml-2 text-xs text-zinc-500">
                            {String((item as Record<string, unknown>).category)}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
