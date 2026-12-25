import { GoogleGenAI } from '@google/genai';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

export type OsintEntityType =
  | 'person'
  | 'organization'
  | 'domain'
  | 'email'
  | 'ip'
  | 'social'
  | 'phone'
  | 'location'
  | 'crypto'
  | 'evidence';

export type OsintConfidence = 'High' | 'Medium' | 'Low';

export type OsintVerificationStatus = 'Unverified' | 'Verified';

export interface ExtractedEntity {
  id: string;
  label: string;
  type: OsintEntityType;
  confidence: OsintConfidence;
  verificationStatus: OsintVerificationStatus;
  subtitle?: string;
  notes?: string;
  sourceUrl?: string;
}

export interface ExtractedRelation {
  source: string;
  target: string;
  relation: string;
}

export interface ExtractResponse {
  entities: ExtractedEntity[];
  relationships: ExtractedRelation[];
}

export interface PivotResponse {
  summary: string;
  entities: ExtractedEntity[];
  relationships: ExtractedRelation[];
  citations: Array<{ title: string; url: string }>;
}

export interface HintsResponse {
  summary: string;
  checks: Array<{
    title: string;
    category: string;
    rationale: string;
    passiveMethod: string;
  }>;
}

const VALID_TYPES = new Set<OsintEntityType>([
  'person',
  'organization',
  'domain',
  'email',
  'ip',
  'social',
  'phone',
  'location',
  'crypto',
  'evidence',
]);

function normalizeType(raw: unknown): OsintEntityType {
  if (typeof raw === 'string') {
    const lower = raw.trim().toLowerCase() as OsintEntityType;
    if (VALID_TYPES.has(lower)) return lower;
  }
  return 'evidence';
}

// AI-generated entities are always flagged Low confidence & Unverified until manually reviewed by the analyst.
function normalizeConfidence(_raw: unknown): OsintConfidence {
  return 'Low';
}

function sanitizeHttpUrl(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return undefined;
  }
  return undefined;
}

function extractJsonBlock(text: string): string {
  const trimmed = text.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced?.[1]) return fenced[1].trim();
  const firstBrace = trimmed.indexOf('{');
  const lastBrace = trimmed.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }
  return trimmed;
}

export class GeminiApiRouteError extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

function mapGeminiError(err: unknown): GeminiApiRouteError {
  const msg = err instanceof Error ? err.message : String(err);
  const lower = msg.toLowerCase();
  if (lower.includes('429') || lower.includes('resource_exhausted') || lower.includes('quota')) {
    return new GeminiApiRouteError(
      429,
      'RATE_LIMITED',
      'Gemini API rate limit or quota exceeded. Please try again shortly or check your billing/quota settings.'
    );
  }
  if (lower.includes('403') || lower.includes('permission_denied') || lower.includes('api_key_invalid')) {
    return new GeminiApiRouteError(
      403,
      'AUTH_ERROR',
      'Gemini API authentication failed. Verify GEMINI_API_KEY in Settings > Secrets.'
    );
  }
  return new GeminiApiRouteError(502, 'UPSTREAM_ERROR', msg || 'Gemini API request failed.');
}

async function runWithRetry<T>(fn: () => Promise<T>, maxAttempts = 2): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      const msg = err instanceof Error ? err.message.toLowerCase() : '';
      const retryable = msg.includes('503') || msg.includes('timeout') || msg.includes('econnreset');
      if (!retryable || attempt === maxAttempts - 1) {
        throw err;
      }
      await new Promise((r) => setTimeout(r, 450 * (attempt + 1)));
    }
  }
  throw lastErr;
}

const ALLOWED_MEDIA_MIMES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'application/pdf',
]);

export async function extractEntitiesFromInput(params: {
  text?: string;
  mediaData?: string;
  mediaMimeType?: string;
}): Promise<ExtractResponse> {
  const ai = getGeminiClient();
  if (!ai) {
    throw new GeminiApiRouteError(
      503,
      'NO_API_KEY',
      'GEMINI_API_KEY is not configured on the server.'
    );
  }

  const hasText = Boolean(params.text && params.text.trim().length > 0);
  const hasMedia = Boolean(params.mediaData && params.mediaMimeType);

  if (!hasText && !hasMedia) {
    throw new GeminiApiRouteError(
      400,
      'INVALID_INPUT',
      'Please provide text or upload a screenshot/document to extract entities.'
    );
  }

  if (hasMedia) {
    if (!ALLOWED_MEDIA_MIMES.has(params.mediaMimeType!)) {
      throw new GeminiApiRouteError(
        400,
        'UNSUPPORTED_MEDIA',
        'Unsupported file type. Upload PNG, JPEG, WebP, GIF, or PDF.'
      );
    }
    const cleanBase64 = params.mediaData!.trim();
    if (!/^[A-Za-z0-9+/=\s]+$/.test(cleanBase64)) {
      throw new GeminiApiRouteError(400, 'INVALID_MEDIA', 'Invalid base64 media payload.');
    }
  }

  const promptText = hasMedia
    ? hasText
      ? `Analyze the attached ${params.mediaMimeType === 'application/pdf' ? 'document' : 'image/screenshot'} together with the analyst context text below. Extract all distinct OSINT entities (people, organizations, domains, emails, IPs, social handles, phone numbers, locations, crypto wallets/IBANs, and evidence notes) and their relationships supported by what is visibly shown or written.\n\nContext text:\n${params.text!.trim()}`
      : `Analyze the attached ${params.mediaMimeType === 'application/pdf' ? 'document' : 'image/screenshot'} carefully using OCR and visual understanding. Extract all distinct OSINT entities (people, organizations, domains, emails, IPs, social handles, phone numbers, locations, crypto wallets/IBANs, and key evidence notes) and their relationships supported directly by the document or screenshot.`
    : `Extract all distinct OSINT entities and relationships from the following raw text:\n\n${params.text!.trim()}`;

  const inputPayload = hasMedia
    ? [
        params.mediaMimeType === 'application/pdf'
          ? {
              type: 'document' as const,
              mime_type: 'application/pdf' as const,
              data: params.mediaData!.replace(/\s+/g, ''),
            }
          : {
              type: 'image' as const,
              mime_type: params.mediaMimeType as 'image/png' | 'image/jpeg' | 'image/webp' | 'image/gif',
              data: params.mediaData!.replace(/\s+/g, ''),
            },
        {
          type: 'text' as const,
          text: promptText,
        },
      ]
    : promptText;

  try {
    const interaction = await runWithRetry(() =>
      ai.interactions.create({
        model: 'gemini-helium',
        system_instruction:
          'You are an expert OSINT link-analysis extractor with vision OCR capability. Extract entities and relationships accurately from unstructured intelligence text, screenshots, or documents in English or Georgian. Preserve the original language of entity names, notes, and relation labels where natural. Only extract entities and links directly supported by the text or visible image/document.',
        input: inputPayload,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              entities: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    id: { type: 'string', description: 'Short unique slug id like ent_1' },
                    label: { type: 'string', description: 'Primary display name or value' },
                    type: {
                      type: 'string',
                      description:
                        'One of: person, organization, domain, email, ip, social, phone, location, crypto, evidence',
                    },
                    confidence: {
                      type: 'string',
                      description: 'Always set to Low until verified by analyst',
                    },
                    subtitle: { type: 'string', description: 'Brief role or classification' },
                    notes: { type: 'string', description: 'Short factual context from source' },
                  },
                  required: ['id', 'label', 'type', 'confidence'],
                },
              },
              relationships: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    source: { type: 'string', description: 'Source entity id' },
                    target: { type: 'string', description: 'Target entity id' },
                    relation: {
                      type: 'string',
                      description: 'Concise relationship label like owns, works_at, uses_email',
                    },
                  },
                  required: ['source', 'target', 'relation'],
                },
              },
            },
            required: ['entities', 'relationships'],
          },
        },
      })
    );

    const parsed = JSON.parse(extractJsonBlock(interaction.output_text || '{}')) as {
      entities?: Array<Record<string, unknown>>;
      relationships?: Array<Record<string, unknown>>;
    };

    const entities: ExtractedEntity[] = (parsed.entities ?? [])
      .filter((e) => typeof e.label === 'string' && e.label.trim().length > 0)
      .slice(0, 40)
      .map((e, idx) => ({
        id: typeof e.id === 'string' && e.id.trim() ? e.id.trim() : `ent_${idx + 1}`,
        label: String(e.label).trim().slice(0, 140),
        type: normalizeType(e.type),
        confidence: normalizeConfidence(e.confidence),
        verificationStatus: 'Unverified',
        subtitle: typeof e.subtitle === 'string' ? e.subtitle.trim().slice(0, 120) : undefined,
        notes: typeof e.notes === 'string' ? e.notes.trim().slice(0, 500) : undefined,
      }));

    const validIds = new Set(entities.map((e) => e.id));
    const relationships: ExtractedRelation[] = (parsed.relationships ?? [])
      .filter(
        (r) =>
          typeof r.source === 'string' &&
          typeof r.target === 'string' &&
          validIds.has(r.source) &&
          validIds.has(r.target) &&
          r.source !== r.target
      )
      .slice(0, 60)
      .map((r) => ({
        source: String(r.source),
        target: String(r.target),
        relation:
          typeof r.relation === 'string' && r.relation.trim()
            ? r.relation.trim().slice(0, 80)
            : 'associated_with',
      }));

    return { entities, relationships };
  } catch (err) {
    if (err instanceof GeminiApiRouteError) throw err;
    throw mapGeminiError(err);
  }
}

export async function extractEntitiesFromText(rawText: string): Promise<ExtractResponse> {
  return extractEntitiesFromInput({ text: rawText });
}

export async function runOsintPivot(params: {
  label: string;
  entityType: OsintEntityType;
  subtitle?: string;
  notes?: string;
  contextLabels: string[];
}): Promise<PivotResponse> {
  const ai = getGeminiClient();
  if (!ai) {
    throw new GeminiApiRouteError(
      503,
      'NO_API_KEY',
      'GEMINI_API_KEY is not configured on the server.'
    );
  }

  const prompt = `Target Entity:
- Label: ${params.label}
- Type: ${params.entityType}
- Subtitle/Role: ${params.subtitle || 'N/A'}
- Analyst Notes: ${params.notes || 'N/A'}
- Known Neighbor Entities in Case: ${params.contextLabels.slice(0, 12).join(', ') || 'None'}

Task:
Perform passive open-source intelligence research using Google Search grounding for publicly known associations related to this entity (public corporate filings, official domains, verified social handles, public infrastructure/ASN, news references).
If the entity appears fictional, private, or has zero verifiable public OSINT records, do NOT fabricate fake facts—state clearly that no public records were found and return an empty entities array, or provide only verified public associations with citations.
Respond in the same language as the entity label/notes (English or Georgian).

Return ONLY a valid JSON object matching this exact structure:
{
  "summary": "Brief factual summary of what public search found (or state no public records found).",
  "entities": [
    {
      "id": "piv_1",
      "label": "Related Entity Name",
      "type": "person|organization|domain|email|ip|social|phone|location|crypto|evidence",
      "confidence": "High|Medium|Low",
      "subtitle": "Brief descriptor",
      "notes": "Why this is linked based on public source",
      "sourceUrl": "https://...",
      "relation": "owns|works_at|resolves_to|associated_with|operates"
    }
  ]
}`;

  try {
    const interaction = await runWithRetry(() =>
      ai.interactions.create({
        model: 'gemini-helium',
        system_instruction:
          'You are a careful, ethical OSINT analyst assistant. Only report publicly verifiable associations from search results. Never fabricate private personal data (doxxing), home addresses, or unverified claims. Keep JSON strictly valid.',
        input: prompt,
        tools: [{ type: 'google_search' }],
        store: false,
      })
    );

    const citations: Array<{ title: string; url: string }> = [];
    const seenUrls = new Set<string>();
    for (const step of interaction.steps ?? []) {
      if (step.type === 'model_output') {
        for (const block of step.content ?? []) {
          if (block.type === 'text') {
            for (const ann of block.annotations ?? []) {
              if (ann.type === 'url_citation' && ann.url) {
                const safeUrl = sanitizeHttpUrl(ann.url);
                if (safeUrl && !seenUrls.has(safeUrl)) {
                  seenUrls.add(safeUrl);
                  citations.push({
                    title: ann.title || safeUrl,
                    url: safeUrl,
                  });
                }
              }
            }
          }
        }
      }
    }

    let summary = '';
    const entities: ExtractedEntity[] = [];
    const relationships: ExtractedRelation[] = [];

    try {
      const parsed = JSON.parse(extractJsonBlock(interaction.output_text || '{}')) as {
        summary?: string;
        entities?: Array<Record<string, unknown>>;
      };
      summary = typeof parsed.summary === 'string' ? parsed.summary.trim() : '';
      for (const [idx, item] of (parsed.entities ?? []).slice(0, 8).entries()) {
        if (typeof item.label !== 'string' || !item.label.trim()) continue;
        const id = `piv_${idx + 1}`;
        entities.push({
          id,
          label: item.label.trim().slice(0, 140),
          type: normalizeType(item.type),
          confidence: normalizeConfidence(item.confidence),
          verificationStatus: 'Unverified',
          subtitle: typeof item.subtitle === 'string' ? item.subtitle.trim().slice(0, 120) : undefined,
          notes: typeof item.notes === 'string' ? item.notes.trim().slice(0, 500) : undefined,
          sourceUrl: sanitizeHttpUrl(item.sourceUrl) ?? citations[0]?.url,
        });
        relationships.push({
          source: 'TARGET',
          target: id,
          relation:
            typeof item.relation === 'string' && item.relation.trim()
              ? item.relation.trim().slice(0, 60)
              : 'associated_with',
        });
      }
    } catch {
      summary = (interaction.output_text || '').trim().slice(0, 1200);
    }

    return {
      summary: summary || 'Search completed.',
      entities,
      relationships,
      citations: citations.slice(0, 8),
    };
  } catch (err) {
    if (err instanceof GeminiApiRouteError) throw err;
    throw mapGeminiError(err);
  }
}

export async function generateExposureHints(params: {
  label: string;
  entityType: OsintEntityType;
  subtitle?: string;
  notes?: string;
}): Promise<HintsResponse> {
  const ai = getGeminiClient();
  if (!ai) {
    throw new GeminiApiRouteError(
      503,
      'NO_API_KEY',
      'GEMINI_API_KEY is not configured on the server.'
    );
  }

  try {
    const interaction = await runWithRetry(() =>
      ai.interactions.create({
        model: 'gemini-helium',
        system_instruction:
          'You are a senior defensive cybersecurity and ethical OSINT instructor. Suggest strictly PASSIVE, legal open-source verification steps (public registries, certificate transparency, WHOIS/RDAP, archive.org, public breaches metadata, social cross-referencing). Never suggest active scanning, brute-forcing, credential stuffing, or intrusive access. Respond in the same language as the entity input (English or Georgian).',
        input: `Provide 4-5 tailored passive OSINT checks and exposure analysis hints for:\nEntity: ${params.label}\nType: ${params.entityType}\nContext: ${params.subtitle || ''} ${params.notes || ''}`,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              summary: { type: 'string' },
              checks: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    title: { type: 'string' },
                    category: { type: 'string' },
                    rationale: { type: 'string' },
                    passiveMethod: { type: 'string' },
                  },
                  required: ['title', 'category', 'rationale', 'passiveMethod'],
                },
              },
            },
            required: ['summary', 'checks'],
          },
        },
      })
    );

    const parsed = JSON.parse(extractJsonBlock(interaction.output_text || '{}')) as HintsResponse;
    return {
      summary: parsed.summary || '',
      checks: Array.isArray(parsed.checks) ? parsed.checks.slice(0, 6) : [],
    };
  } catch (err) {
    if (err instanceof GeminiApiRouteError) throw err;
    throw mapGeminiError(err);
  }
}

export async function generateIntelReport(params: {
  caseTitle: string;
  caseDescription: string;
  caseBrief: string;
  nodes: Array<{
    id: string;
    label: string;
    entityType?: string;
    confidence?: string;
    subtitle?: string;
    url?: string;
    richText?: string;
    timestamp?: string;
  }>;
  edges: Array<{
    sourceLabel: string;
    targetLabel: string;
    relation: string;
    notes?: string;
  }>;
}): Promise<{ markdown: string }> {
  const ai = getGeminiClient();
  if (!ai) {
    throw new GeminiApiRouteError(
      503,
      'NO_API_KEY',
      'GEMINI_API_KEY is not configured on the server.'
    );
  }

  const graphDump = JSON.stringify(
    {
      caseTitle: params.caseTitle,
      caseDescription: params.caseDescription,
      analystBrief: params.caseBrief,
      entities: params.nodes.slice(0, 100),
      relationships: params.edges.slice(0, 150),
    },
    null,
    2
  );

  try {
    const interaction = await runWithRetry(() =>
      ai.interactions.create({
        model: 'gemini-helium',
        system_instruction:
          'You are a lead threat-intelligence and OSINT analyst. Produce a crisp, well-structured Markdown Intelligence Report grounded strictly in the provided investigation graph. Support English or Georgian seamlessly matching the primary language of the case title/entities. Distinguish clearly between High-confidence verified items and Low/Medium items needing further corroboration.',
        input: `Analyze this investigation graph and produce a structured Markdown Intelligence Report with these exact 5 top-level sections:
1. ## Executive Summary
2. ## Central Entities & Key Findings
3. ## Verified Facts vs. Items Requiring Verification
4. ## Relationship Analysis
5. ## Recommended Next Pivots (Passive OSINT)

(If the case content is primarily in Georgian, you may write the prose in Georgian while keeping clear professional headings.)

Investigation Graph Data:
${graphDump}`,
        store: false,
      })
    );

    return {
      markdown: (interaction.output_text || '').trim(),
    };
  } catch (err) {
    if (err instanceof GeminiApiRouteError) throw err;
    throw mapGeminiError(err);
  }
}
