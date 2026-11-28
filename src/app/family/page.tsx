'use client';

import React, { useEffect, useState } from 'react';
import { AppShell } from '@/components/AppShell';
import { Users, Mail, Trash2 } from 'lucide-react';

interface Member {
  id: string;
  name: string;
  email: string | null;
  relation: string;
  role: string;
}

export default function FamilyPage() {
  const [householdName, setHouseholdName] = useState('');
  const [members, setMembers] = useState<Member[]>([]);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('MEMBER');
  const [message, setMessage] = useState('');

  async function load() {
    const res = await fetch('/api/family');
    if (res.ok) {
      const data = await res.json();
      setHouseholdName(data.household?.name || 'Household');
      setMembers(data.members || []);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleInvite(e: React.FormEvent) {
    e.preventDefault();
    setMessage('');
    const res = await fetch('/api/family', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'INVITE', email: inviteEmail, role: inviteRole }),
    });
    if (res.ok) {
      setInviteEmail('');
      setMessage('Invitation created!');
      load();
    } else {
      const d = await res.json();
      setMessage(d.error || 'Failed to invite');
    }
  }

  async function handleRemove(memberId: string) {
    await fetch(`/api/family?memberId=${memberId}`, { method: 'DELETE' });
    load();
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold">{householdName}</h1>
          <p className="text-sm text-zinc-500">Manage family members, roles, and workspace invitations.</p>
        </div>

        <form
          onSubmit={handleInvite}
          className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 flex flex-col sm:flex-row gap-3"
        >
          <input
            type="email"
            required
            placeholder="Invite family member by email..."
            value={inviteEmail}
            onChange={(e) => setInviteEmail(e.target.value)}
            className="flex-1 px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent text-sm"
          />
          <select
            value={inviteRole}
            onChange={(e) => setInviteRole(e.target.value)}
            className="px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm"
          >
            <option value="ADMIN">Administrator</option>
            <option value="MEMBER">Member</option>
            <option value="VIEWER">Viewer</option>
          </select>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium"
          >
            <Mail className="h-4 w-4" /> Send Invite
          </button>
        </form>

        {message && <p className="text-sm text-indigo-600">{message}</p>}

        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 divide-y divide-zinc-100 dark:divide-zinc-800">
          {members.map((m) => (
            <div key={m.id} className="p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Users className="h-5 w-5 text-zinc-400" />
                <div>
                  <div className="font-medium text-sm">{m.name}</div>
                  <div className="text-xs text-zinc-500">
                    {m.relation} {m.email ? `• ${m.email}` : ''}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs px-2.5 py-1 rounded-full bg-zinc-100 dark:bg-zinc-800 font-medium">
                  {m.role}
                </span>
                {m.role !== 'OWNER' && (
                  <button
                    onClick={() => handleRemove(m.id)}
                    className="p-1.5 text-zinc-400 hover:text-red-600"
                    aria-label="Remove member"
                  >
                    <Trash2 className="h-4 w-4" />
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
