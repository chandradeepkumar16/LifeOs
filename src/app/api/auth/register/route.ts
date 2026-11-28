import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { hashPassword, createSessionToken, setSessionCookie } from '@/lib/auth';
import { checkRateLimit } from '@/lib/rate-limit';

const registerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
  country: z.string().default('IN'),
  currency: z.string().default('INR'),
});

export async function POST(request: Request) {
  try {
    const ip = request.headers.get('x-forwarded-for') || 'local';
    const rl = checkRateLimit(`register:${ip}`, 10, 60_000);
    if (!rl.allowed) {
      return NextResponse.json({ error: 'Too many requests. Please try again later.' }, { status: 429 });
    }

    const body = await request.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid input' },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase().trim();
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json({ error: 'An account with this email already exists' }, { status: 409 });
    }

    const passwordHash = await hashPassword(parsed.data.password);

    const user = await prisma.$transaction(async (tx) => {
      const createdUser = await tx.user.create({
        data: {
          name: parsed.data.name.trim(),
          email,
          passwordHash,
          profile: {
            create: {
              country: parsed.data.country,
              currency: parsed.data.currency,
            },
          },
        },
      });

      const household = await tx.household.create({
        data: {
          name: `${parsed.data.name.trim()}'s Household`,
          currency: parsed.data.currency,
          members: {
            create: {
              userId: createdUser.id,
              name: parsed.data.name.trim(),
              email,
              relation: 'Self',
              role: 'OWNER',
            },
          },
        },
      });

      await tx.activityLog.create({
        data: {
          householdId: household.id,
          userId: createdUser.id,
          action: 'CREATED',
          entityType: 'HOUSEHOLD',
          entityId: household.id,
          summary: `Created household "${household.name}"`,
        },
      });

      return createdUser;
    });

    const token = await createSessionToken({ userId: user.id, email: user.email });
    await setSessionCookie(token);

    return NextResponse.json(
      { user: { id: user.id, name: user.name, email: user.email }, token },
      { status: 201 }
    );
  } catch (error) {
    console.error('Register error:', error);
    return NextResponse.json({ error: 'Failed to create account' }, { status: 500 });
  }
}
