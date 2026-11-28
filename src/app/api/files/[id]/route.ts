import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser, requireHouseholdAccess } from '@/lib/auth';
import { readStoredFile } from '@/lib/storage';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await params;
  const attachment = await prisma.fileAttachment.findUnique({ where: { id } });
  if (!attachment) return NextResponse.json({ error: 'File not found' }, { status: 404 });

  const access = await requireHouseholdAccess(user.id, attachment.householdId, 'VIEWER');
  if (!access.allowed) return NextResponse.json({ error: access.error }, { status: access.status });

  try {
    const buffer = await readStoredFile(attachment.storagePath);
    const { searchParams } = new URL(request.url);
    const download = searchParams.get('download') === '1';

    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        'Content-Type': attachment.mimeType,
        'Content-Disposition': `${download ? 'attachment' : 'inline'}; filename="${encodeURIComponent(attachment.originalName)}"`,
        'Cache-Control': 'private, no-store',
      },
    });
  } catch {
    return NextResponse.json({ error: 'File content unavailable' }, { status: 404 });
  }
}
