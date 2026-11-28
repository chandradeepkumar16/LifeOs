import { promises as fs } from 'fs';
import path from 'path';
import crypto from 'crypto';

const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

const MIME_TO_EXT: Record<string, string> = {
  'application/pdf': '.pdf',
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export function getStorageRoot(): string {
  const dir = process.env.STORAGE_DIR || './storage/uploads';
  return path.resolve(process.cwd(), dir);
}

export function validateUploadFile(file: { name: string; type: string; size: number }): {
  valid: boolean;
  error?: string;
} {
  if (!file || file.size === 0) {
    return { valid: false, error: 'File is empty' };
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return { valid: false, error: 'File exceeds 10 MB limit' };
  }
  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    return {
      valid: false,
      error: 'Unsupported file type. Allowed: PDF, JPG, JPEG, PNG, WEBP',
    };
  }
  return { valid: true };
}

export async function saveUploadedFile(
  buffer: Buffer,
  mimeType: string,
  householdId: string
): Promise<{ safeName: string; storagePath: string }> {
  const ext = MIME_TO_EXT[mimeType] || '.bin';
  const safeName = `${crypto.randomUUID()}${ext}`;
  const householdDir = path.join(getStorageRoot(), householdId);
  await fs.mkdir(householdDir, { recursive: true });
  const fullPath = path.join(householdDir, safeName);
  await fs.writeFile(fullPath, buffer);
  return {
    safeName,
    storagePath: path.join(householdId, safeName),
  };
}

export async function readStoredFile(storagePath: string): Promise<Buffer> {
  const root = getStorageRoot();
  const resolved = path.resolve(root, storagePath);
  if (!resolved.startsWith(root)) {
    throw new Error('Invalid storage path');
  }
  return fs.readFile(resolved);
}

export async function deleteStoredFile(storagePath: string): Promise<void> {
  try {
    const root = getStorageRoot();
    const resolved = path.resolve(root, storagePath);
    if (resolved.startsWith(root)) {
      await fs.unlink(resolved);
    }
  } catch {
    // Ignore missing file on cleanup
  }
}
