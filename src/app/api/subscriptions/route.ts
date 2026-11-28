import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getCurrentUser, getActiveHouseholdForUser, requireHouseholdAccess } from '@/lib/auth';

const createSubSchema = z.object({
  householdId: z.string().optional(),
  serviceName: z.string().min(1).max(120),
  category: z.string().default('OTHER'),
  amount: z.number().positive(),
  currency: z.string().default('INR'),
  billingCycle: z.enum(['WEEKLY', 'MONTHLY', 'QUARTERLY', 'YEARLY']).default('MONTHLY'),
  nextBillingDate: z.string(),
  paymentMethod: z.string().optional().nullable(),
  cancellationInfo: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
});

export function calculateMonthlyEquivalent(amount: number, cycle: string): number {
  switch (cycle) {
    case 'WEEKLY':
      return amount * 4.33;
    case 'QUARTERLY':
      return amount / 3;
    case 'YEARLY':
      return amount / 12;
    default:
      return amount;
  }
}

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const membership = await getActiveHouseholdForUser(user.id, searchParams.get('householdId'));
  if (!membership) return NextResponse.json({ subscriptions: [] });

  const status = searchParams.get('status');
  const subscriptions = await prisma.subscription.findMany({
    where: {
      householdId: membership.householdId,
      ...(status && status !== 'ALL' ? { status } : {}),
    },
    orderBy: { nextBillingDate: 'asc' },
  });

  const active = subscriptions.filter((s) => s.status === 'ACTIVE');
  const monthlyTotal = active.reduce((sum, s) => sum + calculateMonthlyEquivalent(s.amount, s.billingCycle), 0);
  const annualTotal = monthlyTotal * 12;

  // Duplicate detection by normalized serviceName
  const nameCounts = new Map<string, number>();
  for (const s of active) {
    const key = s.serviceName.trim().toLowerCase();
    nameCounts.set(key, (nameCounts.get(key) ?? 0) + 1);
  }
  const duplicates = Array.from(nameCounts.entries())
    .filter(([, count]) => count > 1)
    .map(([name]) => name);

  return NextResponse.json({
    subscriptions,
    monthlyTotal: Math.round(monthlyTotal * 100) / 100,
    annualTotal: Math.round(annualTotal * 100) / 100,
    duplicates,
    householdId: membership.householdId,
  });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json();
  const parsed = createSubSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid subscription' }, { status: 400 });
  }

  const membership = await getActiveHouseholdForUser(user.id, parsed.data.householdId);
  if (!membership) return NextResponse.json({ error: 'No household found' }, { status: 400 });

  const access = await requireHouseholdAccess(user.id, membership.householdId, 'MEMBER');
  if (!access.allowed) return NextResponse.json({ error: access.error }, { status: access.status });

  const subscription = await prisma.subscription.create({
    data: {
      householdId: membership.householdId,
      createdById: user.id,
      serviceName: parsed.data.serviceName,
      category: parsed.data.category,
      amount: parsed.data.amount,
      currency: parsed.data.currency,
      billingCycle: parsed.data.billingCycle,
      nextBillingDate: new Date(parsed.data.nextBillingDate),
      paymentMethod: parsed.data.paymentMethod ?? null,
      cancellationInfo: parsed.data.cancellationInfo ?? null,
      notes: parsed.data.notes ?? null,
    },
  });

  await prisma.activityLog.create({
    data: {
      householdId: membership.householdId,
      userId: user.id,
      action: 'CREATED',
      entityType: 'SUBSCRIPTION',
      entityId: subscription.id,
      summary: `Added subscription "${subscription.serviceName}"`,
    },
  });

  return NextResponse.json({ subscription }, { status: 201 });
}
