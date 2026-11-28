'use client';

import React, { useEffect, useState } from 'react';
import { AppShell } from '@/components/AppShell';
import { FileText, Upload, Sparkles, Download, Trash2, Search } from 'lucide-react';

const CATEGORIES = [
  'ALL',
  'IDENTITY',
  'FINANCIAL',
  'INSURANCE',
  'MEDICAL',
  'PROPERTY',
  'EDUCATION',
  'VEHICLE',
  'EMPLOYMENT',
  'LEGAL',
  'RECEIPTS',
  'OTHER',
];

interface DocItem {
  id: string;
  name: string;
  category: string;
  issuer: string | null;
  expiryDate: string | null;
  notes: string | null;
  attachments: Array<{ id: string; originalName: string; mimeType: string; sizeBytes: number }>;
}

export default function DocumentsPage() {
  const [docs, setDocs] = useState<DocItem[]>([]);
  const [category, setCategory] = useState('ALL');
  const [q, setQ] = useState('');
  const [showUpload, setShowUpload] = useState(false);

  // Upload form
  const [name, setName] = useState('');
  const [docCategory, setDocCategory] = useState('IDENTITY');
  const [issuer, setIssuer] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [notes, setNotes] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [aiMessage, setAiMessage] = useState('');
  const [saving, setSaving] = useState(false);

  async function loadDocs() {
    const params = new URLSearchParams();
    if (category !== 'ALL') params.set('category', category);
    if (q) params.set('q', q);
    const res = await fetch(`/api/documents?${params.toString()}`);
    if (res.ok) {
      const data = await res.json();
      setDocs(data.documents || []);
    }
  }

  useEffect(() => {
    loadDocs();
  }, [category]);

  async function handleExtractAI() {
    if (!file) return;
    setAiMessage('Extracting metadata...');
    const res = await fetch('/api/ai/extract', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ filename: file.name }),
    });
    if (res.ok) {
      const { extracted } = await res.json();
      if (extracted.title && !name) setName(extracted.title);
      if (extracted.documentType) setDocCategory(extracted.documentType);
      if (extracted.issuer) setIssuer(extracted.issuer);
      if (extracted.expiryDate) setExpiryDate(extracted.expiryDate);
      setAiMessage(
        `${extracted.summary} (Confidence: ${Math.round(extracted.confidence * 100)}%, Provider: ${extracted.provider})`
      );
    } else {
      setAiMessage('Extraction failed. Please enter details manually.');
    }
  }

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const fd = new FormData();
    fd.append('name', name);
    fd.append('category', docCategory);
    if (issuer) fd.append('issuer', issuer);
    if (expiryDate) fd.append('expiryDate', expiryDate);
    if (notes) fd.append('notes', notes);
    if (file) fd.append('file', file);

    const res = await fetch('/api/documents', { method: 'POST', body: fd });
    setSaving(false);
    if (res.ok) {
      setShowUpload(false);
      setName('');
      setIssuer('');
      setExpiryDate('');
      setNotes('');
      setFile(null);
      setAiMessage('');
      loadDocs();
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Delete this document permanently?')) return;
    await fetch(`/api/documents/${id}`, { method: 'DELETE' });
    loadDocs();
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold">Documents</h1>
            <p className="text-sm text-zinc-500">Store, organize, and track expiry dates for personal & family records.</p>
          </div>
          <button
            onClick={() => setShowUpload(!showUpload)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium"
          >
            <Upload className="h-4 w-4" /> Upload Document
          </button>
        </div>

        {showUpload && (
          <form
            onSubmit={handleUpload}
            className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">New Document</h2>
              {file && (
                <button
                  type="button"
                  onClick={handleExtractAI}
                  className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 font-medium"
                >
                  <Sparkles className="h-3.5 w-3.5" /> Extract information
                </button>
              )}
            </div>

            {aiMessage && (
              <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200 text-xs">
                {aiMessage}
              </div>
            )}

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium mb-1">File (PDF, JPG, PNG, WEBP)</label>
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png,.webp"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                  className="w-full text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Document Name *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Category</label>
                <select
                  value={docCategory}
                  onChange={(e) => setDocCategory(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm"
                >
                  {CATEGORIES.filter((c) => c !== 'ALL').map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Issuer</label>
                <input
                  type="text"
                  value={issuer}
                  onChange={(e) => setIssuer(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Expiry Date</label>
                <input
                  type="date"
                  value={expiryDate}
                  onChange={(e) => setExpiryDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Notes</label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent text-sm"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowUpload(false)}
                className="px-4 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium"
              >
                {saving ? 'Saving...' : 'Save Document'}
              </button>
            </div>
          </form>
        )}

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="h-4 w-4 absolute left-3 top-2.5 text-zinc-400" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && loadDocs()}
              placeholder="Search documents by name, issuer, notes..."
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-sm"
            />
          </div>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-sm"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        {/* List */}
        <div className="grid gap-3">
          {docs.length === 0 ? (
            <div className="rounded-xl border border-dashed border-zinc-300 dark:border-zinc-700 p-8 text-center text-sm text-zinc-500">
              No documents found. Upload your first document above.
            </div>
          ) : (
            docs.map((doc) => (
              <div
                key={doc.id}
                className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3">
                  <FileText className="h-5 w-5 text-indigo-600 mt-0.5 shrink-0" />
                  <div>
                    <div className="font-medium text-sm">{doc.name}</div>
                    <div className="text-xs text-zinc-500 flex flex-wrap gap-2 mt-0.5">
                      <span>{doc.category}</span>
                      {doc.issuer && <span>• {doc.issuer}</span>}
                      {doc.expiryDate && (
                        <span>• Expires {new Date(doc.expiryDate).toLocaleDateString()}</span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {doc.attachments[0] && (
                    <a
                      href={`/api/files/${doc.attachments[0].id}?download=1`}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs hover:bg-zinc-50 dark:hover:bg-zinc-800"
                    >
                      <Download className="h-3.5 w-3.5" /> Download
                    </a>
                  )}
                  <button
                    onClick={() => handleDelete(doc.id)}
                    className="p-1.5 rounded-lg text-zinc-400 hover:text-red-600"
                    aria-label="Delete"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </AppShell>
  );
}
