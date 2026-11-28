import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser, getActiveHouseholdForUser } from '@/lib/auth';

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const membership = await getActiveHouseholdForUser(user.id, searchParams.get('householdId'));
  if (!membership) return NextResponse.json({ error: 'No household found' }, { status: 404 });

  const householdId = membership.householdId;
  const [household, members, documents, bills, subscriptions, purchases, warranties, assets, reminders] =
    await Promise.all([
      prisma.household.findUnique({ where: { id: householdId } }),
      prisma.householdMember.findMany({ where: { householdId } }),
      prisma.document.findMany({ where: { householdId } }),
      prisma.bill.findMany({ where: { householdId }, include: { payments: true } }),
      prisma.subscription.findMany({ where: { householdId } }),
      prisma.purchase.findMany({ where: { householdId } }),
      prisma.warranty.findMany({ where: { householdId } }),
      prisma.asset.findMany({ where: { householdId } }),
      prisma.reminder.findMany({ where: { householdId } }),
    ]);

  const payload = {
    exportedAt: new Date().toISOString(),
    household,
    members,
    documents,
    bills,
    subscriptions,
    purchases,
    warranties,
    assets,
    reminders,
  };

  return new NextResponse(JSON.stringify(payload, null, 2), {
    headers: {
      'Content-Type': 'application/json',
      'Content-Disposition': `attachment; filename="lifeos-export-${householdId}.json"`,
    },
  });
}
