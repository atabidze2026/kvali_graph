import type { GraphEdge, GraphNode, GraphProject } from '../types/graph';
import { COLOR_TOKENS } from './iconCatalog';

export function computeRadialLayout(nodes: GraphNode[], edges: GraphEdge[]): GraphNode[] {
  const nonGroups = nodes.filter((n) => n.shape !== 'group');
  const groups = nodes.filter((n) => n.shape === 'group');
  if (nonGroups.length === 0) return nodes;

  const degree = new Map<string, number>();
  for (const n of nonGroups) degree.set(n.id, 0);
  for (const e of edges) {
    degree.set(e.source, (degree.get(e.source) || 0) + 1);
    degree.set(e.target, (degree.get(e.target) || 0) + 1);
  }
  const sorted = [...nonGroups].sort((a, b) => (degree.get(b.id) || 0) - (degree.get(a.id) || 0));
  const cx = 480;
  const cy = 300;

  const laidOut = sorted.map((n, idx) => {
    if (n.locked) return n;
    if (idx === 0) return { ...n, x: cx, y: cy };
    const ring = idx <= 8 ? 1 : 2;
    const countInRing = ring === 1 ? Math.min(8, sorted.length - 1) : Math.max(1, sorted.length - 9);
    const posInRing = ring === 1 ? idx - 1 : idx - 9;
    const angle = (posInRing / countInRing) * Math.PI * 2 - Math.PI / 2;
    const r = ring === 1 ? 220 : 380;
    return {
      ...n,
      x: Math.round(cx + Math.cos(angle) * r),
      y: Math.round(cy + Math.sin(angle) * r),
    };
  });

  return [...groups, ...laidOut];
}

export function computeTreeLayout(nodes: GraphNode[], edges: GraphEdge[]): GraphNode[] {
  const nonGroups = nodes.filter((n) => n.shape !== 'group');
  const groups = nodes.filter((n) => n.shape === 'group');
  if (nonGroups.length === 0) return nodes;

  const inDegree = new Map<string, number>();
  const adj = new Map<string, string[]>();
  for (const n of nonGroups) {
    inDegree.set(n.id, 0);
    adj.set(n.id, []);
  }
  for (const e of edges) {
    if (adj.has(e.source) && inDegree.has(e.target)) {
      adj.get(e.source)!.push(e.target);
      inDegree.set(e.target, (inDegree.get(e.target) || 0) + 1);
    }
  }

  const roots = nonGroups.filter((n) => (inDegree.get(n.id) || 0) === 0);
  const queue: Array<{ id: string; level: number }> = (roots.length ? roots : [nonGroups[0]]).map((r) => ({
    id: r.id,
    level: 0,
  }));
  const levels = new Map<string, number>();
  const visited = new Set<string>();

  while (queue.length > 0) {
    const cur = queue.shift()!;
    if (visited.has(cur.id)) continue;
    visited.add(cur.id);
    levels.set(cur.id, cur.level);
    for (const nxt of adj.get(cur.id) || []) {
      if (!visited.has(nxt)) {
        queue.push({ id: nxt, level: cur.level + 1 });
      }
    }
  }

  for (const n of nonGroups) {
    if (!levels.has(n.id)) levels.set(n.id, 0);
  }

  const byLevel = new Map<number, GraphNode[]>();
  for (const n of nonGroups) {
    const lv = levels.get(n.id) || 0;
    if (!byLevel.has(lv)) byLevel.set(lv, []);
    byLevel.get(lv)!.push(n);
  }

  const updated = new Map<string, GraphNode>();
  const centerX = 480;
  for (const [lv, list] of byLevel.entries()) {
    const spacing = 220;
    const totalW = (list.length - 1) * spacing;
    list.forEach((n, idx) => {
      if (n.locked) {
        updated.set(n.id, n);
      } else {
        updated.set(n.id, {
          ...n,
          x: Math.round(centerX - totalW / 2 + idx * spacing),
          y: 110 + lv * 165,
        });
      }
    });
  }

  return [...groups, ...nonGroups.map((n) => updated.get(n.id) || n)];
}

export function computeGridLayout(nodes: GraphNode[]): GraphNode[] {
  const nonGroups = nodes.filter((n) => n.shape !== 'group');
  const groups = nodes.filter((n) => n.shape === 'group');
  const cols = Math.max(2, Math.ceil(Math.sqrt(nonGroups.length)));
  const laid = nonGroups.map((n, idx) => {
    if (n.locked) return n;
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    return {
      ...n,
      x: 180 + col * 230,
      y: 130 + row * 160,
    };
  });
  return [...groups, ...laid];
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildGraphSvgString(project: GraphProject, darkMode: boolean): string {
  const nodes = project.nodes;
  if (nodes.length === 0) {
    return '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500"></svg>';
  }

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const n of nodes) {
    const hw = (n.width || 200) / 2 + 40;
    const hh = (n.height || 90) / 2 + 40;
    minX = Math.min(minX, n.x - hw);
    minY = Math.min(minY, n.y - hh);
    maxX = Math.max(maxX, n.x + hw);
    maxY = Math.max(maxY, n.y + hh);
  }

  const width = Math.max(800, Math.round(maxX - minX + 80));
  const height = Math.max(500, Math.round(maxY - minY + 80));
  const ox = -minX + 40;
  const oy = -minY + 40;
  const bg = darkMode ? '#0B1120' : '#f8fafc';
  const cardFill = darkMode ? '#1E293B' : '#ffffff';
  const textFill = darkMode ? '#f1f5f9' : '#0f172a';
  const mutedFill = darkMode ? '#94a3b8' : '#64748b';

  const groupMarkup = nodes
    .filter((n) => n.shape === 'group')
    .map((g) => {
      const w = g.width || 320;
      const h = g.height || 240;
      const x = g.x + ox - w / 2;
      const y = g.y + oy - h / 2;
      const stroke = COLOR_TOKENS[g.color].hex;
      return `<g><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14" fill="${stroke}" fill-opacity="0.06" stroke="${stroke}" stroke-opacity="0.45" stroke-dasharray="6 4" stroke-width="1.5"/><text x="${x + 14}" y="${y + 24}" font-family="sans-serif" font-size="13" font-weight="600" fill="${stroke}">${escapeXml(g.label)}</text></g>`;
    })
    .join('\n');

  const edgesMarkup = project.edges
    .map((e) => {
      const s = nodes.find((n) => n.id === e.source);
      const t = nodes.find((n) => n.id === e.target);
      if (!s || !t) return '';
      const x1 = s.x + ox;
      const y1 = s.y + oy;
      const x2 = t.x + ox;
      const y2 = t.y + oy;
      const stroke = COLOR_TOKENS[e.color].hex;
      const dash = e.style === 'dashed' ? 'stroke-dasharray="7 5"' : e.style === 'dotted' ? 'stroke-dasharray="2 4"' : '';
      let d = `M ${x1} ${y1} L ${x2} ${y2}`;
      let mx = (x1 + x2) / 2;
      let my = (y1 + y2) / 2;
      if (e.curve === 'bezier') {
        const dx = (x2 - x1) * 0.25;
        const cx = mx;
        const cy = my - Math.abs(dx) * 0.35 - 20;
        d = `M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`;
        mx = 0.25 * x1 + 0.5 * cx + 0.25 * x2;
        my = 0.25 * y1 + 0.5 * cy + 0.25 * y2;
      } else if (e.curve === 'step') {
        d = `M ${x1} ${y1} L ${mx} ${y1} L ${mx} ${y2} L ${x2} ${y2}`;
      }
      const markerEnd = e.direction === 'directed' || e.direction === 'bidirectional' ? 'marker-end="url(#arrow)"' : '';
      const markerStart = e.direction === 'bidirectional' ? 'marker-start="url(#arrow)"' : '';
      return `<g><path d="${d}" fill="none" stroke="${stroke}" stroke-width="${e.thickness}" ${dash} ${markerEnd} ${markerStart}/><text x="${mx}" y="${my - 6}" text-anchor="middle" font-family="monospace" font-size="11" fill="${mutedFill}">${escapeXml(e.relation)}</text></g>`;
    })
    .join('\n');

  const nodeMarkup = nodes
    .filter((n) => n.shape !== 'group')
    .map((n) => {
      const cx = n.x + ox;
      const cy = n.y + oy;
      const accent = COLOR_TOKENS[n.color].hex;
      if (n.shape === 'circle') {
        return `<g><circle cx="${cx}" cy="${cy}" r="28" fill="${cardFill}" stroke="${accent}" stroke-width="2"/><text x="${cx}" y="${cy + 46}" text-anchor="middle" font-family="sans-serif" font-size="12" font-weight="600" fill="${textFill}">${escapeXml(n.label)}</text></g>`;
      }
      if (n.shape === 'diamond') {
        const pts = `${cx},${cy - 36} ${cx + 54},${cy} ${cx},${cy + 36} ${cx - 54},${cy}`;
        return `<g><polygon points="${pts}" fill="${cardFill}" stroke="${accent}" stroke-width="2"/><text x="${cx}" y="${cy + 4}" text-anchor="middle" font-family="sans-serif" font-size="11" font-weight="600" fill="${textFill}">${escapeXml(n.label.slice(0, 14))}</text></g>`;
      }
      const w = n.width || 190;
      const h = n.height || (n.shape === 'note' ? 96 : 62);
      return `<g><rect x="${cx - w / 2}" y="${cy - h / 2}" width="${w}" height="${h}" rx="12" fill="${cardFill}" stroke="${accent}" stroke-width="1.5"/><text x="${cx - w / 2 + 14}" y="${cy - h / 2 + 25}" font-family="sans-serif" font-size="13" font-weight="600" fill="${textFill}">${escapeXml(n.label.slice(0, 24))}</text>${
        n.subtitle
          ? `<text x="${cx - w / 2 + 14}" y="${cy - h / 2 + 44}" font-family="sans-serif" font-size="11" fill="${mutedFill}">${escapeXml(n.subtitle.slice(0, 28))}</text>`
          : ''
      }</g>`;
    })
    .join('\n');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <defs>
    <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#64748b"/>
    </marker>
  </defs>
  <rect width="100%" height="100%" fill="${bg}"/>
  ${groupMarkup}
  ${edgesMarkup}
  ${nodeMarkup}
</svg>`;
}

export function downloadTextFile(filename: string, content: string, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportGraphJson(project: GraphProject) {
  downloadTextFile(
    `${slugify(project.title)}.json`,
    JSON.stringify(project, null, 2),
    'application/json;charset=utf-8'
  );
}

export function exportProjectSvg(project: GraphProject, darkMode: boolean) {
  const svg = buildGraphSvgString(project, darkMode);
  downloadTextFile(`${slugify(project.title)}.svg`, svg, 'image/svg+xml;charset=utf-8');
}

export function exportProjectPng(project: GraphProject, darkMode: boolean) {
  const svg = buildGraphSvgString(project, darkMode);
  const img = new Image();
  const svgBlob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);
  img.onload = () => {
    const scale = 2;
    const canvas = document.createElement('canvas');
    canvas.width = img.width * scale;
    canvas.height = img.height * scale;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.scale(scale, scale);
      ctx.drawImage(img, 0, 0);
      canvas.toBlob((blob) => {
        if (blob) {
          const pngUrl = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = pngUrl;
          a.download = `${slugify(project.title)}.png`;
          a.click();
          URL.revokeObjectURL(pngUrl);
        }
      }, 'image/png');
    }
    URL.revokeObjectURL(url);
  };
  img.src = url;
}

export function exportProjectGraphml(project: GraphProject) {
  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<graphml xmlns="http://graphml.graphdrawing.org/xmlns">',
    '  <key id="label" for="node" attr.name="label" attr.type="string"/>',
    '  <key id="icon" for="node" attr.name="icon" attr.type="string"/>',
    '  <key id="shape" for="node" attr.name="shape" attr.type="string"/>',
    '  <key id="notes" for="node" attr.name="notes" attr.type="string"/>',
    '  <key id="relation" for="edge" attr.name="relation" attr.type="string"/>',
    `  <graph id="${escapeXml(project.id)}" edgedefault="directed">`,
    ...project.nodes.map(
      (n) =>
        `    <node id="${escapeXml(n.id)}"><data key="label">${escapeXml(n.label)}</data><data key="icon">${escapeXml(n.icon)}</data><data key="shape">${escapeXml(n.shape)}</data><data key="notes">${escapeXml(n.richText || '')}</data></node>`
    ),
    ...project.edges.map(
      (e) =>
        `    <edge id="${escapeXml(e.id)}" source="${escapeXml(e.source)}" target="${escapeXml(e.target)}"><data key="relation">${escapeXml(e.relation)}</data></edge>`
    ),
    '  </graph>',
    '</graphml>',
  ].join('\n');
  downloadTextFile(`${slugify(project.title)}.graphml`, xml, 'application/xml;charset=utf-8');
}

export function exportProjectMarkdown(project: GraphProject) {
  const lines: string[] = [
    `# ${project.title}`,
    project.description ? `\n${project.description}\n` : '',
    project.briefText ? `## Case Narrative\n\n${project.briefText}\n` : '',
    `## Entities (${project.nodes.length})`,
    '',
    ...project.nodes.map((n) => {
      const props = n.properties?.length
        ? `\n  - Properties: ${n.properties.map((p) => `${p.key}: ${p.value}`).join(', ')}`
        : '';
      const notes = n.richText ? `\n  - Notes: ${n.richText.replace(/\n/g, ' ')}` : '';
      const meta = [n.entityType || n.shape, n.confidence ? `Confidence: ${n.confidence}` : ''].filter(Boolean).join(' · ');
      return `- **${n.label}** (${meta})${n.subtitle ? ` — ${n.subtitle}` : ''}${props}${notes}`;
    }),
    '',
    `## Connections (${project.edges.length})`,
    '',
    ...project.edges.map((e) => {
      const s = project.nodes.find((n) => n.id === e.source)?.label || e.source;
      const t = project.nodes.find((n) => n.id === e.target)?.label || e.target;
      const arrow = e.direction === 'bidirectional' ? '<->' : e.direction === 'directed' ? '->' : '--';
      return `- ${s} ${arrow} [${e.relation}] ${arrow} ${t}`;
    }),
  ];
  downloadTextFile(`${slugify(project.title)}.md`, lines.join('\n'), 'text/markdown;charset=utf-8');
}

function escapeCsvCell(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'number') {
    return Number.isFinite(value) ? String(value) : '';
  }
  let str = String(value);
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\n\r]/.test(str) || str.trim() !== str) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function buildCsvContent(headers: string[], rows: Array<Array<unknown>>): string {
  const headerLine = headers.map(escapeCsvCell).join(',');
  const dataLines = rows.map((row) => row.map(escapeCsvCell).join(','));
  return `\uFEFF${[headerLine, ...dataLines].join('\r\n')}`;
}

export function exportEntitiesCsv(project: GraphProject) {
  const headers = [
    'id',
    'label',
    'entity_type',
    'subtitle',
    'confidence',
    'timestamp',
    'url',
    'shape',
    'color',
    'properties',
    'notes',
    'x',
    'y',
  ];
  const rows = project.nodes.map((n) => [
    n.id,
    n.label,
    n.entityType || 'evidence',
    n.subtitle || '',
    n.confidence || '',
    n.timestamp || '',
    n.url || '',
    n.shape,
    n.color,
    (n.properties || []).map((p) => `${p.key}=${p.value}`).join('; '),
    n.richText || '',
    n.x,
    n.y,
  ]);
  downloadTextFile(
    `${slugify(project.title)}-entities.csv`,
    buildCsvContent(headers, rows),
    'text/csv;charset=utf-8'
  );
}

export function exportConnectionsCsv(project: GraphProject) {
  const nodeById = new Map(project.nodes.map((n) => [n.id, n]));
  const headers = [
    'id',
    'source_id',
    'source_label',
    'source_type',
    'relation',
    'target_id',
    'target_label',
    'target_type',
    'direction',
    'style',
    'color',
    'thickness',
    'notes',
  ];
  const rows = project.edges.map((e) => {
    const src = nodeById.get(e.source);
    const dst = nodeById.get(e.target);
    return [
      e.id,
      e.source,
      src?.label || '',
      src?.entityType || '',
      e.relation,
      e.target,
      dst?.label || '',
      dst?.entityType || '',
      e.direction,
      e.style,
      e.color,
      e.thickness,
      e.notes || '',
    ];
  });
  downloadTextFile(
    `${slugify(project.title)}-connections.csv`,
    buildCsvContent(headers, rows),
    'text/csv;charset=utf-8'
  );
}

export function exportCombinedGraphCsv(project: GraphProject) {
  const nodeById = new Map(project.nodes.map((n) => [n.id, n]));
  const headers = [
    'record_type',
    'id',
    'label_or_relation',
    'entity_type',
    'subtitle',
    'confidence',
    'timestamp',
    'source_id',
    'source_label',
    'target_id',
    'target_label',
    'direction',
    'style',
    'url',
    'properties',
    'notes',
  ];

  const entityRows = project.nodes.map((n) => [
    'entity',
    n.id,
    n.label,
    n.entityType || 'evidence',
    n.subtitle || '',
    n.confidence || '',
    n.timestamp || '',
    '',
    '',
    '',
    '',
    '',
    '',
    n.url || '',
    (n.properties || []).map((p) => `${p.key}=${p.value}`).join('; '),
    n.richText || '',
  ]);

  const edgeRows = project.edges.map((e) => {
    const src = nodeById.get(e.source);
    const dst = nodeById.get(e.target);
    return [
      'connection',
      e.id,
      e.relation,
      '',
      '',
      '',
      '',
      e.source,
      src?.label || '',
      e.target,
      dst?.label || '',
      e.direction,
      e.style,
      '',
      '',
      e.notes || '',
    ];
  });

  downloadTextFile(
    `${slugify(project.title)}-all.csv`,
    buildCsvContent(headers, [...entityRows, ...edgeRows]),
    'text/csv;charset=utf-8'
  );
}

function slugify(str: string): string {
  return (str || 'osintel-graph').toLowerCase().replace(/[^a-z0-9\u10A0-\u10FF]+/g, '-').replace(/^-|-$/g, '') || 'osintel-graph';
}
