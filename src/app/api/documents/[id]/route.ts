import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser, requireHouseholdAccess } from '@/lib/auth';
import { deleteStoredFile } from '@/lib/storage';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await params;
  const document = await prisma.document.findUnique({
    where: { id },
    include: {
      ownerMember: true,
      tags: true,
      attachments: true,
      versions: { include: { attachment: true }, orderBy: { version: 'desc' } },
    },
  });

  if (!document) return NextResponse.json({ error: 'Document not found' }, { status: 404 });

  const access = await requireHouseholdAccess(user.id, document.householdId, 'VIEWER');
  if (!access.allowed) return NextResponse.json({ error: access.error }, { status: access.status });

  return NextResponse.json({ document });
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await params;
  const existing = await prisma.document.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: 'Document not found' }, { status: 404 });

  const access = await requireHouseholdAccess(user.id, existing.householdId, 'MEMBER');
  if (!access.allowed) return NextResponse.json({ error: access.error }, { status: access.status });

  const body = await request.json();
  const updated = await prisma.document.update({
    where: { id },
    data: {
      name: body.name ?? existing.name,
      category: body.category ?? existing.category,
      issuer: body.issuer !== undefined ? body.issuer : existing.issuer,
      issueDate: body.issueDate !== undefined ? (body.issueDate ? new Date(body.issueDate) : null) : existing.issueDate,
      expiryDate: body.expiryDate !== undefined ? (body.expiryDate ? new Date(body.expiryDate) : null) : existing.expiryDate,
      documentNumber: body.documentNumber !== undefined ? body.documentNumber : existing.documentNumber,
      notes: body.notes !== undefined ? body.notes : existing.notes,
    },
  });

  return NextResponse.json({ document: updated });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await params;
  const existing = await prisma.document.findUnique({
    where: { id },
    include: { attachments: true },
  });
  if (!existing) return NextResponse.json({ error: 'Document not found' }, { status: 404 });

  const access = await requireHouseholdAccess(user.id, existing.householdId, 'MEMBER');
  if (!access.allowed) return NextResponse.json({ error: access.error }, { status: access.status });

  for (const att of existing.attachments) {
    await deleteStoredFile(att.storagePath);
  }

  await prisma.document.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
