import type { ConfidenceLevel, EntityType, GraphProject, VerificationStatus } from '../types/graph';

export interface ApiExtractedEntity {
  id: string;
  label: string;
  type: EntityType;
  confidence: ConfidenceLevel;
  verificationStatus?: VerificationStatus;
  subtitle?: string;
  notes?: string;
  sourceUrl?: string;
}

export interface ApiExtractedRelation {
  source: string;
  target: string;
  relation: string;
}

export interface ApiExtractResult {
  entities: ApiExtractedEntity[];
  relationships: ApiExtractedRelation[];
}

export interface ApiPivotResult {
  summary: string;
  entities: ApiExtractedEntity[];
  relationships: ApiExtractedRelation[];
  citations: Array<{ title: string; url: string }>;
}

export interface ApiHintsResult {
  summary: string;
  checks: Array<{
    title: string;
    category: string;
    rationale: string;
    passiveMethod: string;
  }>;
}

export class OsintApiError extends Error {
  code: string;
  status: number;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const payload = (await res.json().catch(() => ({}))) as {
    ok?: boolean;
    data?: T;
    code?: string;
    error?: string;
  };
  if (!res.ok || !payload.ok || !payload.data) {
    throw new OsintApiError(
      res.status,
      payload.code || 'API_ERROR',
      payload.error || `Request failed with status ${res.status}`
    );
  }
  return payload.data;
}

export function apiExtractText(text: string): Promise<ApiExtractResult> {
  return postJson<ApiExtractResult>('/api/osint/extract', { text });
}

export function apiExtractEntities(params: {
  text?: string;
  mediaData?: string;
  mediaMimeType?: string;
}): Promise<ApiExtractResult> {
  return postJson<ApiExtractResult>('/api/osint/extract', params);
}

export function apiRunOsintPivot(params: {
  label: string;
  entityType: EntityType;
  subtitle?: string;
  notes?: string;
  contextLabels: string[];
}): Promise<ApiPivotResult> {
  return postJson<ApiPivotResult>('/api/osint/pivot', params);
}

export function apiGenerateExposureHints(params: {
  label: string;
  entityType: EntityType;
  subtitle?: string;
  notes?: string;
}): Promise<ApiHintsResult> {
  return postJson<ApiHintsResult>('/api/osint/hints', params);
}

export function apiGenerateIntelReport(project: GraphProject): Promise<{ markdown: string }> {
  const nodeMap = new Map(project.nodes.map((n) => [n.id, n.label]));
  return postJson<{ markdown: string }>('/api/osint/report', {
    caseTitle: project.title,
    caseDescription: project.description,
    caseBrief: project.briefText,
    nodes: project.nodes.map((n) => ({
      id: n.id,
      label: n.label,
      entityType: n.entityType,
      confidence: n.confidence,
      subtitle: n.subtitle,
      url: n.url,
      richText: n.richText,
      timestamp: n.timestamp,
    })),
    edges: project.edges.map((e) => ({
      sourceLabel: nodeMap.get(e.source) || e.source,
      targetLabel: nodeMap.get(e.target) || e.target,
      relation: e.relation,
      notes: e.notes,
    })),
  });
}
