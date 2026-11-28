import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser, getActiveHouseholdForUser } from '@/lib/auth';

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const membership = await getActiveHouseholdForUser(user.id, searchParams.get('householdId'));
  if (!membership) {
    return NextResponse.json({ error: 'No household workspace found' }, { status: 404 });
  }

  const householdId = membership.householdId;
  const now = new Date();
  const in30Days = new Date(now.getTime() + 30 * 86400000);
  const in180Days = new Date(now.getTime() + 180 * 86400000);

  const [
    totalDocuments,
    upcomingRenewalsDocs,
    upcomingBills,
    activeSubscriptions,
    activeWarranties,
    recentDocuments,
    pendingReminders,
    recentActivity,
    recentAssets,
  ] = await Promise.all([
    prisma.document.count({ where: { householdId } }),
    prisma.document.findMany({
      where: { householdId, expiryDate: { gte: now, lte: in180Days } },
      orderBy: { expiryDate: 'asc' },
      take: 5,
    }),
    prisma.bill.findMany({
      where: { householdId, status: { in: ['PENDING', 'OVERDUE'] } },
      orderBy: { dueDate: 'asc' },
      take: 5,
    }),
    prisma.subscription.findMany({
      where: { householdId, status: 'ACTIVE' },
      orderBy: { nextBillingDate: 'asc' },
    }),
    prisma.warranty.findMany({
      where: { householdId, expiryDate: { gte: now } },
      orderBy: { expiryDate: 'asc' },
    }),
    prisma.document.findMany({
      where: { householdId },
      orderBy: { createdAt: 'desc' },
      take: 5,
      include: { ownerMember: { select: { name: true } } },
    }),
    prisma.reminder.findMany({
      where: { householdId, status: 'PENDING' },
      orderBy: { dueDate: 'asc' },
      take: 6,
    }),
    prisma.activityLog.findMany({
      where: { householdId },
      orderBy: { createdAt: 'desc' },
      take: 8,
      include: { user: { select: { name: true } } },
    }),
    prisma.asset.findMany({
      where: { householdId },
      orderBy: { createdAt: 'desc' },
      take: 4,
    }),
  ]);

  const attentionAlerts: Array<{
    id: string;
    type: 'DOCUMENT' | 'BILL' | 'SUBSCRIPTION' | 'WARRANTY';
    title: string;
    daysLeft: number;
    urgency: 'high' | 'medium' | 'low';
    href: string;
  }> = [];

  for (const doc of upcomingRenewalsDocs) {
    if (!doc.expiryDate) continue;
    const daysLeft = Math.ceil((doc.expiryDate.getTime() - now.getTime()) / 86400000);
    attentionAlerts.push({
      id: `doc-${doc.id}`,
      type: 'DOCUMENT',
      title: `${doc.name} expires in ${daysLeft} day${daysLeft === 1 ? '' : 's'}`,
      daysLeft,
      urgency: daysLeft <= 15 ? 'high' : daysLeft <= 45 ? 'medium' : 'low',
      href: '/documents',
    });
  }

  for (const bill of upcomingBills) {
    const daysLeft = Math.ceil((bill.dueDate.getTime() - now.getTime()) / 86400000);
    if (daysLeft <= 14) {
      attentionAlerts.push({
        id: `bill-${bill.id}`,
        type: 'BILL',
        title:
          daysLeft < 0
            ? `${bill.title} is overdue by ${Math.abs(daysLeft)} day(s)`
            : daysLeft === 0
              ? `${bill.title} is due today`
              : `${bill.title} due in ${daysLeft} day${daysLeft === 1 ? '' : 's'}`,
        daysLeft,
        urgency: daysLeft <= 2 ? 'high' : 'medium',
        href: '/bills',
      });
    }
  }

  for (const sub of activeSubscriptions) {
    const daysLeft = Math.ceil((sub.nextBillingDate.getTime() - now.getTime()) / 86400000);
    if (daysLeft >= 0 && daysLeft <= 7) {
      attentionAlerts.push({
        id: `sub-${sub.id}`,
        type: 'SUBSCRIPTION',
        title: `${sub.serviceName} renews in ${daysLeft} day${daysLeft === 1 ? '' : 's'}`,
        daysLeft,
        urgency: daysLeft <= 3 ? 'high' : 'medium',
        href: '/subscriptions',
      });
    }
  }

  for (const w of activeWarranties) {
    const daysLeft = Math.ceil((w.expiryDate.getTime() - now.getTime()) / 86400000);
    if (daysLeft >= 0 && daysLeft <= 35 && w.expiryDate <= in30Days) {
      attentionAlerts.push({
        id: `war-${w.id}`,
        type: 'WARRANTY',
        title: `${w.productName} warranty expires in ${daysLeft} day${daysLeft === 1 ? '' : 's'}`,
        daysLeft,
        urgency: daysLeft <= 14 ? 'high' : 'medium',
        href: '/warranties',
      });
    }
  }

  attentionAlerts.sort((a, b) => a.daysLeft - b.daysLeft);

  return NextResponse.json({
    household: membership.household,
    stats: {
      totalDocuments,
      upcomingRenewals: upcomingRenewalsDocs.length,
      upcomingBills: upcomingBills.length,
      activeSubscriptions: activeSubscriptions.length,
      activeWarranties: activeWarranties.length,
      pendingReminders: pendingReminders.length,
    },
    attentionAlerts: attentionAlerts.slice(0, 8),
    recentDocuments,
    pendingReminders,
    recentActivity,
    recentAssets,
  });
}
