import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getCurrentUser, getActiveHouseholdForUser, requireHouseholdAccess } from '@/lib/auth';

const createAssetSchema = z.object({
  householdId: z.string().optional(),
  name: z.string().min(1).max(120),
  category: z.string().default('OTHER'),
  brand: z.string().optional().nullable(),
  model: z.string().optional().nullable(),
  purchaseDate: z.string().optional().nullable(),
  purchasePrice: z.number().nonnegative().optional().nullable(),
  currency: z.string().default('INR'),
  serialNumber: z.string().optional().nullable(),
  maintenanceNotes: z.string().optional().nullable(),
  ownerMemberId: z.string().optional().nullable(),
});

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const membership = await getActiveHouseholdForUser(user.id, searchParams.get('householdId'));
  if (!membership) return NextResponse.json({ assets: [] });

  const assets = await prisma.asset.findMany({
    where: { householdId: membership.householdId },
    include: {
      ownerMember: { select: { id: true, name: true } },
      warranties: true,
      purchases: true,
    },
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json({ assets, householdId: membership.householdId });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json();
  const parsed = createAssetSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid asset' }, { status: 400 });
  }

  const membership = await getActiveHouseholdForUser(user.id, parsed.data.householdId);
  if (!membership) return NextResponse.json({ error: 'No household found' }, { status: 400 });

  const access = await requireHouseholdAccess(user.id, membership.householdId, 'MEMBER');
  if (!access.allowed) return NextResponse.json({ error: access.error }, { status: access.status });

  const asset = await prisma.asset.create({
    data: {
      householdId: membership.householdId,
      createdById: user.id,
      ownerMemberId: parsed.data.ownerMemberId ?? null,
      name: parsed.data.name,
      category: parsed.data.category,
      brand: parsed.data.brand ?? null,
      model: parsed.data.model ?? null,
      purchaseDate: parsed.data.purchaseDate ? new Date(parsed.data.purchaseDate) : null,
      purchasePrice: parsed.data.purchasePrice ?? null,
      currency: parsed.data.currency,
      serialNumber: parsed.data.serialNumber ?? null,
      maintenanceNotes: parsed.data.maintenanceNotes ?? null,
    },
  });

  return NextResponse.json({ asset }, { status: 201 });
}
