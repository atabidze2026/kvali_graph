import {
  User,
  Users,
  UsersRound,
  UserCheck,
  UserRound,
  UserRoundCheck,
  UserRoundPlus,
  UserRoundMinus,
  UserRoundX,
  UserRoundSearch,
  UserRoundCog,
  PersonStanding,
  Baby,
  Contact,
  IdCard,
  VenetianMask,
  Bot,
  Ghost,
  Smile,
  Glasses,
  Crown,
  GraduationCap,
  Stethoscope,
  HardHat,
  Accessibility,
  Skull,
  Eye,
  Building2,
  Landmark,
  Factory,
  Store,
  Home,
  Warehouse,
  HeartPulse,
  Gavel,
  Scale,
  Shield,
  ShieldCheck,
  ShieldAlert,
  ShieldX,
  ShieldBan,
  ShieldQuestion,
  Siren,
  Crosshair,
  Fingerprint,
  AtSign,
  Mail,
  MailOpen,
  MailCheck,
  MailWarning,
  MailPlus,
  MailSearch,
  MailX,
  Inbox,
  SendHorizontal,
  Phone,
  PhoneCall,
  PhoneIncoming,
  PhoneOutgoing,
  PhoneForwarded,
  PhoneMissed,
  PhoneOff,
  Voicemail,
  Nfc,
  Bluetooth,
  Globe,
  Globe2,
  GlobeLock,
  Server,
  ServerCog,
  ServerCrash,
  Network,
  Database,
  HardDrive,
  Cloud,
  CloudCog,
  CloudLightning,
  Cpu,
  CircuitBoard,
  Usb,
  Terminal,
  Code2,
  Bug,
  Webhook,
  KeyRound,
  Lock,
  Unlock,
  Laptop,
  Smartphone,
  Tablet,
  Router,
  Radio,
  Satellite,
  Radar,
  TowerControl,
  Wifi,
  QrCode,
  Scan,
  MapPin,
  MapPinned,
  LocateFixed,
  Route,
  Milestone,
  Navigation,
  Compass,
  Map,
  Car,
  Truck,
  Bus,
  TramFront,
  Train,
  Bike,
  Plane,
  Rocket,
  Ship,
  Anchor,
  Cctv,
  Camera,
  Video,
  Mic,
  Headphones,
  Wallet,
  WalletCards,
  CreditCard,
  Banknote,
  BanknoteArrowUp,
  DollarSign,
  Euro,
  Bitcoin,
  Coins,
  Receipt,
  PiggyBank,
  Vault,
  Gem,
  Percent,
  TrendingUp,
  Briefcase,
  FileText,
  FileSearch,
  FileBadge,
  FileLock,
  FileJson,
  FileCheck,
  FileWarning,
  FileSpreadsheet,
  FileKey,
  FileCode,
  ScrollText,
  Folder,
  FolderLock,
  FolderSearch,
  Archive,
  BookOpen,
  Newspaper,
  ClipboardList,
  Link2,
  Hash,
  Tag,
  Bookmark,
  Flag,
  Bell,
  AlertTriangle,
  Calendar,
  Clock,
  MessageSquare,
  MessageCircle,
  MessagesSquare,
  Megaphone,
  Podcast,
  Github,
  Linkedin,
  Youtube,
  Instagram,
  Twitter,
  Facebook,
  Send,
  Share2,
  Search,
  Zap,
  Layers,
  Award,
  BadgeCheck,
  BadgeAlert,
  StickyNote,
  Box,
} from 'lucide-react';
import type { EntityType, IconId, NodeColor } from '../types/graph';

export interface OsintEntityPreset {
  type: EntityType;
  labelEn: string;
  labelKa: string;
  icon: IconId;
  color: NodeColor;
  placeholderEn: string;
  placeholderKa: string;
}

export const OSINT_ENTITY_TYPES: OsintEntityPreset[] = [
  { type: 'person', labelEn: 'Person', labelKa: 'პიროვნება', icon: 'userround', color: 'blue', placeholderEn: 'Alex Mercer', placeholderKa: 'ალექს მერსერი' },
  { type: 'organization', labelEn: 'Organization / Company', labelKa: 'ორგანიზაცია / კომპანია', icon: 'building', color: 'violet', placeholderEn: 'Vanguard Cloud Ltd', placeholderKa: 'კომპანია' },
  { type: 'domain', labelEn: 'Domain / Website', labelKa: 'დომენი / ვებსაიტი', icon: 'globe', color: 'cyan', placeholderEn: 'example.io', placeholderKa: 'example.ge' },
  { type: 'email', labelEn: 'Email Address', labelKa: 'ელფოსტა', icon: 'mail', color: 'amber', placeholderEn: 'analyst@example.io', placeholderKa: 'user@example.ge' },
  { type: 'ip', labelEn: 'IP Address', labelKa: 'IP მისამართი', icon: 'server', color: 'rose', placeholderEn: '185.199.108.153', placeholderKa: '185.199.108.153' },
  { type: 'social', labelEn: 'Social Profile / Alias', labelKa: 'სოც. პროფილი / ფსევდონიმი', icon: 'at', color: 'emerald', placeholderEn: '@handle_osint', placeholderKa: '@nickname' },
  { type: 'phone', labelEn: 'Phone Number', labelKa: 'ტელეფონის ნომერი', icon: 'phone', color: 'orange', placeholderEn: '+1 555 014 8821', placeholderKa: '+995 5XX XXX XXX' },
  { type: 'location', labelEn: 'Location / Address', labelKa: 'ლოკაცია / მისამართი', icon: 'mappin', color: 'teal', placeholderEn: 'Zurich, CH', placeholderKa: 'თბილისი, GE' },
  { type: 'crypto', labelEn: 'Crypto Wallet / IBAN', labelKa: 'კრიპტო საფულე / IBAN', icon: 'wallet', color: 'gold', placeholderEn: '0x71C...9A2 / GE00TB...', placeholderKa: '0x71C... / GE00...' },
  { type: 'evidence', labelEn: 'Evidence / Note', labelKa: 'მტკიცებულება / ჩანაწერი', icon: 'filetext', color: 'slate', placeholderEn: 'WHOIS Snapshot #1', placeholderKa: 'მტკიცებულება #1' },
];

export function getEntityPreset(type?: EntityType): OsintEntityPreset {
  return OSINT_ENTITY_TYPES.find((e) => e.type === type) || OSINT_ENTITY_TYPES[9];
}

export type IconCategoryId = 'people' | 'orgs' | 'digital' | 'location' | 'finance' | 'docs';

export interface IconCategoryMeta {
  id: IconCategoryId;
  leadIcon: IconId;
  labelKa: string;
  labelEn: string;
  color: NodeColor;
}

export const ICON_CATEGORIES: IconCategoryMeta[] = [
  { id: 'people', leadIcon: 'userround', labelKa: 'პიროვნება / ხალხი', labelEn: 'People & Roles', color: 'blue' },
  { id: 'orgs', leadIcon: 'building', labelKa: 'ორგანიზაცია და უწყება', labelEn: 'Organizations & Sites', color: 'violet' },
  { id: 'digital', leadIcon: 'globe', labelKa: 'ციფრული და ქსელური', labelEn: 'Digital & Cyber', color: 'cyan' },
  { id: 'location', leadIcon: 'mappin', labelKa: 'ტრანსპორტი და ლოკაცია', labelEn: 'Transport & Location', color: 'teal' },
  { id: 'finance', leadIcon: 'wallet', labelKa: 'ფინანსები და აქტივები', labelEn: 'Finance & Crypto', color: 'gold' },
  { id: 'docs', leadIcon: 'filetext', labelKa: 'დოკუმენტები და ქსელები', labelEn: 'Documents & Evidence', color: 'slate' },
];

export interface IconCatalogEntry {
  id: IconId;
  category: IconCategoryId;
  entityTypes: EntityType[];
  labelKa: string;
  labelEn: string;
  defaultColor: NodeColor;
}

export const ICON_CATALOG: IconCatalogEntry[] = [
  // 1. People & Little Human Roles (27)
  { id: 'userround', category: 'people', entityTypes: ['person'], labelKa: 'პიროვნება', labelEn: 'Person', defaultColor: 'blue' },
  { id: 'user', category: 'people', entityTypes: ['person'], labelKa: 'სუბიექტი', labelEn: 'Individual', defaultColor: 'blue' },
  { id: 'users', category: 'people', entityTypes: ['person', 'organization', 'social'], labelKa: 'ჯგუფი', labelEn: 'Group', defaultColor: 'blue' },
  { id: 'usersround', category: 'people', entityTypes: ['person', 'organization'], labelKa: 'გუნდი / კავშირი', labelEn: 'Team / Crew', defaultColor: 'blue' },
  { id: 'personstanding', category: 'people', entityTypes: ['person'], labelKa: 'სილუეტი', labelEn: 'Standing Figure', defaultColor: 'blue' },
  { id: 'userroundcheck', category: 'people', entityTypes: ['person'], labelKa: 'დადასტურებული', labelEn: 'Verified Person', defaultColor: 'emerald' },
  { id: 'usercheck', category: 'people', entityTypes: ['person'], labelKa: 'იდენტიფიცირებული', labelEn: 'Identified', defaultColor: 'emerald' },
  { id: 'userroundplus', category: 'people', entityTypes: ['person'], labelKa: 'ახალი კონტაქტი', labelEn: 'New Contact', defaultColor: 'cyan' },
  { id: 'userroundminus', category: 'people', entityTypes: ['person'], labelKa: 'ყოფილი წევრი', labelEn: 'Former Member', defaultColor: 'amber' },
  { id: 'userroundx', category: 'people', entityTypes: ['person'], labelKa: 'დაბლოკილი პირი', labelEn: 'Blocked Person', defaultColor: 'rose' },
  { id: 'userroundsearch', category: 'people', entityTypes: ['person'], labelKa: 'ძებნილი / საეჭვო', labelEn: 'Suspect / Query', defaultColor: 'violet' },
  { id: 'userroundcog', category: 'people', entityTypes: ['person'], labelKa: 'ადმინისტრატორი', labelEn: 'Admin / Tech', defaultColor: 'slate' },
  { id: 'contact', category: 'people', entityTypes: ['person'], labelKa: 'პროფილი / დოსიე', labelEn: 'Profile Card', defaultColor: 'blue' },
  { id: 'idcard', category: 'people', entityTypes: ['person', 'evidence'], labelKa: 'პირადობა / ID', labelEn: 'ID Document', defaultColor: 'blue' },
  { id: 'venetianmask', category: 'people', entityTypes: ['person', 'social'], labelKa: 'შენიღბული / ალიასი', labelEn: 'Masked Alias', defaultColor: 'violet' },
  { id: 'crown', category: 'people', entityTypes: ['person'], labelKa: 'ლიდერი / მფლობელი', labelEn: 'Leader', defaultColor: 'gold' },
  { id: 'glasses', category: 'people', entityTypes: ['person'], labelKa: 'ანალიტიკოსი', labelEn: 'Analyst', defaultColor: 'slate' },
  { id: 'graduation', category: 'people', entityTypes: ['person'], labelKa: 'სტუდენტი / აკადემ.', labelEn: 'Academic', defaultColor: 'violet' },
  { id: 'stethoscope', category: 'people', entityTypes: ['person'], labelKa: 'ექიმი / მედიკოსი', labelEn: 'Doctor', defaultColor: 'rose' },
  { id: 'hardhat', category: 'people', entityTypes: ['person'], labelKa: 'ინჟინერი / ტექნიკოსი', labelEn: 'Engineer', defaultColor: 'orange' },
  { id: 'smile', category: 'people', entityTypes: ['person'], labelKa: 'მომხმარებელი', labelEn: 'Member', defaultColor: 'emerald' },
  { id: 'baby', category: 'people', entityTypes: ['person'], labelKa: 'არასრულწლოვანი', labelEn: 'Minor', defaultColor: 'cyan' },
  { id: 'accessibility', category: 'people', entityTypes: ['person'], labelKa: 'პირი (სპეც.)', labelEn: 'Person Alt', defaultColor: 'blue' },
  { id: 'ghost', category: 'people', entityTypes: ['person', 'social'], labelKa: 'ანონიმური', labelEn: 'Anonymous', defaultColor: 'slate' },
  { id: 'bot', category: 'people', entityTypes: ['person', 'social'], labelKa: 'ბოტი / ავტო', labelEn: 'Bot Account', defaultColor: 'violet' },
  { id: 'eye', category: 'people', entityTypes: ['person', 'evidence'], labelKa: 'მეთვალყურე', labelEn: 'Observer', defaultColor: 'amber' },
  { id: 'skull', category: 'people', entityTypes: ['person'], labelKa: 'რისკის სუბიექტი', labelEn: 'Threat Actor', defaultColor: 'rose' },

  // 2. Organizations & Facilities (18)
  { id: 'building', category: 'orgs', entityTypes: ['organization'], labelKa: 'კომპანია / ოფისი', labelEn: 'Company', defaultColor: 'violet' },
  { id: 'landmark', category: 'orgs', entityTypes: ['organization', 'crypto'], labelKa: 'უწყება / ბანკი', labelEn: 'Institution / Bank', defaultColor: 'violet' },
  { id: 'factory', category: 'orgs', entityTypes: ['organization'], labelKa: 'საწარმო / ქარხანა', labelEn: 'Factory', defaultColor: 'slate' },
  { id: 'store', category: 'orgs', entityTypes: ['organization'], labelKa: 'მაღაზია / ფილიალი', labelEn: 'Storefront', defaultColor: 'orange' },
  { id: 'warehouse', category: 'orgs', entityTypes: ['organization', 'location'], labelKa: 'საწყობი / ჰაბი', labelEn: 'Warehouse', defaultColor: 'slate' },
  { id: 'medical', category: 'orgs', entityTypes: ['organization'], labelKa: 'კლინიკა / ჰოსპიტალი', labelEn: 'Hospital', defaultColor: 'rose' },
  { id: 'gavel', category: 'orgs', entityTypes: ['organization', 'evidence'], labelKa: 'სასამართლო', labelEn: 'Court', defaultColor: 'slate' },
  { id: 'scale', category: 'orgs', entityTypes: ['organization'], labelKa: 'სამართალი / რეგულატორი', labelEn: 'Regulator', defaultColor: 'amber' },
  { id: 'briefcase', category: 'orgs', entityTypes: ['organization', 'crypto'], labelKa: 'ჰოლდინგი / კონტრაქტი', labelEn: 'Holding / Contract', defaultColor: 'violet' },
  { id: 'shield', category: 'orgs', entityTypes: ['organization'], labelKa: 'უსაფრთხოება', labelEn: 'Security', defaultColor: 'emerald' },
  { id: 'shieldcheck', category: 'orgs', entityTypes: ['organization', 'domain'], labelKa: 'ვერიფიცირებული', labelEn: 'Verified Org', defaultColor: 'emerald' },
  { id: 'shieldalert', category: 'orgs', entityTypes: ['organization', 'email'], labelKa: 'საფრთხის შემცველი', labelEn: 'Alert Org', defaultColor: 'amber' },
  { id: 'shieldx', category: 'orgs', entityTypes: ['organization'], labelKa: 'სანქცირებული', labelEn: 'Sanctioned', defaultColor: 'rose' },
  { id: 'shieldban', category: 'orgs', entityTypes: ['organization', 'ip'], labelKa: 'აკრძალული / დაბლოკილი', labelEn: 'Banned Entity', defaultColor: 'rose' },
  { id: 'shieldquestion', category: 'orgs', entityTypes: ['organization'], labelKa: 'გაურკვეველი სტატუსი', labelEn: 'Unverified Org', defaultColor: 'amber' },
  { id: 'target', category: 'orgs', entityTypes: ['organization', 'ip'], labelKa: 'სამიზნე ობიექტი', labelEn: 'Target', defaultColor: 'rose' },
  { id: 'fingerprint', category: 'orgs', entityTypes: ['organization', 'evidence'], labelKa: 'ბიომეტრია / იდენტობა', labelEn: 'Biometric', defaultColor: 'cyan' },

  // 3. Domain & Web (12)
  { id: 'globe', category: 'digital', entityTypes: ['domain'], labelKa: 'დომენი / ვებსაიტი', labelEn: 'Domain', defaultColor: 'cyan' },
  { id: 'globe2', category: 'digital', entityTypes: ['domain'], labelKa: 'საერთაშორისო დომენი', labelEn: 'Global Domain', defaultColor: 'cyan' },
  { id: 'globelock', category: 'digital', entityTypes: ['domain'], labelKa: 'დაცული HTTPS / SSL', labelEn: 'SSL / Protected Domain', defaultColor: 'emerald' },
  { id: 'link', category: 'digital', entityTypes: ['domain', 'evidence'], labelKa: 'ბმული / URL', labelEn: 'URL Link', defaultColor: 'blue' },
  { id: 'webhook', category: 'digital', entityTypes: ['domain'], labelKa: 'ვებჰუკი / Callback', labelEn: 'Webhook', defaultColor: 'violet' },
  { id: 'cloud', category: 'digital', entityTypes: ['domain', 'ip'], labelKa: 'ღრუბლოვანი სერვისი', labelEn: 'Cloud', defaultColor: 'cyan' },
  { id: 'cloudcog', category: 'digital', entityTypes: ['domain', 'ip'], labelKa: 'ღრუბლოვანი კონფიგ.', labelEn: 'Cloud Config', defaultColor: 'cyan' },
  { id: 'cloudlightning', category: 'digital', entityTypes: ['domain'], labelKa: 'CDN / Cloudflare', labelEn: 'CDN / Edge', defaultColor: 'amber' },
  { id: 'code', category: 'digital', entityTypes: ['domain'], labelKa: 'API / ვებ-კოდი', labelEn: 'Code / API', defaultColor: 'blue' },
  { id: 'lock', category: 'digital', entityTypes: ['domain', 'email', 'ip'], labelKa: 'დაშიფრული / დახურული', labelEn: 'Encrypted', defaultColor: 'rose' },
  { id: 'unlock', category: 'digital', entityTypes: ['domain', 'ip'], labelKa: 'ღია წვდომა', labelEn: 'Open Access', defaultColor: 'emerald' },
  { id: 'layers', category: 'digital', entityTypes: ['domain', 'evidence'], labelKa: 'ქვედომენები / DNS', labelEn: 'Subdomains / DNS', defaultColor: 'violet' },

  // 4. Email & Messaging (10)
  { id: 'mail', category: 'digital', entityTypes: ['email'], labelKa: 'ელფოსტა', labelEn: 'Email', defaultColor: 'amber' },
  { id: 'mailopen', category: 'digital', entityTypes: ['email'], labelKa: 'წაკითხული წერილი', labelEn: 'Opened Mail', defaultColor: 'amber' },
  { id: 'mailcheck', category: 'digital', entityTypes: ['email'], labelKa: 'დადასტურებული ფოსტა', labelEn: 'Verified Mail', defaultColor: 'emerald' },
  { id: 'mailwarning', category: 'digital', entityTypes: ['email'], labelKa: 'ფიშინგი / საეჭვო', labelEn: 'Phishing / Risk Mail', defaultColor: 'rose' },
  { id: 'mailplus', category: 'digital', entityTypes: ['email'], labelKa: 'ალიასი / დამატებითი', labelEn: 'Alias Inbox', defaultColor: 'cyan' },
  { id: 'mailsearch', category: 'digital', entityTypes: ['email'], labelKa: 'გაჟონვაში ძებნა', labelEn: 'Breach Lookup', defaultColor: 'violet' },
  { id: 'mailx', category: 'digital', entityTypes: ['email'], labelKa: 'დაბლოკილი / გაუქმებული', labelEn: 'Bounced / Dead Mail', defaultColor: 'slate' },
  { id: 'inbox', category: 'digital', entityTypes: ['email'], labelKa: 'საფოსტო ყუთი', labelEn: 'Inbox', defaultColor: 'amber' },
  { id: 'sendhorizontal', category: 'digital', entityTypes: ['email'], labelKa: 'გამავალი მეილი / SMTP', labelEn: 'Outbound / SMTP', defaultColor: 'blue' },

  // 5. IP, Server & Infrastructure (19)
  { id: 'server', category: 'digital', entityTypes: ['ip'], labelKa: 'სერვერი / IP', labelEn: 'Server / IP', defaultColor: 'rose' },
  { id: 'servercog', category: 'digital', entityTypes: ['ip'], labelKa: 'კონფიგ. სერვერი', labelEn: 'Managed Server', defaultColor: 'amber' },
  { id: 'servercrash', category: 'digital', entityTypes: ['ip'], labelKa: 'დაზიანებული / გათიშული', labelEn: 'Crashed / Offline', defaultColor: 'rose' },
  { id: 'network', category: 'digital', entityTypes: ['ip', 'domain'], labelKa: 'ASN / ქსელი', labelEn: 'Network / ASN', defaultColor: 'cyan' },
  { id: 'database', category: 'digital', entityTypes: ['ip', 'evidence'], labelKa: 'მონაცემთა ბაზა', labelEn: 'Database', defaultColor: 'cyan' },
  { id: 'harddrive', category: 'digital', entityTypes: ['ip', 'evidence'], labelKa: 'საცავი / დისკი', labelEn: 'Hard Drive', defaultColor: 'slate' },
  { id: 'cpu', category: 'digital', entityTypes: ['ip'], labelKa: 'ჰოსტინგ კვანძი / CPU', labelEn: 'Compute Node', defaultColor: 'slate' },
  { id: 'circuit', category: 'digital', entityTypes: ['ip'], labelKa: 'აპარატურა', labelEn: 'Hardware', defaultColor: 'emerald' },
  { id: 'router', category: 'digital', entityTypes: ['ip'], labelKa: 'როუტერი / Gateway', labelEn: 'Router', defaultColor: 'cyan' },
  { id: 'wifi', category: 'digital', entityTypes: ['ip', 'location'], labelKa: 'Wi-Fi წერტილი', labelEn: 'Wi-Fi Access Point', defaultColor: 'cyan' },
  { id: 'bluetooth', category: 'digital', entityTypes: ['ip', 'phone'], labelKa: 'Bluetooth სიგნალი', labelEn: 'Bluetooth', defaultColor: 'blue' },
  { id: 'terminal', category: 'digital', entityTypes: ['ip'], labelKa: 'SSH / ტერმინალი', labelEn: 'Terminal / SSH', defaultColor: 'slate' },
  { id: 'bug', category: 'digital', entityTypes: ['ip', 'domain'], labelKa: 'სისუსტე / Malware', labelEn: 'Vulnerability', defaultColor: 'rose' },
  { id: 'siren', category: 'orgs', entityTypes: ['ip', 'evidence'], labelKa: 'ინციდენტი / C2', labelEn: 'Incident / C2', defaultColor: 'rose' },
  { id: 'radar', category: 'digital', entityTypes: ['ip', 'domain'], labelKa: 'პორტების სკანი', labelEn: 'Radar / Recon', defaultColor: 'emerald' },
  { id: 'satellite', category: 'digital', entityTypes: ['ip', 'location'], labelKa: 'სატელიტი / Starlink', labelEn: 'Satellite', defaultColor: 'violet' },
  { id: 'usb', category: 'digital', entityTypes: ['ip', 'evidence'], labelKa: 'USB / მატარებელი', labelEn: 'USB Drive', defaultColor: 'amber' },
  { id: 'laptop', category: 'digital', entityTypes: ['ip', 'person'], labelKa: 'სამუშაო სადგური', labelEn: 'Workstation', defaultColor: 'slate' },
  { id: 'key', category: 'digital', entityTypes: ['ip', 'crypto', 'email'], labelKa: 'SSH / API გასაღები', labelEn: 'API / SSH Key', defaultColor: 'gold' },

  // 6. Social Profiles & Platforms (18)
  { id: 'at', category: 'digital', entityTypes: ['social', 'email'], labelKa: 'ნიკნეიმი / @Handle', labelEn: 'Username / Handle', defaultColor: 'emerald' },
  { id: 'send', category: 'docs', entityTypes: ['social'], labelKa: 'Telegram / არხი', labelEn: 'Telegram / Channel', defaultColor: 'cyan' },
  { id: 'message', category: 'docs', entityTypes: ['social'], labelKa: 'ჩატი / მესენჯერი', labelEn: 'Chat', defaultColor: 'blue' },
  { id: 'messagecircle', category: 'docs', entityTypes: ['social'], labelKa: 'კომენტარი / პოსტი', labelEn: 'Comment / Post', defaultColor: 'emerald' },
  { id: 'messagessquare', category: 'docs', entityTypes: ['social'], labelKa: 'ფორუმი / დისკუსია', labelEn: 'Forum Thread', defaultColor: 'violet' },
  { id: 'megaphone', category: 'docs', entityTypes: ['social'], labelKa: 'საჯარო არხი / პროპაგ.', labelEn: 'Broadcast Channel', defaultColor: 'orange' },
  { id: 'podcast', category: 'docs', entityTypes: ['social'], labelKa: 'პოდკასტი / აუდიო', labelEn: 'Podcast / Stream', defaultColor: 'violet' },
  { id: 'share', category: 'docs', entityTypes: ['social'], labelKa: 'სოც. ქსელი', labelEn: 'Social Network', defaultColor: 'emerald' },
  { id: 'hash', category: 'docs', entityTypes: ['social'], labelKa: 'ჰეშტეგი', labelEn: 'Hashtag', defaultColor: 'violet' },
  { id: 'badgecheck', category: 'docs', entityTypes: ['social', 'person'], labelKa: 'ვერიფიც. პროფილი', labelEn: 'Verified Profile', defaultColor: 'blue' },
  { id: 'badgealert', category: 'docs', entityTypes: ['social'], labelKa: 'საეჭვო / ფეიქი', labelEn: 'Flagged Account', defaultColor: 'rose' },
  { id: 'facebook', category: 'docs', entityTypes: ['social'], labelKa: 'Facebook', labelEn: 'Facebook', defaultColor: 'blue' },
  { id: 'instagram', category: 'docs', entityTypes: ['social'], labelKa: 'Instagram', labelEn: 'Instagram', defaultColor: 'rose' },
  { id: 'twitter', category: 'docs', entityTypes: ['social'], labelKa: 'X / Twitter', labelEn: 'X / Twitter', defaultColor: 'cyan' },
  { id: 'linkedin', category: 'docs', entityTypes: ['social'], labelKa: 'LinkedIn', labelEn: 'LinkedIn', defaultColor: 'blue' },
  { id: 'youtube', category: 'docs', entityTypes: ['social'], labelKa: 'YouTube', labelEn: 'YouTube', defaultColor: 'rose' },
  { id: 'github', category: 'docs', entityTypes: ['social', 'domain'], labelKa: 'GitHub / კოდი', labelEn: 'GitHub', defaultColor: 'slate' },
  { id: 'bookmark', category: 'docs', entityTypes: ['social', 'evidence'], labelKa: 'შენახული პოსტი', labelEn: 'Saved Post', defaultColor: 'amber' },

  // 7. Phone & Telecom (15)
  { id: 'phone', category: 'digital', entityTypes: ['phone'], labelKa: 'ტელეფონის ნომერი', labelEn: 'Phone Number', defaultColor: 'orange' },
  { id: 'phonecall', category: 'digital', entityTypes: ['phone'], labelKa: 'აქტიური ზარი', labelEn: 'Active Call', defaultColor: 'emerald' },
  { id: 'phoneincoming', category: 'digital', entityTypes: ['phone'], labelKa: 'შემომავალი ზარი', labelEn: 'Incoming Call', defaultColor: 'cyan' },
  { id: 'phoneoutgoing', category: 'digital', entityTypes: ['phone'], labelKa: 'გამავალი ზარი', labelEn: 'Outgoing Call', defaultColor: 'orange' },
  { id: 'phoneforwarded', category: 'digital', entityTypes: ['phone'], labelKa: 'გადამისამართება', labelEn: 'Forwarded Call', defaultColor: 'amber' },
  { id: 'phonemissed', category: 'digital', entityTypes: ['phone'], labelKa: 'გამოტოვებული ზარი', labelEn: 'Missed Call', defaultColor: 'rose' },
  { id: 'phoneoff', category: 'digital', entityTypes: ['phone'], labelKa: 'გამორთული ნომერი', labelEn: 'Offline Phone', defaultColor: 'slate' },
  { id: 'voicemail', category: 'digital', entityTypes: ['phone'], labelKa: 'ხმოვანი ფოსტა', labelEn: 'Voicemail', defaultColor: 'violet' },
  { id: 'smartphone', category: 'digital', entityTypes: ['phone'], labelKa: 'სმარტფონი / IMEI', labelEn: 'Smartphone / IMEI', defaultColor: 'blue' },
  { id: 'tablet', category: 'digital', entityTypes: ['phone'], labelKa: 'პლანშეტი', labelEn: 'Tablet', defaultColor: 'blue' },
  { id: 'tower', category: 'digital', entityTypes: ['phone', 'location'], labelKa: 'ფიჭური ანძა', labelEn: 'Cell Tower', defaultColor: 'orange' },
  { id: 'radio', category: 'digital', entityTypes: ['phone'], labelKa: 'რადიო / რაცია', labelEn: 'Radio Signal', defaultColor: 'amber' },
  { id: 'nfc', category: 'digital', entityTypes: ['phone'], labelKa: 'NFC / SIM მოდული', labelEn: 'NFC / SIM', defaultColor: 'teal' },
  { id: 'qrcode', category: 'digital', entityTypes: ['phone', 'crypto'], labelKa: 'QR / WhatsApp კოდი', labelEn: 'QR Code', defaultColor: 'slate' },
  { id: 'headphones', category: 'location', entityTypes: ['phone', 'evidence'], labelKa: 'აუდიო მონიტორინგი', labelEn: 'Audio Monitoring', defaultColor: 'slate' },

  // 8. Location, GEOINT & Transport (22)
  { id: 'mappin', category: 'location', entityTypes: ['location'], labelKa: 'მისამართი / წერტილი', labelEn: 'Location Pin', defaultColor: 'teal' },
  { id: 'mappinned', category: 'location', entityTypes: ['location'], labelKa: 'ზუსტი გეოლოკაცია', labelEn: 'Pinned Address', defaultColor: 'teal' },
  { id: 'locatefixed', category: 'location', entityTypes: ['location'], labelKa: 'GPS ფიქსაცია', labelEn: 'GPS Fix', defaultColor: 'emerald' },
  { id: 'compass', category: 'location', entityTypes: ['location'], labelKa: 'კოორდინატი', labelEn: 'Coordinates', defaultColor: 'teal' },
  { id: 'map', category: 'location', entityTypes: ['location'], labelKa: 'რუკა / რეგიონი', labelEn: 'Region Map', defaultColor: 'teal' },
  { id: 'route', category: 'location', entityTypes: ['location'], labelKa: 'მარშრუტი / გადაადგ.', labelEn: 'Route / Track', defaultColor: 'blue' },
  { id: 'navigation', category: 'location', entityTypes: ['location'], labelKa: 'მიმართულება', labelEn: 'Navigation', defaultColor: 'blue' },
  { id: 'milestone', category: 'location', entityTypes: ['location'], labelKa: 'საზღვარი / პოსტი', labelEn: 'Checkpoint', defaultColor: 'amber' },
  { id: 'home', category: 'orgs', entityTypes: ['location'], labelKa: 'საცხოვრებელი ბინა', labelEn: 'Residence', defaultColor: 'amber' },
  { id: 'car', category: 'location', entityTypes: ['location'], labelKa: 'ავტომობილი', labelEn: 'Vehicle', defaultColor: 'slate' },
  { id: 'truck', category: 'location', entityTypes: ['location'], labelKa: 'სატვირთო / ლოჯისტიკა', labelEn: 'Truck', defaultColor: 'orange' },
  { id: 'bus', category: 'location', entityTypes: ['location'], labelKa: 'ავტობუსი', labelEn: 'Bus', defaultColor: 'amber' },
  { id: 'tram', category: 'location', entityTypes: ['location'], labelKa: 'მეტრო / ტრამვაი', labelEn: 'Transit', defaultColor: 'cyan' },
  { id: 'train', category: 'location', entityTypes: ['location'], labelKa: 'მატარებელი', labelEn: 'Train', defaultColor: 'slate' },
  { id: 'bike', category: 'location', entityTypes: ['location'], labelKa: 'კურიერი / მოტო', labelEn: 'Bike / Courier', defaultColor: 'emerald' },
  { id: 'plane', category: 'location', entityTypes: ['location'], labelKa: 'ავიარეისი / ბორტი', labelEn: 'Flight', defaultColor: 'blue' },
  { id: 'rocket', category: 'location', entityTypes: ['location'], labelKa: 'აეროკოსმოსური', labelEn: 'Aerospace', defaultColor: 'rose' },
  { id: 'ship', category: 'location', entityTypes: ['location'], labelKa: 'გემი / AIS', labelEn: 'Vessel / AIS', defaultColor: 'cyan' },
  { id: 'anchor', category: 'location', entityTypes: ['location'], labelKa: 'პორტი / ნავსადგური', labelEn: 'Port', defaultColor: 'blue' },
  { id: 'cctv', category: 'location', entityTypes: ['location', 'evidence'], labelKa: 'სათვალთვალო კამერა', labelEn: 'CCTV', defaultColor: 'rose' },

  // 9. Crypto, Finance & Assets (16)
  { id: 'wallet', category: 'finance', entityTypes: ['crypto'], labelKa: 'საფულე / IBAN', labelEn: 'Wallet / IBAN', defaultColor: 'gold' },
  { id: 'walletcards', category: 'finance', entityTypes: ['crypto'], labelKa: 'მულტი-საფულე', labelEn: 'Multi-Wallet', defaultColor: 'gold' },
  { id: 'bitcoin', category: 'finance', entityTypes: ['crypto'], labelKa: 'ბიტკოინი (BTC)', labelEn: 'Bitcoin (BTC)', defaultColor: 'gold' },
  { id: 'coins', category: 'finance', entityTypes: ['crypto'], labelKa: 'კრიპტო ტოკენი', labelEn: 'Crypto Token', defaultColor: 'gold' },
  { id: 'creditcard', category: 'finance', entityTypes: ['crypto'], labelKa: 'საბანკო ბარათი', labelEn: 'Bank Card', defaultColor: 'amber' },
  { id: 'banknote', category: 'finance', entityTypes: ['crypto'], labelKa: 'ნაღდი / ტრანზაქცია', labelEn: 'Cash / Transfer', defaultColor: 'emerald' },
  { id: 'banknotearrowup', category: 'finance', entityTypes: ['crypto'], labelKa: 'გადარიცხვა', labelEn: 'Outbound Transfer', defaultColor: 'emerald' },
  { id: 'dollarsign', category: 'finance', entityTypes: ['crypto'], labelKa: 'USD ანგარიში', labelEn: 'USD Account', defaultColor: 'emerald' },
  { id: 'euro', category: 'finance', entityTypes: ['crypto'], labelKa: 'EUR / SEPA', labelEn: 'EUR / SEPA', defaultColor: 'blue' },
  { id: 'receipt', category: 'finance', entityTypes: ['crypto', 'evidence'], labelKa: 'ინვოისი / ჩეკი', labelEn: 'Invoice / Receipt', defaultColor: 'slate' },
  { id: 'piggybank', category: 'finance', entityTypes: ['crypto'], labelKa: 'ფონდი / რეზერვი', labelEn: 'Reserve', defaultColor: 'orange' },
  { id: 'vault', category: 'finance', entityTypes: ['crypto'], labelKa: 'სეიფი / Cold Wallet', labelEn: 'Cold Vault', defaultColor: 'slate' },
  { id: 'gem', category: 'finance', entityTypes: ['crypto'], labelKa: 'ძვირფასი აქტივი', labelEn: 'High-Value Asset', defaultColor: 'cyan' },
  { id: 'percent', category: 'finance', entityTypes: ['crypto', 'organization'], labelKa: 'წილი / ბენეფიციარი', labelEn: 'Equity Share %', defaultColor: 'violet' },
  { id: 'trending', category: 'finance', entityTypes: ['crypto'], labelKa: 'ფინანსური ნაკადი', labelEn: 'Financial Flow', defaultColor: 'emerald' },

  // 10. Evidence, Files & Documents (25)
  { id: 'filetext', category: 'docs', entityTypes: ['evidence'], labelKa: 'დოკუმენტი / მტკიცებ.', labelEn: 'Document', defaultColor: 'slate' },
  { id: 'filesearch', category: 'docs', entityTypes: ['evidence'], labelKa: 'გამოსაძიებელი ფაილი', labelEn: 'Audit File', defaultColor: 'blue' },
  { id: 'filecheck', category: 'docs', entityTypes: ['evidence'], labelKa: 'დამოწმებული ფაილი', labelEn: 'Verified Doc', defaultColor: 'emerald' },
  { id: 'filewarning', category: 'docs', entityTypes: ['evidence'], labelKa: 'საეჭვო დოკუმენტი', labelEn: 'Flagged Doc', defaultColor: 'rose' },
  { id: 'filebadge', category: 'docs', entityTypes: ['evidence', 'organization'], labelKa: 'ლიცენზია / ცნობა', labelEn: 'License / Cert', defaultColor: 'gold' },
  { id: 'filelock', category: 'docs', entityTypes: ['evidence'], labelKa: 'კონფიდენციალური', labelEn: 'Classified File', defaultColor: 'rose' },
  { id: 'filejson', category: 'docs', entityTypes: ['evidence', 'domain'], labelKa: 'JSON / Dump მონაცემი', labelEn: 'JSON / Data Dump', defaultColor: 'cyan' },
  { id: 'filespreadsheet', category: 'docs', entityTypes: ['evidence'], labelKa: 'ცხრილი / რეესტრი', labelEn: 'Spreadsheet', defaultColor: 'emerald' },
  { id: 'filekey', category: 'docs', entityTypes: ['evidence'], labelKa: 'საიდუმლო ფაილი', labelEn: 'Key File', defaultColor: 'amber' },
  { id: 'filecode', category: 'docs', entityTypes: ['evidence', 'domain'], labelKa: 'კოდის ფაილი / სკრიპტი', labelEn: 'Source File', defaultColor: 'blue' },
  { id: 'scrolltext', category: 'docs', entityTypes: ['evidence'], labelKa: 'ლოგი / ტრანსკრიპტი', labelEn: 'Log / Transcript', defaultColor: 'slate' },
  { id: 'folder', category: 'docs', entityTypes: ['evidence'], labelKa: 'საქაღალდე', labelEn: 'Folder', defaultColor: 'amber' },
  { id: 'folderlock', category: 'docs', entityTypes: ['evidence'], labelKa: 'დახურული საქმე', labelEn: 'Sealed Folder', defaultColor: 'rose' },
  { id: 'foldersearch', category: 'docs', entityTypes: ['evidence'], labelKa: 'საქმის მასალები', labelEn: 'Case Files', defaultColor: 'blue' },
  { id: 'archive', category: 'docs', entityTypes: ['evidence'], labelKa: 'არქივი / Snapshot', labelEn: 'Archive', defaultColor: 'slate' },
  { id: 'book', category: 'docs', entityTypes: ['evidence'], labelKa: 'რეესტრი / წყარო', labelEn: 'Registry', defaultColor: 'blue' },
  { id: 'newspaper', category: 'docs', entityTypes: ['evidence'], labelKa: 'მედია / სტატია', labelEn: 'News Article', defaultColor: 'slate' },
  { id: 'clipboard', category: 'docs', entityTypes: ['evidence'], labelKa: 'ჩამონათვალი / ოქმი', labelEn: 'Checklist', defaultColor: 'cyan' },
  { id: 'camera', category: 'location', entityTypes: ['evidence', 'social'], labelKa: 'ფოტო-მტკიცებულება', labelEn: 'Photo Evidence', defaultColor: 'violet' },
  { id: 'video', category: 'location', entityTypes: ['evidence', 'social'], labelKa: 'ვიდეო-მტკიცებულება', labelEn: 'Video Evidence', defaultColor: 'rose' },
  { id: 'mic', category: 'location', entityTypes: ['evidence', 'phone'], labelKa: 'აუდიოჩანაწერი', labelEn: 'Audio Record', defaultColor: 'amber' },
  { id: 'scan', category: 'digital', entityTypes: ['evidence'], labelKa: 'სკანი / OCR', labelEn: 'Scan / OCR', defaultColor: 'blue' },
  { id: 'search', category: 'docs', entityTypes: ['evidence', 'domain'], labelKa: 'ძიება / კვლევა', labelEn: 'Search / Pivot', defaultColor: 'blue' },
  { id: 'tag', category: 'docs', entityTypes: ['evidence'], labelKa: 'თეგი / მარკერი', labelEn: 'Tag', defaultColor: 'cyan' },
  { id: 'flag', category: 'docs', entityTypes: ['evidence'], labelKa: 'დროშა / პრიორიტეტი', labelEn: 'Flag', defaultColor: 'rose' },
  { id: 'bell', category: 'docs', entityTypes: ['evidence', 'email'], labelKa: 'შეტყობინება', labelEn: 'Notification', defaultColor: 'amber' },
  { id: 'alert', category: 'docs', entityTypes: ['evidence'], labelKa: 'გაფრთხილება / რისკი', labelEn: 'Warning', defaultColor: 'rose' },
  { id: 'calendar', category: 'docs', entityTypes: ['evidence'], labelKa: 'თარიღი / მოვლენა', labelEn: 'Date', defaultColor: 'orange' },
  { id: 'clock', category: 'docs', entityTypes: ['evidence'], labelKa: 'ქრონოლოგია', labelEn: 'Timeline', defaultColor: 'slate' },
  { id: 'zap', category: 'docs', entityTypes: ['evidence', 'domain'], labelKa: 'ტრიგერი / მოვლენა', labelEn: 'Trigger', defaultColor: 'amber' },
  { id: 'award', category: 'docs', entityTypes: ['evidence', 'organization'], labelKa: 'სერტიფიკატი', labelEn: 'Certificate', defaultColor: 'gold' },
  { id: 'stickynote', category: 'docs', entityTypes: ['evidence'], labelKa: 'ჩანაწერი / ბარათი', labelEn: 'Text Note', defaultColor: 'amber' },
  { id: 'box', category: 'docs', entityTypes: ['evidence'], labelKa: 'ჯგუფი / ჩარჩო', labelEn: 'Group Frame', defaultColor: 'slate' },
];

export function getIconsForEntityType(entityType: EntityType): IconCatalogEntry[] {
  const preset = getEntityPreset(entityType);
  const matching = ICON_CATALOG.filter((entry) => entry.entityTypes.includes(entityType));
  matching.sort((a, b) => {
    if (a.id === preset.icon) return -1;
    if (b.id === preset.icon) return 1;
    return 0;
  });
  return matching;
}

export const COLOR_TOKENS: Record<
  NodeColor,
  {
    nameKa: string;
    nameEn: string;
    hex: string;
    softBg: string;
    border: string;
    iconText: string;
  }
> = {
  slate: {
    nameKa: 'ნაცრისფერი',
    nameEn: 'Gray',
    hex: '#64748B',
    softBg: 'bg-slate-100 dark:bg-slate-800',
    border: 'border-slate-300 dark:border-slate-700',
    iconText: 'text-slate-700 dark:text-slate-300',
  },
  blue: {
    nameKa: 'ლურჯი',
    nameEn: 'Blue',
    hex: '#3B82F6',
    softBg: 'bg-blue-50 dark:bg-blue-950/60',
    border: 'border-blue-300 dark:border-blue-800',
    iconText: 'text-blue-600 dark:text-blue-400',
  },
  emerald: {
    nameKa: 'მწვანე',
    nameEn: 'Green',
    hex: '#10B981',
    softBg: 'bg-emerald-50 dark:bg-emerald-950/60',
    border: 'border-emerald-300 dark:border-emerald-800',
    iconText: 'text-emerald-600 dark:text-emerald-400',
  },
  amber: {
    nameKa: 'ქარვისფერი',
    nameEn: 'Amber',
    hex: '#F59E0B',
    softBg: 'bg-amber-50 dark:bg-amber-950/60',
    border: 'border-amber-300 dark:border-amber-800',
    iconText: 'text-amber-600 dark:text-amber-400',
  },
  rose: {
    nameKa: 'წითელი',
    nameEn: 'Red',
    hex: '#EF4444',
    softBg: 'bg-rose-50 dark:bg-rose-950/60',
    border: 'border-rose-300 dark:border-rose-800',
    iconText: 'text-rose-600 dark:text-rose-400',
  },
  violet: {
    nameKa: 'იასამნისფერი',
    nameEn: 'Purple',
    hex: '#A855F7',
    softBg: 'bg-violet-50 dark:bg-violet-950/60',
    border: 'border-violet-300 dark:border-violet-800',
    iconText: 'text-violet-600 dark:text-violet-400',
  },
  cyan: {
    nameKa: 'ცისფერი',
    nameEn: 'Cyan',
    hex: '#06B6D4',
    softBg: 'bg-cyan-50 dark:bg-cyan-950/60',
    border: 'border-cyan-300 dark:border-cyan-800',
    iconText: 'text-cyan-600 dark:text-cyan-400',
  },
  orange: {
    nameKa: 'ნარინჯისფერი',
    nameEn: 'Orange',
    hex: '#F97316',
    softBg: 'bg-orange-50 dark:bg-orange-950/60',
    border: 'border-orange-300 dark:border-orange-800',
    iconText: 'text-orange-600 dark:text-orange-400',
  },
  teal: {
    nameKa: 'ზურმუხტისფერი',
    nameEn: 'Teal',
    hex: '#14B8A6',
    softBg: 'bg-teal-50 dark:bg-teal-950/60',
    border: 'border-teal-300 dark:border-teal-800',
    iconText: 'text-teal-600 dark:text-teal-400',
  },
  gold: {
    nameKa: 'ოქროსფერი',
    nameEn: 'Gold',
    hex: '#EAB308',
    softBg: 'bg-yellow-50 dark:bg-yellow-950/50',
    border: 'border-yellow-300 dark:border-yellow-800',
    iconText: 'text-yellow-600 dark:text-yellow-400',
  },
};

export function GraphIcon({ id, className }: { id: IconId; className?: string }) {
  switch (id) {
    case 'user':
      return <User className={className} />;
    case 'users':
      return <Users className={className} />;
    case 'usersround':
      return <UsersRound className={className} />;
    case 'usercheck':
      return <UserCheck className={className} />;
    case 'userround':
      return <UserRound className={className} />;
    case 'userroundcheck':
      return <UserRoundCheck className={className} />;
    case 'userroundplus':
      return <UserRoundPlus className={className} />;
    case 'userroundminus':
      return <UserRoundMinus className={className} />;
    case 'userroundx':
      return <UserRoundX className={className} />;
    case 'userroundsearch':
      return <UserRoundSearch className={className} />;
    case 'userroundcog':
      return <UserRoundCog className={className} />;
    case 'personstanding':
      return <PersonStanding className={className} />;
    case 'baby':
      return <Baby className={className} />;
    case 'contact':
      return <Contact className={className} />;
    case 'idcard':
      return <IdCard className={className} />;
    case 'venetianmask':
      return <VenetianMask className={className} />;
    case 'bot':
      return <Bot className={className} />;
    case 'ghost':
      return <Ghost className={className} />;
    case 'smile':
      return <Smile className={className} />;
    case 'glasses':
      return <Glasses className={className} />;
    case 'crown':
      return <Crown className={className} />;
    case 'graduation':
      return <GraduationCap className={className} />;
    case 'stethoscope':
      return <Stethoscope className={className} />;
    case 'hardhat':
      return <HardHat className={className} />;
    case 'accessibility':
      return <Accessibility className={className} />;
    case 'skull':
      return <Skull className={className} />;
    case 'eye':
      return <Eye className={className} />;
    case 'building':
      return <Building2 className={className} />;
    case 'landmark':
      return <Landmark className={className} />;
    case 'factory':
      return <Factory className={className} />;
    case 'store':
      return <Store className={className} />;
    case 'home':
      return <Home className={className} />;
    case 'warehouse':
      return <Warehouse className={className} />;
    case 'medical':
      return <HeartPulse className={className} />;
    case 'gavel':
      return <Gavel className={className} />;
    case 'scale':
      return <Scale className={className} />;
    case 'shield':
      return <Shield className={className} />;
    case 'shieldcheck':
      return <ShieldCheck className={className} />;
    case 'shieldalert':
      return <ShieldAlert className={className} />;
    case 'shieldx':
      return <ShieldX className={className} />;
    case 'shieldban':
      return <ShieldBan className={className} />;
    case 'shieldquestion':
      return <ShieldQuestion className={className} />;
    case 'siren':
      return <Siren className={className} />;
    case 'target':
      return <Crosshair className={className} />;
    case 'fingerprint':
      return <Fingerprint className={className} />;
    case 'at':
      return <AtSign className={className} />;
    case 'mail':
      return <Mail className={className} />;
    case 'mailopen':
      return <MailOpen className={className} />;
    case 'mailcheck':
      return <MailCheck className={className} />;
    case 'mailwarning':
      return <MailWarning className={className} />;
    case 'mailplus':
      return <MailPlus className={className} />;
    case 'mailsearch':
      return <MailSearch className={className} />;
    case 'mailx':
      return <MailX className={className} />;
    case 'inbox':
      return <Inbox className={className} />;
    case 'sendhorizontal':
      return <SendHorizontal className={className} />;
    case 'phone':
      return <Phone className={className} />;
    case 'phonecall':
      return <PhoneCall className={className} />;
    case 'phoneincoming':
      return <PhoneIncoming className={className} />;
    case 'phoneoutgoing':
      return <PhoneOutgoing className={className} />;
    case 'phoneforwarded':
      return <PhoneForwarded className={className} />;
    case 'phonemissed':
      return <PhoneMissed className={className} />;
    case 'phoneoff':
      return <PhoneOff className={className} />;
    case 'voicemail':
      return <Voicemail className={className} />;
    case 'nfc':
      return <Nfc className={className} />;
    case 'bluetooth':
      return <Bluetooth className={className} />;
    case 'globe':
      return <Globe className={className} />;
    case 'globe2':
      return <Globe2 className={className} />;
    case 'globelock':
      return <GlobeLock className={className} />;
    case 'server':
      return <Server className={className} />;
    case 'servercog':
      return <ServerCog className={className} />;
    case 'servercrash':
      return <ServerCrash className={className} />;
    case 'network':
      return <Network className={className} />;
    case 'database':
      return <Database className={className} />;
    case 'harddrive':
      return <HardDrive className={className} />;
    case 'cloud':
      return <Cloud className={className} />;
    case 'cloudcog':
      return <CloudCog className={className} />;
    case 'cloudlightning':
      return <CloudLightning className={className} />;
    case 'cpu':
      return <Cpu className={className} />;
    case 'circuit':
      return <CircuitBoard className={className} />;
    case 'usb':
      return <Usb className={className} />;
    case 'terminal':
      return <Terminal className={className} />;
    case 'code':
      return <Code2 className={className} />;
    case 'bug':
      return <Bug className={className} />;
    case 'webhook':
      return <Webhook className={className} />;
    case 'key':
      return <KeyRound className={className} />;
    case 'lock':
      return <Lock className={className} />;
    case 'unlock':
      return <Unlock className={className} />;
    case 'laptop':
      return <Laptop className={className} />;
    case 'smartphone':
      return <Smartphone className={className} />;
    case 'tablet':
      return <Tablet className={className} />;
    case 'router':
      return <Router className={className} />;
    case 'radio':
      return <Radio className={className} />;
    case 'satellite':
      return <Satellite className={className} />;
    case 'radar':
      return <Radar className={className} />;
    case 'tower':
      return <TowerControl className={className} />;
    case 'wifi':
      return <Wifi className={className} />;
    case 'qrcode':
      return <QrCode className={className} />;
    case 'scan':
      return <Scan className={className} />;
    case 'mappin':
      return <MapPin className={className} />;
    case 'mappinned':
      return <MapPinned className={className} />;
    case 'locatefixed':
      return <LocateFixed className={className} />;
    case 'route':
      return <Route className={className} />;
    case 'milestone':
      return <Milestone className={className} />;
    case 'navigation':
      return <Navigation className={className} />;
    case 'compass':
      return <Compass className={className} />;
    case 'map':
      return <Map className={className} />;
    case 'car':
      return <Car className={className} />;
    case 'truck':
      return <Truck className={className} />;
    case 'bus':
      return <Bus className={className} />;
    case 'tram':
      return <TramFront className={className} />;
    case 'train':
      return <Train className={className} />;
    case 'bike':
      return <Bike className={className} />;
    case 'plane':
      return <Plane className={className} />;
    case 'rocket':
      return <Rocket className={className} />;
    case 'ship':
      return <Ship className={className} />;
    case 'anchor':
      return <Anchor className={className} />;
    case 'cctv':
      return <Cctv className={className} />;
    case 'camera':
      return <Camera className={className} />;
    case 'video':
      return <Video className={className} />;
    case 'mic':
      return <Mic className={className} />;
    case 'headphones':
      return <Headphones className={className} />;
    case 'wallet':
      return <Wallet className={className} />;
    case 'walletcards':
      return <WalletCards className={className} />;
    case 'creditcard':
      return <CreditCard className={className} />;
    case 'banknote':
      return <Banknote className={className} />;
    case 'banknotearrowup':
      return <BanknoteArrowUp className={className} />;
    case 'dollarsign':
      return <DollarSign className={className} />;
    case 'euro':
      return <Euro className={className} />;
    case 'bitcoin':
      return <Bitcoin className={className} />;
    case 'coins':
      return <Coins className={className} />;
    case 'receipt':
      return <Receipt className={className} />;
    case 'piggybank':
      return <PiggyBank className={className} />;
    case 'vault':
      return <Vault className={className} />;
    case 'gem':
      return <Gem className={className} />;
    case 'percent':
      return <Percent className={className} />;
    case 'trending':
      return <TrendingUp className={className} />;
    case 'briefcase':
      return <Briefcase className={className} />;
    case 'filetext':
      return <FileText className={className} />;
    case 'filesearch':
      return <FileSearch className={className} />;
    case 'filebadge':
      return <FileBadge className={className} />;
    case 'filelock':
      return <FileLock className={className} />;
    case 'filejson':
      return <FileJson className={className} />;
    case 'filecheck':
      return <FileCheck className={className} />;
    case 'filewarning':
      return <FileWarning className={className} />;
    case 'filespreadsheet':
      return <FileSpreadsheet className={className} />;
    case 'filekey':
      return <FileKey className={className} />;
    case 'filecode':
      return <FileCode className={className} />;
    case 'scrolltext':
      return <ScrollText className={className} />;
    case 'folder':
      return <Folder className={className} />;
    case 'folderlock':
      return <FolderLock className={className} />;
    case 'foldersearch':
      return <FolderSearch className={className} />;
    case 'archive':
      return <Archive className={className} />;
    case 'book':
      return <BookOpen className={className} />;
    case 'newspaper':
      return <Newspaper className={className} />;
    case 'clipboard':
      return <ClipboardList className={className} />;
    case 'link':
      return <Link2 className={className} />;
    case 'hash':
      return <Hash className={className} />;
    case 'tag':
      return <Tag className={className} />;
    case 'bookmark':
      return <Bookmark className={className} />;
    case 'flag':
      return <Flag className={className} />;
    case 'bell':
      return <Bell className={className} />;
    case 'alert':
      return <AlertTriangle className={className} />;
    case 'calendar':
      return <Calendar className={className} />;
    case 'clock':
      return <Clock className={className} />;
    case 'message':
      return <MessageSquare className={className} />;
    case 'messagecircle':
      return <MessageCircle className={className} />;
    case 'messagessquare':
      return <MessagesSquare className={className} />;
    case 'megaphone':
      return <Megaphone className={className} />;
    case 'podcast':
      return <Podcast className={className} />;
    case 'github':
      return <Github className={className} />;
    case 'linkedin':
      return <Linkedin className={className} />;
    case 'youtube':
      return <Youtube className={className} />;
    case 'instagram':
      return <Instagram className={className} />;
    case 'twitter':
      return <Twitter className={className} />;
    case 'facebook':
      return <Facebook className={className} />;
    case 'send':
      return <Send className={className} />;
    case 'share':
      return <Share2 className={className} />;
    case 'search':
      return <Search className={className} />;
    case 'zap':
      return <Zap className={className} />;
    case 'layers':
      return <Layers className={className} />;
    case 'award':
      return <Award className={className} />;
    case 'badgecheck':
      return <BadgeCheck className={className} />;
    case 'badgealert':
      return <BadgeAlert className={className} />;
    case 'stickynote':
      return <StickyNote className={className} />;
    case 'box':
    default:
      return <Box className={className} />;
  }
}
