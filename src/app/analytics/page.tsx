'use client';

import React, { useEffect, useState } from 'react';
import { AppShell } from '@/components/AppShell';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';

interface AnalyticsData {
  summary: {
    monthlyRecurringExpenses: number;
    annualSubscriptionExpenses: number;
    upcomingRenewalValue: number;
    activeWarranties: number;
    completedReminders: number;
    pendingReminders: number;
  };
  documentDistribution: Array<{ category: string; count: number }>;
  subscriptionByCategory: Array<{ category: string; monthly: number }>;
}

const COLORS = [
  '#6366f1',
  '#8b5cf6',
  '#a855f7',
  '#ec4899',
  '#f43f5e',
  '#f97316',
  '#eab308',
  '#22c55e',
  '#14b8a6',
  '#06b6d4',
  '#3b82f6',
];

export default function AnalyticsPage() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/analytics')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setData(d))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <AppShell>
        <div className="space-y-4">
          <h1 className="text-2xl font-semibold">Analytics</h1>
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-40 rounded-xl bg-zinc-200/60 dark:bg-zinc-800/60 animate-pulse" />
          ))}
        </div>
      </AppShell>
    );
  }

  if (!data) {
    return (
      <AppShell>
        <h1 className="text-2xl font-semibold">Analytics</h1>
        <p className="text-sm text-zinc-500 mt-2">Unable to load analytics. Add some data first.</p>
      </AppShell>
    );
  }

  const s = data.summary;

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold">Analytics</h1>
          <p className="text-sm text-zinc-500">
            Financial overview based on your recorded bills, subscriptions, and assets.
          </p>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          <SummaryCard label="Monthly Recurring" value={`₹${s.monthlyRecurringExpenses.toLocaleString()}`} />
          <SummaryCard label="Annual Subscriptions" value={`₹${s.annualSubscriptionExpenses.toLocaleString()}`} />
          <SummaryCard label="Upcoming Renewals" value={`₹${s.upcomingRenewalValue.toLocaleString()}`} />
          <SummaryCard label="Active Warranties" value={String(s.activeWarranties)} />
          <SummaryCard label="Done Reminders" value={String(s.completedReminders)} />
          <SummaryCard label="Pending Reminders" value={String(s.pendingReminders)} />
        </div>

        {/* Charts */}
        <div className="grid md:grid-cols-2 gap-6">
          {/* Subscription spend by category */}
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5">
            <h2 className="font-semibold text-sm mb-4">Subscription Spend by Category (Monthly)</h2>
            {data.subscriptionByCategory.length === 0 ? (
              <p className="text-xs text-zinc-500">No subscription data available.</p>
            ) : (
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={data.subscriptionByCategory} barSize={28}>
                  <XAxis dataKey="category" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{
                      fontSize: 12,
                      borderRadius: 8,
                      border: '1px solid #e4e4e7',
                    }}
                  />
                  <Bar dataKey="monthly" fill="#6366f1" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* Document distribution pie */}
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5">
            <h2 className="font-semibold text-sm mb-4">Document Category Distribution</h2>
            {data.documentDistribution.length === 0 ? (
              <p className="text-xs text-zinc-500">No documents uploaded yet.</p>
            ) : (
              <ResponsiveContainer width="100%" height={260}>
                <PieChart>
                  <Pie
                    data={data.documentDistribution}
                    dataKey="count"
                    nameKey="category"
                    cx="50%"
                    cy="50%"
                    outerRadius={90}
                    label={({ name, value }: Record<string, unknown>) =>
                      `${name} (${value})`
                    }
                    labelLine={false}
                  >
                    {data.documentDistribution.map((_, i) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Pie>
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <p className="text-xs text-zinc-400">
          Analytics reflect only the data you have recorded. These are not financial projections.
        </p>
      </div>
    </AppShell>
  );
}

function SummaryCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4">
      <div className="text-xs text-zinc-500 mb-1">{label}</div>
      <div className="text-lg font-semibold">{value}</div>
    </div>
  );
}
