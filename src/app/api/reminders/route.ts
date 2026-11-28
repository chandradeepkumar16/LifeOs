import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getCurrentUser, getActiveHouseholdForUser, requireHouseholdAccess } from '@/lib/auth';

const createReminderSchema = z.object({
  householdId: z.string().optional(),
  title: z.string().min(1).max(160),
  description: z.string().optional().nullable(),
  dueDate: z.string(),
  recurrence: z.enum(['NONE', 'DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY']).default('NONE'),
  offsetDays: z.number().int().min(0).max(365).default(0),
});

export async function dispatchDueRemindersForHousehold(householdId: string) {
  const now = new Date();
  const reminders = await prisma.reminder.findMany({
    where: { householdId, status: 'PENDING' },
    include: {
      household: {
        include: { members: { where: { userId: { not: null } } } },
      },
    },
  });

  let createdCount = 0;
  for (const r of reminders) {
    const triggerDate = new Date(r.dueDate.getTime() - r.offsetDays * 86400000);
    if (triggerDate <= now) {
      for (const member of r.household.members) {
        if (!member.userId) continue;
        try {
          await prisma.notification.upsert({
            where: {
              userId_reminderId_channel: {
                userId: member.userId,
                reminderId: r.id,
                channel: 'IN_APP',
              },
            },
            update: {},
            create: {
              userId: member.userId,
              reminderId: r.id,
              title: r.title,
              message: `Due ${r.dueDate.toDateString()}${r.offsetDays > 0 ? ` (${r.offsetDays}d notice)` : ''}`,
              channel: 'IN_APP',
              status: 'SENT',
            },
          });
          createdCount += 1;
        } catch {
          // Ignore duplicate constraint race
        }
      }
      await prisma.reminder.update({
        where: { id: r.id },
        data: { lastTriggeredAt: now },
      });
    }
  }
  return createdCount;
}

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const membership = await getActiveHouseholdForUser(user.id, searchParams.get('householdId'));
  if (!membership) return NextResponse.json({ reminders: [] });

  await dispatchDueRemindersForHousehold(membership.householdId);

  const reminders = await prisma.reminder.findMany({
    where: { householdId: membership.householdId },
    orderBy: [{ status: 'asc' }, { dueDate: 'asc' }],
  });

  return NextResponse.json({ reminders, householdId: membership.householdId });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json();
  const parsed = createReminderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid reminder' }, { status: 400 });
  }

  const membership = await getActiveHouseholdForUser(user.id, parsed.data.householdId);
  if (!membership) return NextResponse.json({ error: 'No household found' }, { status: 400 });

  const access = await requireHouseholdAccess(user.id, membership.householdId, 'MEMBER');
  if (!access.allowed) return NextResponse.json({ error: access.error }, { status: access.status });

  const reminder = await prisma.reminder.create({
    data: {
      householdId: membership.householdId,
      createdById: user.id,
      title: parsed.data.title,
      description: parsed.data.description ?? null,
      dueDate: new Date(parsed.data.dueDate),
      recurrence: parsed.data.recurrence,
      offsetDays: parsed.data.offsetDays,
    },
  });

  await dispatchDueRemindersForHousehold(membership.householdId);

  return NextResponse.json({ reminder }, { status: 201 });
}

export async function PATCH(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json();
  const { id, status } = body as { id?: string; status?: string };
  if (!id || !status) return NextResponse.json({ error: 'id and status required' }, { status: 400 });

  const existing = await prisma.reminder.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: 'Reminder not found' }, { status: 404 });

  const access = await requireHouseholdAccess(user.id, existing.householdId, 'MEMBER');
  if (!access.allowed) return NextResponse.json({ error: access.error }, { status: access.status });

  const updated = await prisma.reminder.update({
    where: { id },
    data: { status },
  });

  return NextResponse.json({ reminder: updated });
}
