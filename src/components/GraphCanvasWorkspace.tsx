import {
  useState,
  useRef,
  useEffect,
  useLayoutEffect,
  type PointerEvent,
  type DragEvent,
  type MouseEvent,
} from 'react';
import {
  Link2,
  Undo2,
  Redo2,
  Network,
  GitFork,
  LayoutGrid,
  Maximize2,
  RotateCcw,
  Grid,
  Search,
  AlignStartVertical,
  AlignStartHorizontal,
  Copy,
  Trash2,
  ExternalLink,
  ZoomIn,
  ZoomOut,
  X,
  Sparkles,
  GitBranchPlus,
  Eye,
  EyeOff,
  TrendingUp,
  ShieldAlert,
} from 'lucide-react';
import type {
  EntityType,
  GraphEdge,
  GraphNode,
  GraphProject,
  IconId,
  Language,
  NodeColor,
  NodeShape,
  PortId,
} from '../types/graph';
import { TRANSLATIONS, formatConfidence } from '../utils/i18n';
import { COLOR_TOKENS, GraphIcon, OSINT_ENTITY_TYPES, getEntityPreset } from '../utils/iconCatalog';
import { RichTextPreview } from './RichTextEditor';
import {
  computeGridLayout,
  computeRadialLayout,
  computeTreeLayout,
} from '../utils/graphExport';
import { maskSensitiveText } from '../utils/redact';

interface GraphCanvasWorkspaceProps {
  lang: Language;
  project: GraphProject;
  selectedNodeIds: string[];
  selectedEdgeId: string | null;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onSelectNodes: (ids: string[]) => void;
  onSelectEdge: (id: string | null) => void;
  onCommitGraph: (nodes: GraphNode[], edges: GraphEdge[]) => void;
  onLiveMoveNodes: (nodes: GraphNode[]) => void;
  onDropNewEntity: (opts: {
    icon: IconId;
    label: string;
    color: NodeColor;
    shape: NodeShape;
    entityType?: EntityType;
    x: number;
    y: number;
  }) => void;
  onContextRunPivot?: (node: GraphNode) => void;
  onContextGenerateDorks?: (node: GraphNode) => void;
  onContextAddConnectedNode?: (node: GraphNode) => void;
}

interface PortConfig {
  id: PortId;
  /** Fraction [0..1] along box width/height for card/note/group/circle */
  px: number;
  py: number;
  /** Optional explicit offset from shape center (used for diamond vertices) */
  ox?: number;
  oy?: number;
  /** Outward unit normal vector */
  dx: number;
  dy: number;
}

const CARD_PORTS: PortConfig[] = [
  { id: 't', px: 0.5, py: 0, dx: 0, dy: -1 },
  { id: 'tr', px: 0.82, py: 0, dx: 0.45, dy: -0.89 },
  { id: 'r', px: 1, py: 0.5, dx: 1, dy: 0 },
  { id: 'br', px: 0.82, py: 1, dx: 0.45, dy: 0.89 },
  { id: 'b', px: 0.5, py: 1, dx: 0, dy: 1 },
  { id: 'bl', px: 0.18, py: 1, dx: -0.45, dy: 0.89 },
  { id: 'l', px: 0, py: 0.5, dx: -1, dy: 0 },
  { id: 'tl', px: 0.18, py: 0, dx: -0.45, dy: -0.89 },
];

const CIRCLE_PORTS: PortConfig[] = [
  { id: 't', px: 0.5, py: 0, dx: 0, dy: -1 },
  { id: 'r', px: 1, py: 0.5, dx: 1, dy: 0 },
  { id: 'b', px: 0.5, py: 1, dx: 0, dy: 1 },
  { id: 'l', px: 0, py: 0.5, dx: -1, dy: 0 },
];

// Rotated w-16 h-16 (64px) square -> vertex distance from center = 64 * sqrt(2) / 2 ≈ 45.25px
const DIAMOND_VERTEX_R = 45.25;
const DIAMOND_PORTS: PortConfig[] = [
  { id: 't', px: 0.5, py: 0, ox: 0, oy: -DIAMOND_VERTEX_R, dx: 0, dy: -1 },
  { id: 'r', px: 1, py: 0.5, ox: DIAMOND_VERTEX_R, oy: 0, dx: 1, dy: 0 },
  { id: 'b', px: 0.5, py: 1, ox: 0, oy: DIAMOND_VERTEX_R, dx: 0, dy: 1 },
  { id: 'l', px: 0, py: 0.5, ox: -DIAMOND_VERTEX_R, oy: 0, dx: -1, dy: 0 },
];

function getPortsForShape(shape: NodeShape): PortConfig[] {
  if (shape === 'circle') return CIRCLE_PORTS;
  if (shape === 'diamond') return DIAMOND_PORTS;
  return CARD_PORTS;
}

function getDefaultNodeSize(node: GraphNode): { w: number; h: number } {
  if (node.shape === 'group') return { w: node.width || 320, h: node.height || 240 };
  if (node.shape === 'note') return { w: node.width || 240, h: node.height || 130 };
  if (node.shape === 'circle') return { w: 100, h: 86 };
  if (node.shape === 'diamond') return { w: 104, h: 108 };
  return { w: 228, h: 88 };
}

function computePortAnchorWorld(
  node: GraphNode,
  portId: PortId,
  size: { w: number; h: number },
  scale = 1
): { x: number; y: number; dx: number; dy: number } {
  const ports = getPortsForShape(node.shape);
  const port = ports.find((p) => p.id === portId) || ports[0];

  if (node.shape === 'circle') {
    const r = 28;
    const cyLocal = -size.h / 2 + 28;
    const lx = (port.px - 0.5) * (r * 2);
    const ly = cyLocal + (port.py - 0.5) * (r * 2);
    return {
      x: node.x + lx * scale,
      y: node.y + ly * scale,
      dx: port.dx,
      dy: port.dy,
    };
  }

  if (node.shape === 'diamond') {
    const cyLocal = -size.h / 2 + 32;
    const lx = port.ox ?? 0;
    const ly = cyLocal + (port.oy ?? 0);
    return {
      x: node.x + lx * scale,
      y: node.y + ly * scale,
      dx: port.dx,
      dy: port.dy,
    };
  }

  const lx = (port.px - 0.5) * size.w;
  const ly = (port.py - 0.5) * size.h;
  return {
    x: node.x + lx * scale,
    y: node.y + ly * scale,
    dx: port.dx,
    dy: port.dy,
  };
}

function pickNearestFacingPorts(
  src: GraphNode,
  dst: GraphNode,
  srcSize: { w: number; h: number },
  dstSize: { w: number; h: number },
  srcScale = 1,
  dstScale = 1
): { sourcePort: PortId; targetPort: PortId } {
  const dx = dst.x - src.x;
  const dy = dst.y - src.y;
  let sourcePort: PortId;
  let targetPort: PortId;
  if (Math.abs(dx) >= Math.abs(dy)) {
    sourcePort = dx >= 0 ? 'r' : 'l';
    targetPort = dx >= 0 ? 'l' : 'r';
  } else {
    sourcePort = dy >= 0 ? 'b' : 't';
    targetPort = dy >= 0 ? 't' : 'b';
  }
  // If using explicit anchor distance check for cards with matching side, verify shortest among cardinal ports
  const srcCardinals: PortId[] = ['t', 'r', 'b', 'l'];
  const dstCardinals: PortId[] = ['t', 'r', 'b', 'l'];
  let bestDist = Infinity;
  for (const sp of srcCardinals) {
    const sPt = computePortAnchorWorld(src, sp, srcSize, srcScale);
    for (const dp of dstCardinals) {
      const dPt = computePortAnchorWorld(dst, dp, dstSize, dstScale);
      const dist = Math.hypot(dPt.x - sPt.x, dPt.y - sPt.y);
      if (dist < bestDist) {
        bestDist = dist;
        sourcePort = sp;
        targetPort = dp;
      }
    }
  }
  return { sourcePort, targetPort };
}

interface ConnectingLineState {
  sourceId: string;
  sourcePort: PortId;
  startX: number;
  startY: number;
  startDx: number;
  startDy: number;
  endX: number;
  endY: number;
  snapTargetId: string | null;
  snapPort: PortId | null;
  snapDx: number;
  snapDy: number;
  startClientX: number;
  startClientY: number;
  sticky: boolean;
  moved: boolean;
}

function getPortBezierPath(
  sx: number,
  sy: number,
  sdx: number,
  sdy: number,
  ex: number,
  ey: number,
  edx: number,
  edy: number
): { d: string; labelX: number; labelY: number } {
  const dist = Math.hypot(ex - sx, ey - sy);
  const bend = Math.max(36, Math.min(130, dist * 0.42));
  const c1x = sx + sdx * bend;
  const c1y = sy + sdy * bend;
  const c2x = edx === 0 && edy === 0 ? ex : ex + edx * bend;
  const c2y = edx === 0 && edy === 0 ? ey : ey + edy * bend;
  return {
    d: `M ${sx} ${sy} C ${c1x} ${c1y}, ${c2x} ${c2y}, ${ex} ${ey}`,
    labelX: 0.125 * sx + 0.375 * c1x + 0.375 * c2x + 0.125 * ex,
    labelY: 0.125 * sy + 0.375 * c1y + 0.375 * c2y + 0.125 * ey,
  };
}

function getAnchoredEdgePath(
  sx: number,
  sy: number,
  sdx: number,
  sdy: number,
  ex: number,
  ey: number,
  edx: number,
  edy: number,
  curve: GraphEdge['curve']
): { d: string; labelX: number; labelY: number } {
  const mx = (sx + ex) / 2;
  const my = (sy + ey) / 2;
  if (curve === 'straight') {
    return { d: `M ${sx} ${sy} L ${ex} ${ey}`, labelX: mx, labelY: my };
  }
  if (curve === 'step') {
    if (Math.abs(sdx) >= Math.abs(sdy)) {
      return {
        d: `M ${sx} ${sy} L ${mx} ${sy} L ${mx} ${ey} L ${ex} ${ey}`,
        labelX: mx,
        labelY: my,
      };
    }
    return {
      d: `M ${sx} ${sy} L ${sx} ${my} L ${ex} ${my} L ${ex} ${ey}`,
      labelX: mx,
      labelY: my,
    };
  }
  return getPortBezierPath(sx, sy, sdx, sdy, ex, ey, edx, edy);
}

export function GraphCanvasWorkspace({
  lang,
  project,
  selectedNodeIds,
  selectedEdgeId,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onSelectNodes,
  onSelectEdge,
  onCommitGraph,
  onLiveMoveNodes,
  onDropNewEntity,
  onContextRunPivot,
  onContextGenerateDorks,
  onContextAddConnectedNode,
}: GraphCanvasWorkspaceProps) {
  const t = TRANSLATIONS[lang].toolbar;
  const tCtx = TRANSLATIONS[lang].contextMenu;

  const [pan, setPan] = useState({ x: 40, y: 30 });
  const [zoom, setZoom] = useState(1);
  const [snapGrid, setSnapGrid] = useState(true);
  const [showGridBg, setShowGridBg] = useState(true);
  const [highlightKeyNodes, setHighlightKeyNodes] = useState(false);
  const [redactedMode, setRedactedMode] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [hiddenEntityTypes, setHiddenEntityTypes] = useState<Set<EntityType>>(() => new Set());

  const [connectMode, setConnectMode] = useState(false);
  const [connectSourceId, setConnectSourceId] = useState<string | null>(null);
  const [pendingRelationLabel, setPendingRelationLabel] = useState(
    lang === 'ka' ? 'დაკავშირებულია' : 'associated_with'
  );
  const [connectingDrag, setConnectingDrag] = useState<ConnectingLineState | null>(null);
  const connectingDragRef = useRef<ConnectingLineState | null>(null);
  connectingDragRef.current = connectingDrag;
  const [hoveredPort, setHoveredPort] = useState<{
    nodeId: string;
    portId: PortId;
    x: number;
    y: number;
    dx: number;
    dy: number;
  } | null>(null);
  const nodeSizesRef = useRef<Map<string, { w: number; h: number }>>(new Map());
  const [, bumpNodeSizesVersion] = useState(0);

  useLayoutEffect(() => {
    const container = canvasRef.current;
    if (!container) return;
    let changed = false;
    const seen = new Set<string>();
    const elements = container.querySelectorAll<HTMLElement>('[data-node-id]');
    elements.forEach((el) => {
      const id = el.dataset.nodeId;
      if (!id) return;
      seen.add(id);
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      if (w <= 0 || h <= 0) return;
      const prev = nodeSizesRef.current.get(id);
      if (!prev || prev.w !== w || prev.h !== h) {
        nodeSizesRef.current.set(id, { w, h });
        changed = true;
      }
    });
    for (const key of Array.from(nodeSizesRef.current.keys())) {
      if (!seen.has(key)) {
        nodeSizesRef.current.delete(key);
        changed = true;
      }
    }
    if (changed) {
      bumpNodeSizesVersion((v) => v + 1);
    }
  });

  function getMeasuredNodeSize(node: GraphNode): { w: number; h: number } {
    return nodeSizesRef.current.get(node.id) || getDefaultNodeSize(node);
  }

  const [editingNodeId, setEditingNodeId] = useState<string | null>(null);
  const [editingNodeValue, setEditingNodeValue] = useState('');
  const [editingEdgeId, setEditingEdgeId] = useState<string | null>(null);
  const [editingEdgeValue, setEditingEdgeValue] = useState('');

  const [contextMenu, setContextMenu] = useState<{
    nodeId: string;
    x: number;
    y: number;
  } | null>(null);
  const contextMenuRef = useRef<HTMLDivElement | null>(null);

  const [marquee, setMarquee] = useState<{ x1: number; y1: number; x2: number; y2: number } | null>(null);
  const [isPanning, setIsPanning] = useState(false);
  const [canvasSize, setCanvasSize] = useState({ width: 960, height: 640 });
  const minimapDraggingRef = useRef(false);

  const canvasRef = useRef<HTMLDivElement | null>(null);
  const panRef = useRef(pan);
  const zoomRef = useRef(zoom);
  panRef.current = pan;
  zoomRef.current = zoom;

  const dragRef = useRef<{
    kind: 'node' | 'pan' | 'marquee' | 'resize' | null;
    startClientX: number;
    startClientY: number;
    origPanX: number;
    origPanY: number;
    origPositions: Map<string, { x: number; y: number }>;
    resizeNodeId?: string;
    origWidth?: number;
    origHeight?: number;
    moved: boolean;
  }>({
    kind: null,
    startClientX: 0,
    startClientY: 0,
    origPanX: 0,
    origPanY: 0,
    origPositions: new Map(),
    moved: false,
  });

  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setCanvasSize({ width: rect.width, height: rect.height });
      }
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);

    function onWheelNative(e: WheelEvent) {
      e.preventDefault();
      setContextMenu(null);
      const rect = el!.getBoundingClientRect();
      const curZoom = zoomRef.current;
      const curPan = panRef.current;
      const factor = e.deltaY < 0 ? 1.1 : 0.9;
      const nextZoom = Math.max(0.2, Math.min(3, Number((curZoom * factor).toFixed(3))));
      if (nextZoom === curZoom) return;

      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;
      const worldX = (mouseX - curPan.x) / curZoom;
      const worldY = (mouseY - curPan.y) / curZoom;

      setZoom(nextZoom);
      setPan({
        x: mouseX - worldX * nextZoom,
        y: mouseY - worldY * nextZoom,
      });
    }
    el.addEventListener('wheel', onWheelNative, { passive: false });
    return () => {
      ro.disconnect();
      el.removeEventListener('wheel', onWheelNative);
    };
  }, []);

  useEffect(() => {
    if (!contextMenu) return;
    function onOutsidePointerDown(e: globalThis.PointerEvent) {
      if (contextMenuRef.current && contextMenuRef.current.contains(e.target as Node)) return;
      setContextMenu(null);
    }
    function onWindowBlurOrResize() {
      setContextMenu(null);
    }
    window.addEventListener('pointerdown', onOutsidePointerDown, true);
    window.addEventListener('resize', onWindowBlurOrResize);
    window.addEventListener('blur', onWindowBlurOrResize);
    return () => {
      window.removeEventListener('pointerdown', onOutsidePointerDown, true);
      window.removeEventListener('resize', onWindowBlurOrResize);
      window.removeEventListener('blur', onWindowBlurOrResize);
    };
  }, [contextMenu]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const activeTag = document.activeElement?.tagName.toLowerCase();
      if (activeTag === 'input' || activeTag === 'textarea' || activeTag === 'select') return;

      if (e.key === 'Escape') {
        setContextMenu(null);
        setConnectMode(false);
        setConnectSourceId(null);
        setConnectingDrag(null);
        setHoveredPort(null);
        setEditingNodeId(null);
        setEditingEdgeId(null);
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedNodeIds.length > 0) {
          e.preventDefault();
          const removeSet = new Set(selectedNodeIds);
          onCommitGraph(
            project.nodes.filter((n) => !removeSet.has(n.id)),
            project.edges.filter((ed) => !removeSet.has(ed.source) && !removeSet.has(ed.target))
          );
          onSelectNodes([]);
        } else if (selectedEdgeId) {
          e.preventDefault();
          onCommitGraph(
            project.nodes,
            project.edges.filter((ed) => ed.id !== selectedEdgeId)
          );
          onSelectEdge(null);
        }
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedNodeIds, selectedEdgeId, project, onCommitGraph, onSelectNodes, onSelectEdge]);

  function clientToCanvas(clientX: number, clientY: number): { x: number; y: number } {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return { x: 400, y: 260 };
    return {
      x: (clientX - rect.left - pan.x) / zoom,
      y: (clientY - rect.top - pan.y) / zoom,
    };
  }

  function getNodeHubScale(nodeId: string): number {
    if (!highlightKeyNodes) return 1;
    const deg = nodeDegreeMap.get(nodeId) || 0;
    return Number((1 + Math.min(0.28, deg * 0.055)).toFixed(3));
  }

  function createConnection(
    sourceId: string,
    targetId: string,
    sourcePort?: PortId,
    targetPort?: PortId
  ) {
    if (sourceId === targetId) return;
    const nextEdge: GraphEdge = {
      id: `edge-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      source: sourceId,
      target: targetId,
      sourcePort,
      targetPort,
      relation: pendingRelationLabel.trim() || 'associated_with',
      style: 'solid',
      curve: 'bezier',
      direction: 'directed',
      color: 'cyan',
      thickness: 2,
    };
    onCommitGraph(project.nodes, [...project.edges, nextEdge]);
    onSelectEdge(nextEdge.id);
    onSelectNodes([]);
  }

  const createConnectionRef = useRef(createConnection);
  createConnectionRef.current = createConnection;
  const projectRef = useRef(project);
  projectRef.current = project;
  const highlightKeyNodesRef = useRef(highlightKeyNodes);
  highlightKeyNodesRef.current = highlightKeyNodes;

  function clientToWorld(clientX: number, clientY: number): { x: number; y: number } {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return { x: 400, y: 260 };
    return {
      x: (clientX - rect.left - panRef.current.x) / zoomRef.current,
      y: (clientY - rect.top - panRef.current.y) / zoomRef.current,
    };
  }

  function getScaleForNodeLive(nodeId: string): number {
    if (!highlightKeyNodesRef.current) return 1;
    let deg = 0;
    for (const ed of projectRef.current.edges) {
      if (ed.source === nodeId || ed.target === nodeId) deg += 1;
    }
    return Number((1 + Math.min(0.28, deg * 0.055)).toFixed(3));
  }

  function findSnapTarget(
    clientX: number,
    clientY: number,
    sourceId: string
  ): { nodeId: string; portId: PortId; x: number; y: number; dx: number; dy: number } | null {
    const container = canvasRef.current;
    if (!container) return null;
    const SNAP_MARGIN = 32;
    const elements = container.querySelectorAll<HTMLElement>('[data-node-id]');
    let best: { nodeId: string; area: number; rect: DOMRect; dist: number; el: HTMLElement } | null = null;

    elements.forEach((el) => {
      const nodeId = el.dataset.nodeId;
      if (!nodeId || nodeId === sourceId) return;
      const rect = el.getBoundingClientRect();
      const inside =
        clientX >= rect.left - SNAP_MARGIN &&
        clientX <= rect.right + SNAP_MARGIN &&
        clientY >= rect.top - SNAP_MARGIN &&
        clientY <= rect.bottom + SNAP_MARGIN;
      if (!inside) return;

      const area = rect.width * rect.height;
      const cx = Math.max(rect.left, Math.min(clientX, rect.right));
      const cy = Math.max(rect.top, Math.min(clientY, rect.bottom));
      const dist = Math.hypot(clientX - cx, clientY - cy);

      if (
        !best ||
        dist < best.dist - 4 ||
        (Math.abs(dist - best.dist) <= 4 && area < best.area)
      ) {
        best = { nodeId, area, rect, dist, el };
      }
    });

    if (!best) return null;
    const { nodeId, el } = best as { nodeId: string; el: HTMLElement };
    const targetNode = projectRef.current.nodes.find((n) => n.id === nodeId);
    if (!targetNode) return null;

    const size = {
      w: el.offsetWidth || getDefaultNodeSize(targetNode).w,
      h: el.offsetHeight || getDefaultNodeSize(targetNode).h,
    };
    const scale = getScaleForNodeLive(nodeId);
    const cursorWorld = clientToWorld(clientX, clientY);
    const ports = getPortsForShape(targetNode.shape);

    let bestPort = ports[0];
    let bestAnchor = computePortAnchorWorld(targetNode, bestPort.id, size, scale);
    let bestDist = Infinity;

    for (const p of ports) {
      const anchor = computePortAnchorWorld(targetNode, p.id, size, scale);
      const d = Math.hypot(cursorWorld.x - anchor.x, cursorWorld.y - anchor.y);
      if (d < bestDist) {
        bestDist = d;
        bestPort = p;
        bestAnchor = anchor;
      }
    }

    return {
      nodeId,
      portId: bestPort.id,
      x: bestAnchor.x,
      y: bestAnchor.y,
      dx: bestAnchor.dx,
      dy: bestAnchor.dy,
    };
  }

  function handlePortPointerEnter(node: GraphNode, port: PortConfig) {
    if (connectingDragRef.current) return;
    const size = getMeasuredNodeSize(node);
    const scale = getNodeHubScale(node.id);
    const pt = computePortAnchorWorld(node, port.id, size, scale);
    setHoveredPort({
      nodeId: node.id,
      portId: port.id,
      x: pt.x,
      y: pt.y,
      dx: pt.dx,
      dy: pt.dy,
    });
  }

  function handlePortPointerDown(
    e: PointerEvent<HTMLButtonElement>,
    node: GraphNode,
    port: PortConfig
  ) {
    if (e.button !== 0) return;
    e.stopPropagation();
    e.preventDefault();
    setContextMenu(null);
    setHoveredPort(null);
    setConnectMode(false);
    setConnectSourceId(null);

    const existing = connectingDragRef.current;
    if (existing && existing.sticky) {
      if (existing.sourceId !== node.id) {
        createConnection(existing.sourceId, node.id, existing.sourcePort, port.id);
      }
      setConnectingDrag(null);
      return;
    }

    const size = getMeasuredNodeSize(node);
    const scale = getNodeHubScale(node.id);
    const startPt = computePortAnchorWorld(node, port.id, size, scale);
    setConnectingDrag({
      sourceId: node.id,
      sourcePort: port.id,
      startX: startPt.x,
      startY: startPt.y,
      startDx: startPt.dx,
      startDy: startPt.dy,
      endX: startPt.x + startPt.dx * 16,
      endY: startPt.y + startPt.dy * 16,
      snapTargetId: null,
      snapPort: null,
      snapDx: 0,
      snapDy: 0,
      startClientX: e.clientX,
      startClientY: e.clientY,
      sticky: false,
      moved: false,
    });
  }

  function renderNodePorts(node: GraphNode, ports: PortConfig[], activeSnapPort?: PortId | null) {
    const portTitle =
      lang === 'ka'
        ? 'გადაიტანეთ ან დააჭირეთ სხვა ელემენტთან დასაკავშირებლად'
        : 'Drag or click to connect to another element';
    return ports.map((port) => {
      const isHovered =
        hoveredPort?.nodeId === node.id && hoveredPort?.portId === port.id;
      const isSnapPort = activeSnapPort === port.id;
      const style =
        node.shape === 'diamond' && port.ox !== undefined && port.oy !== undefined
          ? {
              left: `calc(50% + ${port.ox}px)`,
              top: `calc(50% + ${port.oy}px)`,
              transform: 'translate(-50%, -50%)',
            }
          : {
              left: `${port.px * 100}%`,
              top: `${port.py * 100}%`,
              transform: 'translate(-50%, -50%)',
            };
      return (
        <button
          key={port.id}
          type="button"
          data-port-id={port.id}
          style={style}
          onPointerEnter={() => handlePortPointerEnter(node, port)}
          onPointerLeave={() => {
            setHoveredPort((prev) =>
              prev && prev.nodeId === node.id && prev.portId === port.id ? null : prev
            );
          }}
          onPointerDown={(e) => handlePortPointerDown(e, node, port)}
          onClick={(e) => e.stopPropagation()}
          title={portTitle}
          aria-label={portTitle}
          className={`absolute w-3.5 h-3.5 rounded-full border-2 shadow-sm cursor-crosshair z-30 transition-all duration-100 ${
            isSnapPort
              ? 'bg-cyan-400 border-white scale-150 ring-4 ring-cyan-400/55'
              : isHovered
              ? 'bg-cyan-400 border-white scale-135 ring-4 ring-cyan-400/40'
              : 'bg-white dark:bg-[#0B1120] border-cyan-500 hover:bg-cyan-400 hover:border-white hover:scale-125 hover:ring-4 hover:ring-cyan-400/35'
          }`}
        />
      );
    });
  }

  useEffect(() => {
    if (!connectingDrag) return;

    function onWindowPointerMove(e: globalThis.PointerEvent) {
      const cur = connectingDragRef.current;
      if (!cur) return;
      const moveDist = Math.hypot(e.clientX - cur.startClientX, e.clientY - cur.startClientY);
      const moved = cur.moved || moveDist > 8;
      const snap = findSnapTarget(e.clientX, e.clientY, cur.sourceId);
      const cursorWorld = clientToWorld(e.clientX, e.clientY);

      setConnectingDrag({
        ...cur,
        moved,
        endX: snap ? snap.x : cursorWorld.x,
        endY: snap ? snap.y : cursorWorld.y,
        snapTargetId: snap ? snap.nodeId : null,
        snapPort: snap ? snap.portId : null,
        snapDx: snap ? snap.dx : 0,
        snapDy: snap ? snap.dy : 0,
      });
    }

    function onWindowPointerUp(e: globalThis.PointerEvent) {
      const cur = connectingDragRef.current;
      if (!cur) return;
      const snap = findSnapTarget(e.clientX, e.clientY, cur.sourceId);

      if (cur.moved) {
        if (snap) {
          createConnectionRef.current(cur.sourceId, snap.nodeId, cur.sourcePort, snap.portId);
        }
        setConnectingDrag(null);
        return;
      }

      if (cur.sticky) {
        if (snap) {
          createConnectionRef.current(cur.sourceId, snap.nodeId, cur.sourcePort, snap.portId);
        }
        setConnectingDrag(null);
        return;
      }

      // Single click on port without dragging -> keep line attached to cursor so user can move & click target
      setConnectingDrag({ ...cur, sticky: true });
    }

    window.addEventListener('pointermove', onWindowPointerMove);
    window.addEventListener('pointerup', onWindowPointerUp);
    return () => {
      window.removeEventListener('pointermove', onWindowPointerMove);
      window.removeEventListener('pointerup', onWindowPointerUp);
    };
  }, [Boolean(connectingDrag)]);

  function startPan(e: PointerEvent<HTMLElement>) {
    setIsPanning(true);
    try {
      canvasRef.current?.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    dragRef.current = {
      kind: 'pan',
      startClientX: e.clientX,
      startClientY: e.clientY,
      origPanX: pan.x,
      origPanY: pan.y,
      origPositions: new Map(),
      moved: false,
    };
  }

  function handleNodeContextMenu(e: MouseEvent<HTMLDivElement>, node: GraphNode) {
    e.preventDefault();
    e.stopPropagation();
    onSelectEdge(null);
    onSelectNodes([node.id]);

    const menuWidth = 280;
    const menuHeight = 256;
    const clampedX = Math.max(8, Math.min(e.clientX, window.innerWidth - menuWidth - 8));
    const clampedY = Math.max(8, Math.min(e.clientY, window.innerHeight - menuHeight - 8));
    setContextMenu({ nodeId: node.id, x: clampedX, y: clampedY });
  }

  function handleNodePointerDown(e: PointerEvent<HTMLDivElement>, node: GraphNode) {
    if (e.button === 2) {
      e.stopPropagation();
      return;
    }
    if (e.button === 1) {
      e.stopPropagation();
      startPan(e);
      return;
    }

    setContextMenu(null);
    e.stopPropagation();
    if (editingNodeId === node.id) return;

    if (connectingDragRef.current && connectingDragRef.current.sticky) {
      const active = connectingDragRef.current;
      if (active.sourceId !== node.id) {
        const snap = findSnapTarget(e.clientX, e.clientY, active.sourceId);
        const targetPort =
          snap && snap.nodeId === node.id ? snap.portId : active.snapTargetId === node.id && active.snapPort ? active.snapPort : undefined;
        createConnection(active.sourceId, node.id, active.sourcePort, targetPort);
      }
      setConnectingDrag(null);
      return;
    }

    if (connectMode) {
      if (!connectSourceId) {
        setConnectSourceId(node.id);
      } else {
        createConnection(connectSourceId, node.id);
        setConnectSourceId(null);
        setConnectMode(false);
      }
      return;
    }

    onSelectEdge(null);
    let activeIds = selectedNodeIds;
    if (e.shiftKey) {
      activeIds = selectedNodeIds.includes(node.id)
        ? selectedNodeIds.filter((id) => id !== node.id)
        : [...selectedNodeIds, node.id];
      onSelectNodes(activeIds);
    } else if (!selectedNodeIds.includes(node.id)) {
      activeIds = [node.id];
      onSelectNodes(activeIds);
    }

    if (node.locked) return;

    const origPositions = new Map<string, { x: number; y: number }>();
    for (const n of project.nodes) {
      if (activeIds.includes(n.id) && !n.locked) {
        origPositions.set(n.id, { x: n.x, y: n.y });
      }
    }

    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragRef.current = {
      kind: 'node',
      startClientX: e.clientX,
      startClientY: e.clientY,
      origPanX: pan.x,
      origPanY: pan.y,
      origPositions,
      moved: false,
    };
  }

  function handleCanvasPointerDown(e: PointerEvent<HTMLDivElement>) {
    setContextMenu(null);
    if (e.button === 2 || e.button === 1) {
      e.preventDefault();
      startPan(e);
      return;
    }

    if (e.target !== canvasRef.current && !(e.target as HTMLElement).dataset.canvasBg) return;
    if (connectingDragRef.current) {
      const active = connectingDragRef.current;
      const snap = findSnapTarget(e.clientX, e.clientY, active.sourceId);
      if (snap) {
        createConnection(active.sourceId, snap.nodeId, active.sourcePort, snap.portId);
      }
      setConnectingDrag(null);
      return;
    }
    onSelectEdge(null);
    if (!e.shiftKey) {
      onSelectNodes([]);
    }

    if (e.shiftKey) {
      const pt = clientToCanvas(e.clientX, e.clientY);
      setMarquee({ x1: pt.x, y1: pt.y, x2: pt.x, y2: pt.y });
      dragRef.current = {
        kind: 'marquee',
        startClientX: e.clientX,
        startClientY: e.clientY,
        origPanX: pan.x,
        origPanY: pan.y,
        origPositions: new Map(),
        moved: false,
      };
    } else {
      startPan(e);
    }
  }

  function handlePointerMove(e: PointerEvent<HTMLDivElement>) {
    const d = dragRef.current;
    if (!d.kind) return;

    if (d.kind === 'pan') {
      setPan({
        x: d.origPanX + (e.clientX - d.startClientX),
        y: d.origPanY + (e.clientY - d.startClientY),
      });
    } else if (d.kind === 'marquee' && marquee) {
      const pt = clientToCanvas(e.clientX, e.clientY);
      setMarquee({ ...marquee, x2: pt.x, y2: pt.y });
    } else if (d.kind === 'resize' && d.resizeNodeId) {
      const dx = ((e.clientX - d.startClientX) / zoom) * 2;
      const dy = ((e.clientY - d.startClientY) / zoom) * 2;
      d.moved = true;
      const nextW = Math.max(160, Math.round(((d.origWidth || 320) + dx) / 10) * 10);
      const nextH = Math.max(120, Math.round(((d.origHeight || 240) + dy) / 10) * 10);
      onLiveMoveNodes(
        project.nodes.map((n) =>
          n.id === d.resizeNodeId ? { ...n, width: nextW, height: nextH } : n
        )
      );
    } else if (d.kind === 'node') {
      const dx = (e.clientX - d.startClientX) / zoom;
      const dy = (e.clientY - d.startClientY) / zoom;
      if (Math.abs(dx) > 2 || Math.abs(dy) > 2) {
        d.moved = true;
      }
      const nextNodes = project.nodes.map((n) => {
        const orig = d.origPositions.get(n.id);
        if (!orig) return n;
        let nx = orig.x + dx;
        let ny = orig.y + dy;
        if (snapGrid) {
          nx = Math.round(nx / 20) * 20;
          ny = Math.round(ny / 20) * 20;
        }
        return { ...n, x: nx, y: ny };
      });
      onLiveMoveNodes(nextNodes);
    }
  }

  function handlePointerUp() {
    setIsPanning(false);
    const d = dragRef.current;
    if ((d.kind === 'node' || d.kind === 'resize') && d.moved) {
      onCommitGraph(project.nodes, project.edges);
    } else if (d.kind === 'marquee' && marquee) {
      const minX = Math.min(marquee.x1, marquee.x2);
      const maxX = Math.max(marquee.x1, marquee.x2);
      const minY = Math.min(marquee.y1, marquee.y2);
      const maxY = Math.max(marquee.y1, marquee.y2);
      const inside = project.nodes
        .filter((n) => n.x >= minX && n.x <= maxX && n.y >= minY && n.y <= maxY)
        .map((n) => n.id);
      onSelectNodes(inside);
      setMarquee(null);
    }
    dragRef.current.kind = null;
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    const raw = e.dataTransfer.getData('application/kvali-entity');
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw) as {
        icon: IconId;
        label: string;
        color: NodeColor;
        shape: NodeShape;
        entityType?: EntityType;
      };
      const pt = clientToCanvas(e.clientX, e.clientY);
      onDropNewEntity({
        ...parsed,
        x: snapGrid ? Math.round(pt.x / 20) * 20 : Math.round(pt.x),
        y: snapGrid ? Math.round(pt.y / 20) * 20 : Math.round(pt.y),
      });
    } catch {
      // ignore
    }
  }

  function fitToView() {
    if (project.nodes.length === 0 || !canvasRef.current) {
      setPan({ x: 40, y: 30 });
      setZoom(1);
      return;
    }
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const n of project.nodes) {
      minX = Math.min(minX, n.x - 110);
      minY = Math.min(minY, n.y - 70);
      maxX = Math.max(maxX, n.x + 110);
      maxY = Math.max(maxY, n.y + 70);
    }
    const rect = canvasRef.current.getBoundingClientRect();
    const graphW = Math.max(200, maxX - minX);
    const graphH = Math.max(200, maxY - minY);
    const scale = Math.min(1.15, Math.max(0.4, Math.min((rect.width - 80) / graphW, (rect.height - 80) / graphH)));
    setZoom(Number(scale.toFixed(2)));
    setPan({
      x: Math.round(rect.width / 2 - ((minX + maxX) / 2) * scale),
      y: Math.round(rect.height / 2 - ((minY + maxY) / 2) * scale),
    });
  }

  function resetView() {
    setPan({ x: 40, y: 30 });
    setZoom(1);
  }

  function zoomByStep(delta: number) {
    const nextZoom = Math.max(0.2, Math.min(3, Number((zoom + delta).toFixed(2))));
    if (nextZoom === zoom) return;
    const cx = canvasSize.width / 2;
    const cy = canvasSize.height / 2;
    const worldX = (cx - pan.x) / zoom;
    const worldY = (cy - pan.y) / zoom;
    setZoom(nextZoom);
    setPan({
      x: Math.round(cx - worldX * nextZoom),
      y: Math.round(cy - worldY * nextZoom),
    });
  }

  function duplicateSelected() {
    if (selectedNodeIds.length === 0) return;
    const selectedSet = new Set(selectedNodeIds);
    const clones: GraphNode[] = project.nodes
      .filter((n) => selectedSet.has(n.id))
      .map((n) => ({
        ...n,
        id: `n-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        label: `${n.label} (2)`,
        x: n.x + 40,
        y: n.y + 40,
        timestamp: new Date().toISOString(),
      }));
    onCommitGraph([...project.nodes, ...clones], project.edges);
    onSelectNodes(clones.map((c) => c.id));
  }

  function alignSelected(axis: 'left' | 'top') {
    if (selectedNodeIds.length < 2) return;
    const sel = project.nodes.filter((n) => selectedNodeIds.includes(n.id));
    const anchor =
      axis === 'left' ? Math.min(...sel.map((n) => n.x)) : Math.min(...sel.map((n) => n.y));
    const next = project.nodes.map((n) => {
      if (!selectedNodeIds.includes(n.id) || n.locked) return n;
      return axis === 'left' ? { ...n, x: anchor } : { ...n, y: anchor };
    });
    onCommitGraph(next, project.edges);
  }

  const lowerSearch = searchQuery.trim().toLowerCase();

  function nodeMatchesSearch(node: GraphNode): boolean {
    if (!lowerSearch) return true;
    const propsMatch = (node.properties || []).some(
      (p) => p.key.toLowerCase().includes(lowerSearch) || p.value.toLowerCase().includes(lowerSearch)
    );
    return (
      node.label.toLowerCase().includes(lowerSearch) ||
      (node.subtitle || '').toLowerCase().includes(lowerSearch) ||
      (node.richText || '').toLowerCase().includes(lowerSearch) ||
      (node.url || '').toLowerCase().includes(lowerSearch) ||
      (node.entityType || '').toLowerCase().includes(lowerSearch) ||
      propsMatch
    );
  }

  function toggleEntityTypeFilter(type: EntityType) {
    setHiddenEntityTypes((prev) => {
      const next = new Set(prev);
      if (next.has(type)) next.delete(type);
      else next.add(type);
      return next;
    });
  }

  const entityCounts = new Map<EntityType, number>();
  for (const n of project.nodes) {
    const tKey: EntityType = n.entityType || 'evidence';
    entityCounts.set(tKey, (entityCounts.get(tKey) || 0) + 1);
  }

  const visibleNodes = project.nodes.filter(
    (n) => !hiddenEntityTypes.has(n.entityType || 'evidence')
  );
  const visibleNodeIdSet = new Set(visibleNodes.map((n) => n.id));
  const visibleEdges = project.edges.filter(
    (e) => visibleNodeIdSet.has(e.source) && visibleNodeIdSet.has(e.target)
  );
  const searchMatchCount = lowerSearch
    ? visibleNodes.filter((n) => nodeMatchesSearch(n)).length
    : visibleNodes.length;

  const orderedNodes = [
    ...visibleNodes.filter((n) => n.shape === 'group'),
    ...visibleNodes.filter((n) => n.shape !== 'group'),
  ];

  // Degree centrality counts for "Highlight Key Nodes"
  const nodeDegreeMap = new Map<string, number>();
  for (const ed of project.edges) {
    nodeDegreeMap.set(ed.source, (nodeDegreeMap.get(ed.source) || 0) + 1);
    nodeDegreeMap.set(ed.target, (nodeDegreeMap.get(ed.target) || 0) + 1);
  }

  function displayText(text: string, entityType?: EntityType): string {
    return redactedMode ? maskSensitiveText(text, entityType) : text;
  }

  // Dynamic Minimap Geometry (Nodes + Current Viewport)
  const miniW = 196;
  const miniH = 112;
  const miniPad = 8;
  const viewWorldX = -pan.x / zoom;
  const viewWorldY = -pan.y / zoom;
  const viewWorldW = canvasSize.width / zoom;
  const viewWorldH = canvasSize.height / zoom;

  let bMinX = viewWorldX;
  let bMinY = viewWorldY;
  let bMaxX = viewWorldX + viewWorldW;
  let bMaxY = viewWorldY + viewWorldH;

  for (const n of visibleNodes) {
    const hw = (n.width || 228) / 2 + 80;
    const hh = (n.height || 90) / 2 + 60;
    bMinX = Math.min(bMinX, n.x - hw);
    bMinY = Math.min(bMinY, n.y - hh);
    bMaxX = Math.max(bMaxX, n.x + hw);
    bMaxY = Math.max(bMaxY, n.y + hh);
  }

  const miniScale = Math.min(
    (miniW - miniPad * 2) / Math.max(1, bMaxX - bMinX),
    (miniH - miniPad * 2) / Math.max(1, bMaxY - bMinY)
  );
  const miniOffX = (miniW - (bMaxX - bMinX) * miniScale) / 2 - bMinX * miniScale;
  const miniOffY = (miniH - (bMaxY - bMinY) * miniScale) / 2 - bMinY * miniScale;

  function panFromMinimapEvent(e: PointerEvent<SVGSVGElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const worldX = (mx - miniOffX) / miniScale;
    const worldY = (my - miniOffY) / miniScale;
    setPan({
      x: Math.round(canvasSize.width / 2 - worldX * zoom),
      y: Math.round(canvasSize.height / 2 - worldY * zoom),
    });
  }

  return (
    <div className="flex-1 flex flex-col min-w-0 h-[calc(100vh-6.75rem)]">
      {/* Canvas Toolbar */}
      <div className="bg-white dark:bg-[#1E293B] border-b border-slate-200 dark:border-[#334155] px-3 py-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setConnectMode((m) => !m);
              setConnectSourceId(null);
            }}
            title={connectMode ? t.cancelConnect : t.connect}
            className={`px-2.5 py-1.5 text-xs font-medium rounded-lg inline-flex items-center gap-1.5 border transition-colors whitespace-nowrap ${
              connectMode
                ? 'bg-blue-600 text-white border-blue-600'
                : 'border-slate-200 dark:border-[#334155] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            <Link2 className="w-3.5 h-3.5" />
            {connectMode ? t.cancelConnect : t.connect}
          </button>

          <div className="h-5 w-px bg-slate-200 dark:bg-[#334155] mx-0.5" />

          <button
            type="button"
            disabled={!canUndo}
            onClick={onUndo}
            title={t.undo}
            className="p-1.5 rounded-lg border border-slate-200 dark:border-[#334155] text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-35"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={!canRedo}
            onClick={onRedo}
            title={t.redo}
            className="p-1.5 rounded-lg border border-slate-200 dark:border-[#334155] text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-35"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>

          <div className="h-5 w-px bg-slate-200 dark:bg-[#334155] mx-0.5" />

          <button
            type="button"
            onClick={() => onCommitGraph(computeRadialLayout(project.nodes, project.edges), project.edges)}
            title={t.layoutRadial}
            className="px-2.5 py-1.5 text-xs font-medium border border-slate-200 dark:border-[#334155] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg inline-flex items-center gap-1 whitespace-nowrap"
          >
            <Network className="w-3.5 h-3.5" />
            {t.layoutRadial}
          </button>
          <button
            type="button"
            onClick={() => onCommitGraph(computeTreeLayout(project.nodes, project.edges), project.edges)}
            title={t.layoutTree}
            className="px-2.5 py-1.5 text-xs font-medium border border-slate-200 dark:border-[#334155] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg inline-flex items-center gap-1 whitespace-nowrap"
          >
            <GitFork className="w-3.5 h-3.5" />
            {t.layoutTree}
          </button>
          <button
            type="button"
            onClick={() => onCommitGraph(computeGridLayout(project.nodes), project.edges)}
            title={t.layoutGrid}
            className="px-2.5 py-1.5 text-xs font-medium border border-slate-200 dark:border-[#334155] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg inline-flex items-center gap-1 whitespace-nowrap"
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            {t.layoutGrid}
          </button>

          <button
            type="button"
            onClick={fitToView}
            title={t.fitView}
            className="px-2.5 py-1.5 text-xs font-medium border border-slate-200 dark:border-[#334155] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg inline-flex items-center gap-1 whitespace-nowrap"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            {t.fitView}
          </button>

          <button
            type="button"
            onClick={resetView}
            title={t.resetView}
            className="px-2.5 py-1.5 text-xs font-medium border border-slate-200 dark:border-[#334155] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg inline-flex items-center gap-1 whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {t.resetView}
          </button>

          <button
            type="button"
            onClick={() => {
              setSnapGrid((s) => !s);
              setShowGridBg((g) => !g);
            }}
            title={t.snapGrid}
            className={`p-1.5 rounded-lg border text-xs ${
              snapGrid
                ? 'bg-slate-100 dark:bg-[#0B1120] border-slate-300 dark:border-[#334155] text-slate-900 dark:text-white'
                : 'border-slate-200 dark:border-[#334155] text-slate-400'
            }`}
          >
            <Grid className="w-3.5 h-3.5" />
          </button>

          <div className="h-5 w-px bg-slate-200 dark:bg-[#334155] mx-0.5" />

          <button
            type="button"
            onClick={() => setHighlightKeyNodes((v) => !v)}
            aria-pressed={highlightKeyNodes}
            title={t.highlightKeyNodes}
            className={`px-2.5 py-1.5 text-xs font-medium rounded-lg inline-flex items-center gap-1.5 border transition-colors whitespace-nowrap ${
              highlightKeyNodes
                ? 'bg-indigo-600 text-white border-indigo-600'
                : 'border-slate-200 dark:border-[#334155] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            <TrendingUp className="w-3.5 h-3.5" />
            {t.highlightKeyNodes}
          </button>

          <button
            type="button"
            onClick={() => setRedactedMode((v) => !v)}
            aria-pressed={redactedMode}
            title={t.redactedMode}
            className={`px-2.5 py-1.5 text-xs font-medium rounded-lg inline-flex items-center gap-1.5 border transition-colors whitespace-nowrap ${
              redactedMode
                ? 'bg-amber-600 text-white border-amber-600'
                : 'border-slate-200 dark:border-[#334155] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            {redactedMode ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            {t.redactedMode}
          </button>

          {selectedNodeIds.length > 0 && (
            <>
              <div className="h-5 w-px bg-slate-200 dark:bg-[#334155] mx-0.5" />
              {selectedNodeIds.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => alignSelected('left')}
                    title={t.alignLeft}
                    className="p-1.5 rounded-lg border border-slate-200 dark:border-[#334155] text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    <AlignStartVertical className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => alignSelected('top')}
                    title={t.alignTop}
                    className="p-1.5 rounded-lg border border-slate-200 dark:border-[#334155] text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    <AlignStartHorizontal className="w-3.5 h-3.5" />
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={duplicateSelected}
                title={t.duplicateSelected}
                className="p-1.5 rounded-lg border border-slate-200 dark:border-[#334155] text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  const removeSet = new Set(selectedNodeIds);
                  onCommitGraph(
                    project.nodes.filter((n) => !removeSet.has(n.id)),
                    project.edges.filter((ed) => !removeSet.has(ed.source) && !removeSet.has(ed.target))
                  );
                  onSelectNodes([]);
                }}
                title={t.deleteSelected}
                className="p-1.5 rounded-lg border border-rose-300 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </>
          )}
        </div>

        {/* Stats */}
        <div className="flex items-center gap-2 text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
          <span>{visibleNodes.length}/{project.nodes.length} {t.nodesCount}</span>
          <span aria-hidden="true">·</span>
          <span>{visibleEdges.length} {t.edgesCount}</span>
          {selectedNodeIds.length > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-blue-500">
                {selectedNodeIds.length} {t.selectedCount}
              </span>
            </>
          )}
        </div>
      </div>

      {/* Compact Filter Bar: Live Search + Entity Type Toggle Pills */}
      <div className="bg-slate-50/90 dark:bg-[#0B1120]/95 border-b border-slate-200 dark:border-[#334155] px-3 py-1.5 flex flex-wrap items-center gap-2">
        <div className="relative w-48 sm:w-56 shrink-0">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t.searchCanvas}
            className="w-full h-7 pl-8 pr-14 bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-[#334155] rounded-lg text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          {lowerSearch && (
            <div className="absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center gap-1">
              <span className="text-[10px] font-mono text-cyan-600 dark:text-cyan-400 tabular-nums">
                {searchMatchCount}
              </span>
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                title={lang === 'ka' ? 'ძიების გასუფთავება' : 'Clear search'}
                className="p-0.5 text-slate-400 hover:text-slate-200 rounded"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          )}
        </div>

        <div className="h-4 w-px bg-slate-200 dark:bg-[#334155] hidden sm:block" />

        <div
          className="flex flex-wrap items-center gap-1 flex-1 min-w-0"
          role="group"
          aria-label={lang === 'ka' ? 'ელემენტების ფილტრი' : 'Entity type visibility filters'}
        >
          {OSINT_ENTITY_TYPES.map((item) => {
            const count = entityCounts.get(item.type) || 0;
            const isVisible = !hiddenEntityTypes.has(item.type);
            const tok = COLOR_TOKENS[item.color];
            const shortLabel = (lang === 'ka' ? item.labelKa : item.labelEn).split('/')[0].trim();

            return (
              <button
                key={item.type}
                type="button"
                onClick={() => toggleEntityTypeFilter(item.type)}
                aria-pressed={isVisible}
                title={
                  isVisible
                    ? lang === 'ka'
                      ? `${shortLabel} — დამალვა`
                      : `Hide ${shortLabel}`
                    : lang === 'ka'
                    ? `${shortLabel} — ჩვენება`
                    : `Show ${shortLabel}`
                }
                style={isVisible ? { borderColor: `${tok.hex}66` } : undefined}
                className={`h-7 px-2 rounded-full border text-[11px] font-medium inline-flex items-center gap-1.5 transition-all whitespace-nowrap ${
                  isVisible
                    ? 'bg-white dark:bg-[#1E293B] text-slate-700 dark:text-slate-100 hover:brightness-105'
                    : 'bg-slate-100/60 dark:bg-[#0B1120] border-slate-200 dark:border-[#334155] text-slate-400 opacity-45 line-through'
                }`}
              >
                <GraphIcon id={item.icon} className={`w-3 h-3 shrink-0 ${isVisible ? tok.iconText : 'text-slate-500'}`} />
                <span>{shortLabel}</span>
                {count > 0 && (
                  <span className="text-[10px] font-mono tabular-nums text-slate-400">
                    {count}
                  </span>
                )}
              </button>
            );
          })}

          {(hiddenEntityTypes.size > 0 || Boolean(lowerSearch)) && (
            <button
              type="button"
              onClick={() => {
                setHiddenEntityTypes(new Set());
                setSearchQuery('');
              }}
              className="h-7 px-2 rounded-full border border-blue-500/40 bg-blue-500/10 text-blue-600 dark:text-blue-400 text-[11px] font-medium hover:bg-blue-500/20 whitespace-nowrap"
            >
              {lang === 'ka' ? 'ყველას ჩვენება' : 'Show All'}
            </button>
          )}
        </div>
      </div>

      {/* Connect Mode Relationship Label Bar */}
      {connectMode && (
        <div className="bg-blue-50 dark:bg-[#0B1120] border-b border-blue-200 dark:border-blue-900/60 px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-blue-900 dark:text-blue-200">
          <span className="font-medium">{t.connectPrompt}</span>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              {lang === 'ka' ? 'კავშირი:' : 'Relation:'}
            </span>
            <input
              type="text"
              value={pendingRelationLabel}
              onChange={(e) => setPendingRelationLabel(e.target.value)}
              className="h-7 px-2 bg-white dark:bg-[#1E293B] border border-slate-300 dark:border-[#334155] rounded text-xs font-mono text-slate-900 dark:text-white w-36"
            />
            {(lang === 'ka'
              ? ['ფლობს', 'მუშაობს', 'დაკავშირებულია', 'ელფოსტა', 'მიემართება_IP']
              : ['owns', 'works_at', 'associated_with', 'linked_email', 'resolves_to']
            ).map((rel) => (
              <button
                key={rel}
                type="button"
                onClick={() => setPendingRelationLabel(rel)}
                className={`px-2 py-0.5 text-[10px] font-mono rounded border ${
                  pendingRelationLabel === rel
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'border-slate-300 dark:border-[#334155] text-slate-600 dark:text-slate-300'
                }`}
              >
                {rel}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Interactive Infinite Viewport */}
      <div
        ref={canvasRef}
        data-canvas-bg="true"
        onContextMenu={(e) => e.preventDefault()}
        onPointerDown={handleCanvasPointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onDragOver={(e) => e.preventDefault()}
        onDrop={handleDrop}
        className={`relative flex-1 bg-slate-50 dark:bg-[#0B1120] overflow-hidden select-none ${
          isPanning ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        {showGridBg && (
          <div
            data-canvas-bg="true"
            className="absolute inset-0 pointer-events-none opacity-45 dark:opacity-25"
            style={{
              backgroundImage: 'radial-gradient(circle, #64748b 1px, transparent 1px)',
              backgroundSize: `${20 * zoom}px ${20 * zoom}px`,
              backgroundPosition: `${pan.x}px ${pan.y}px`,
            }}
          />
        )}

        {redactedMode && (
          <div
            role="status"
            className="absolute top-3 left-3 z-20 px-2.5 py-1.5 rounded-lg bg-amber-600/95 text-white text-[11px] font-medium shadow-md inline-flex items-center gap-1.5 pointer-events-none"
          >
            <EyeOff className="w-3.5 h-3.5 shrink-0" />
            <span>{t.redactedActive}</span>
          </div>
        )}

        {connectingDrag && (
          <div
            role="status"
            className="absolute top-3 left-1/2 -translate-x-1/2 z-30 px-3 py-1.5 rounded-full bg-cyan-600/95 text-white text-[11px] font-medium shadow-lg inline-flex items-center gap-1.5 pointer-events-none whitespace-nowrap"
          >
            <Link2 className="w-3.5 h-3.5 shrink-0" />
            <span>
              {lang === 'ka'
                ? 'მიიტანეთ ხაზი სხვა ელემენტთან დასაკავშირებლად · Esc გასაუქმებლად'
                : 'Bring the line to another element to connect · Esc to cancel'}
            </span>
          </div>
        )}

        {/* Transformed Graph Layer */}
        <div
          className="absolute inset-0 origin-top-left"
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
          }}
        >
          {/* SVG Edges */}
          <svg className="absolute inset-0 w-[4000px] h-[3000px] overflow-visible pointer-events-none">
            <defs>
              {Object.entries(COLOR_TOKENS).map(([key, tok]) => (
                <marker
                  key={key}
                  id={`arrow-${key}`}
                  viewBox="0 0 10 10"
                  refX="9"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill={tok.hex} />
                </marker>
              ))}
              <marker
                id="arrow-connect-preview"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#22d3ee" />
              </marker>
            </defs>

            {visibleEdges.map((edge) => {
              const src = visibleNodes.find((n) => n.id === edge.source);
              const dst = visibleNodes.find((n) => n.id === edge.target);
              if (!src || !dst) return null;
              const srcSize = getMeasuredNodeSize(src);
              const dstSize = getMeasuredNodeSize(dst);
              const srcScale = getNodeHubScale(src.id);
              const dstScale = getNodeHubScale(dst.id);
              const fallbackPorts =
                !edge.sourcePort || !edge.targetPort
                  ? pickNearestFacingPorts(src, dst, srcSize, dstSize, srcScale, dstScale)
                  : null;
              const srcAnchor = computePortAnchorWorld(
                src,
                edge.sourcePort || fallbackPorts!.sourcePort,
                srcSize,
                srcScale
              );
              const dstAnchor = computePortAnchorWorld(
                dst,
                edge.targetPort || fallbackPorts!.targetPort,
                dstSize,
                dstScale
              );
              const { d, labelX, labelY } = getAnchoredEdgePath(
                srcAnchor.x,
                srcAnchor.y,
                srcAnchor.dx,
                srcAnchor.dy,
                dstAnchor.x,
                dstAnchor.y,
                dstAnchor.dx,
                dstAnchor.dy,
                edge.curve
              );
              const stroke = COLOR_TOKENS[edge.color].hex;
              const isSelected = selectedEdgeId === edge.id;
              const edgeDimmed = lowerSearch && !nodeMatchesSearch(src) && !nodeMatchesSearch(dst);
              const dashArray =
                edge.style === 'dashed' ? '7 5' : edge.style === 'dotted' ? '2 5' : undefined;

              return (
                <g key={edge.id} className="pointer-events-auto cursor-pointer">
                  <path
                    d={d}
                    fill="none"
                    stroke="transparent"
                    strokeWidth={14}
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectEdge(edge.id);
                      onSelectNodes([]);
                    }}
                    onDoubleClick={(e) => {
                      e.stopPropagation();
                      setEditingEdgeId(edge.id);
                      setEditingEdgeValue(edge.relation);
                    }}
                  />
                  <path
                    d={d}
                    fill="none"
                    stroke={stroke}
                    strokeWidth={isSelected ? edge.thickness + 1.5 : edge.thickness}
                    strokeOpacity={isSelected ? 1 : edgeDimmed ? 0.18 : 0.78}
                    strokeDasharray={dashArray}
                    markerEnd={
                      edge.direction === 'directed' || edge.direction === 'bidirectional'
                        ? `url(#arrow-${edge.color})`
                        : undefined
                    }
                    markerStart={
                      edge.direction === 'bidirectional' ? `url(#arrow-${edge.color})` : undefined
                    }
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectEdge(edge.id);
                      onSelectNodes([]);
                    }}
                  />
                  <g
                    transform={`translate(${labelX}, ${labelY})`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectEdge(edge.id);
                      onSelectNodes([]);
                    }}
                    onDoubleClick={(e) => {
                      e.stopPropagation();
                      setEditingEdgeId(edge.id);
                      setEditingEdgeValue(edge.relation);
                    }}
                  >
                    <rect
                      x={-Math.max(38, edge.relation.length * 3.6 + 10)}
                      y={-11}
                      width={Math.max(76, edge.relation.length * 7.2 + 20)}
                      height={20}
                      rx={6}
                      className={
                        isSelected
                          ? 'fill-blue-600'
                          : 'fill-white/95 dark:fill-[#1E293B] stroke-slate-200 dark:stroke-[#334155]'
                      }
                      strokeWidth={1}
                    />
                    <text
                      x={0}
                      y={3}
                      textAnchor="middle"
                      className={`text-[10px] font-mono ${
                        isSelected ? 'fill-white font-semibold' : 'fill-slate-600 dark:fill-slate-200'
                      }`}
                    >
                      {edge.relation}
                    </text>
                  </g>
                  {isSelected && (
                    <g className="pointer-events-none">
                      <circle
                        cx={srcAnchor.x}
                        cy={srcAnchor.y}
                        r={4.5}
                        fill={stroke}
                        stroke="#ffffff"
                        strokeWidth={1.5}
                      />
                      <circle
                        cx={dstAnchor.x}
                        cy={dstAnchor.y}
                        r={4.5}
                        fill={stroke}
                        stroke="#ffffff"
                        strokeWidth={1.5}
                      />
                    </g>
                  )}
                </g>
              );
            })}

            {hoveredPort && !connectingDrag && (() => {
              const ex = hoveredPort.x + hoveredPort.dx * 34;
              const ey = hoveredPort.y + hoveredPort.dy * 34;
              return (
                <g className="pointer-events-none">
                  <line
                    x1={hoveredPort.x}
                    y1={hoveredPort.y}
                    x2={ex}
                    y2={ey}
                    stroke="#22d3ee"
                    strokeWidth={2.5}
                    strokeDasharray="5 4"
                    markerEnd="url(#arrow-connect-preview)"
                  />
                </g>
              );
            })()}

            {connectingDrag && (() => {
              const isSnapped = Boolean(connectingDrag.snapTargetId);
              const { d } = getPortBezierPath(
                connectingDrag.startX,
                connectingDrag.startY,
                connectingDrag.startDx,
                connectingDrag.startDy,
                connectingDrag.endX,
                connectingDrag.endY,
                connectingDrag.snapDx,
                connectingDrag.snapDy
              );
              return (
                <g className="pointer-events-none">
                  <path
                    d={d}
                    fill="none"
                    stroke="#06b6d4"
                    strokeOpacity={isSnapped ? 0.35 : 0.18}
                    strokeWidth={isSnapped ? 8 : 5}
                    strokeLinecap="round"
                  />
                  <path
                    d={d}
                    fill="none"
                    stroke="#22d3ee"
                    strokeWidth={isSnapped ? 3 : 2.25}
                    strokeDasharray={isSnapped ? undefined : '6 5'}
                    strokeLinecap="round"
                    markerEnd="url(#arrow-connect-preview)"
                  />
                  <circle
                    cx={connectingDrag.startX}
                    cy={connectingDrag.startY}
                    r={4}
                    fill="#22d3ee"
                  />
                  {isSnapped && (
                    <circle
                      cx={connectingDrag.endX}
                      cy={connectingDrag.endY}
                      r={6}
                      fill="#0b1120"
                      stroke="#22d3ee"
                      strokeWidth={2.5}
                    />
                  )}
                </g>
              );
            })()}

            {marquee && (
              <rect
                x={Math.min(marquee.x1, marquee.x2)}
                y={Math.min(marquee.y1, marquee.y2)}
                width={Math.abs(marquee.x2 - marquee.x1)}
                height={Math.abs(marquee.y2 - marquee.y1)}
                fill="#3b82f6"
                fillOpacity={0.12}
                stroke="#3b82f6"
                strokeDasharray="4 3"
                strokeWidth={1.5}
              />
            )}
          </svg>

          {editingEdgeId && (() => {
            const edge = project.edges.find((ed) => ed.id === editingEdgeId);
            const src = edge ? project.nodes.find((n) => n.id === edge.source) : null;
            const dst = edge ? project.nodes.find((n) => n.id === edge.target) : null;
            if (!edge || !src || !dst) return null;
            const srcSize = getMeasuredNodeSize(src);
            const dstSize = getMeasuredNodeSize(dst);
            const srcScale = getNodeHubScale(src.id);
            const dstScale = getNodeHubScale(dst.id);
            const fallbackPorts =
              !edge.sourcePort || !edge.targetPort
                ? pickNearestFacingPorts(src, dst, srcSize, dstSize, srcScale, dstScale)
                : null;
            const srcAnchor = computePortAnchorWorld(
              src,
              edge.sourcePort || fallbackPorts!.sourcePort,
              srcSize,
              srcScale
            );
            const dstAnchor = computePortAnchorWorld(
              dst,
              edge.targetPort || fallbackPorts!.targetPort,
              dstSize,
              dstScale
            );
            const { labelX, labelY } = getAnchoredEdgePath(
              srcAnchor.x,
              srcAnchor.y,
              srcAnchor.dx,
              srcAnchor.dy,
              dstAnchor.x,
              dstAnchor.y,
              dstAnchor.dx,
              dstAnchor.dy,
              edge.curve
            );
            return (
              <input
                autoFocus
                type="text"
                value={editingEdgeValue}
                onChange={(e) => setEditingEdgeValue(e.target.value)}
                onBlur={() => {
                  onCommitGraph(
                    project.nodes,
                    project.edges.map((ed) =>
                      ed.id === editingEdgeId ? { ...ed, relation: editingEdgeValue.trim() || ed.relation } : ed
                    )
                  );
                  setEditingEdgeId(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
                }}
                style={{ left: `${labelX}px`, top: `${labelY}px`, transform: 'translate(-50%, -50%)' }}
                className="absolute z-30 h-7 px-2 bg-white dark:bg-[#1E293B] border border-blue-500 rounded text-xs font-mono text-center shadow-sm focus:outline-none"
              />
            );
          })()}

          {/* Nodes Layer */}
          {orderedNodes.map((node) => {
            const colorTok = COLOR_TOKENS[node.color] || COLOR_TOKENS.slate;
            const typePreset = getEntityPreset(node.entityType);
            const badgeTok = node.entityType ? COLOR_TOKENS[typePreset.color] : colorTok;
            const isSelected =
              selectedNodeIds.includes(node.id) ||
              connectSourceId === node.id ||
              connectingDrag?.sourceId === node.id;
            const isSnapTarget = connectingDrag?.snapTargetId === node.id;
            const matchesSearch = nodeMatchesSearch(node);
            const highlighted = Boolean(lowerSearch) && matchesSearch;
            const dimmed = Boolean(lowerSearch) && !matchesSearch;

            const confidence = node.confidence || 'Medium';
            const isUnverified = node.verificationStatus === 'Unverified';
            const unverifiedLabel = lang === 'ka' ? 'დაუმოწმებელი' : 'Unverified';
            const degree = nodeDegreeMap.get(node.id) || 0;
            const hubScale = highlightKeyNodes
              ? Number((1 + Math.min(0.28, degree * 0.055)).toFixed(3))
              : 1;
            const isHub = highlightKeyNodes && degree >= 2;

            const confDotBg =
              confidence === 'High'
                ? 'bg-emerald-500'
                : confidence === 'Low'
                ? 'bg-rose-500'
                : 'bg-amber-500';
            const confDotTitle = `${lang === 'ka' ? 'სანდოობა' : 'Confidence'}: ${formatConfidence(
              confidence,
              lang
            )}${isUnverified ? ` · ${unverifiedLabel}` : ''}`;

            if (node.shape === 'group') {
              const w = node.width || 320;
              const h = node.height || 240;
              return (
                <div
                  key={node.id}
                  data-node-id={node.id}
                  onPointerDown={(e) => handleNodePointerDown(e, node)}
                  onContextMenu={(e) => handleNodeContextMenu(e, node)}
                  onDoubleClick={(e) => {
                    e.stopPropagation();
                    setEditingNodeId(node.id);
                    setEditingNodeValue(node.label);
                  }}
                  style={{
                    left: `${node.x}px`,
                    top: `${node.y}px`,
                    width: `${w}px`,
                    height: `${h}px`,
                    transform: 'translate(-50%, -50%)',
                    borderColor: isSnapTarget ? '#22d3ee' : colorTok.hex,
                  }}
                  className={`absolute rounded-2xl border-2 border-dashed bg-white/40 dark:bg-[#1E293B]/30 transition-opacity cursor-pointer ${
                    isSnapTarget
                      ? 'ring-4 ring-cyan-400/60'
                      : isSelected
                      ? 'ring-2 ring-blue-500/50'
                      : highlighted
                      ? 'ring-2 ring-cyan-400/80'
                      : ''
                  } ${dimmed ? 'opacity-25' : 'opacity-100'}`}
                >
                  <span
                    title={confDotTitle}
                    aria-label={confDotTitle}
                    className={`absolute top-2.5 right-2.5 w-2.5 h-2.5 rounded-full ${confDotBg} ring-2 ring-white dark:ring-[#1E293B]`}
                  />
                  <div className="px-3.5 py-2 pr-7 flex items-center gap-2">
                    <span
                      style={{ borderColor: badgeTok.hex }}
                      className={`w-6 h-6 rounded-full ${badgeTok.softBg} border flex items-center justify-center shrink-0`}
                    >
                      <GraphIcon id={node.icon} className={`w-3.5 h-3.5 ${badgeTok.iconText}`} />
                    </span>
                    {editingNodeId === node.id ? (
                      <input
                        autoFocus
                        value={editingNodeValue}
                        onChange={(e) => setEditingNodeValue(e.target.value)}
                        onBlur={() => {
                          onCommitGraph(
                            project.nodes.map((n) =>
                              n.id === node.id ? { ...n, label: editingNodeValue.trim() || n.label } : n
                            ),
                            project.edges
                          );
                          setEditingNodeId(null);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
                        }}
                        className="bg-white dark:bg-[#0B1120] px-1.5 py-0.5 rounded border border-blue-500 text-xs font-semibold"
                      />
                    ) : (
                      <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
                        {displayText(node.label, node.entityType)}
                      </span>
                    )}
                  </div>
                  {isSelected && (
                    <div
                      onPointerDown={(e) => {
                        if (e.button !== 0) return;
                        e.stopPropagation();
                        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
                        dragRef.current = {
                          kind: 'resize',
                          startClientX: e.clientX,
                          startClientY: e.clientY,
                          origPanX: pan.x,
                          origPanY: pan.y,
                          origPositions: new Map(),
                          resizeNodeId: node.id,
                          origWidth: w,
                          origHeight: h,
                          moved: false,
                        };
                      }}
                      title={lang === 'ka' ? 'ჩარჩოს ზომის შეცვლა' : 'Resize Cluster'}
                      className="absolute bottom-1.5 right-1.5 w-3.5 h-3.5 rounded-sm bg-blue-500 cursor-nwse-resize"
                    />
                  )}
                  {(isSelected || isSnapTarget) && !connectMode && renderNodePorts(node, CARD_PORTS, isSnapTarget ? connectingDrag?.snapPort : null)}
                </div>
              );
            }

            if (node.shape === 'circle') {
              return (
                <div
                  key={node.id}
                  data-node-id={node.id}
                  onPointerDown={(e) => handleNodePointerDown(e, node)}
                  onContextMenu={(e) => handleNodeContextMenu(e, node)}
                  onDoubleClick={(e) => {
                    e.stopPropagation();
                    setEditingNodeId(node.id);
                    setEditingNodeValue(node.label);
                  }}
                  style={{
                    left: `${node.x}px`,
                    top: `${node.y}px`,
                    transform: `translate(-50%, -50%) scale(${hubScale})`,
                  }}
                  className={`absolute flex flex-col items-center gap-1.5 cursor-pointer group transition-transform duration-150 ${
                    dimmed ? 'opacity-25' : 'opacity-100'
                  } ${isHub ? 'z-20' : ''}`}
                >
                  <div
                    style={{ borderColor: isSnapTarget ? '#22d3ee' : isSelected ? '#3B82F6' : badgeTok.hex }}
                    className={`relative w-14 h-14 rounded-full bg-white dark:bg-[#1E293B] border-2 flex items-center justify-center shadow-xs transition-transform ${
                      isSnapTarget
                        ? 'ring-4 ring-cyan-400/65 scale-110'
                        : isSelected
                        ? 'ring-4 ring-blue-500/25 scale-105'
                        : highlighted
                        ? 'ring-4 ring-cyan-400/60 scale-105'
                        : isHub
                        ? 'ring-4 ring-indigo-500/30'
                        : 'group-hover:scale-105'
                    }`}
                  >
                    <span
                      className={`w-10 h-10 rounded-full ${badgeTok.softBg} flex items-center justify-center`}
                    >
                      <GraphIcon id={node.icon} className={`w-5 h-5 ${badgeTok.iconText}`} />
                    </span>
                    <span
                      title={confDotTitle}
                      aria-label={confDotTitle}
                      className={`absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full ${confDotBg} ring-2 ring-white dark:ring-[#0B1120]`}
                    />
                    {highlightKeyNodes && degree > 0 && (
                      <span className="absolute -bottom-1 -right-1 px-1 rounded bg-indigo-600 text-white text-[9px] font-mono leading-tight ring-1 ring-white dark:ring-[#0B1120]">
                        ×{degree}
                      </span>
                    )}
                    {isUnverified && (
                      <span
                        title={unverifiedLabel}
                        className="absolute -top-1 -left-1 w-4 h-4 rounded-full bg-amber-500 text-white flex items-center justify-center ring-2 ring-white dark:ring-[#0B1120]"
                      >
                        <ShieldAlert className="w-2.5 h-2.5" />
                      </span>
                    )}
                    {(isSelected || isSnapTarget) && !connectMode && renderNodePorts(node, CIRCLE_PORTS, isSnapTarget ? connectingDrag?.snapPort : null)}
                  </div>
                  <span className="px-2 py-0.5 rounded bg-white/95 dark:bg-[#1E293B]/95 border border-slate-200 dark:border-[#334155] text-xs font-semibold text-slate-900 dark:text-white max-w-[165px] truncate">
                    {displayText(node.label, node.entityType)}
                  </span>
                </div>
              );
            }

            if (node.shape === 'diamond') {
              return (
                <div
                  key={node.id}
                  data-node-id={node.id}
                  onPointerDown={(e) => handleNodePointerDown(e, node)}
                  onContextMenu={(e) => handleNodeContextMenu(e, node)}
                  onDoubleClick={(e) => {
                    e.stopPropagation();
                    setEditingNodeId(node.id);
                    setEditingNodeValue(node.label);
                  }}
                  style={{
                    left: `${node.x}px`,
                    top: `${node.y}px`,
                    transform: `translate(-50%, -50%) scale(${hubScale})`,
                  }}
                  className={`absolute flex flex-col items-center cursor-pointer group transition-transform duration-150 ${
                    dimmed ? 'opacity-25' : 'opacity-100'
                  } ${isHub ? 'z-20' : ''}`}
                >
                  <div className="relative">
                    <div
                      style={{ borderColor: isSnapTarget ? '#22d3ee' : isSelected ? '#3B82F6' : badgeTok.hex }}
                      className={`w-16 h-16 rotate-45 rounded-lg bg-white dark:bg-[#1E293B] border-2 flex items-center justify-center shadow-xs ${
                        isSnapTarget
                          ? 'ring-4 ring-cyan-400/65'
                          : isSelected
                          ? 'ring-4 ring-blue-500/25'
                          : highlighted
                          ? 'ring-4 ring-cyan-400/60'
                          : isHub
                          ? 'ring-4 ring-indigo-500/30'
                          : ''
                      }`}
                    >
                      <div className="-rotate-45">
                        <span
                          style={{ borderColor: badgeTok.hex }}
                          className={`w-9 h-9 rounded-full ${badgeTok.softBg} border flex items-center justify-center`}
                        >
                          <GraphIcon id={node.icon} className={`w-4 h-4 ${badgeTok.iconText}`} />
                        </span>
                      </div>
                    </div>
                    <span
                      title={confDotTitle}
                      aria-label={confDotTitle}
                      className={`absolute -top-1 right-0 w-2.5 h-2.5 rounded-full ${confDotBg} ring-2 ring-white dark:ring-[#0B1120]`}
                    />
                    {highlightKeyNodes && degree > 0 && (
                      <span className="absolute -bottom-1 -right-1 px-1 rounded bg-indigo-600 text-white text-[9px] font-mono leading-tight ring-1 ring-white dark:ring-[#0B1120]">
                        ×{degree}
                      </span>
                    )}
                    {isUnverified && (
                      <span
                        title={unverifiedLabel}
                        className="absolute -top-1 -left-1 w-4 h-4 rounded-full bg-amber-500 text-white flex items-center justify-center ring-2 ring-white dark:ring-[#0B1120]"
                      >
                        <ShieldAlert className="w-2.5 h-2.5" />
                      </span>
                    )}
                    {(isSelected || isSnapTarget) && !connectMode && renderNodePorts(node, DIAMOND_PORTS, isSnapTarget ? connectingDrag?.snapPort : null)}
                  </div>
                  <span className="mt-3 px-2 py-0.5 rounded bg-white/95 dark:bg-[#1E293B]/95 border border-slate-200 dark:border-[#334155] text-xs font-semibold text-slate-900 dark:text-white max-w-[175px] truncate">
                    {displayText(node.label, node.entityType)}
                  </span>
                </div>
              );
            }

            if (node.shape === 'note') {
              const w = node.width || 240;
              return (
                <div
                  key={node.id}
                  data-node-id={node.id}
                  onPointerDown={(e) => handleNodePointerDown(e, node)}
                  onContextMenu={(e) => handleNodeContextMenu(e, node)}
                  onDoubleClick={(e) => {
                    e.stopPropagation();
                    setEditingNodeId(node.id);
                    setEditingNodeValue(node.label);
                  }}
                  style={{
                    left: `${node.x}px`,
                    top: `${node.y}px`,
                    width: `${w}px`,
                    transform: `translate(-50%, -50%) scale(${hubScale})`,
                  }}
                  className={`absolute rounded-xl bg-amber-50/95 dark:bg-[#1E293B] border p-3 shadow-xs cursor-pointer space-y-2 transition-transform duration-150 ${
                    isSnapTarget
                      ? 'border-cyan-400 ring-4 ring-cyan-400/60 z-30'
                      : isSelected
                      ? 'border-blue-500 ring-2 ring-blue-500/25 z-20'
                      : highlighted
                      ? 'border-cyan-400 ring-2 ring-cyan-400/50 z-20'
                      : isHub
                      ? 'border-indigo-500/70 ring-2 ring-indigo-500/25 z-20'
                      : 'border-amber-200 dark:border-[#334155] z-10'
                  } ${dimmed ? 'opacity-25' : 'opacity-100'}`}
                >
                  <span
                    title={confDotTitle}
                    aria-label={confDotTitle}
                    className={`absolute top-2.5 right-2.5 w-2.5 h-2.5 rounded-full ${confDotBg} ring-2 ring-amber-50 dark:ring-[#1E293B]`}
                  />
                  <div className="flex items-center gap-2 pr-4 pb-1.5 border-b border-amber-200/70 dark:border-[#334155]">
                    <span
                      style={{ borderColor: badgeTok.hex }}
                      className={`w-6 h-6 rounded-full ${badgeTok.softBg} border flex items-center justify-center shrink-0`}
                    >
                      <GraphIcon id={node.icon} className={`w-3.5 h-3.5 ${badgeTok.iconText}`} />
                    </span>
                    <span className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                      {displayText(node.label, node.entityType)}
                    </span>
                  </div>
                  {isUnverified && (
                    <div className="inline-flex items-center gap-1 text-[10px] font-mono text-amber-700 dark:text-amber-400">
                      <ShieldAlert className="w-3 h-3 shrink-0" />
                      <span>{unverifiedLabel}</span>
                    </div>
                  )}
                  <div className="max-h-36 overflow-y-auto">
                    {node.richText ? (
                      <RichTextPreview content={displayText(node.richText)} compact />
                    ) : (
                      <span className="text-[11px] text-slate-400 italic">
                        {lang === 'ka' ? 'ტექსტი იწერება ინსპექტორში...' : 'Add evidence notes in Inspector...'}
                      </span>
                    )}
                  </div>
                  {highlightKeyNodes && degree > 0 && (
                    <span className="absolute -bottom-2 right-2 px-1.5 py-0.5 rounded bg-indigo-600 text-white text-[9px] font-mono leading-none shadow-xs">
                      ×{degree}
                    </span>
                  )}
                  {(isSelected || isSnapTarget) && !connectMode && renderNodePorts(node, CARD_PORTS, isSnapTarget ? connectingDrag?.snapPort : null)}
                </div>
              );
            }

            // Standard Rich OSINT Entity Card
            const confColor =
              confidence === 'High'
                ? 'text-emerald-600 dark:text-emerald-400'
                : confidence === 'Low'
                ? 'text-rose-600 dark:text-rose-400'
                : 'text-amber-600 dark:text-amber-400';

            return (
              <div
                key={node.id}
                data-node-id={node.id}
                onPointerDown={(e) => handleNodePointerDown(e, node)}
                onContextMenu={(e) => handleNodeContextMenu(e, node)}
                onDoubleClick={(e) => {
                  e.stopPropagation();
                  setEditingNodeId(node.id);
                  setEditingNodeValue(node.label);
                }}
                style={{
                  left: `${node.x}px`,
                  top: `${node.y}px`,
                  transform: `translate(-50%, -50%) scale(${hubScale})`,
                }}
                className={`absolute w-[228px] rounded-xl bg-white dark:bg-[#1E293B] border transition-transform duration-150 cursor-pointer p-3 space-y-2 ${
                  isSnapTarget
                    ? 'border-cyan-400 ring-4 ring-cyan-400/60 shadow-lg z-30'
                    : isSelected
                    ? 'border-blue-500 ring-2 ring-blue-500/30 shadow-sm z-20'
                    : highlighted
                    ? 'border-cyan-400 ring-2 ring-cyan-400/55 shadow-md z-20'
                    : isHub
                    ? 'border-indigo-500/70 ring-2 ring-indigo-500/25 shadow-md z-20'
                    : 'border-slate-200 dark:border-[#334155] hover:border-slate-400 dark:hover:border-slate-500 z-10'
                } ${dimmed ? 'opacity-25' : 'opacity-100'}`}
              >
                {/* Corner Confidence Indicator Dot */}
                <span
                  title={confDotTitle}
                  aria-label={confDotTitle}
                  className={`absolute top-2.5 right-2.5 w-2.5 h-2.5 rounded-full ${confDotBg} ring-2 ring-white dark:ring-[#1E293B]`}
                />

                {/* Hub Degree Indicator when Highlight Key Nodes is active */}
                {highlightKeyNodes && degree > 0 && (
                  <span
                    title={lang === 'ka' ? `${degree} კავშირი` : `${degree} connected edges`}
                    className="absolute -bottom-2 right-2 px-1.5 py-0.5 rounded bg-indigo-600 text-white text-[9px] font-mono leading-none shadow-xs"
                  >
                    ×{degree}
                  </span>
                )}

                {/* Entity Header */}
                <div className="flex items-start gap-2.5 pr-4">
                  {node.imageUrl ? (
                    <div className="relative shrink-0">
                      <img
                        src={node.imageUrl}
                        alt={displayText(node.label, node.entityType)}
                        referrerPolicy="no-referrer"
                        style={{ borderColor: badgeTok.hex }}
                        className="w-9 h-9 rounded-full object-cover border-2"
                      />
                      <span
                        style={{ borderColor: badgeTok.hex }}
                        className={`absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full ${badgeTok.softBg} border flex items-center justify-center`}
                      >
                        <GraphIcon id={node.icon} className={`w-2.5 h-2.5 ${badgeTok.iconText}`} />
                      </span>
                    </div>
                  ) : (
                    <div
                      style={{ borderColor: badgeTok.hex }}
                      className={`w-9 h-9 rounded-full ${badgeTok.softBg} border-2 flex items-center justify-center shrink-0 shadow-xs`}
                    >
                      <GraphIcon id={node.icon} className={`w-4 h-4 ${badgeTok.iconText}`} />
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    {editingNodeId === node.id ? (
                      <input
                        autoFocus
                        value={editingNodeValue}
                        onChange={(e) => setEditingNodeValue(e.target.value)}
                        onBlur={() => {
                          onCommitGraph(
                            project.nodes.map((n) =>
                              n.id === node.id ? { ...n, label: editingNodeValue.trim() || n.label } : n
                            ),
                            project.edges
                          );
                          setEditingNodeId(null);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
                        }}
                        className="w-full px-1.5 py-0.5 bg-slate-50 dark:bg-[#0B1120] border border-blue-500 rounded text-xs font-semibold"
                      />
                    ) : (
                      <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                        {displayText(node.label, node.entityType)}
                      </div>
                    )}
                    {node.subtitle && (
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {displayText(node.subtitle, node.entityType)}
                      </div>
                    )}
                    {/* Clean unboxed Type · Confidence · Unverified line */}
                    <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[10px] font-mono text-slate-400 mt-0.5">
                      <span className={badgeTok.iconText}>
                        {(lang === 'ka' ? typePreset.labelKa : typePreset.labelEn).split('/')[0].trim()}
                      </span>
                      {node.confidence && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className={confColor}>{formatConfidence(node.confidence, lang)}</span>
                        </>
                      )}
                      {isUnverified && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span
                            title={lang === 'ka' ? 'საჭიროებს ხელით გადამოწმებას' : 'Requires analyst verification'}
                            className="inline-flex items-center gap-0.5 text-amber-600 dark:text-amber-400 font-medium"
                          >
                            <ShieldAlert className="w-2.5 h-2.5 shrink-0" />
                            {unverifiedLabel}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {node.properties && node.properties.length > 0 && (
                  <div className="pt-1.5 border-t border-slate-100 dark:border-[#334155] space-y-0.5">
                    {node.properties.slice(0, 2).map((prop) => (
                      <div key={prop.id} className="flex items-center justify-between gap-2 text-[10px]">
                        <span className="text-slate-400 truncate">{prop.key}</span>
                        <span className="font-mono text-slate-700 dark:text-slate-300 truncate">
                          {displayText(prop.value)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {(node.richText?.trim() || (node.url?.trim() && !redactedMode)) && (
                  <div className="flex items-center justify-between text-[10px] text-slate-400 pt-0.5">
                    <span>{node.richText?.trim() ? (lang === 'ka' ? 'შენიშვნა' : 'Notes') : ''}</span>
                    {!redactedMode &&
                      node.url &&
                      (node.url.startsWith('https://') || node.url.startsWith('http://')) && (
                        <a
                          href={node.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          title={lang === 'ka' ? 'წყაროს გახსნა' : 'Open source URL'}
                          className="text-blue-500 inline-flex items-center gap-0.5 hover:underline"
                        >
                          {lang === 'ka' ? 'წყარო' : 'Source'}
                          <ExternalLink className="w-2.5 h-2.5" />
                        </a>
                      )}
                  </div>
                )}

                {(isSelected || isSnapTarget) && !connectMode && renderNodePorts(node, CARD_PORTS, isSnapTarget ? connectingDrag?.snapPort : null)}
              </div>
            );
          })}
        </div>

        {/* Bottom-Right Interactive Navigation Dock: Minimap + Zoom In/Out + Fit to Screen */}
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="absolute bottom-3 right-3 z-20 flex flex-col items-end gap-2"
        >
          {visibleNodes.length > 0 && (
            <div className="hidden sm:block bg-white/95 dark:bg-[#1E293B]/95 border border-slate-200 dark:border-[#334155] rounded-xl overflow-hidden shadow-md backdrop-blur-xs">
              <svg
                width={miniW}
                height={miniH}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  minimapDraggingRef.current = true;
                  try {
                    e.currentTarget.setPointerCapture(e.pointerId);
                  } catch {
                    // ignore
                  }
                  panFromMinimapEvent(e);
                }}
                onPointerMove={(e) => {
                  if (!minimapDraggingRef.current) return;
                  e.stopPropagation();
                  panFromMinimapEvent(e);
                }}
                onPointerUp={() => {
                  minimapDraggingRef.current = false;
                }}
                onPointerCancel={() => {
                  minimapDraggingRef.current = false;
                }}
                aria-label={lang === 'ka' ? 'ინტერაქტიული მინი-რუკა' : 'Interactive graph minimap'}
                className="block cursor-crosshair select-none"
              >
                {visibleEdges.map((ed) => {
                  const s = visibleNodes.find((n) => n.id === ed.source);
                  const d = visibleNodes.find((n) => n.id === ed.target);
                  if (!s || !d) return null;
                  return (
                    <line
                      key={ed.id}
                      x1={s.x * miniScale + miniOffX}
                      y1={s.y * miniScale + miniOffY}
                      x2={d.x * miniScale + miniOffX}
                      y2={d.y * miniScale + miniOffY}
                      stroke="#64748b"
                      strokeOpacity={0.55}
                      strokeWidth={1}
                    />
                  );
                })}
                {visibleNodes.map((n) => {
                  const selected = selectedNodeIds.includes(n.id);
                  const cx = n.x * miniScale + miniOffX;
                  const cy = n.y * miniScale + miniOffY;
                  const fill = COLOR_TOKENS[n.color]?.hex || '#64748b';
                  return (
                    <g key={n.id}>
                      {selected && (
                        <circle
                          cx={cx}
                          cy={cy}
                          r={5.5}
                          fill="none"
                          stroke="#3B82F6"
                          strokeWidth={1.5}
                        />
                      )}
                      <circle cx={cx} cy={cy} r={selected ? 3.5 : 2.75} fill={fill} />
                    </g>
                  );
                })}
                <rect
                  x={viewWorldX * miniScale + miniOffX}
                  y={viewWorldY * miniScale + miniOffY}
                  width={Math.max(8, viewWorldW * miniScale)}
                  height={Math.max(8, viewWorldH * miniScale)}
                  rx={2}
                  fill="rgba(59, 130, 246, 0.14)"
                  stroke="#3B82F6"
                  strokeWidth={1.25}
                />
              </svg>
            </div>
          )}

          {/* Zoom In/Out + Reset % + Fit to Screen Controls */}
          <div className="flex items-center gap-1 bg-white/95 dark:bg-[#1E293B]/95 border border-slate-200 dark:border-[#334155] rounded-xl p-1 text-xs font-mono shadow-md backdrop-blur-xs">
            <button
              type="button"
              onClick={() => zoomByStep(-0.15)}
              title={lang === 'ka' ? 'დაპატარავება' : 'Zoom out'}
              aria-label={lang === 'ka' ? 'დაპატარავება' : 'Zoom out'}
              className="w-7 h-7 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg flex items-center justify-center text-slate-700 dark:text-slate-200 transition-colors"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={resetView}
              title={t.resetView}
              className="px-2 h-7 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg tabular-nums text-slate-700 dark:text-slate-200 transition-colors"
            >
              {Math.round(zoom * 100)}%
            </button>
            <button
              type="button"
              onClick={() => zoomByStep(0.15)}
              title={lang === 'ka' ? 'გადიდება' : 'Zoom in'}
              aria-label={lang === 'ka' ? 'გადიდება' : 'Zoom in'}
              className="w-7 h-7 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg flex items-center justify-center text-slate-700 dark:text-slate-200 transition-colors"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>

            <div className="w-px h-4 bg-slate-200 dark:bg-[#334155] mx-0.5" />

            <button
              type="button"
              onClick={fitToView}
              title={lang === 'ka' ? 'ეკრანზე მორგება' : 'Fit to Screen'}
              className="px-2.5 h-7 hover:bg-blue-50 dark:hover:bg-blue-950/60 hover:text-blue-600 dark:hover:text-blue-400 rounded-lg flex items-center gap-1.5 text-[11px] font-sans font-medium text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span>{lang === 'ka' ? 'ეკრანზე მორგება' : 'Fit to Screen'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Node Right-Click Context Menu */}
      {contextMenu && (() => {
        const menuNode = project.nodes.find((n) => n.id === contextMenu.nodeId);
        if (!menuNode) return null;
        const preset = getEntityPreset(menuNode.entityType);
        const badgeTok = menuNode.entityType
          ? COLOR_TOKENS[preset.color]
          : COLOR_TOKENS[menuNode.color] || COLOR_TOKENS.slate;

        return (
          <div
            ref={contextMenuRef}
            role="menu"
            aria-label={menuNode.label}
            onContextMenu={(e) => e.preventDefault()}
            onPointerDown={(e) => e.stopPropagation()}
            style={{ left: `${contextMenu.x}px`, top: `${contextMenu.y}px` }}
            className="fixed z-50 min-w-[240px] max-w-[290px] w-max bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-[#334155] rounded-xl shadow-xl py-1.5"
          >
            {/* Header showing target node */}
            <div className="px-3 py-2 border-b border-slate-100 dark:border-[#334155] flex items-center gap-2">
              <span
                style={{ borderColor: badgeTok.hex }}
                className={`w-6 h-6 rounded-full ${badgeTok.softBg} border flex items-center justify-center shrink-0`}
              >
                <GraphIcon id={menuNode.icon} className={`w-3.5 h-3.5 ${badgeTok.iconText}`} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                  {displayText(menuNode.label, menuNode.entityType)}
                </div>
                <div className="text-[10px] font-mono text-slate-400 truncate">
                  {(lang === 'ka' ? preset.labelKa : preset.labelEn).split('/')[0].trim()}
                </div>
              </div>
            </div>

            <div className="py-1">
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setContextMenu(null);
                  onContextRunPivot?.(menuNode);
                }}
                className="w-full px-3 py-2 text-left text-xs font-medium text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/50 flex items-center gap-2.5 transition-colors whitespace-nowrap"
              >
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{tCtx.runPivot}</span>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setContextMenu(null);
                  onContextGenerateDorks?.(menuNode);
                }}
                className="w-full px-3 py-2 text-left text-xs font-medium text-cyan-700 dark:text-cyan-300 hover:bg-cyan-50 dark:hover:bg-cyan-950/40 flex items-center gap-2.5 transition-colors whitespace-nowrap"
              >
                <Search className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{tCtx.generateDorks}</span>
              </button>

              <div className="my-1 border-t border-slate-100 dark:border-[#334155]" />

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  const clone: GraphNode = {
                    ...menuNode,
                    id: `n-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                    label: `${menuNode.label} (2)`,
                    x: menuNode.x + 40,
                    y: menuNode.y + 40,
                    timestamp: new Date().toISOString(),
                  };
                  onCommitGraph([...project.nodes, clone], project.edges);
                  onSelectNodes([clone.id]);
                  onSelectEdge(null);
                  setContextMenu(null);
                }}
                className="w-full px-3 py-2 text-left text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2.5 transition-colors whitespace-nowrap"
              >
                <Copy className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                <span className="truncate">{tCtx.duplicate}</span>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setContextMenu(null);
                  onContextAddConnectedNode?.(menuNode);
                }}
                className="w-full px-3 py-2 text-left text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2.5 transition-colors whitespace-nowrap"
              >
                <GitBranchPlus className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                <span className="truncate">{tCtx.addConnected}</span>
              </button>

              <div className="my-1 border-t border-slate-100 dark:border-[#334155]" />

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onCommitGraph(
                    project.nodes.filter((n) => n.id !== menuNode.id),
                    project.edges.filter((ed) => ed.source !== menuNode.id && ed.target !== menuNode.id)
                  );
                  onSelectNodes(selectedNodeIds.filter((id) => id !== menuNode.id));
                  setContextMenu(null);
                }}
                className="w-full px-3 py-2 text-left text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center gap-2.5 transition-colors whitespace-nowrap"
              >
                <Trash2 className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{tCtx.delete}</span>
              </button>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
