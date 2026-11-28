'use client';

import React, { useEffect, useState } from 'react';
import { AppShell } from '@/components/AppShell';
import { Plus, ShieldCheck } from 'lucide-react';

interface Warranty {
  id: string;
  productName: string;
  provider: string | null;
  durationMonths: number;
  expiryDate: string;
}

export default function WarrantiesPage() {
  const [warranties, setWarranties] = useState<Warranty[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [productName, setProductName] = useState('');
  const [brand, setBrand] = useState('');
  const [amount, setAmount] = useState('');
  const [purchaseDate, setPurchaseDate] = useState('');
  const [warrantyMonths, setWarrantyMonths] = useState('12');

  async function load() {
    const res = await fetch('/api/warranties');
    if (res.ok) {
      const data = await res.json();
      setWarranties(data.warranties || []);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch('/api/warranties', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        productName,
        brand,
        amount: Number(amount || 0),
        purchaseDate,
        warrantyMonths: Number(warrantyMonths),
      }),
    });
    if (res.ok) {
      setShowForm(false);
      setProductName('');
      setBrand('');
      setAmount('');
      load();
    }
  }

  const now = new Date();

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold">Warranties & Purchases</h1>
            <p className="text-sm text-zinc-500">Track purchase invoices and active warranty coverage.</p>
          </div>
          <button
            onClick={() => setShowForm(!showForm)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium"
          >
            <Plus className="h-4 w-4" /> Add Purchase & Warranty
          </button>
        </div>

        {showForm && (
          <form
            onSubmit={handleCreate}
            className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 grid sm:grid-cols-5 gap-3"
          >
            <input
              type="text"
              required
              placeholder="Product name"
              value={productName}
              onChange={(e) => setProductName(e.target.value)}
              className="px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent text-sm"
            />
            <input
              type="text"
              placeholder="Brand / Store"
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
              className="px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent text-sm"
            />
            <input
              type="number"
              placeholder="Price"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent text-sm"
            />
            <input
              type="date"
              required
              value={purchaseDate}
              onChange={(e) => setPurchaseDate(e.target.value)}
              className="px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent text-sm"
            />
            <div className="flex gap-2">
              <input
                type="number"
                min={1}
                placeholder="Months"
                value={warrantyMonths}
                onChange={(e) => setWarrantyMonths(e.target.value)}
                className="w-20 px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent text-sm"
              />
              <button type="submit" className="flex-1 px-3 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium">
                Save
              </button>
            </div>
          </form>
        )}

        <div className="space-y-3">
          {warranties.map((w) => {
            const active = new Date(w.expiryDate) >= now;
            return (
              <div
                key={w.id}
                className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 flex items-center justify-between"
              >
                <div className="flex items-center gap-3">
                  <ShieldCheck className={`h-5 w-5 ${active ? 'text-emerald-600' : 'text-zinc-400'}`} />
                  <div>
                    <div className="font-medium text-sm">{w.productName}</div>
                    <div className="text-xs text-zinc-500">
                      {w.provider || 'Manufacturer'} • {w.durationMonths} months • Expires{' '}
                      {new Date(w.expiryDate).toLocaleDateString()}
                    </div>
                  </div>
                </div>
                <span
                  className={`text-xs px-2.5 py-1 rounded-full font-medium ${
                    active
                      ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                      : 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400'
                  }`}
                >
                  {active ? 'ACTIVE' : 'EXPIRED'}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </AppShell>
  );
}
