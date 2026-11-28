import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser, requireHouseholdAccess } from '@/lib/auth';

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await params;
  const bill = await prisma.bill.findUnique({ where: { id } });
  if (!bill) return NextResponse.json({ error: 'Bill not found' }, { status: 404 });

  const access = await requireHouseholdAccess(user.id, bill.householdId, 'MEMBER');
  if (!access.allowed) return NextResponse.json({ error: access.error }, { status: access.status });

  const body = await request.json().catch(() => ({}));
  const paidDate = body.paidDate ? new Date(body.paidDate) : new Date();

  const result = await prisma.$transaction(async (tx) => {
    const payment = await tx.billPayment.create({
      data: {
        billId: bill.id,
        amount: typeof body.amount === 'number' ? body.amount : bill.amount,
        paidDate,
        method: body.method ?? 'Manual',
        reference: body.reference ?? null,
      },
    });

    const updatedBill = await tx.bill.update({
      where: { id: bill.id },
      data: { status: 'PAID' },
    });

    await tx.activityLog.create({
      data: {
        householdId: bill.householdId,
        userId: user.id,
        action: 'PAID',
        entityType: 'BILL',
        entityId: bill.id,
        summary: `Marked bill "${bill.title}" as paid`,
      },
    });

    return { payment, bill: updatedBill };
  });

  return NextResponse.json(result);
}
