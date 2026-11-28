import bcrypt from 'bcryptjs';
import { SignJWT, jwtVerify } from 'jose';
import { cookies, headers } from 'next/headers';
import { prisma } from './prisma';

const SESSION_COOKIE = 'lifeos_session';

function getSecretKey() {
  const secret = process.env.SESSION_SECRET || 'lifeos-local-dev-secret-change-in-production-32chars';
  return new TextEncoder().encode(secret);
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export interface SessionPayload {
  userId: string;
  email: string;
}

export async function createSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({ userId: payload.userId, email: payload.email })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(getSecretKey());
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    if (typeof payload.userId === 'string' && typeof payload.email === 'string') {
      return { userId: payload.userId, email: payload.email };
    }
    return null;
  } catch {
    return null;
  }
}

export async function setSessionCookie(token: string) {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 7, // 7 days
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}

export async function getCurrentUser() {
  const cookieStore = await cookies();
  let token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) {
    const headerStore = await headers();
    const authHeader = headerStore.get('authorization');
    if (authHeader?.startsWith('Bearer ')) {
      token = authHeader.slice(7).trim();
    }
  }
  if (!token) return null;

  const payload = await verifySessionToken(token);
  if (!payload) return null;

  const user = await prisma.user.findUnique({
    where: { id: payload.userId },
    select: {
      id: true,
      email: true,
      name: true,
      createdAt: true,
      profile: true,
      householdMembers: {
        include: {
          household: true,
        },
      },
    },
  });

  return user;
}

export type HouseholdRole = 'OWNER' | 'ADMIN' | 'MEMBER' | 'VIEWER';

const ROLE_RANK: Record<HouseholdRole, number> = {
  VIEWER: 1,
  MEMBER: 2,
  ADMIN: 3,
  OWNER: 4,
};

export async function getActiveHouseholdForUser(userId: string, requestedHouseholdId?: string | null) {
  const memberships = await prisma.householdMember.findMany({
    where: { userId },
    include: { household: true },
    orderBy: { createdAt: 'asc' },
  });

  if (memberships.length === 0) return null;

  if (requestedHouseholdId) {
    const match = memberships.find((m) => m.householdId === requestedHouseholdId);
    return match ?? null;
  }

  return memberships[0];
}

export async function requireHouseholdAccess(
  userId: string,
  householdId: string,
  minRole: HouseholdRole = 'VIEWER'
) {
  const membership = await prisma.householdMember.findFirst({
    where: { userId, householdId },
    include: { household: true },
  });

  if (!membership) {
    return { allowed: false as const, status: 403, error: 'Access denied to this household workspace' };
  }

  const userRank = ROLE_RANK[(membership.role as HouseholdRole) || 'VIEWER'] ?? 0;
  const requiredRank = ROLE_RANK[minRole];

  if (userRank < requiredRank) {
    return { allowed: false as const, status: 403, error: `Requires ${minRole} role or higher` };
  }

  return { allowed: true as const, membership };
}
