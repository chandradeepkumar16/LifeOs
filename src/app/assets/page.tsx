'use client';

import React, { useEffect, useState } from 'react';
import { AppShell } from '@/components/AppShell';
import { Plus, Laptop } from 'lucide-react';

interface Asset {
  id: string;
  name: string;
  category: string;
  brand: string | null;
  model: string | null;
  serialNumber: string | null;
  purchasePrice: number | null;
  currency: string;
}

export default function AssetsPage() {
  const [assets, setAssets] = useState<Asset[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [category, setCategory] = useState('LAPTOP');
  const [brand, setBrand] = useState('');
  const [serialNumber, setSerialNumber] = useState('');

  async function load() {
    const res = await fetch('/api/assets');
    if (res.ok) {
      const data = await res.json();
      setAssets(data.assets || []);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch('/api/assets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, category, brand, serialNumber }),
    });
    if (res.ok) {
      setShowForm(false);
      setName('');
      setBrand('');
      setSerialNumber('');
      load();
    }
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold">Household Assets</h1>
            <p className="text-sm text-zinc-500">Track appliances, electronics, vehicles, and property.</p>
          </div>
          <button
            onClick={() => setShowForm(!showForm)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium"
          >
            <Plus className="h-4 w-4" /> Add Asset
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
              placeholder="Asset name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent text-sm"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm"
            >
              <option value="LAPTOP">Laptop</option>
              <option value="SMARTPHONE">Smartphone</option>
              <option value="TV">Television</option>
              <option value="APPLIANCE">Appliance</option>
              <option value="VEHICLE">Vehicle</option>
              <option value="PROPERTY">Property</option>
              <option value="OTHER">Other</option>
            </select>
            <input
              type="text"
              placeholder="Brand"
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
              className="px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent text-sm"
            />
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Serial #"
                value={serialNumber}
                onChange={(e) => setSerialNumber(e.target.value)}
                className="flex-1 px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent text-sm"
              />
              <button type="submit" className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium">
                Save
              </button>
            </div>
          </form>
        )}

        <div className="grid sm:grid-cols-2 gap-4">
          {assets.map((a) => (
            <div
              key={a.id}
              className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 flex items-start gap-3"
            >
              <Laptop className="h-5 w-5 text-indigo-600 mt-0.5" />
              <div>
                <div className="font-medium text-sm">{a.name}</div>
                <div className="text-xs text-zinc-500">
                  {a.category} {a.brand ? `• ${a.brand}` : ''} {a.serialNumber ? `• SN: ${a.serialNumber}` : ''}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
