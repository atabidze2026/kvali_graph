export type Language = 'en' | 'ka';

export type GraphWorkspaceTab = 'canvas' | 'timeline' | 'matrix' | 'templates' | 'export';

export type NodeShape = 'card' | 'circle' | 'diamond' | 'note' | 'group';

export type NodeColor =
  | 'slate'
  | 'blue'
  | 'emerald'
  | 'amber'
  | 'rose'
  | 'violet'
  | 'cyan'
  | 'orange'
  | 'teal'
  | 'gold';

export type EntityType =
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

export type ConfidenceLevel = 'High' | 'Medium' | 'Low';
export type VerificationStatus = 'Unverified' | 'Verified';

export type IconId =
  | 'user'
  | 'users'
  | 'userround'
  | 'userroundcheck'
  | 'userroundplus'
  | 'userroundminus'
  | 'userroundx'
  | 'userroundsearch'
  | 'userroundcog'
  | 'personstanding'
  | 'baby'
  | 'contact'
  | 'bot'
  | 'ghost'
  | 'smile'
  | 'glasses'
  | 'crown'
  | 'graduation'
  | 'stethoscope'
  | 'hardhat'
  | 'accessibility'
  | 'skull'
  | 'eye'
  | 'building'
  | 'landmark'
  | 'factory'
  | 'store'
  | 'home'
  | 'warehouse'
  | 'medical'
  | 'gavel'
  | 'scale'
  | 'shield'
  | 'shieldcheck'
  | 'shieldalert'
  | 'shieldx'
  | 'siren'
  | 'target'
  | 'fingerprint'
  | 'at'
  | 'mail'
  | 'mailcheck'
  | 'mailwarning'
  | 'phone'
  | 'phonecall'
  | 'phoneincoming'
  | 'phoneoff'
  | 'globe'
  | 'server'
  | 'database'
  | 'harddrive'
  | 'cloud'
  | 'cpu'
  | 'circuit'
  | 'usb'
  | 'terminal'
  | 'code'
  | 'bug'
  | 'webhook'
  | 'key'
  | 'lock'
  | 'unlock'
  | 'laptop'
  | 'smartphone'
  | 'tablet'
  | 'router'
  | 'radio'
  | 'satellite'
  | 'radar'
  | 'tower'
  | 'wifi'
  | 'qrcode'
  | 'scan'
  | 'mappin'
  | 'navigation'
  | 'compass'
  | 'map'
  | 'car'
  | 'truck'
  | 'bus'
  | 'tram'
  | 'train'
  | 'bike'
  | 'plane'
  | 'rocket'
  | 'ship'
  | 'anchor'
  | 'cctv'
  | 'camera'
  | 'video'
  | 'mic'
  | 'headphones'
  | 'wallet'
  | 'creditcard'
  | 'banknote'
  | 'dollarsign'
  | 'euro'
  | 'bitcoin'
  | 'coins'
  | 'receipt'
  | 'piggybank'
  | 'vault'
  | 'gem'
  | 'percent'
  | 'trending'
  | 'briefcase'
  | 'filetext'
  | 'filecheck'
  | 'filewarning'
  | 'filespreadsheet'
  | 'filekey'
  | 'filecode'
  | 'folder'
  | 'archive'
  | 'book'
  | 'newspaper'
  | 'clipboard'
  | 'link'
  | 'hash'
  | 'tag'
  | 'bookmark'
  | 'flag'
  | 'bell'
  | 'alert'
  | 'calendar'
  | 'clock'
  | 'message'
  | 'send'
  | 'share'
  | 'search'
  | 'zap'
  | 'layers'
  | 'award'
  | 'badgecheck'
  | 'badgealert'
  | 'stickynote'
  | 'box'
  | 'venetianmask'
  | 'idcard'
  | 'usersround'
  | 'usercheck'
  | 'shieldban'
  | 'shieldquestion'
  | 'globe2'
  | 'globelock'
  | 'cloudcog'
  | 'cloudlightning'
  | 'inbox'
  | 'mailopen'
  | 'mailplus'
  | 'mailsearch'
  | 'mailx'
  | 'sendhorizontal'
  | 'servercog'
  | 'servercrash'
  | 'network'
  | 'bluetooth'
  | 'messagecircle'
  | 'messagessquare'
  | 'megaphone'
  | 'podcast'
  | 'github'
  | 'linkedin'
  | 'youtube'
  | 'instagram'
  | 'twitter'
  | 'facebook'
  | 'phoneoutgoing'
  | 'phoneforwarded'
  | 'phonemissed'
  | 'voicemail'
  | 'nfc'
  | 'mappinned'
  | 'locatefixed'
  | 'route'
  | 'milestone'
  | 'walletcards'
  | 'banknotearrowup'
  | 'filesearch'
  | 'filebadge'
  | 'filelock'
  | 'filejson'
  | 'scrolltext'
  | 'folderlock'
  | 'foldersearch';

export interface GraphProperty {
  id: string;
  key: string;
  value: string;
}

export interface GraphNode {
  id: string;
  label: string;
  subtitle?: string;
  entityType?: EntityType;
  confidence?: ConfidenceLevel;
  verificationStatus?: VerificationStatus;
  aiGenerated?: boolean;
  timestamp?: string;
  icon: IconId;
  shape: NodeShape;
  color: NodeColor;
  x: number;
  y: number;
  width?: number;
  height?: number;
  richText?: string;
  properties?: GraphProperty[];
  url?: string;
  imageUrl?: string;
  locked?: boolean;
}

export type EdgeStyle = 'solid' | 'dashed' | 'dotted';
export type EdgeCurve = 'bezier' | 'straight' | 'step';
export type EdgeDirection = 'directed' | 'bidirectional' | 'undirected';
export type PortId = 't' | 'tr' | 'r' | 'br' | 'b' | 'bl' | 'l' | 'tl';

export interface GraphEdge {
  id: string;
  source: string;
  target: string;
  sourcePort?: PortId;
  targetPort?: PortId;
  relation: string;
  style: EdgeStyle;
  curve: EdgeCurve;
  direction: EdgeDirection;
  color: NodeColor;
  thickness: 1 | 2 | 3;
  notes?: string;
}

export interface GraphProject {
  id: string;
  title: string;
  description: string;
  briefText: string;
  updatedAt: string;
  nodes: GraphNode[];
  edges: GraphEdge[];
}
