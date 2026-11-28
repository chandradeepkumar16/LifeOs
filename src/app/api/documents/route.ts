import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser, getActiveHouseholdForUser, requireHouseholdAccess } from '@/lib/auth';
import { validateUploadFile, saveUploadedFile } from '@/lib/storage';

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const householdIdParam = searchParams.get('householdId');
  const category = searchParams.get('category');
  const q = searchParams.get('q')?.trim();

  const membership = await getActiveHouseholdForUser(user.id, householdIdParam);
  if (!membership) return NextResponse.json({ documents: [] });

  const documents = await prisma.document.findMany({
    where: {
      householdId: membership.householdId,
      ...(category && category !== 'ALL' ? { category } : {}),
      ...(q
        ? {
            OR: [
              { name: { contains: q } },
              { issuer: { contains: q } },
              { notes: { contains: q } },
            ],
          }
        : {}),
    },
    include: {
      ownerMember: { select: { id: true, name: true, relation: true } },
      tags: true,
      attachments: {
        select: { id: true, originalName: true, mimeType: true, sizeBytes: true, createdAt: true },
      },
      versions: {
        orderBy: { version: 'desc' },
        include: {
          attachment: { select: { id: true, originalName: true, mimeType: true, sizeBytes: true } },
        },
      },
    },
    orderBy: { updatedAt: 'desc' },
  });

  return NextResponse.json({ documents, householdId: membership.householdId });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const formData = await request.formData();
    const householdIdParam = formData.get('householdId') as string | null;
    const membership = await getActiveHouseholdForUser(user.id, householdIdParam);
    if (!membership) {
      return NextResponse.json({ error: 'No household workspace found' }, { status: 400 });
    }

    const access = await requireHouseholdAccess(user.id, membership.householdId, 'MEMBER');
    if (!access.allowed) {
      return NextResponse.json({ error: access.error }, { status: access.status });
    }

    const name = (formData.get('name') as string | null)?.trim();
    const category = (formData.get('category') as string | null)?.trim() || 'OTHER';
    if (!name) {
      return NextResponse.json({ error: 'Document name is required' }, { status: 400 });
    }

    const issuer = (formData.get('issuer') as string | null)?.trim() || null;
    const issueDateRaw = formData.get('issueDate') as string | null;
    const expiryDateRaw = formData.get('expiryDate') as string | null;
    const documentNumber = (formData.get('documentNumber') as string | null)?.trim() || null;
    const notes = (formData.get('notes') as string | null)?.trim() || null;
    const ownerMemberId = (formData.get('ownerMemberId') as string | null)?.trim() || null;
    const tagsRaw = (formData.get('tags') as string | null) || '';
    const tagNames = tagsRaw
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    const file = formData.get('file') as File | null;
    let savedFile: { safeName: string; storagePath: string; originalName: string; mimeType: string; sizeBytes: number } | null = null;

    if (file && file.size > 0) {
      const validation = validateUploadFile({ name: file.name, type: file.type, size: file.size });
      if (!validation.valid) {
        return NextResponse.json({ error: validation.error }, { status: 400 });
      }
      const buffer = Buffer.from(await file.arrayBuffer());
      const stored = await saveUploadedFile(buffer, file.type, membership.householdId);
      savedFile = {
        ...stored,
        originalName: file.name,
        mimeType: file.type,
        sizeBytes: file.size,
      };
    }

    const document = await prisma.$transaction(async (tx) => {
      const doc = await tx.document.create({
        data: {
          householdId: membership.householdId,
          createdById: user.id,
          ownerMemberId,
          name,
          category,
          issuer,
          issueDate: issueDateRaw ? new Date(issueDateRaw) : null,
          expiryDate: expiryDateRaw ? new Date(expiryDateRaw) : null,
          documentNumber,
          notes,
          tags: tagNames.length
            ? {
                connectOrCreate: tagNames.map((tag) => ({
                  where: { name: tag },
                  create: { name: tag },
                })),
              }
            : undefined,
        },
      });

      if (savedFile) {
        const attachment = await tx.fileAttachment.create({
          data: {
            householdId: membership.householdId,
            documentId: doc.id,
            originalName: savedFile.originalName,
            safeName: savedFile.safeName,
            mimeType: savedFile.mimeType,
            sizeBytes: savedFile.sizeBytes,
            storagePath: savedFile.storagePath,
          },
        });

        await tx.documentVersion.create({
          data: {
            documentId: doc.id,
            version: 1,
            attachmentId: attachment.id,
            notes: 'Initial upload',
          },
        });
      }

      await tx.activityLog.create({
        data: {
          householdId: membership.householdId,
          userId: user.id,
          action: 'UPLOADED',
          entityType: 'DOCUMENT',
          entityId: doc.id,
          summary: `Added document "${doc.name}"`,
        },
      });

      return doc;
    });

    return NextResponse.json({ document }, { status: 201 });
  } catch (error) {
    console.error('Document upload error:', error);
    return NextResponse.json({ error: 'Failed to save document' }, { status: 500 });
  }
}
