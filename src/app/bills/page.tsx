'use client';

import React, { useEffect, useState } from 'react';
import { AppShell } from '@/components/AppShell';
import { Plus, CheckCircle2 } from 'lucide-react';

interface Bill {
  id: string;
  title: string;
  category: string;
  provider: string | null;
  amount: number;
  currency: string;
  dueDate: string;
  frequency: string;
  computedStatus: string;
}

export default function BillsPage() {
  const [bills, setBills] = useState<Bill[]>([]);
  const [monthlyTotal, setMonthlyTotal] = useState(0);
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('ELECTRICITY');
  const [amount, setAmount] = useState('');
  const [dueDate, setDueDate] = useState('');

  async function loadBills() {
    const res = await fetch('/api/bills');
    if (res.ok) {
      const data = await res.json();
      setBills(data.bills || []);
      setMonthlyTotal(data.monthlyTotal || 0);
    }
  }

  useEffect(() => {
    loadBills();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch('/api/bills', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title,
        category,
        amount: Number(amount),
        dueDate,
        frequency: 'MONTHLY',
      }),
    });
    if (res.ok) {
      setShowForm(false);
      setTitle('');
      setAmount('');
      loadBills();
    }
  }

  async function handleMarkPaid(id: string) {
    await fetch(`/api/bills/${id}/pay`, { method: 'POST', body: JSON.stringify({}) });
    loadBills();
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold">Bills & Payments</h1>
            <p className="text-sm text-zinc-500">Monthly recurring bills total: ₹{monthlyTotal.toLocaleString()}</p>
          </div>
          <button
            onClick={() => setShowForm(!showForm)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium"
          >
            <Plus className="h-4 w-4" /> Add Bill
          </button>
        </div>

        {showForm && (
          <form
            onSubmit={handleCreate}
            className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 grid sm:grid-cols-4 gap-3"
          >
            <input
              type="text"
              required
              placeholder="Bill title (e.g. BESCOM)"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent text-sm"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm"
            >
              <option value="ELECTRICITY">Electricity</option>
              <option value="WATER">Water</option>
              <option value="GAS">Gas</option>
              <option value="INTERNET">Internet</option>
              <option value="MOBILE">Mobile</option>
              <option value="RENT">Rent</option>
              <option value="CREDIT_CARD">Credit Card</option>
              <option value="OTHER">Other</option>
            </select>
            <input
              type="number"
              required
              placeholder="Amount"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent text-sm"
            />
            <div className="flex gap-2">
              <input
                type="date"
                required
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="flex-1 px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent text-sm"
              />
              <button type="submit" className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium">
                Save
              </button>
            </div>
          </form>
        )}

        <div className="space-y-3">
          {bills.map((bill) => (
            <div
              key={bill.id}
              className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 flex items-center justify-between"
            >
              <div>
                <div className="font-medium text-sm">{bill.title}</div>
                <div className="text-xs text-zinc-500">
                  {bill.category} • Due {new Date(bill.dueDate).toLocaleDateString()} • {bill.currency}{' '}
                  {bill.amount.toLocaleString()}
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span
                  className={`text-xs px-2.5 py-1 rounded-full font-medium ${
                    bill.computedStatus === 'PAID'
                      ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                      : bill.computedStatus === 'OVERDUE'
                        ? 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300'
                        : 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                  }`}
                >
                  {bill.computedStatus}
                </span>
                {bill.computedStatus !== 'PAID' && (
                  <button
                    onClick={() => handleMarkPaid(bill.id)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs font-medium hover:bg-zinc-50 dark:hover:bg-zinc-800"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> Mark Paid
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
