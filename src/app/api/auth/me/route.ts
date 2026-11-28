import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentUser, clearSessionCookie } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  return NextResponse.json({ user });
}

const updateProfileSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  phone: z.string().max(30).optional().nullable(),
  country: z.string().max(10).optional(),
  currency: z.string().max(10).optional(),
  timezone: z.string().max(64).optional(),
  emailAlerts: z.boolean().optional(),
  browserAlerts: z.boolean().optional(),
});

export async function PATCH(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await request.json();
  const parsed = updateProfileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid profile data' }, { status: 400 });
  }

  const updated = await prisma.user.update({
    where: { id: user.id },
    data: {
      name: parsed.data.name ?? user.name,
      profile: {
        upsert: {
          create: {
            phone: parsed.data.phone ?? null,
            country: parsed.data.country ?? 'IN',
            currency: parsed.data.currency ?? 'INR',
            timezone: parsed.data.timezone ?? 'Asia/Kolkata',
            emailAlerts: parsed.data.emailAlerts ?? true,
            browserAlerts: parsed.data.browserAlerts ?? true,
          },
          update: {
            phone: parsed.data.phone !== undefined ? parsed.data.phone : undefined,
            country: parsed.data.country,
            currency: parsed.data.currency,
            timezone: parsed.data.timezone,
            emailAlerts: parsed.data.emailAlerts,
            browserAlerts: parsed.data.browserAlerts,
          },
        },
      },
    },
    select: {
      id: true,
      email: true,
      name: true,
      profile: true,
    },
  });

  return NextResponse.json({ user: updated });
}

export async function DELETE() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  await prisma.user.delete({ where: { id: user.id } });
  await clearSessionCookie();
  return NextResponse.json({ ok: true });
}
