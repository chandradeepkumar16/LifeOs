'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { AppShell } from '@/components/AppShell';
import {
  AlertTriangle,
  FileText,
  Receipt,
  Repeat,
  ShieldCheck,
  Plus,
  Bell,
  Laptop,
  Users,
} from 'lucide-react';

interface DashboardData {
  household: { id: string; name: string; currency: string };
  stats: {
    totalDocuments: number;
    upcomingRenewals: number;
    upcomingBills: number;
    activeSubscriptions: number;
    activeWarranties: number;
    pendingReminders: number;
  };
  attentionAlerts: Array<{
    id: string;
    type: string;
    title: string;
    daysLeft: number;
    urgency: 'high' | 'medium' | 'low';
    href: string;
  }>;
  recentDocuments: Array<{ id: string; name: string; category: string; createdAt: string }>;
  pendingReminders: Array<{ id: string; title: string; dueDate: string }>;
  recentActivity: Array<{ id: string; summary: string; createdAt: string; user: { name: string } }>;
  recentAssets: Array<{ id: string; name: string; category: string; brand: string | null }>;
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/dashboard')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setData(d))
      .finally(() => setLoading(false));
  }, []);

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">
              {data?.household?.name ? `${data.household.name}` : 'Dashboard'}
            </h1>
            <p className="text-sm text-zinc-500">Your entire life, organized in one place.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/documents"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium"
            >
              <Plus className="h-4 w-4" /> Upload document
            </Link>
            <Link
              href="/bills"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-sm font-medium hover:bg-zinc-50 dark:hover:bg-zinc-800"
            >
              Add bill
            </Link>
            <Link
              href="/reminders"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-sm font-medium hover:bg-zinc-50 dark:hover:bg-zinc-800"
            >
              Create reminder
            </Link>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-24 rounded-xl bg-zinc-200/60 dark:bg-zinc-800/60 animate-pulse" />
            ))}
          </div>
        ) : data ? (
          <>
            {/* Stats */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
              <StatCard label="Documents" value={data.stats.totalDocuments} icon={FileText} href="/documents" />
              <StatCard label="Renewals" value={data.stats.upcomingRenewals} icon={AlertTriangle} href="/documents" />
              <StatCard label="Open Bills" value={data.stats.upcomingBills} icon={Receipt} href="/bills" />
              <StatCard label="Subscriptions" value={data.stats.activeSubscriptions} icon={Repeat} href="/subscriptions" />
              <StatCard label="Warranties" value={data.stats.activeWarranties} icon={ShieldCheck} href="/warranties" />
              <StatCard label="Pending Tasks" value={data.stats.pendingReminders} icon={Bell} href="/reminders" />
            </div>

            {/* What needs attention */}
            <section className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5">
              <h2 className="text-base font-semibold mb-3 flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-amber-500" />
                What needs attention?
              </h2>
              {data.attentionAlerts.length === 0 ? (
                <p className="text-sm text-zinc-500">Everything is up to date. No urgent renewals or bills.</p>
              ) : (
                <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
                  {data.attentionAlerts.map((alert) => (
                    <Link
                      key={alert.id}
                      href={alert.href}
                      className="py-2.5 flex items-center justify-between hover:bg-zinc-50 dark:hover:bg-zinc-800/40 px-2 rounded-lg transition-colors"
                    >
                      <span className="text-sm font-medium">{alert.title}</span>
                      <span
                        className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                          alert.urgency === 'high'
                            ? 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300'
                            : 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                        }`}
                      >
                        {alert.type}
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </section>

            {/* Two-column grid */}
            <div className="grid md:grid-cols-2 gap-6">
              <section className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-base font-semibold">Recent Documents</h2>
                  <Link href="/documents" className="text-xs text-indigo-600 hover:underline">
                    View all
                  </Link>
                </div>
                {data.recentDocuments.length === 0 ? (
                  <p className="text-sm text-zinc-500">No documents uploaded yet.</p>
                ) : (
                  <ul className="space-y-2">
                    {data.recentDocuments.map((doc) => (
                      <li key={doc.id} className="flex items-center justify-between text-sm">
                        <span className="truncate font-medium">{doc.name}</span>
                        <span className="text-xs text-zinc-500">{doc.category}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-base font-semibold flex items-center gap-2">
                    <Users className="h-4 w-4 text-zinc-400" />
                    Family Activity
                  </h2>
                </div>
                {data.recentActivity.length === 0 ? (
                  <p className="text-sm text-zinc-500">No recent activity.</p>
                ) : (
                  <ul className="space-y-2">
                    {data.recentActivity.slice(0, 5).map((act) => (
                      <li key={act.id} className="text-sm flex items-center justify-between gap-2">
                        <span className="truncate text-zinc-700 dark:text-zinc-300">{act.summary}</span>
                        <span className="text-xs text-zinc-400 shrink-0">{act.user.name}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-base font-semibold">Pending Reminders</h2>
                  <Link href="/reminders" className="text-xs text-indigo-600 hover:underline">
                    Manage
                  </Link>
                </div>
                {data.pendingReminders.length === 0 ? (
                  <p className="text-sm text-zinc-500">No pending reminders.</p>
                ) : (
                  <ul className="space-y-2">
                    {data.pendingReminders.map((rem) => (
                      <li key={rem.id} className="flex items-center justify-between text-sm">
                        <span className="truncate">{rem.title}</span>
                        <span className="text-xs text-zinc-500">
                          {new Date(rem.dueDate).toLocaleDateString()}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-base font-semibold flex items-center gap-2">
                    <Laptop className="h-4 w-4 text-zinc-400" />
                    Recent Assets
                  </h2>
                  <Link href="/assets" className="text-xs text-indigo-600 hover:underline">
                    View all
                  </Link>
                </div>
                {data.recentAssets.length === 0 ? (
                  <p className="text-sm text-zinc-500">No household assets recorded yet.</p>
                ) : (
                  <ul className="space-y-2">
                    {data.recentAssets.map((a) => (
                      <li key={a.id} className="flex items-center justify-between text-sm">
                        <span className="font-medium">{a.name}</span>
                        <span className="text-xs text-zinc-500">{a.brand || a.category}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          </>
        ) : (
          <p className="text-sm text-zinc-500">Unable to load dashboard.</p>
        )}
      </div>
    </AppShell>
  );
}

function StatCard({
  label,
  value,
  icon: Icon,
  href,
}: {
  label: string;
  value: number;
  icon: React.ComponentType<{ className?: string }>;
  href: string;
}) {
  return (
    <Link
      href={href}
      className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 hover:border-indigo-300 dark:hover:border-indigo-700 transition-colors"
    >
      <div className="flex items-center justify-between text-zinc-500 mb-2">
        <span className="text-xs font-medium">{label}</span>
        <Icon className="h-4 w-4" />
      </div>
      <div className="text-2xl font-semibold">{value}</div>
    </Link>
  );
}
