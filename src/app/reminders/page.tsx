'use client';

import React, { useEffect, useState } from 'react';
import { AppShell } from '@/components/AppShell';
import { Plus, Bell, Check } from 'lucide-react';

interface Reminder {
  id: string;
  title: string;
  dueDate: string;
  offsetDays: number;
  status: string;
}

interface NotificationItem {
  id: string;
  title: string;
  message: string;
  readAt: string | null;
  createdAt: string;
}

export default function RemindersPage() {
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [title, setTitle] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [offsetDays, setOffsetDays] = useState('7');

  async function load() {
    const [rRes, nRes] = await Promise.all([fetch('/api/reminders'), fetch('/api/notifications')]);
    if (rRes.ok) {
      const d = await rRes.json();
      setReminders(d.reminders || []);
    }
    if (nRes.ok) {
      const d = await nRes.json();
      setNotifications(d.notifications || []);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch('/api/reminders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, dueDate, offsetDays: Number(offsetDays) }),
    });
    if (res.ok) {
      setTitle('');
      setDueDate('');
      load();
    }
  }

  async function markComplete(id: string) {
    await fetch('/api/reminders', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status: 'COMPLETED' }),
    });
    load();
  }

  async function markAllRead() {
    await fetch('/api/notifications', { method: 'PATCH', body: JSON.stringify({}) });
    load();
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold">Reminders & Notifications</h1>
          <p className="text-sm text-zinc-500">Unified reminder engine with in-app notification delivery.</p>
        </div>

        <form
          onSubmit={handleCreate}
          className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 grid sm:grid-cols-4 gap-3"
        >
          <input
            type="text"
            required
            placeholder="Reminder title..."
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="sm:col-span-2 px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent text-sm"
          />
          <input
            type="date"
            required
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className="px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent text-sm"
          />
          <div className="flex gap-2">
            <select
              value={offsetDays}
              onChange={(e) => setOffsetDays(e.target.value)}
              className="px-2 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm"
            >
              <option value="0">On due date</option>
              <option value="1">1 day before</option>
              <option value="7">7 days before</option>
              <option value="15">15 days before</option>
              <option value="30">30 days before</option>
            </select>
            <button
              type="submit"
              className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium"
            >
              <Plus className="h-4 w-4" /> Add
            </button>
          </div>
        </form>

        <div className="grid md:grid-cols-2 gap-6">
          <section className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 space-y-3">
            <h2 className="font-semibold text-base">Scheduled Reminders</h2>
            {reminders.map((r) => (
              <div key={r.id} className="flex items-center justify-between text-sm py-2 border-b last:border-0 border-zinc-100 dark:border-zinc-800">
                <div>
                  <div className={r.status === 'COMPLETED' ? 'line-through text-zinc-400' : 'font-medium'}>
                    {r.title}
                  </div>
                  <div className="text-xs text-zinc-500">
                    Due {new Date(r.dueDate).toLocaleDateString()} • {r.offsetDays}d notice
                  </div>
                </div>
                {r.status === 'PENDING' && (
                  <button
                    onClick={() => markComplete(r.id)}
                    className="p-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800"
                    title="Mark completed"
                  >
                    <Check className="h-4 w-4 text-emerald-600" />
                  </button>
                )}
              </div>
            ))}
          </section>

          <section className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-base flex items-center gap-2">
                <Bell className="h-4 w-4 text-indigo-600" /> Inbox
              </h2>
              <button onClick={markAllRead} className="text-xs text-indigo-600 hover:underline">
                Mark all read
              </button>
            </div>
            {notifications.length === 0 ? (
              <p className="text-sm text-zinc-500">No notifications yet.</p>
            ) : (
              notifications.map((n) => (
                <div
                  key={n.id}
                  className={`p-3 rounded-lg text-sm ${
                    n.readAt ? 'bg-zinc-50 dark:bg-zinc-800/40 text-zinc-500' : 'bg-indigo-50/70 dark:bg-indigo-950/30'
                  }`}
                >
                  <div className="font-medium">{n.title}</div>
                  <div className="text-xs text-zinc-500">{n.message}</div>
                </div>
              ))
            )}
          </section>
        </div>
      </div>
    </AppShell>
  );
}
