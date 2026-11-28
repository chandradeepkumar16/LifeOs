import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser, getActiveHouseholdForUser } from '@/lib/auth';
import { calculateMonthlyEquivalent } from '../subscriptions/route';

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const membership = await getActiveHouseholdForUser(user.id, searchParams.get('householdId'));
  if (!membership) return NextResponse.json({ error: 'No household found' }, { status: 404 });

  const householdId = membership.householdId;
  const now = new Date();
  const in30Days = new Date(now.getTime() + 30 * 86400000);

  const [bills, subscriptions, warranties, documents, reminders] = await Promise.all([
    prisma.bill.findMany({ where: { householdId } }),
    prisma.subscription.findMany({ where: { householdId } }),
    prisma.warranty.findMany({ where: { householdId } }),
    prisma.document.findMany({ where: { householdId } }),
    prisma.reminder.findMany({ where: { householdId } }),
  ]);

  const activeSubs = subscriptions.filter((s) => s.status === 'ACTIVE');
  const monthlySubscriptionSpend = activeSubs.reduce(
    (sum, s) => sum + calculateMonthlyEquivalent(s.amount, s.billingCycle),
    0
  );
  const annualSubscriptionSpend = monthlySubscriptionSpend * 12;

  const monthlyBills = bills
    .filter((b) => b.frequency === 'MONTHLY')
    .reduce((sum, b) => sum + b.amount, 0);

  const upcomingRenewalValue =
    activeSubs
      .filter((s) => s.nextBillingDate >= now && s.nextBillingDate <= in30Days)
      .reduce((sum, s) => sum + s.amount, 0) +
    bills
      .filter((b) => b.status !== 'PAID' && b.dueDate >= now && b.dueDate <= in30Days)
      .reduce((sum, b) => sum + b.amount, 0);

  const activeWarrantiesCount = warranties.filter((w) => w.expiryDate >= now).length;

  const docCategoryMap = new Map<string, number>();
  for (const d of documents) {
    docCategoryMap.set(d.category, (docCategoryMap.get(d.category) ?? 0) + 1);
  }
  const documentDistribution = Array.from(docCategoryMap.entries()).map(([category, count]) => ({
    category,
    count,
  }));

  const subCategoryMap = new Map<string, number>();
  for (const s of activeSubs) {
    const monthly = calculateMonthlyEquivalent(s.amount, s.billingCycle);
    subCategoryMap.set(s.category, (subCategoryMap.get(s.category) ?? 0) + monthly);
  }
  const subscriptionByCategory = Array.from(subCategoryMap.entries()).map(([category, monthly]) => ({
    category,
    monthly: Math.round(monthly),
  }));

  const completedReminders = reminders.filter((r) => r.status === 'COMPLETED').length;
  const pendingReminders = reminders.filter((r) => r.status === 'PENDING').length;

  return NextResponse.json({
    summary: {
      monthlyRecurringExpenses: Math.round(monthlyBills + monthlySubscriptionSpend),
      annualSubscriptionExpenses: Math.round(annualSubscriptionSpend),
      upcomingRenewalValue: Math.round(upcomingRenewalValue),
      activeWarranties: activeWarrantiesCount,
      completedReminders,
      pendingReminders,
    },
    documentDistribution,
    subscriptionByCategory,
  });
}
