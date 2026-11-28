import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { extractDocumentInfo } from '@/lib/ai/provider';

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json().catch(() => ({}));
  const filename = (body.filename as string | undefined)?.trim();
  const textContent = body.textContent as string | undefined;

  if (!filename) {
    return NextResponse.json({ error: 'filename is required' }, { status: 400 });
  }

  const extracted = await extractDocumentInfo(filename, textContent);
  return NextResponse.json({ extracted });
}
