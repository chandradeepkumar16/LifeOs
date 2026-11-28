export interface ExtractedDocumentInfo {
  documentType: string | null;
  title: string | null;
  issuer: string | null;
  personName: string | null;
  issueDate: string | null;
  expiryDate: string | null;
  amount: number | null;
  referenceNumber: string | null;
  summary: string;
  confidence: number;
  provider: 'openai-compatible' | 'deterministic-local';
  warnings: string[];
}

export function deterministicExtract(filename: string, textContent?: string): ExtractedDocumentInfo {
  const combined = `${filename} ${textContent || ''}`;
  const lower = combined.toLowerCase();

  let documentType: string | null = 'OTHER';
  if (lower.includes('insurance') || lower.includes('policy')) documentType = 'INSURANCE';
  else if (lower.includes('passport') || lower.includes('aadhaar') || lower.includes('pan') || lower.includes('license'))
    documentType = 'IDENTITY';
  else if (lower.includes('bill') || lower.includes('electricity') || lower.includes('invoice') || lower.includes('receipt'))
    documentType = 'RECEIPTS';
  else if (lower.includes('medical') || lower.includes('prescription') || lower.includes('lab')) documentType = 'MEDICAL';
  else if (lower.includes('vehicle') || lower.includes('rc') || lower.includes('car')) documentType = 'VEHICLE';

  // Extract ISO or DD/MM/YYYY dates
  const dateMatches = combined.match(/\b(\d{4}-\d{2}-\d{2}|\d{2}\/\d{2}\/\d{4})\b/g) || [];
  const amountMatch = combined.match(/(?:INR|Rs\.?|₹|\$|USD)\s*([\d,]+(?:\.\d{1,2})?)/i);
  const refMatch = combined.match(/\b([A-Z]{2,5}[-/]?\d{4,10})\b/);

  return {
    documentType,
    title: filename.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '),
    issuer: null,
    personName: null,
    issueDate: dateMatches[0] || null,
    expiryDate: dateMatches[1] || null,
    amount: amountMatch ? Number(amountMatch[1].replace(/,/g, '')) : null,
    referenceNumber: refMatch ? refMatch[1] : null,
    summary: `Deterministic local scan of "${filename}". Please review and confirm all fields.`,
    confidence: textContent ? 0.55 : 0.3,
    provider: 'deterministic-local',
    warnings: [
      'AI_API_KEY is not configured; used local deterministic extraction.',
      'Please verify dates, issuer, and reference numbers before saving.',
    ],
  };
}

export async function extractDocumentInfo(
  filename: string,
  textContent?: string
): Promise<ExtractedDocumentInfo> {
  const apiKey = process.env.AI_API_KEY?.trim();
  if (!apiKey) {
    return deterministicExtract(filename, textContent);
  }

  const baseUrl = (process.env.AI_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, '');
  const model = process.env.AI_MODEL || 'gpt-4o-mini';

  try {
    const res = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.1,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content:
              'Extract document metadata as JSON with keys: documentType, title, issuer, personName, issueDate (YYYY-MM-DD or null), expiryDate (YYYY-MM-DD or null), amount (number or null), referenceNumber, summary, confidence (0-1). Never invent missing values; use null.',
          },
          {
            role: 'user',
            content: `Filename: ${filename}\nContent:\n${(textContent || '').slice(0, 6000)}`,
          },
        ],
      }),
    });

    if (!res.ok) {
      const fallback = deterministicExtract(filename, textContent);
      fallback.warnings.unshift(`AI provider returned HTTP ${res.status}; fell back to local extraction.`);
      return fallback;
    }

    const data = await res.json();
    const content = data?.choices?.[0]?.message?.content;
    if (!content) {
      return deterministicExtract(filename, textContent);
    }

    const parsed = JSON.parse(content);
    return {
      documentType: parsed.documentType ?? null,
      title: parsed.title ?? filename,
      issuer: parsed.issuer ?? null,
      personName: parsed.personName ?? null,
      issueDate: parsed.issueDate ?? null,
      expiryDate: parsed.expiryDate ?? null,
      amount: typeof parsed.amount === 'number' ? parsed.amount : null,
      referenceNumber: parsed.referenceNumber ?? null,
      summary: parsed.summary || 'AI-extracted summary. Please confirm.',
      confidence: typeof parsed.confidence === 'number' ? parsed.confidence : 0.7,
      provider: 'openai-compatible',
      warnings: ['AI-generated extraction—please confirm important dates before saving.'],
    };
  } catch {
    const fallback = deterministicExtract(filename, textContent);
    fallback.warnings.unshift('AI request failed; fell back to local extraction.');
    return fallback;
  }
}
