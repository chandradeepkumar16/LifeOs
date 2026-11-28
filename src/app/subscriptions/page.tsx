'use client';

import React, { useEffect, useState } from 'react';
import { AppShell } from '@/components/AppShell';
import { Plus, AlertCircle } from 'lucide-react';

interface Sub {
  id: string;
  serviceName: string;
  category: string;
  amount: number;
  currency: string;
  billingCycle: string;
  nextBillingDate: string;
  status: string;
}

export default function SubscriptionsPage() {
  const [subs, setSubs] = useState<Sub[]>([]);
  const [monthlyTotal, setMonthlyTotal] = useState(0);
  const [annualTotal, setAnnualTotal] = useState(0);
  const [duplicates, setDuplicates] = useState<string[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [serviceName, setServiceName] = useState('');
  const [amount, setAmount] = useState('');
  const [billingCycle, setBillingCycle] = useState('MONTHLY');
  const [nextBillingDate, setNextBillingDate] = useState('');

  async function load() {
    const res = await fetch('/api/subscriptions');
    if (res.ok) {
      const data = await res.json();
      setSubs(data.subscriptions || []);
      setMonthlyTotal(data.monthlyTotal || 0);
      setAnnualTotal(data.annualTotal || 0);
      setDuplicates(data.duplicates || []);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch('/api/subscriptions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        serviceName,
        amount: Number(amount),
        billingCycle,
        nextBillingDate,
      }),
    });
    if (res.ok) {
      setShowForm(false);
      setServiceName('');
      setAmount('');
      load();
    }
  }

  async function toggleStatus(sub: Sub) {
    const next = sub.status === 'ACTIVE' ? 'PAUSED' : 'ACTIVE';
    await fetch(`/api/subscriptions/${sub.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: next }),
    });
    load();
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold">Subscriptions</h1>
            <p className="text-sm text-zinc-500">
              Monthly: ₹{monthlyTotal.toLocaleString()} • Annual: ₹{annualTotal.toLocaleString()}
            </p>
          </div>
          <button
            onClick={() => setShowForm(!showForm)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium"
          >
            <Plus className="h-4 w-4" /> Add Subscription
          </button>
        </div>

        {duplicates.length > 0 && (
          <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200 text-sm flex items-center gap-2">
            <AlertCircle className="h-4 w-4" />
            Possible duplicate subscriptions detected: {duplicates.join(', ')}
          </div>
        )}

        {showForm && (
          <form
            onSubmit={handleCreate}
            className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 grid sm:grid-cols-4 gap-3"
          >
            <input
              type="text"
              required
              placeholder="Service (e.g. Netflix)"
              value={serviceName}
              onChange={(e) => setServiceName(e.target.value)}
              className="px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent text-sm"
            />
            <input
              type="number"
              required
              placeholder="Amount"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent text-sm"
            />
            <select
              value={billingCycle}
              onChange={(e) => setBillingCycle(e.target.value)}
              className="px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm"
            >
              <option value="MONTHLY">Monthly</option>
              <option value="YEARLY">Yearly</option>
              <option value="QUARTERLY">Quarterly</option>
              <option value="WEEKLY">Weekly</option>
            </select>
            <div className="flex gap-2">
              <input
                type="date"
                required
                value={nextBillingDate}
                onChange={(e) => setNextBillingDate(e.target.value)}
                className="flex-1 px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent text-sm"
              />
              <button type="submit" className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium">
                Save
              </button>
            </div>
          </form>
        )}

        <div className="space-y-3">
          {subs.map((s) => (
            <div
              key={s.id}
              className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 flex items-center justify-between"
            >
              <div>
                <div className="font-medium text-sm">{s.serviceName}</div>
                <div className="text-xs text-zinc-500">
                  {s.currency} {s.amount} / {s.billingCycle.toLowerCase()} • Next:{' '}
                  {new Date(s.nextBillingDate).toLocaleDateString()}
                </div>
              </div>
              <button
                onClick={() => toggleStatus(s)}
                className={`text-xs px-3 py-1 rounded-full font-medium ${
                  s.status === 'ACTIVE'
                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                    : 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300'
                }`}
              >
                {s.status}
              </button>
            </div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
