import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser, requireHouseholdAccess } from '@/lib/auth';

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await params;
  const existing = await prisma.subscription.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const access = await requireHouseholdAccess(user.id, existing.householdId, 'MEMBER');
  if (!access.allowed) return NextResponse.json({ error: access.error }, { status: access.status });

  const body = await request.json();
  const updated = await prisma.subscription.update({
    where: { id },
    data: {
      status: body.status ?? existing.status,
      amount: body.amount ?? existing.amount,
      nextBillingDate: body.nextBillingDate ? new Date(body.nextBillingDate) : existing.nextBillingDate,
      notes: body.notes !== undefined ? body.notes : existing.notes,
    },
  });

  return NextResponse.json({ subscription: updated });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await params;
  const existing = await prisma.subscription.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const access = await requireHouseholdAccess(user.id, existing.householdId, 'MEMBER');
  if (!access.allowed) return NextResponse.json({ error: access.error }, { status: access.status });

  await prisma.subscription.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
