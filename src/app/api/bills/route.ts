import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getCurrentUser, getActiveHouseholdForUser, requireHouseholdAccess } from '@/lib/auth';

const createBillSchema = z.object({
  householdId: z.string().optional(),
  title: z.string().min(1).max(120),
  category: z.string().default('OTHER'),
  provider: z.string().optional().nullable(),
  amount: z.number().positive(),
  currency: z.string().default('INR'),
  dueDate: z.string(),
  frequency: z.enum(['ONE_TIME', 'MONTHLY', 'QUARTERLY', 'YEARLY']).default('MONTHLY'),
  notes: z.string().optional().nullable(),
});

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const membership = await getActiveHouseholdForUser(user.id, searchParams.get('householdId'));
  if (!membership) return NextResponse.json({ bills: [] });

  const statusFilter = searchParams.get('status');
  const bills = await prisma.bill.findMany({
    where: {
      householdId: membership.householdId,
      ...(statusFilter && statusFilter !== 'ALL' ? { status: statusFilter } : {}),
    },
    include: {
      payments: { orderBy: { paidDate: 'desc' }, take: 5 },
    },
    orderBy: { dueDate: 'asc' },
  });

  const now = new Date();
  const normalized = bills.map((b) => ({
    ...b,
    computedStatus: b.status === 'PENDING' && b.dueDate < now ? 'OVERDUE' : b.status,
  }));

  const monthlyTotal = normalized
    .filter((b) => b.frequency === 'MONTHLY')
    .reduce((sum, b) => sum + b.amount, 0);

  return NextResponse.json({ bills: normalized, monthlyTotal, householdId: membership.householdId });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json();
  const parsed = createBillSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid bill data' }, { status: 400 });
  }

  const membership = await getActiveHouseholdForUser(user.id, parsed.data.householdId);
  if (!membership) return NextResponse.json({ error: 'No household found' }, { status: 400 });

  const access = await requireHouseholdAccess(user.id, membership.householdId, 'MEMBER');
  if (!access.allowed) return NextResponse.json({ error: access.error }, { status: access.status });

  const bill = await prisma.bill.create({
    data: {
      householdId: membership.householdId,
      createdById: user.id,
      title: parsed.data.title,
      category: parsed.data.category,
      provider: parsed.data.provider ?? null,
      amount: parsed.data.amount,
      currency: parsed.data.currency,
      dueDate: new Date(parsed.data.dueDate),
      frequency: parsed.data.frequency,
      notes: parsed.data.notes ?? null,
    },
  });

  await prisma.activityLog.create({
    data: {
      householdId: membership.householdId,
      userId: user.id,
      action: 'CREATED',
      entityType: 'BILL',
      entityId: bill.id,
      summary: `Added bill "${bill.title}" (${bill.currency} ${bill.amount})`,
    },
  });

  return NextResponse.json({ bill }, { status: 201 });
}
