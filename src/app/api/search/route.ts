import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser, getActiveHouseholdForUser } from '@/lib/auth';

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const q = searchParams.get('q')?.trim() || '';
  const membership = await getActiveHouseholdForUser(user.id, searchParams.get('householdId'));
  if (!membership) return NextResponse.json({ results: {} });

  const householdId = membership.householdId;
  if (!q) {
    return NextResponse.json({
      results: { documents: [], bills: [], subscriptions: [], purchases: [], assets: [], reminders: [], members: [] },
    });
  }

  const [documents, bills, subscriptions, purchases, assets, reminders, members] = await Promise.all([
    prisma.document.findMany({
      where: {
        householdId,
        OR: [{ name: { contains: q } }, { issuer: { contains: q } }, { category: { contains: q } }],
      },
      take: 10,
    }),
    prisma.bill.findMany({
      where: {
        householdId,
        OR: [{ title: { contains: q } }, { provider: { contains: q } }, { category: { contains: q } }],
      },
      take: 10,
    }),
    prisma.subscription.findMany({
      where: {
        householdId,
        OR: [{ serviceName: { contains: q } }, { category: { contains: q } }],
      },
      take: 10,
    }),
    prisma.purchase.findMany({
      where: {
        householdId,
        OR: [{ productName: { contains: q } }, { merchant: { contains: q } }, { brand: { contains: q } }],
      },
      take: 10,
    }),
    prisma.asset.findMany({
      where: {
        householdId,
        OR: [{ name: { contains: q } }, { brand: { contains: q } }, { model: { contains: q } }],
      },
      take: 10,
    }),
    prisma.reminder.findMany({
      where: {
        householdId,
        OR: [{ title: { contains: q } }, { description: { contains: q } }],
      },
      take: 10,
    }),
    prisma.householdMember.findMany({
      where: {
        householdId,
        OR: [{ name: { contains: q } }, { relation: { contains: q } }],
      },
      take: 10,
    }),
  ]);

  return NextResponse.json({
    results: { documents, bills, subscriptions, purchases, assets, reminders, members },
  });
}
