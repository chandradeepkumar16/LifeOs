import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getCurrentUser, getActiveHouseholdForUser, requireHouseholdAccess } from '@/lib/auth';

const createPurchaseWarrantySchema = z.object({
  householdId: z.string().optional(),
  productName: z.string().min(1).max(120),
  brand: z.string().optional().nullable(),
  category: z.string().default('ELECTRONICS'),
  purchaseDate: z.string(),
  amount: z.number().nonnegative(),
  currency: z.string().default('INR'),
  merchant: z.string().optional().nullable(),
  serialNumber: z.string().optional().nullable(),
  warrantyMonths: z.number().int().min(0).max(240).default(12),
  assetId: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
});

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const membership = await getActiveHouseholdForUser(user.id, searchParams.get('householdId'));
  if (!membership) return NextResponse.json({ purchases: [], warranties: [] });

  const [purchases, warranties] = await Promise.all([
    prisma.purchase.findMany({
      where: { householdId: membership.householdId },
      include: { warranty: true, asset: { select: { id: true, name: true } } },
      orderBy: { purchaseDate: 'desc' },
    }),
    prisma.warranty.findMany({
      where: { householdId: membership.householdId },
      include: { purchase: true, asset: { select: { id: true, name: true } } },
      orderBy: { expiryDate: 'asc' },
    }),
  ]);

  return NextResponse.json({ purchases, warranties, householdId: membership.householdId });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json();
  const parsed = createPurchaseWarrantySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid data' }, { status: 400 });
  }

  const membership = await getActiveHouseholdForUser(user.id, parsed.data.householdId);
  if (!membership) return NextResponse.json({ error: 'No household found' }, { status: 400 });

  const access = await requireHouseholdAccess(user.id, membership.householdId, 'MEMBER');
  if (!access.allowed) return NextResponse.json({ error: access.error }, { status: access.status });

  const purchaseDate = new Date(parsed.data.purchaseDate);
  const expiryDate = new Date(purchaseDate);
  expiryDate.setMonth(expiryDate.getMonth() + parsed.data.warrantyMonths);

  const result = await prisma.$transaction(async (tx) => {
    const purchase = await tx.purchase.create({
      data: {
        householdId: membership.householdId,
        createdById: user.id,
        productName: parsed.data.productName,
        brand: parsed.data.brand ?? null,
        category: parsed.data.category,
        purchaseDate,
        amount: parsed.data.amount,
        currency: parsed.data.currency,
        merchant: parsed.data.merchant ?? null,
        serialNumber: parsed.data.serialNumber ?? null,
        assetId: parsed.data.assetId ?? null,
        notes: parsed.data.notes ?? null,
      },
    });

    let warranty = null;
    if (parsed.data.warrantyMonths > 0) {
      warranty = await tx.warranty.create({
        data: {
          householdId: membership.householdId,
          createdById: user.id,
          purchaseId: purchase.id,
          assetId: parsed.data.assetId ?? null,
          productName: parsed.data.productName,
          provider: parsed.data.brand ?? parsed.data.merchant ?? null,
          durationMonths: parsed.data.warrantyMonths,
          expiryDate,
          notes: parsed.data.notes ?? null,
        },
      });
    }

    return { purchase, warranty };
  });

  return NextResponse.json(result, { status: 201 });
}
