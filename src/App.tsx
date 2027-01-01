import { useState, useEffect, useRef, useCallback } from 'react';
import type {
  ConfidenceLevel,
  EntityType,
  GraphEdge,
  GraphNode,
  GraphProject,
  GraphWorkspaceTab,
  IconId,
  Language,
  NodeColor,
  NodeShape,
} from './types/graph';
import { GRAPH_TEMPLATES, type GraphTemplate } from './utils/templates';
import { getEntityPreset } from './utils/iconCatalog';
import { TopBar } from './components/TopBar';
import { CommandToolbar } from './components/CommandToolbar';
import { GraphPaletteSidebar } from './components/GraphPaletteSidebar';
import { GraphCanvasWorkspace } from './components/GraphCanvasWorkspace';
import { GraphInspector } from './components/GraphInspector';
import { GraphTimelineView } from './components/GraphTimelineView';
import { GraphMatrixView } from './components/GraphMatrixView';
import { GraphTemplatesView } from './components/GraphTemplatesView';
import { GraphExportView } from './components/GraphExportView';
import { AddEntityModal } from './components/modals/AddEntityModal';
import { PasteTextModal } from './components/modals/PasteTextModal';
import { IntelReportModal } from './components/modals/IntelReportModal';
import { OpsecModal } from './components/modals/OpsecModal';
import { AdminUsersModal } from './components/modals/AdminUsersModal';
import { LandingPage } from './components/auth/LandingPage';
import { AuthScreen } from './components/auth/AuthScreen';
import { ChangePasswordView } from './components/auth/ChangePasswordView';
import {
  clearSession,
  ensureSeedAdminAccount,
  getStoredUserById,
  readSession,
  saveSession,
  type AuthSession,
  type SafeUserView,
} from './utils/authStore';
import type { ApiExtractResult, ApiPivotResult } from './services/osintApi';
import {
  addUserSessionTime,
  recordToolUsage,
  recordUserLogin,
  type ToolKey,
} from './utils/analyticsStore';

const STORAGE_PROJECTS_KEY = 'osintel_graph_cases_v1';
const STORAGE_ACTIVE_ID_KEY = 'osintel_graph_active_id_v1';
const STORAGE_THEME_KEY = 'osintel_theme_v1';
const STORAGE_LANG_KEY = 'osintel_lang_v2';

interface HistorySnapshot {
  nodes: GraphNode[];
  edges: GraphEdge[];
}

function createInitialProject(): GraphProject {
  const starter = GRAPH_TEMPLATES[0].build();
  return {
    id: 'case-northstar',
    updatedAt: new Date().toISOString(),
    ...starter,
  };
}

export default function App() {
  const [lang, setLang] = useState<Language>(() => {
    return localStorage.getItem(STORAGE_LANG_KEY) === 'en' ? 'en' : 'ka';
  });

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    const saved = localStorage.getItem(STORAGE_THEME_KEY);
    return saved ? saved === 'dark' : true;
  });

  const [activeTab, setActiveTab] = useState<GraphWorkspaceTab>('canvas');

  // Authentication & entry gate state
  const [authReady, setAuthReady] = useState(false);
  const [session, setSession] = useState<AuthSession | null>(null);
  const [mustChangePassword, setMustChangePassword] = useState(false);
  const [unauthView, setUnauthView] = useState<'landing' | 'auth'>('landing');
  const [showChangePasswordModal, setShowChangePasswordModal] = useState(false);
  const [showAdminPanelModal, setShowAdminPanelModal] = useState(false);

  const [projects, setProjects] = useState<GraphProject[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_PROJECTS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return [createInitialProject()];
  });

  const [activeProjectId, setActiveProjectId] = useState<string>(() => {
    return localStorage.getItem(STORAGE_ACTIVE_ID_KEY) || 'case-northstar';
  });

  const activeProject =
    projects.find((p) => p.id === activeProjectId) || projects[0];

  const [selectedNodeIds, setSelectedNodeIds] = useState<string[]>([]);
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);

  const [undoStack, setUndoStack] = useState<HistorySnapshot[]>([]);
  const [redoStack, setRedoStack] = useState<HistorySnapshot[]>([]);

  // Modals & Context Actions
  const [showAddEntityModal, setShowAddEntityModal] = useState(false);
  const [connectModalSourceNode, setConnectModalSourceNode] = useState<GraphNode | null>(null);
  const [inspectorAction, setInspectorAction] = useState<{
    nodeId: string;
    type: 'pivot' | 'dorks';
    nonce: number;
  } | null>(null);
  const [showPasteTextModal, setShowPasteTextModal] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [showOpsecModal, setShowOpsecModal] = useState(false);

  useEffect(() => {
    let active = true;
    ensureSeedAdminAccount()
      .then(() => {
        if (!active) return;
        const existing = readSession();
        if (existing) {
          const user = getStoredUserById(existing.userId);
          if (user) {
            setSession(existing);
            setMustChangePassword(user.mustChangePassword);
          } else {
            clearSession();
          }
        }
      })
      .finally(() => {
        if (active) setAuthReady(true);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    localStorage.setItem(STORAGE_THEME_KEY, darkMode ? 'dark' : 'light');
  }, [darkMode]);

  useEffect(() => {
    document.documentElement.lang = lang;
    localStorage.setItem(STORAGE_LANG_KEY, lang);
  }, [lang]);

  useEffect(() => {
    localStorage.setItem(STORAGE_PROJECTS_KEY, JSON.stringify(projects));
  }, [projects]);

  useEffect(() => {
    localStorage.setItem(STORAGE_ACTIVE_ID_KEY, activeProject.id);
  }, [activeProject.id]);

  // Track active time spent on the platform per authenticated user
  useEffect(() => {
    if (!session) return;
    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        addUserSessionTime(session.userId, 15);
      }
    }, 15_000);
    return () => window.clearInterval(interval);
  }, [session?.userId]);

  const trackTool = useCallback(
    (tool: ToolKey) => {
      if (session?.userId) {
        recordToolUsage(session.userId, tool);
      }
    },
    [session?.userId]
  );

  const lastHistoryPushRef = useRef<{ key: string; ts: number }>({ key: '', ts: 0 });

  function replaceActiveProject(updater: (prev: GraphProject) => GraphProject) {
    setProjects((prevList) =>
      prevList.map((p) =>
        p.id === activeProject.id
          ? { ...updater(p), updatedAt: new Date().toISOString() }
          : p
      )
    );
  }

  function pushUndoSnapshot(nodes: GraphNode[], edges: GraphEdge[], groupKey?: string) {
    const now = Date.now();
    if (
      groupKey &&
      lastHistoryPushRef.current.key === groupKey &&
      now - lastHistoryPushRef.current.ts < 650
    ) {
      lastHistoryPushRef.current.ts = now;
      return;
    }
    lastHistoryPushRef.current = { key: groupKey || '', ts: now };
    setUndoStack((u) => [...u.slice(-39), { nodes, edges }]);
    setRedoStack([]);
  }

  function commitGraph(nextNodes: GraphNode[], nextEdges: GraphEdge[]) {
    pushUndoSnapshot(activeProject.nodes, activeProject.edges);
    replaceActiveProject((p) => ({ ...p, nodes: nextNodes, edges: nextEdges }));
  }

  function updateNodeWithHistory(id: string, patch: Partial<GraphNode>) {
    const isDiscrete =
      'confidence' in patch ||
      'verificationStatus' in patch ||
      'entityType' in patch ||
      'shape' in patch ||
      'color' in patch ||
      'icon' in patch ||
      'locked' in patch ||
      'timestamp' in patch;
    pushUndoSnapshot(
      activeProject.nodes,
      activeProject.edges,
      isDiscrete ? undefined : `node:${id}:${Object.keys(patch).join(',')}`
    );
    replaceActiveProject((p) => ({
      ...p,
      nodes: p.nodes.map((n) => (n.id === id ? { ...n, ...patch } : n)),
    }));
  }

  function updateEdgeWithHistory(id: string, patch: Partial<GraphEdge>) {
    const isDiscrete =
      'style' in patch ||
      'curve' in patch ||
      'direction' in patch ||
      'color' in patch ||
      'thickness' in patch;
    pushUndoSnapshot(
      activeProject.nodes,
      activeProject.edges,
      isDiscrete ? undefined : `edge:${id}:${Object.keys(patch).join(',')}`
    );
    replaceActiveProject((p) => ({
      ...p,
      edges: p.edges.map((e) => (e.id === id ? { ...e, ...patch } : e)),
    }));
  }

  function liveMoveNodes(nextNodes: GraphNode[]) {
    replaceActiveProject((p) => ({ ...p, nodes: nextNodes }));
  }

  const handleUndo = useCallback(() => {
    setUndoStack((u) => {
      if (u.length === 0) return u;
      const prev = u[u.length - 1];
      setRedoStack((r) => [...r.slice(-39), { nodes: activeProject.nodes, edges: activeProject.edges }]);
      replaceActiveProject((p) => ({ ...p, nodes: prev.nodes, edges: prev.edges }));
      const validNodeIds = new Set(prev.nodes.map((n) => n.id));
      const validEdgeIds = new Set(prev.edges.map((e) => e.id));
      setSelectedNodeIds((ids) => ids.filter((id) => validNodeIds.has(id)));
      setSelectedEdgeId((eid) => (eid && validEdgeIds.has(eid) ? eid : null));
      lastHistoryPushRef.current = { key: '', ts: 0 };
      return u.slice(0, -1);
    });
  }, [activeProject.id, activeProject.nodes, activeProject.edges]);

  const handleRedo = useCallback(() => {
    setRedoStack((r) => {
      if (r.length === 0) return r;
      const nxt = r[r.length - 1];
      setUndoStack((u) => [...u.slice(-39), { nodes: activeProject.nodes, edges: activeProject.edges }]);
      replaceActiveProject((p) => ({ ...p, nodes: nxt.nodes, edges: nxt.edges }));
      const validNodeIds = new Set(nxt.nodes.map((n) => n.id));
      const validEdgeIds = new Set(nxt.edges.map((e) => e.id));
      setSelectedNodeIds((ids) => ids.filter((id) => validNodeIds.has(id)));
      setSelectedEdgeId((eid) => (eid && validEdgeIds.has(eid) ? eid : null));
      lastHistoryPushRef.current = { key: '', ts: 0 };
      return r.slice(0, -1);
    });
  }, [activeProject.id, activeProject.nodes, activeProject.edges]);

  useEffect(() => {
    if (!session || mustChangePassword) return;
    function onGlobalKeyDown(e: KeyboardEvent) {
      const activeTag = document.activeElement?.tagName.toLowerCase();
      if (activeTag === 'input' || activeTag === 'textarea' || activeTag === 'select') return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
      }
    }
    window.addEventListener('keydown', onGlobalKeyDown);
    return () => window.removeEventListener('keydown', onGlobalKeyDown);
  }, [session, mustChangePassword, handleUndo, handleRedo]);

  function handleAuthenticated(user: SafeUserView) {
    const nextSession = saveSession(user);
    recordUserLogin(user);
    setSession(nextSession);
    setMustChangePassword(user.mustChangePassword);
    setShowChangePasswordModal(false);
    setShowAdminPanelModal(false);
  }

  function handleLogout() {
    clearSession();
    setSession(null);
    setMustChangePassword(false);
    setShowChangePasswordModal(false);
    setShowAdminPanelModal(false);
    setUnauthView('landing');
  }

  function handleCloseAdminPanel() {
    setShowAdminPanelModal(false);
    if (session) {
      const latest = getStoredUserById(session.userId);
      if (!latest) {
        handleLogout();
      } else if (latest.mustChangePassword) {
        setMustChangePassword(true);
      }
    }
  }

  function addEntity(opts: {
    icon: IconId;
    label: string;
    color: NodeColor;
    shape: NodeShape;
    entityType?: EntityType;
    subtitle?: string;
    confidence?: ConfidenceLevel;
    timestamp?: string;
    url?: string;
    notes?: string;
    x?: number;
    y?: number;
    connectToNodeId?: string;
    relationLabel?: string;
  }) {
    const idx = activeProject.nodes.length;
    const defaultX = opts.x ?? 380 + ((idx * 53) % 280);
    const defaultY = opts.y ?? 220 + ((idx * 41) % 200);

    const newNode: GraphNode = {
      id: `n-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      label: opts.label,
      subtitle: opts.subtitle,
      entityType: opts.entityType || 'evidence',
      confidence: opts.confidence || 'Medium',
      timestamp: opts.timestamp,
      icon: opts.icon,
      shape: opts.shape,
      color: opts.color,
      url: opts.url || undefined,
      richText: opts.notes || undefined,
      x: defaultX,
      y: defaultY,
      width: opts.shape === 'group' ? 320 : opts.shape === 'note' ? 240 : undefined,
      height: opts.shape === 'group' ? 240 : opts.shape === 'note' ? 130 : undefined,
    };

    const nextEdges = [...activeProject.edges];
    if (opts.connectToNodeId) {
      nextEdges.push({
        id: `edge-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        source: opts.connectToNodeId,
        target: newNode.id,
        relation: opts.relationLabel || 'associated_with',
        style: 'solid',
        curve: 'bezier',
        direction: 'directed',
        color: opts.color,
        thickness: 2,
      });
    }

    commitGraph([...activeProject.nodes, newNode], nextEdges);
    setSelectedNodeIds([newNode.id]);
    setSelectedEdgeId(null);
  }

  function handleMergeExtracted(result: ApiExtractResult, source: 'ai' | 'offline' = 'ai') {
    const now = new Date().toISOString();
    const baseOffset = activeProject.nodes.length;
    const idMap = new Map<string, string>();
    const existingByLabel = new Map<string, string>(
      activeProject.nodes.map((n) => [n.label.toLowerCase(), n.id])
    );

    const newNodes: GraphNode[] = [];
    result.entities.forEach((ent, i) => {
      const existingId = existingByLabel.get(ent.label.toLowerCase());
      if (existingId) {
        idMap.set(ent.id, existingId);
        return;
      }
      const preset = getEntityPreset(ent.type);
      const col = (baseOffset + i) % 4;
      const row = Math.floor((baseOffset + i) / 4);
      const nodeId = `ext-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 5)}`;
      idMap.set(ent.id, nodeId);
      existingByLabel.set(ent.label.toLowerCase(), nodeId);

      newNodes.push({
        id: nodeId,
        label: ent.label,
        subtitle: ent.subtitle,
        entityType: ent.type,
        // All AI-generated (and auto-extracted) nodes start Low confidence & Unverified
        confidence: 'Low',
        verificationStatus: 'Unverified',
        aiGenerated: source === 'ai',
        timestamp: now,
        icon: preset.icon,
        shape: ent.type === 'evidence' ? 'note' : 'card',
        color: preset.color,
        richText: ent.notes,
        url: ent.sourceUrl,
        x: 220 + col * 270,
        y: 140 + row * 180,
      });
    });

    const newEdges: GraphEdge[] = [];
    result.relationships.forEach((rel, i) => {
      const src = idMap.get(rel.source);
      const dst = idMap.get(rel.target);
      if (!src || !dst || src === dst) return;
      newEdges.push({
        id: `e-ext-${Date.now()}-${i}`,
        source: src,
        target: dst,
        relation: rel.relation,
        style: 'solid',
        curve: 'bezier',
        direction: 'directed',
        color: 'cyan',
        thickness: 2,
      });
    });

    commitGraph([...activeProject.nodes, ...newNodes], [...activeProject.edges, ...newEdges]);
    if (newNodes.length > 0) {
      setSelectedNodeIds([newNodes[0].id]);
    }
    setActiveTab('canvas');
  }

  function handleMergePivotResult(sourceNode: GraphNode, result: ApiPivotResult) {
    const now = new Date().toISOString();
    const idMap = new Map<string, string>();
    const newNodes: GraphNode[] = [];
    const total = Math.max(1, result.entities.length);

    result.entities.forEach((ent, i) => {
      const preset = getEntityPreset(ent.type);
      const angle = (2 * Math.PI * i) / total - Math.PI / 4;
      const radius = 260;
      const nodeId = `piv-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 5)}`;
      idMap.set(ent.id, nodeId);

      newNodes.push({
        id: nodeId,
        label: ent.label,
        subtitle: ent.subtitle,
        entityType: ent.type,
        // All AI-generated pivot nodes start Low confidence & Unverified
        confidence: 'Low',
        verificationStatus: 'Unverified',
        aiGenerated: true,
        timestamp: now,
        icon: preset.icon,
        shape: 'card',
        color: preset.color,
        richText: ent.notes,
        url: ent.sourceUrl,
        x: Math.round(sourceNode.x + Math.cos(angle) * radius),
        y: Math.round(sourceNode.y + Math.sin(angle) * radius),
      });
    });

    const newEdges: GraphEdge[] = result.relationships
      .map((rel, i): GraphEdge | null => {
        const targetId = idMap.get(rel.target);
        if (!targetId) return null;
        return {
          id: `e-piv-${Date.now()}-${i}`,
          source: sourceNode.id,
          target: targetId,
          relation: rel.relation,
          style: 'dashed',
          curve: 'bezier',
          direction: 'directed',
          color: 'blue',
          thickness: 2,
        };
      })
      .filter((x): x is GraphEdge => x !== null);

    commitGraph([...activeProject.nodes, ...newNodes], [...activeProject.edges, ...newEdges]);
  }

  function createNewBlankProject(customTitle?: string) {
    const next: GraphProject = {
      id: `case-${Date.now()}`,
      title:
        customTitle?.trim() ||
        (lang === 'ka' ? `გამოძიება #${projects.length + 1}` : `Case #${projects.length + 1}`),
      description: '',
      briefText: '',
      updatedAt: new Date().toISOString(),
      nodes: [],
      edges: [],
    };
    setProjects((prev) => [next, ...prev]);
    setActiveProjectId(next.id);
    setSelectedNodeIds([]);
    setSelectedEdgeId(null);
    setUndoStack([]);
    setRedoStack([]);
    setActiveTab('canvas');
  }

  function handleSelectProject(id: string) {
    setActiveProjectId(id);
    setSelectedNodeIds([]);
    setSelectedEdgeId(null);
    setUndoStack([]);
    setRedoStack([]);
  }

  function handleRenameProject(id: string, title: string) {
    setProjects((prev) =>
      prev.map((p) => (p.id === id ? { ...p, title, updatedAt: new Date().toISOString() } : p))
    );
  }

  function handleDuplicateProject(id: string) {
    const target = projects.find((p) => p.id === id);
    if (!target) return;
    const copy: GraphProject = {
      ...target,
      id: `case-${Date.now()}`,
      title: lang === 'ka' ? `${target.title} (ასლი)` : `${target.title} (Copy)`,
      updatedAt: new Date().toISOString(),
    };
    setProjects((prev) => [copy, ...prev]);
    setActiveProjectId(copy.id);
    setUndoStack([]);
    setRedoStack([]);
  }

  function handleDeleteProject(id: string) {
    if (projects.length <= 1) return;
    const remaining = projects.filter((p) => p.id !== id);
    setProjects(remaining);
    if (activeProjectId === id) {
      setActiveProjectId(remaining[0].id);
      setSelectedNodeIds([]);
      setSelectedEdgeId(null);
      setUndoStack([]);
      setRedoStack([]);
    }
  }

  function applyTemplate(tpl: GraphTemplate) {
    const built = tpl.build();
    const next: GraphProject = {
      id: `case-${Date.now()}`,
      updatedAt: new Date().toISOString(),
      ...built,
    };
    setProjects((prev) => [next, ...prev]);
    setActiveProjectId(next.id);
    setSelectedNodeIds([]);
    setSelectedEdgeId(null);
    setUndoStack([]);
    setRedoStack([]);
    setActiveTab('canvas');
  }

  const singleSelectedNode =
    selectedNodeIds.length === 1
      ? activeProject.nodes.find((n) => n.id === selectedNodeIds[0]) || null
      : null;

  const selectedEdge =
    selectedEdgeId
      ? activeProject.edges.find((e) => e.id === selectedEdgeId) || null
      : null;

  if (!authReady) {
    return <div className="min-h-screen bg-[#0B1120]" />;
  }

  if (!session) {
    if (unauthView === 'landing') {
      return (
        <LandingPage
          lang={lang}
          onChangeLang={setLang}
          onEnterPlatform={() => setUnauthView('auth')}
        />
      );
    }
    return (
      <AuthScreen
        lang={lang}
        onChangeLang={setLang}
        onBackToLanding={() => setUnauthView('landing')}
        onAuthenticated={handleAuthenticated}
      />
    );
  }

  if (mustChangePassword) {
    return (
      <ChangePasswordView
        mode="forced"
        lang={lang}
        userId={session.userId}
        userEmail={session.email}
        onSuccess={(updatedUser) => {
          const refreshed = saveSession(updatedUser);
          setSession(refreshed);
          setMustChangePassword(false);
        }}
        onLogout={handleLogout}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0B1120] text-slate-900 dark:text-slate-100 flex flex-col">
      <TopBar
        activeTab={activeTab}
        onSelectTab={(tab) => {
          setActiveTab(tab);
          trackTool(`tab:${tab}` as ToolKey);
        }}
        onOpenAddEntity={() => {
          setConnectModalSourceNode(null);
          trackTool('modal:add_entity');
          setShowAddEntityModal(true);
        }}
        lang={lang}
        projects={projects}
        activeProjectId={activeProject.id}
        onSelectProject={handleSelectProject}
        onCreateProject={createNewBlankProject}
        onRenameProject={handleRenameProject}
        onDuplicateProject={handleDuplicateProject}
        onDeleteProject={handleDeleteProject}
        session={session}
        onOpenAdminPanel={() => {
          if (session.role === 'admin') {
            trackTool('modal:admin');
            setShowAdminPanelModal(true);
          }
        }}
        onOpenChangePassword={() => setShowChangePasswordModal(true)}
        onLogout={handleLogout}
      />

      <CommandToolbar
        lang={lang}
        project={activeProject}
        canUndo={undoStack.length > 0}
        canRedo={redoStack.length > 0}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onRenameCase={(title) => handleRenameProject(activeProject.id, title)}
        onOpenPasteText={() => {
          trackTool('modal:paste_text');
          setShowPasteTextModal(true);
        }}
        onOpenIntelReport={() => {
          trackTool('modal:report');
          setShowReportModal(true);
        }}
        onOpenOpsec={() => {
          trackTool('modal:opsec');
          setShowOpsecModal(true);
        }}
        onImportProject={(proj) => {
          setProjects((prev) => [proj, ...prev]);
          setActiveProjectId(proj.id);
          setSelectedNodeIds([]);
          setSelectedEdgeId(null);
          setUndoStack([]);
          setRedoStack([]);
          setActiveTab('canvas');
        }}
        onClearGraph={() => {
          commitGraph([], []);
          setSelectedNodeIds([]);
          setSelectedEdgeId(null);
        }}
      />

      {activeTab === 'canvas' && (
        <div className="flex-1 flex flex-col lg:flex-row min-h-0">
          <GraphPaletteSidebar
            lang={lang}
            onChangeLang={setLang}
            darkMode={darkMode}
            onToggleDark={() => setDarkMode((d) => !d)}
            projects={projects}
            activeProjectId={activeProject.id}
            onSelectProject={handleSelectProject}
            onCreateProject={() => createNewBlankProject()}
            onDuplicateProject={handleDuplicateProject}
            onDeleteProject={handleDeleteProject}
            onAddEntity={(opts) => addEntity(opts)}
          />

          <GraphCanvasWorkspace
            lang={lang}
            project={activeProject}
            selectedNodeIds={selectedNodeIds}
            selectedEdgeId={selectedEdgeId}
            canUndo={undoStack.length > 0}
            canRedo={redoStack.length > 0}
            onUndo={handleUndo}
            onRedo={handleRedo}
            onSelectNodes={setSelectedNodeIds}
            onSelectEdge={setSelectedEdgeId}
            onCommitGraph={commitGraph}
            onLiveMoveNodes={liveMoveNodes}
            onDropNewEntity={(opts) => addEntity(opts)}
            onContextRunPivot={(node) => {
              setSelectedNodeIds([node.id]);
              setSelectedEdgeId(null);
              setInspectorAction({ nodeId: node.id, type: 'pivot', nonce: Date.now() });
            }}
            onContextGenerateDorks={(node) => {
              setSelectedNodeIds([node.id]);
              setSelectedEdgeId(null);
              setInspectorAction({ nodeId: node.id, type: 'dorks', nonce: Date.now() });
            }}
            onContextAddConnectedNode={(node) => {
              setConnectModalSourceNode(node);
              setShowAddEntityModal(true);
            }}
          />

          <GraphInspector
            lang={lang}
            project={activeProject}
            selectedNode={singleSelectedNode}
            selectedEdge={selectedEdge}
            onUpdateProjectMeta={(patch) =>
              replaceActiveProject((p) => ({ ...p, ...patch }))
            }
            onUpdateNode={updateNodeWithHistory}
            onDeleteNode={(id) => {
              commitGraph(
                activeProject.nodes.filter((n) => n.id !== id),
                activeProject.edges.filter((e) => e.source !== id && e.target !== id)
              );
              setSelectedNodeIds((ids) => ids.filter((x) => x !== id));
            }}
            onUpdateEdge={updateEdgeWithHistory}
            onDeleteEdge={(id) => {
              commitGraph(
                activeProject.nodes,
                activeProject.edges.filter((e) => e.id !== id)
              );
              setSelectedEdgeId(null);
            }}
            onSelectNode={(id) => {
              setSelectedNodeIds([id]);
              setSelectedEdgeId(null);
            }}
            onSelectEdge={(id) => {
              setSelectedEdgeId(id);
              setSelectedNodeIds([]);
            }}
            onMergePivotResult={handleMergePivotResult}
            externalAction={inspectorAction}
          />
        </div>
      )}

      {activeTab === 'timeline' && (
        <GraphTimelineView
          lang={lang}
          project={activeProject}
          onUpdateNode={updateNodeWithHistory}
          onFocusNodeInCanvas={(id) => {
            setSelectedNodeIds([id]);
            setSelectedEdgeId(null);
            setActiveTab('canvas');
          }}
          onAddNode={() => setShowAddEntityModal(true)}
        />
      )}

      {activeTab === 'matrix' && (
        <GraphMatrixView
          lang={lang}
          project={activeProject}
          onUpdateNode={updateNodeWithHistory}
          onDeleteNode={(id) => {
            commitGraph(
              activeProject.nodes.filter((n) => n.id !== id),
              activeProject.edges.filter((e) => e.source !== id && e.target !== id)
            );
          }}
          onAddNode={() => setShowAddEntityModal(true)}
          onUpdateEdge={updateEdgeWithHistory}
          onDeleteEdge={(id) => {
            commitGraph(
              activeProject.nodes,
              activeProject.edges.filter((e) => e.id !== id)
            );
          }}
          onFocusNodeInCanvas={(id) => {
            setSelectedNodeIds([id]);
            setSelectedEdgeId(null);
            setActiveTab('canvas');
          }}
        />
      )}

      {activeTab === 'templates' && (
        <GraphTemplatesView lang={lang} onApplyTemplate={applyTemplate} />
      )}

      {activeTab === 'export' && (
        <GraphExportView
          lang={lang}
          darkMode={darkMode}
          project={activeProject}
          onImportProject={(proj) => {
            setProjects((prev) => [proj, ...prev]);
            setActiveProjectId(proj.id);
            setSelectedNodeIds([]);
            setSelectedEdgeId(null);
            setActiveTab('canvas');
          }}
        />
      )}

      {showAddEntityModal && (
        <AddEntityModal
          lang={lang}
          existingNodes={activeProject.nodes}
          initialConnectToNodeId={connectModalSourceNode?.id}
          onClose={() => {
            setShowAddEntityModal(false);
            setConnectModalSourceNode(null);
          }}
          onAdd={(opts) => {
            const preset = getEntityPreset(opts.entityType);
            const anchor =
              connectModalSourceNode && opts.connectToNodeId === connectModalSourceNode.id
                ? {
                    x: Math.round(connectModalSourceNode.x + 280),
                    y: Math.round(connectModalSourceNode.y + 40),
                  }
                : {};
            addEntity({
              entityType: opts.entityType,
              icon: opts.icon || preset.icon,
              color: preset.color,
              shape: opts.entityType === 'evidence' ? 'note' : 'card',
              label: opts.label,
              subtitle: opts.subtitle,
              confidence: opts.confidence,
              timestamp: opts.timestamp,
              url: opts.url,
              notes: opts.notes,
              connectToNodeId: opts.connectToNodeId,
              relationLabel: opts.relationLabel,
              ...anchor,
            });
            setConnectModalSourceNode(null);
            if (activeTab !== 'timeline') {
              setActiveTab('canvas');
            }
          }}
        />
      )}

      {showPasteTextModal && (
        <PasteTextModal
          lang={lang}
          onClose={() => setShowPasteTextModal(false)}
          onMergeExtracted={handleMergeExtracted}
        />
      )}

      {showReportModal && (
        <IntelReportModal
          lang={lang}
          project={activeProject}
          onClose={() => setShowReportModal(false)}
        />
      )}

      {showOpsecModal && (
        <OpsecModal lang={lang} onClose={() => setShowOpsecModal(false)} />
      )}

      {showChangePasswordModal && (
        <ChangePasswordView
          mode="modal"
          lang={lang}
          userId={session.userId}
          userEmail={session.email}
          onSuccess={(updatedUser) => {
            const refreshed = saveSession(updatedUser);
            setSession(refreshed);
            setMustChangePassword(false);
            setShowChangePasswordModal(false);
          }}
          onClose={() => setShowChangePasswordModal(false)}
        />
      )}

      {showAdminPanelModal && session.role === 'admin' && (
        <AdminUsersModal
          lang={lang}
          session={session}
          onClose={handleCloseAdminPanel}
        />
      )}
    </div>
  );
}
