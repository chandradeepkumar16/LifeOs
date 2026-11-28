import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { prisma } from '@/lib/prisma';
import { getCurrentUser, getActiveHouseholdForUser, requireHouseholdAccess } from '@/lib/auth';

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const membership = await getActiveHouseholdForUser(user.id, searchParams.get('householdId'));
  if (!membership) return NextResponse.json({ members: [], invitations: [] });

  const [members, invitations, myPendingInvitations] = await Promise.all([
    prisma.householdMember.findMany({
      where: { householdId: membership.householdId },
      orderBy: { createdAt: 'asc' },
    }),
    prisma.invitation.findMany({
      where: { householdId: membership.householdId, status: 'PENDING' },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.invitation.findMany({
      where: { email: user.email, status: 'PENDING' },
      include: { household: { select: { id: true, name: true } } },
    }),
  ]);

  return NextResponse.json({
    household: membership.household,
    myRole: membership.role,
    members,
    invitations,
    myPendingInvitations,
  });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json();
  const action = body.action as string;

  if (action === 'CREATE_HOUSEHOLD') {
    const name = (body.name as string)?.trim();
    if (!name) return NextResponse.json({ error: 'Household name required' }, { status: 400 });

    const household = await prisma.household.create({
      data: {
        name,
        currency: body.currency || 'INR',
        members: {
          create: {
            userId: user.id,
            name: user.name,
            email: user.email,
            relation: 'Self',
            role: 'OWNER',
          },
        },
      },
    });
    return NextResponse.json({ household }, { status: 201 });
  }

  const membership = await getActiveHouseholdForUser(user.id, body.householdId);
  if (!membership) return NextResponse.json({ error: 'No household found' }, { status: 400 });

  if (action === 'ADD_PROFILE') {
    const access = await requireHouseholdAccess(user.id, membership.householdId, 'ADMIN');
    if (!access.allowed) return NextResponse.json({ error: access.error }, { status: access.status });

    const member = await prisma.householdMember.create({
      data: {
        householdId: membership.householdId,
        name: body.name,
        relation: body.relation || 'Family',
        role: body.role || 'VIEWER',
      },
    });
    return NextResponse.json({ member }, { status: 201 });
  }

  if (action === 'INVITE') {
    const access = await requireHouseholdAccess(user.id, membership.householdId, 'ADMIN');
    if (!access.allowed) return NextResponse.json({ error: access.error }, { status: access.status });

    const email = (body.email as string)?.toLowerCase().trim();
    if (!email) return NextResponse.json({ error: 'Email is required' }, { status: 400 });

    const token = crypto.randomBytes(24).toString('hex');
    const invitation = await prisma.invitation.create({
      data: {
        householdId: membership.householdId,
        email,
        role: body.role || 'MEMBER',
        token,
        invitedById: user.id,
        expiresAt: new Date(Date.now() + 7 * 86400000),
      },
    });

    return NextResponse.json({ invitation }, { status: 201 });
  }

  return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
}

export async function PATCH(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json();
  if (body.invitationId && (body.decision === 'ACCEPTED' || body.decision === 'REJECTED')) {
    const inv = await prisma.invitation.findUnique({ where: { id: body.invitationId } });
    if (!inv || inv.email !== user.email || inv.status !== 'PENDING') {
      return NextResponse.json({ error: 'Invitation not found' }, { status: 404 });
    }

    await prisma.$transaction(async (tx) => {
      await tx.invitation.update({
        where: { id: inv.id },
        data: { status: body.decision },
      });
      if (body.decision === 'ACCEPTED') {
        await tx.householdMember.create({
          data: {
            householdId: inv.householdId,
            userId: user.id,
            name: user.name,
            email: user.email,
            relation: 'Family',
            role: inv.role,
          },
        });
      }
    });

    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
}

export async function DELETE(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const memberId = searchParams.get('memberId');
  if (!memberId) return NextResponse.json({ error: 'memberId required' }, { status: 400 });

  const target = await prisma.householdMember.findUnique({ where: { id: memberId } });
  if (!target) return NextResponse.json({ error: 'Member not found' }, { status: 404 });

  const access = await requireHouseholdAccess(user.id, target.householdId, 'ADMIN');
  if (!access.allowed) return NextResponse.json({ error: access.error }, { status: access.status });
  if (target.role === 'OWNER') {
    return NextResponse.json({ error: 'Cannot remove household owner' }, { status: 400 });
  }

  await prisma.householdMember.delete({ where: { id: memberId } });
  return NextResponse.json({ ok: true });
}
