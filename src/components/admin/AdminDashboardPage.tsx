import {
  Activity,
  Archive,
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Bell,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Dices,
  ExternalLink,
  FolderKanban,
  Globe,
  HelpCircle,
  Home,
  Inbox,
  Languages,
  Layers,
  LayoutDashboard,
  LayoutList,
  LogOut,
  Mail,
  Menu,
  Moon,
  Newspaper,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  Shield,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Sun,
  Users,
  Video,
  Wrench,
  X,
} from 'lucide-react';
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAdminAuth } from '../../context/AdminAuthContext';
import {
  getLanguageOption,
  Language,
  LANGUAGE_OPTIONS,
  useLanguage,
} from '../../context/LanguageContext';
import { cmsStore } from '../../services/cmsStore';
import { resolveAppAssetUrl } from '../../utils/assetUrl';
import {
  AdminArtistsManager,
  AdminDiceStageManager,
  AdminFaqsManager,
  AdminHeroBannersManager,
  AdminHomepageSectionsManager,
  AdminMenusManager,
  AdminNewsManager,
  AdminPageBlocksManager,
  AdminScheduleManager,
  AdminSiteSettingsManager,
  AdminSpotlightsManager,
  AdminTodayUpdateManager,
  AdminWorksManager,
} from './AdminBlockManagers';
import {
  AdminDirtyProvider,
  AdminUnsavedLeaveDialog,
  useAdminDirtyStatus,
} from './AdminSaveControls';
import { AdminTranslationsManager } from './AdminTranslationsManager';

const AdminInstallTutorialStudio = lazy(() =>
  import('./AdminInstallTutorialStudio').then((m) => ({
    default: m.AdminInstallTutorialStudio,
  }))
);
const AdminContactInbox = lazy(() =>
  import('./AdminContactInbox').then((m) => ({
    default: m.AdminContactInbox,
  }))
);
const AdminUsersManager = lazy(() =>
  import('./AdminUsersManager').then((m) => ({
    default: m.AdminUsersManager,
  }))
);
const AdminStatusCenterManager = lazy(() =>
  import('./AdminStatusAuditManager').then((m) => ({
    default: m.AdminStatusCenterManager,
  }))
);
const AdminAuditBackupManager = lazy(() =>
  import('./AdminStatusAuditManager').then((m) => ({
    default: m.AdminAuditBackupManager,
  }))
);
const AdminNotificationManager = lazy(() =>
  import('./AdminNotificationManager').then((m) => ({
    default: m.AdminNotificationManager,
  }))
);
const AdminDiceChartConsole = lazy(() =>
  import('./AdminDiceChartConsole').then((m) => ({
    default: m.AdminDiceChartConsole,
  }))
);
const AdminMvCounterManager = lazy(() =>
  import('./AdminMvCounterManager').then((m) => ({
    default: m.AdminMvCounterManager,
  }))
);

interface AdminDashboardPageProps {
  isDark: boolean;
  onToggleTheme: () => void;
  onNavigateHome: () => void;
}

type AdminSectionId =
  | 'overview'
  | 'sections'
  | 'banners'
  | 'today-update'
  | 'notifications'
  | 'dice-stage'
  | 'news'
  | 'schedule'
  | 'works'
  | 'artists'
  | 'faqs'
  | 'contact-inbox'
  | 'letter-to-sonray'
  | 'page-blocks'
  | 'ext-chart'
  | 'ext-live'
  | 'menus'
  | 'spotlights'
  | 'translations'
  | 'install-tutorial'
  | 'status-center'
  | 'audit-backup'
  | 'admin-users'
  | 'settings';

interface SidebarItem {
  id: AdminSectionId;
  label: string;
  hint: string;
  icon: typeof Layers;
}

interface SidebarGroup {
  groupLabel: string;
  groupSubtitle: string;
  groupIcon: typeof Layers;
  items: SidebarItem[];
}

const SIDEBAR_GROUPS: SidebarGroup[] = [
  {
    groupLabel: 'ภาพรวม',
    groupSubtitle: 'สรุปภาพรวมเว็บไซต์และทางลัดเข้าสู่เครื่องมือทุกหมวดหมู่',
    groupIcon: LayoutDashboard,
    items: [
      {
        id: 'overview',
        label: 'ภาพรวมแอดมิน',
        hint: 'สรุปสถานะเว็บไซต์ทั้งหมดและทางลัดเข้าสู่เมนูจัดการแต่ละส่วน',
        icon: LayoutDashboard,
      },
    ],
  },
  {
    groupLabel: 'จัดการหน้าแรก',
    groupSubtitle: 'ควบคุมโครงสร้างหน้าแรก แบนเนอร์ อัปเดตด่วน และการแจ้งเตือน',
    groupIcon: Home,
    items: [
      {
        id: 'sections',
        label: 'ลำดับบล็อกหน้าแรก',
        hint: 'ลากสลับลำดับและเปิด/ปิดส่วนแสดงผลบนหน้าแรกของเว็บไซต์',
        icon: LayoutList,
      },
      {
        id: 'banners',
        label: 'แบนเนอร์หลัก (Hero)',
        hint: 'เพิ่ม แก้ไข และจัดลำดับภาพแบนเนอร์เด่นบนสุดของหน้าแรก',
        icon: Layers,
      },
      {
        id: 'today-update',
        label: 'Today Update',
        hint: 'อัปเดตข่าวด่วนหรือรายการอัปเดตวันนี้บนหน้าแรก',
        icon: Sparkles,
      },
      {
        id: 'notifications',
        label: 'การแจ้งเตือน & อัปเดตล่าสุด',
        hint: 'จัดการข้อความกระดิ่งแจ้งเตือน ฟีดอัตโนมัติ และวันที่อัปเดตล่าสุด',
        icon: Bell,
      },
      {
        id: 'dice-stage',
        label: 'ลูกเต๋าหน้าแรก (Dice Stage)',
        hint: 'ตั้งค่าข้อความสุ่มและภาพลูกเต๋าแนะนำบนหน้าแรก',
        icon: Dices,
      },
    ],
  },
  {
    groupLabel: 'เนื้อหา & ศิลปิน',
    groupSubtitle: 'ตารางงาน ข่าวประกาศ ผลงานเพลง โปรไฟล์เมมเบอร์ และคำถามที่พบบ่อย',
    groupIcon: FolderKanban,
    items: [
      {
        id: 'schedule',
        label: 'ตารางงาน (#DICESCHEDULE)',
        hint: 'จัดการปฏิทินงาน เวลา สถานที่ สมาชิกที่เข้าร่วม และโปสเตอร์งาน',
        icon: Calendar,
      },
      {
        id: 'news',
        label: 'ข่าวสาร & ประกาศ',
        hint: 'เขียนข่าวใหม่ แก้ไขประกาศ และปักหมุดข่าวสำคัญ',
        icon: Newspaper,
      },
      {
        id: 'works',
        label: 'ผลงานของ DICE',
        hint: 'เพิ่มและอัปเดตรายการเพลง อัลบั้ม MV และช่องทางฟังเพลง',
        icon: Video,
      },
      {
        id: 'artists',
        label: 'ข้อมูลศิลปิน & เมมเบอร์',
        hint: 'แก้ไขโปรไฟล์สมาชิก DICE ทั้ง 10 คนและข้อมูลน่ารู้',
        icon: Users,
      },
      {
        id: 'faqs',
        label: 'คำถามที่พบบ่อย (FAQ)',
        hint: 'จัดการคำถาม-คำตอบช่วยเหลือแฟนคลับในหน้า /help และผลการค้นหา',
        icon: HelpCircle,
      },
    ],
  },
  {
    groupLabel: 'หน้าเว็บ & เมนู',
    groupSubtitle: 'ปรับหัวข้อบล็อก เมนูนำทาง การ์ดไฮไลท์ และคำแปล 8 ภาษา',
    groupIcon: Globe,
    items: [
      {
        id: 'page-blocks',
        label: 'หัวข้อ & บล็อกทุกหน้า',
        hint: 'ปรับชื่อหัวข้อ คำโปรย และบล็อกเสริมของแต่ละหน้าในเว็บไซต์',
        icon: LayoutList,
      },
      {
        id: 'menus',
        label: 'เมนู & ลำดับเมนู',
        hint: 'จัดการลิงก์และชื่อเมนูนำทางหลักของเว็บไซต์',
        icon: SlidersHorizontal,
      },
      {
        id: 'spotlights',
        label: 'ไฮไลท์เมนู (Spotlights)',
        hint: 'ตั้งค่าการ์ดแนะนำพิเศษในเมนูนำทาง',
        icon: Sparkles,
      },
      {
        id: 'letter-to-sonray',
        label: 'จดหมายถึงซันเรย์',
        hint: 'ปรับหัวข้อ คำอธิบาย และบล็อกเนื้อหาของหน้าจดหมายถึงซันเรย์',
        icon: Mail,
      },
      {
        id: 'translations',
        label: 'จัดการทุกภาษา (8 ภาษา)',
        hint: 'แก้ไขหรือสั่งแปลคำข้อความเว็บไซต์เป็นภาษาต่างประเทศอัตโนมัติ',
        icon: Languages,
      },
    ],
  },
  {
    groupLabel: 'ชุมชน & เครื่องมือ',
    groupSubtitle: 'กล่องข้อความติดต่อจากแฟนคลับ และเครื่องมือติดตามชาร์ต/ยอดวิว',
    groupIcon: Wrench,
    items: [
      {
        id: 'contact-inbox',
        label: 'ข้อความติดต่อ (Inbox)',
        hint: 'อ่าน ตอบกลับ และอัปเดตสถานะข้อความที่ส่งมาจากหน้าติดต่อ',
        icon: Inbox,
      },
      {
        id: 'ext-chart',
        label: 'DICE Chart',
        hint: 'อัปเดตอันดับเพลงและคะแนนบนชาร์ต Spotify & YouTube',
        icon: BarChart3,
      },
      {
        id: 'ext-live',
        label: 'DICE Live Count',
        hint: 'เพิ่ม/แก้ไข MV เป้าหมายยอดวิว และติดตามกราฟสถิติจาก YouTube API',
        icon: Activity,
      },
    ],
  },
  {
    groupLabel: 'ระบบ & ความปลอดภัย',
    groupSubtitle: 'ศูนย์ประกาศสถานะ สตูดิโอคู่มือแอป สำรองข้อมูล สิทธิ์ผู้ดูแล และตั้งค่าหลัก',
    groupIcon: Shield,
    items: [
      {
        id: 'status-center',
        label: 'ประกาศสถานะ & Changelog',
        hint: 'อัปเดตศูนย์ประกาศ แจ้งเหตุขัดข้อง ปิดปรับปรุง และบันทึกเวอร์ชัน',
        icon: Bell,
      },
      {
        id: 'install-tutorial',
        label: 'ภาพสอนติดตั้งแอป',
        hint: 'สร้างและดาวน์โหลดภาพคู่มือติดตั้งเว็บแอปบนมือถือและเดสก์ท็อป',
        icon: Smartphone,
      },
      {
        id: 'audit-backup',
        label: 'ประวัติแก้ไข & สำรองข้อมูล',
        hint: 'ตรวจสอบ Audit Log ย้อนหลัง Error Logs และส่งออก/กู้คืน Backup JSON',
        icon: Archive,
      },
      {
        id: 'admin-users',
        label: 'จัดการผู้ใช้ & สิทธิ์ (RBAC)',
        hint: 'ตรวจสอบรายชื่อบัญชีในระบบและกำหนดสิทธิ์ Member / Admin / Super Admin',
        icon: Shield,
      },
      {
        id: 'settings',
        label: 'ข้อมูลเว็บ & ช่องทางติดต่อ',
        hint: 'แก้ไขชื่อเว็บไซต์ โลโก้ คำโปรย และช่องทางติดต่อทางการ',
        icon: Settings,
      },
    ],
  },
];

const ALL_SIDEBAR_ITEMS = SIDEBAR_GROUPS.flatMap((g) => g.items);
const SIDEBAR_COLLAPSE_STORAGE_KEY = 'pfd-admin-sidebar-collapsed';

function SectionLoadingFallback({ text }: { text: string }) {
  return (
    <div className="rounded-2xl bg-white dark:bg-[#15131E] border border-[#E6E3EF] dark:border-[#282438] p-10 text-center text-sm text-[#5D5870] dark:text-[#B4AECC]">
      {text}
    </div>
  );
}

export function AdminDashboardPage(props: AdminDashboardPageProps) {
  return (
    <AdminDirtyProvider>
      <AdminDashboardShell {...props} />
    </AdminDirtyProvider>
  );
}

function AdminDashboardShell({
  isDark,
  onToggleTheme,
  onNavigateHome,
}: AdminDashboardPageProps) {
  const { adminUser, accessToken, signOut } = useAdminAuth();
  const { lang, setLang } = useLanguage();
  const { isDirty, setDirty } = useAdminDirtyStatus();
  const [activeSection, setActiveSection] = useState<AdminSectionId>(() => {
    if (typeof window !== 'undefined') {
      const requested = new URLSearchParams(window.location.search).get('section');
      if (requested && ALL_SIDEBAR_ITEMS.some((item) => item.id === requested)) {
        return requested as AdminSectionId;
      }
    }
    return 'overview';
  });
  const [sidebarQuery, setSidebarQuery] = useState('');
  const [overviewSearch, setOverviewSearch] = useState('');
  const [overviewGroupFilter, setOverviewGroupFilter] = useState<string>('all');
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.localStorage.getItem(SIDEBAR_COLLAPSE_STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const [pendingLeave, setPendingLeave] = useState<
    | { type: 'section'; id: AdminSectionId }
    | { type: 'home' }
    | { type: 'lang'; lang: Language }
    | null
  >(null);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const langMenuRef = useRef<HTMLDivElement>(null);
  const desktopSearchRef = useRef<HTMLInputElement>(null);
  const [justSaved, setJustSaved] = useState(false);
  const [syncWarning, setSyncWarning] = useState(false);
  const saveTimerRef = useRef<number | null>(null);
  const [contactStats, setContactStats] = useState<{ total: number; newCount: number } | null>(null);
  const [overviewStats, setOverviewStats] = useState<{
    totalNews: number;
    publishedNews: number;
    draftNews: number;
    upcomingEvents: number;
    pastEvents: number;
    totalWorks: number;
    totalMembers: number;
    totalFaqs: number;
    totalContactMessages: number;
    unreadContactMessages: number;
    totalPageviews: number;
    todayPageviews: number;
    totalEngagementViews: number;
    totalEngagementLikes: number;
  } | null>(null);

  const toggleDesktopSidebar = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(SIDEBAR_COLLAPSE_STORAGE_KEY, next ? '1' : '0');
      } catch {
        // Ignore storage restrictions
      }
      return next;
    });
  };

  const toggleSidebarGroup = (groupLabel: string) => {
    setCollapsedGroups((prev) => ({
      ...prev,
      [groupLabel]: !prev[groupLabel],
    }));
  };

  const fetchOverviewStats = useCallback(async () => {
    if (accessToken) {
      try {
        const res = await fetch('/api/admin/overview', {
          headers: { Authorization: `Bearer ${accessToken}` },
          cache: 'no-store',
        });
        if (res.ok) {
          const json = (await res.json()) as {
            stats?: {
              totalNews?: number;
              publishedNews?: number;
              draftNews?: number;
              upcomingEvents?: number;
              pastEvents?: number;
              totalWorks?: number;
              totalMembers?: number;
              totalFaqs?: number;
              totalContactMessages?: number;
              unreadContactMessages?: number;
              totalPageviews?: number;
              todayPageviews?: number;
              totalEngagementViews?: number;
              totalEngagementLikes?: number;
            };
          };
          if (json.stats) {
            const s = json.stats;
            setOverviewStats({
              totalNews: s.totalNews ?? 0,
              publishedNews: s.publishedNews ?? 0,
              draftNews: s.draftNews ?? 0,
              upcomingEvents: s.upcomingEvents ?? 0,
              pastEvents: s.pastEvents ?? 0,
              totalWorks: s.totalWorks ?? 0,
              totalMembers: s.totalMembers ?? 0,
              totalFaqs: s.totalFaqs ?? 0,
              totalContactMessages: s.totalContactMessages ?? 0,
              unreadContactMessages: s.unreadContactMessages ?? 0,
              totalPageviews: s.totalPageviews ?? 0,
              todayPageviews: s.todayPageviews ?? 0,
              totalEngagementViews: s.totalEngagementViews ?? 0,
              totalEngagementLikes: s.totalEngagementLikes ?? 0,
            });
            setContactStats({
              total: s.totalContactMessages ?? 0,
              newCount: s.unreadContactMessages ?? 0,
            });
          }
        }
      } catch {
        // Ignore transient network errors
      }
    }
  }, [accessToken]);

  useEffect(() => {
    if (!accessToken) return;
    void fetchOverviewStats();
  }, [accessToken, fetchOverviewStats]);

  useEffect(() => {
    if (activeSection === 'overview' || activeSection === 'contact-inbox') {
      void fetchOverviewStats();
    }
  }, [activeSection, fetchOverviewStats]);

  useEffect(() => {
    const onGlobalKeyDown = (e: KeyboardEvent) => {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (
        tag === 'input' ||
        tag === 'textarea' ||
        tag === 'select' ||
        target?.isContentEditable
      ) {
        return;
      }
      if (desktopSearchRef.current && window.innerWidth >= 1024 && !sidebarCollapsed) {
        e.preventDefault();
        desktopSearchRef.current.focus();
      }
    };
    document.addEventListener('keydown', onGlobalKeyDown);
    return () => document.removeEventListener('keydown', onGlobalKeyDown);
  }, [sidebarCollapsed]);

  useEffect(() => {
    if (!langMenuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (langMenuRef.current && !langMenuRef.current.contains(e.target as Node)) {
        setLangMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLangMenuOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [langMenuOpen]);

  const requestSectionChange = (nextId: AdminSectionId, closeMobile?: boolean) => {
    const groupForNext = SIDEBAR_GROUPS.find((g) => g.items.some((i) => i.id === nextId));
    if (groupForNext) {
      setCollapsedGroups((prev) =>
        prev[groupForNext.groupLabel] ? { ...prev, [groupForNext.groupLabel]: false } : prev
      );
    }

    if (nextId === activeSection) {
      if (closeMobile) setMobileSidebarOpen(false);
      return;
    }
    if (isDirty) {
      setPendingLeave({ type: 'section', id: nextId });
      if (closeMobile) setMobileSidebarOpen(false);
      return;
    }
    setActiveSection(nextId);
    if (closeMobile) setMobileSidebarOpen(false);
  };

  const requestNavigateHome = () => {
    if (isDirty) {
      setPendingLeave({ type: 'home' });
      return;
    }
    onNavigateHome();
  };

  const requestLanguageChange = (nextLang: Language) => {
    setLangMenuOpen(false);
    if (nextLang === lang) return;
    if (isDirty) {
      setPendingLeave({ type: 'lang', lang: nextLang });
      return;
    }
    setLang(nextLang);
  };

  useEffect(() => {
    const onCmsUpdated = () => {
      setJustSaved(true);
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = window.setTimeout(() => setJustSaved(false), 2400);
    };
    const onSyncError = () => {
      setJustSaved(false);
      setSyncWarning(true);
    };
    const onSyncOk = () => {
      setSyncWarning(false);
    };
    window.addEventListener('pfd-cms-updated', onCmsUpdated);
    window.addEventListener('pfd-cms-sync-error', onSyncError);
    window.addEventListener('pfd-cms-sync-ok', onSyncOk);
    return () => {
      window.removeEventListener('pfd-cms-updated', onCmsUpdated);
      window.removeEventListener('pfd-cms-sync-error', onSyncError);
      window.removeEventListener('pfd-cms-sync-ok', onSyncOk);
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    };
  }, []);

  const filteredSidebarGroups = useMemo(() => {
    const q = sidebarQuery.trim().toLowerCase();
    if (!q) return SIDEBAR_GROUPS;
    return SIDEBAR_GROUPS.map((group) => ({
      ...group,
      items: group.items.filter(
        (item) =>
          item.label.toLowerCase().includes(q) ||
          item.hint.toLowerCase().includes(q) ||
          group.groupLabel.toLowerCase().includes(q)
      ),
    })).filter((group) => group.items.length > 0);
  }, [sidebarQuery]);

  const activeItem = ALL_SIDEBAR_ITEMS.find((item) => item.id === activeSection);
  const activeLabel = activeItem?.label ?? 'DevMODE';
  const activeGroup =
    SIDEBAR_GROUPS.find((g) => g.items.some((i) => i.id === activeSection))?.groupLabel ??
    'DevMODE';

  const cmsCounts = useMemo(() => {
    const sections = cmsStore.getHomepageSections();
    const visibleSections = sections.filter((s) => s.visible).length;
    return {
      sectionsTotal: sections.length,
      visibleSections,
      banners: cmsStore.getHeroBanners().length,
      todayUpdates: cmsStore.getTodayUpdates().length,
      customNotifications: cmsStore.getNotificationCenterConfig().customItems.length,
      schedules: cmsStore.getSchedules().length,
      news: cmsStore.getNews().length,
      works: cmsStore.getWorks().length,
      members: cmsStore.getArtists().length,
      faqs: cmsStore.getFaqs().length,
    };
  }, [activeSection, justSaved]);

  const getItemDirectoryMeta = (id: AdminSectionId): string | null => {
    if (id === 'sections') return `เปิดแสดง ${cmsCounts.visibleSections} / ${cmsCounts.sectionsTotal} บล็อก`;
    if (id === 'banners') return `${cmsCounts.banners} แบนเนอร์`;
    if (id === 'today-update') return `${cmsCounts.todayUpdates} รายการ`;
    if (id === 'notifications') {
      return cmsCounts.customNotifications > 0
        ? `${cmsCounts.customNotifications} แจ้งเตือนกำหนดเอง`
        : 'ฟีดอัตโนมัติ & ท้ายเว็บ';
    }
    if (id === 'schedule') return `${cmsCounts.schedules} งานในระบบ`;
    if (id === 'news') return `${cmsCounts.news} ข่าว`;
    if (id === 'works') return `${cmsCounts.works} ผลงาน`;
    if (id === 'artists') return `${cmsCounts.members} เมมเบอร์`;
    if (id === 'faqs') return `${cmsCounts.faqs} คำถาม`;
    if (id === 'contact-inbox' && contactStats) return `${contactStats.newCount} ข้อความใหม่`;
    if (id === 'admin-users') {
      return adminUser?.role === 'Super Admin' ? 'Super Admin Only' : 'จำกัดสิทธิ์';
    }
    return null;
  };

  const getCompactCount = (id: AdminSectionId): string | null => {
    if (id === 'sections') return `${cmsCounts.visibleSections}/${cmsCounts.sectionsTotal}`;
    if (id === 'banners') return String(cmsCounts.banners);
    if (id === 'today-update') return String(cmsCounts.todayUpdates);
    if (id === 'schedule') return String(cmsCounts.schedules);
    if (id === 'news') return String(cmsCounts.news);
    if (id === 'works') return String(cmsCounts.works);
    if (id === 'artists') return String(cmsCounts.members);
    if (id === 'faqs') return String(cmsCounts.faqs);
    return null;
  };

  const overviewDirectoryGroups = useMemo(() => {
    const baseGroups = SIDEBAR_GROUPS.filter((g) => g.groupLabel !== 'ภาพรวม');
    const byCategory =
      overviewGroupFilter === 'all'
        ? baseGroups
        : baseGroups.filter((g) => g.groupLabel === overviewGroupFilter);
    const q = overviewSearch.trim().toLowerCase();
    if (!q) return byCategory;
    return byCategory
      .map((g) => ({
        ...g,
        items: g.items.filter(
          (item) =>
            item.label.toLowerCase().includes(q) ||
            item.hint.toLowerCase().includes(q) ||
            g.groupLabel.toLowerCase().includes(q)
        ),
      }))
      .filter((g) => g.items.length > 0);
  }, [overviewGroupFilter, overviewSearch]);

  const userInitial = (adminUser?.displayName || adminUser?.email || 'A')
    .trim()
    .charAt(0)
    .toUpperCase();

  const renderSidebarNav = (closeMobile?: boolean, isCompactRail?: boolean) => {
    const hasSearchQuery = sidebarQuery.trim().length > 0;

    if (isCompactRail) {
      return (
        <nav className="flex-1 overflow-y-auto px-2 py-3 space-y-3" aria-label="เมนู DevMODE">
          {SIDEBAR_GROUPS.map((group, idx) => (
            <div
              key={group.groupLabel}
              className={
                idx > 0
                  ? 'pt-3 border-t border-[#ECE9F4] dark:border-[#242033] space-y-1'
                  : 'space-y-1'
              }
            >
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive = activeSection === item.id;
                const unreadCount =
                  item.id === 'contact-inbox' && contactStats && contactStats.newCount > 0
                    ? contactStats.newCount
                    : 0;
                return (
                  <button
                    key={item.id}
                    type="button"
                    title={`${group.groupLabel} · ${item.label}`}
                    aria-label={item.label}
                    onClick={() => requestSectionChange(item.id, closeMobile)}
                    className={`relative w-full h-10 rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#F1ECFF] dark:bg-[#241D3D] text-[#6D4AFF] dark:text-[#DFD5FF]'
                        : 'text-[#66617A] dark:text-[#AEA8C2] hover:bg-[#F5F3FA] dark:hover:bg-[#1B1729] hover:text-[#22212A] dark:hover:text-[#F4F3F8]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    {unreadCount > 0 && (
                      <span className="absolute top-1.5 right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-[#6D4AFF] text-white text-[10px] font-bold tabular-nums flex items-center justify-center">
                        {unreadCount > 9 ? '9+' : unreadCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>
      );
    }

    return (
      <div className="flex-1 flex flex-col min-h-0">
        <div className="px-3.5 pt-3.5 pb-3 shrink-0">
          <div className="relative">
            <Search className="w-4 h-4 text-[#7D7792] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={!closeMobile ? desktopSearchRef : undefined}
              type="text"
              value={sidebarQuery}
              onChange={(e) => setSidebarQuery(e.target.value)}
              placeholder="ค้นหาเมนูแอดมิน..."
              aria-label="ค้นหาเมนูแอดมิน"
              className="w-full h-10 pl-9 pr-8 rounded-xl bg-[#F7F6FB] dark:bg-[#0F0E15] border border-[#E6E3F0] dark:border-[#282339] text-xs text-[#22212A] dark:text-[#F4F3F8] placeholder:text-[#8E89A3] focus:outline-none focus:border-[#6D4AFF]"
            />
            {hasSearchQuery ? (
              <button
                type="button"
                onClick={() => setSidebarQuery('')}
                aria-label="ล้างคำค้นหาเมนู"
                className="w-6 h-6 rounded-md inline-flex items-center justify-center text-[#7D7792] hover:text-[#22212A] dark:hover:text-white absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            ) : (
              !closeMobile && (
                <kbd className="hidden xl:inline-flex items-center justify-center px-1.5 h-5 rounded border border-[#E2DFEC] dark:border-[#2C2740] bg-white dark:bg-[#171422] text-[10px] font-mono text-[#7D7792] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none">
                  /
                </kbd>
              )
            )}
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-3.5 pb-5 space-y-4" aria-label="เมนู DevMODE">
          {filteredSidebarGroups.length === 0 ? (
            <div className="px-3 py-8 text-center space-y-2">
              <p className="text-xs text-[#6B6680] dark:text-[#A49EB8]">ไม่พบเมนูที่ค้นหา</p>
              <button
                type="button"
                onClick={() => setSidebarQuery('')}
                className="text-xs font-medium text-[#6D4AFF] dark:text-[#B9A7FF] hover:underline cursor-pointer"
              >
                แสดงเมนูทั้งหมด
              </button>
            </div>
          ) : (
            filteredSidebarGroups.map((group, groupIdx) => {
              const isOverviewOnly = group.items.length === 1 && group.items[0].id === 'overview';
              const isGroupCollapsed =
                !hasSearchQuery && !isOverviewOnly && Boolean(collapsedGroups[group.groupLabel]);
              const groupHasActive = group.items.some((i) => i.id === activeSection);

              return (
                <div
                  key={group.groupLabel}
                  className={
                    groupIdx > 0
                      ? 'pt-3 border-t border-[#EFEBF7] dark:border-[#221E30] space-y-1.5'
                      : 'space-y-1.5'
                  }
                >
                  {!isOverviewOnly && (
                    <button
                      type="button"
                      onClick={() => toggleSidebarGroup(group.groupLabel)}
                      aria-expanded={!isGroupCollapsed}
                      className="w-full px-2.5 py-1.5 rounded-lg flex items-center justify-between gap-2 text-left hover:bg-[#F7F6FB] dark:hover:bg-[#1A1626] transition-colors cursor-pointer"
                    >
                      <span
                        className={`text-[11px] font-semibold tracking-wide truncate ${
                          groupHasActive
                            ? 'text-[#6D4AFF] dark:text-[#C5B6FF]'
                            : 'text-[#6D6882] dark:text-[#9D97B4]'
                        }`}
                      >
                        {group.groupLabel}
                      </span>
                      <span className="flex items-center gap-1.5 shrink-0 text-[#8B86A0] dark:text-[#7F7998]">
                        <span className="text-[11px] tabular-nums">{group.items.length}</span>
                        {isGroupCollapsed ? (
                          <ChevronRight className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" />
                        )}
                      </span>
                    </button>
                  )}

                  {!isGroupCollapsed && (
                    <div className="space-y-1">
                      {group.items.map((item) => {
                        const Icon = item.icon;
                        const isActive = activeSection === item.id;
                        const unreadCount =
                          item.id === 'contact-inbox' && contactStats && contactStats.newCount > 0
                            ? contactStats.newCount
                            : 0;
                        const compactCount = unreadCount === 0 ? getCompactCount(item.id) : null;

                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => requestSectionChange(item.id, closeMobile)}
                            className={`relative w-full flex items-center justify-between gap-2.5 px-3 min-h-[40px] py-2 rounded-xl text-[13px] transition-colors cursor-pointer ${
                              isActive
                                ? 'bg-[#F1ECFF] dark:bg-[#231C3A] text-[#4930A8] dark:text-[#DFD5FF] font-semibold'
                                : 'text-[#4D495E] dark:text-[#BEB8D2] font-normal hover:bg-[#F6F5FA] dark:hover:bg-[#1B1729] hover:text-[#22212A] dark:hover:text-[#F4F3F8]'
                            }`}
                          >
                            {isActive && (
                              <span
                                aria-hidden="true"
                                className="absolute left-0 top-2 bottom-2 w-1 rounded-r bg-[#6D4AFF] dark:bg-[#B9A7FF]"
                              />
                            )}
                            <span className="flex items-center gap-2.5 min-w-0">
                              <Icon
                                className={`w-4 h-4 shrink-0 ${
                                  isActive
                                    ? 'text-[#6D4AFF] dark:text-[#B9A7FF]'
                                    : 'text-[#78728E] dark:text-[#9690AE]'
                                }`}
                              />
                              <span className="truncate">{item.label}</span>
                            </span>
                            {unreadCount > 0 ? (
                              <span className="px-2 py-0.5 rounded-md bg-[#6D4AFF] text-white text-[11px] font-semibold tabular-nums shrink-0">
                                {unreadCount}
                              </span>
                            ) : compactCount ? (
                              <span
                                className={`text-[11px] tabular-nums shrink-0 ${
                                  isActive
                                    ? 'text-[#6D4AFF] dark:text-[#C8B9FF] font-semibold'
                                    : 'text-[#847E9C] dark:text-[#86809E]'
                                }`}
                              >
                                {compactCount}
                              </span>
                            ) : null}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </nav>
      </div>
    );
  };

  const renderOverview = () => (
    <div className="space-y-6">
      {/* Calm Welcome & Quick Actions Header */}
      <section className="rounded-2xl bg-white dark:bg-[#15131E] border border-[#E6E3EF] dark:border-[#282438] p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-[#6D4AFF] dark:text-[#B9A7FF]">
            DevMODE Workspace · PRIZE FOR DICE
          </p>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#22212A] dark:text-[#F4F3F8]">
            สวัสดี {adminUser?.displayName || 'ทีมงาน'} — ภาพรวมระบบจัดการเว็บไซต์
          </h1>
          <p className="text-xs sm:text-sm text-[#5D5870] dark:text-[#B0AAC4] leading-relaxed">
            ทุกเครื่องมือถูกจัดหมวดหมู่ไว้เป็นระเบียบ เลือกแก้ไขข้อมูลได้ทันทีและกดเซฟยืนยันเมื่อพร้อมเผยแพร่
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => requestSectionChange('schedule')}
            className="h-9 px-3.5 rounded-xl bg-[#F4F0FF] dark:bg-[#231C3A] text-xs font-semibold text-[#4930A8] dark:text-[#DFD5FF] hover:bg-[#EAE2FF] dark:hover:bg-[#2C2447] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>ตารางงาน</span>
          </button>
          <button
            type="button"
            onClick={() => requestSectionChange('news')}
            className="h-9 px-3.5 rounded-xl bg-[#F4F0FF] dark:bg-[#231C3A] text-xs font-semibold text-[#4930A8] dark:text-[#DFD5FF] hover:bg-[#EAE2FF] dark:hover:bg-[#2C2447] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Newspaper className="w-3.5 h-3.5" />
            <span>ข่าวสาร</span>
          </button>
          <button
            type="button"
            onClick={() => requestSectionChange('contact-inbox')}
            className="h-9 px-3.5 rounded-xl bg-[#6D4AFF] hover:bg-[#5635E0] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Inbox className="w-3.5 h-3.5" />
            <span>
              กล่องข้อความ
              {contactStats && contactStats.newCount > 0 ? ` (${contactStats.newCount})` : ''}
            </span>
          </button>
        </div>
      </section>

      {/* Spacious 4-Card Summary Grid */}
      <section aria-label="สรุปตัวเลขหลักของระบบ" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white dark:bg-[#15131E] border border-[#E6E3EF] dark:border-[#282438] p-5 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between text-xs text-[#5D5870] dark:text-[#B0AAC4]">
            <span className="font-medium">ตารางงาน (#DICESCHEDULE)</span>
            <span className="w-8 h-8 rounded-xl bg-[#F4F0FF] dark:bg-[#231C3A] text-[#6D4AFF] dark:text-[#C5B6FF] flex items-center justify-center shrink-0">
              <Calendar className="w-4 h-4" />
            </span>
          </div>
          <div>
            <p className="text-2xl font-bold text-[#22212A] dark:text-[#F4F3F8] tabular-nums tracking-tight">
              {overviewStats ? overviewStats.upcomingEvents : cmsCounts.schedules}
              <span className="text-xs font-normal text-[#6D6882] dark:text-[#A49EB8] ml-1.5">
                {overviewStats
                  ? `กำลังจะถึง · ย้อนหลัง ${overviewStats.pastEvents}`
                  : 'รายการ'}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={() => requestSectionChange('schedule')}
            className="text-xs font-semibold text-[#6D4AFF] dark:text-[#C5B6FF] hover:underline inline-flex items-center gap-1 self-start cursor-pointer"
          >
            <span>จัดการตารางงาน</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#15131E] border border-[#E6E3EF] dark:border-[#282438] p-5 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between text-xs text-[#5D5870] dark:text-[#B0AAC4]">
            <span className="font-medium">ข่าวสาร & ผลงาน</span>
            <span className="w-8 h-8 rounded-xl bg-[#F4F0FF] dark:bg-[#231C3A] text-[#6D4AFF] dark:text-[#C5B6FF] flex items-center justify-center shrink-0">
              <Newspaper className="w-4 h-4" />
            </span>
          </div>
          <div>
            <p className="text-2xl font-bold text-[#22212A] dark:text-[#F4F3F8] tabular-nums tracking-tight">
              {overviewStats ? overviewStats.publishedNews : cmsCounts.news}{' '}
              <span className="text-xs font-normal text-[#6D6882] dark:text-[#A49EB8]">ข่าว</span>{' '}
              <span className="text-[#C9C4DA] dark:text-[#3A3550]">/</span>{' '}
              {overviewStats ? overviewStats.totalWorks : cmsCounts.works}{' '}
              <span className="text-xs font-normal text-[#6D6882] dark:text-[#A49EB8]">ผลงาน</span>
            </p>
            <p className="text-xs text-[#6D6882] dark:text-[#A49EB8] mt-1 tabular-nums">
              {overviewStats && overviewStats.draftNews > 0
                ? `ฉบับร่าง ${overviewStats.draftNews} ข่าว · สมาชิก ${overviewStats.totalMembers} คน`
                : `สมาชิก ${overviewStats ? overviewStats.totalMembers : cmsCounts.members} คน · FAQ ${overviewStats ? overviewStats.totalFaqs : cmsCounts.faqs} ข้อ`}
            </p>
          </div>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => requestSectionChange('news')}
              className="text-xs font-semibold text-[#6D4AFF] dark:text-[#C5B6FF] hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <span>จัดการข่าว</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => requestSectionChange('works')}
              className="text-xs font-semibold text-[#6D4AFF] dark:text-[#C5B6FF] hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <span>ผลงาน</span>
            </button>
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#15131E] border border-[#E6E3EF] dark:border-[#282438] p-5 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between text-xs text-[#5D5870] dark:text-[#B0AAC4]">
            <span className="font-medium">ผู้เข้าชม & การมีส่วนร่วม</span>
            <span className="w-8 h-8 rounded-xl bg-[#F4F0FF] dark:bg-[#231C3A] text-[#6D4AFF] dark:text-[#C5B6FF] flex items-center justify-center shrink-0">
              <Activity className="w-4 h-4" />
            </span>
          </div>
          <div>
            <p className="text-2xl font-bold text-[#22212A] dark:text-[#F4F3F8] tabular-nums tracking-tight">
              {overviewStats ? overviewStats.totalPageviews.toLocaleString() : '—'}
              <span className="text-xs font-normal text-[#6D6882] dark:text-[#A49EB8] ml-1.5">
                {overviewStats
                  ? `วันนี้ +${overviewStats.todayPageviews.toLocaleString()}`
                  : 'Pageviews'}
              </span>
            </p>
            <p className="text-xs text-[#6D6882] dark:text-[#A49EB8] mt-1 tabular-nums">
              {overviewStats
                ? `ยอดอ่าน ${overviewStats.totalEngagementViews.toLocaleString()} · ถูกใจ ${overviewStats.totalEngagementLikes.toLocaleString()}`
                : 'กำลังโหลดสถิติ...'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => requestSectionChange('status-center')}
            className="text-xs font-semibold text-[#6D4AFF] dark:text-[#C5B6FF] hover:underline inline-flex items-center gap-1 self-start cursor-pointer"
          >
            <span>ศูนย์ประกาศ & สถานะ</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#15131E] border border-[#E6E3EF] dark:border-[#282438] p-5 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between text-xs text-[#5D5870] dark:text-[#B0AAC4]">
            <span className="font-medium">กล่องข้อความติดต่อ & ตั้งค่า</span>
            <span className="w-8 h-8 rounded-xl bg-[#F4F0FF] dark:bg-[#231C3A] text-[#6D4AFF] dark:text-[#C5B6FF] flex items-center justify-center shrink-0">
              <Inbox className="w-4 h-4" />
            </span>
          </div>
          <div>
            <p className="text-2xl font-bold text-[#22212A] dark:text-[#F4F3F8] tabular-nums tracking-tight">
              {contactStats ? contactStats.newCount.toLocaleString() : '—'}
              <span className="text-xs font-normal text-[#6D6882] dark:text-[#A49EB8] ml-1.5">
                ข้อความใหม่{contactStats ? ` · ทั้งหมด ${contactStats.total}` : ''}
              </span>
            </p>
          </div>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => requestSectionChange('contact-inbox')}
              className="text-xs font-semibold text-[#6D4AFF] dark:text-[#C5B6FF] hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <span>เปิดกล่องข้อความ</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => requestSectionChange('settings')}
              className="text-xs font-semibold text-[#6D4AFF] dark:text-[#C5B6FF] hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <span>ตั้งค่าเว็บ</span>
            </button>
          </div>
        </div>
      </section>

      {/* Filter & Category Tabs Bar */}
      <section className="rounded-2xl bg-white dark:bg-[#15131E] border border-[#E6E3EF] dark:border-[#282438] p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-[#22212A] dark:text-[#F4F3F8]">
              หมวดหมู่เครื่องมือจัดการทั้งหมด
            </h2>
            <p className="text-xs sm:text-sm text-[#5D5870] dark:text-[#B0AAC4] mt-0.5">
              แบ่งเป็น 5 หมวดงานหลักอย่างเป็นระบบ เลือกดูเฉพาะหมวดหรือพิมพ์คำค้นหาได้เลย
            </p>
          </div>

          <div className="relative w-full md:w-72 shrink-0">
            <Search className="w-4 h-4 text-[#7D7792] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={overviewSearch}
              onChange={(e) => setOverviewSearch(e.target.value)}
              placeholder="กรองเมนูหรือเครื่องมือ..."
              aria-label="กรองเมนูหรือเครื่องมือในภาพรวม"
              className="w-full h-10 pl-10 pr-8 rounded-xl bg-[#F7F6FB] dark:bg-[#0F0E15] border border-[#E6E3F0] dark:border-[#282339] text-xs sm:text-sm text-[#22212A] dark:text-[#F4F3F8] placeholder:text-[#8E89A3] focus:outline-none focus:border-[#6D4AFF]"
            />
            {overviewSearch.trim() && (
              <button
                type="button"
                onClick={() => setOverviewSearch('')}
                aria-label="ล้างตัวกรอง"
                className="w-6 h-6 rounded-md inline-flex items-center justify-center text-[#7D7792] hover:text-[#22212A] dark:hover:text-white absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setOverviewGroupFilter('all')}
            className={`h-9 px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              overviewGroupFilter === 'all'
                ? 'bg-[#6D4AFF] text-white'
                : 'bg-[#F6F5FA] dark:bg-[#1B1827] text-[#55506A] dark:text-[#B8B2CC] hover:bg-[#ECE8F8] dark:hover:bg-[#231E34]'
            }`}
          >
            ทุกหมวดหมู่ ({ALL_SIDEBAR_ITEMS.length - 1})
          </button>
          {SIDEBAR_GROUPS.filter((g) => g.groupLabel !== 'ภาพรวม').map((g) => {
            const active = overviewGroupFilter === g.groupLabel;
            return (
              <button
                key={g.groupLabel}
                type="button"
                onClick={() => setOverviewGroupFilter(g.groupLabel)}
                className={`h-9 px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#6D4AFF] text-white'
                    : 'bg-[#F6F5FA] dark:bg-[#1B1827] text-[#55506A] dark:text-[#B8B2CC] hover:bg-[#ECE8F8] dark:hover:bg-[#231E34]'
                }`}
              >
                {g.groupLabel} ({g.items.length})
              </button>
            );
          })}
        </div>
      </section>

      {/* Spacious Categorized Directory Sections */}
      {overviewDirectoryGroups.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-[#15131E] border border-[#E6E3EF] dark:border-[#282438] px-6 py-12 text-center space-y-3">
          <p className="text-sm font-medium text-[#22212A] dark:text-[#F4F3F8]">
            ไม่พบเมนูที่ตรงกับ “{overviewSearch}”
          </p>
          <button
            type="button"
            onClick={() => {
              setOverviewSearch('');
              setOverviewGroupFilter('all');
            }}
            className="text-xs font-semibold text-[#6D4AFF] dark:text-[#C5B6FF] hover:underline cursor-pointer"
          >
            รีเซ็ตตัวกรองทั้งหมด
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          {overviewDirectoryGroups.map((group) => {
            const GroupIcon = group.groupIcon;
            return (
              <section
                key={group.groupLabel}
                className="rounded-2xl bg-white dark:bg-[#15131E] border border-[#E6E3EF] dark:border-[#282438] p-5 sm:p-6 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#EFEBF7] dark:border-[#252136]">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-[#F4F0FF] dark:bg-[#231C3A] text-[#6D4AFF] dark:text-[#C5B6FF] flex items-center justify-center shrink-0">
                      <GroupIcon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm sm:text-base font-bold text-[#22212A] dark:text-[#F4F3F8]">
                        {group.groupLabel}
                      </h3>
                      <p className="text-xs text-[#635E78] dark:text-[#A49EB8] truncate">
                        {group.groupSubtitle}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-medium text-[#6D6882] dark:text-[#A49EB8] tabular-nums shrink-0">
                    {group.items.length} เมนู
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const metaText = getItemDirectoryMeta(item.id);
                    const hasNewInbox =
                      item.id === 'contact-inbox' && contactStats && contactStats.newCount > 0;

                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => requestSectionChange(item.id)}
                        className="text-left rounded-xl bg-[#FAF9FD] dark:bg-[#110F19] hover:bg-[#F3EFFF] dark:hover:bg-[#1E1930] border border-[#EAE6F5] dark:border-[#262138] hover:border-[#C5B3FF] dark:hover:border-[#493880] p-4 flex items-start gap-3.5 transition-all cursor-pointer group"
                      >
                        <span className="w-9 h-9 rounded-xl bg-white dark:bg-[#1A1628] border border-[#E6E3F0] dark:border-[#2C2642] text-[#6D4AFF] dark:text-[#C5B6FF] flex items-center justify-center shrink-0 group-hover:border-[#6D4AFF]/40">
                          <Icon className="w-4 h-4" />
                        </span>
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-semibold text-[#22212A] dark:text-[#F4F3F8] truncate group-hover:text-[#4930A8] dark:group-hover:text-[#DFD5FF]">
                              {item.label}
                            </span>
                            <ArrowRight className="w-4 h-4 text-[#8E89A3] group-hover:text-[#6D4AFF] group-hover:translate-x-0.5 transition-all shrink-0" />
                          </div>
                          <p className="text-xs text-[#5E5973] dark:text-[#A8A2BC] line-clamp-2 leading-relaxed">
                            {item.hint}
                          </p>
                          {metaText && (
                            <p
                              className={`text-xs font-medium tabular-nums pt-0.5 ${
                                hasNewInbox
                                  ? 'text-[#6D4AFF] dark:text-[#C5B6FF]'
                                  : 'text-[#736D8C] dark:text-[#9690AE]'
                              }`}
                            >
                              {metaText}
                            </p>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F6F5FA] dark:bg-[#0D0C12] text-[#22212A] dark:text-[#F4F3F8] flex">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex lg:flex-col border-r border-[#E6E3EF] dark:border-[#242033] bg-white dark:bg-[#14121C] shrink-0 sticky top-0 h-screen transition-[width] duration-200 ${
          sidebarCollapsed ? 'lg:w-[68px]' : 'lg:w-[280px]'
        }`}
      >
        <div
          className={`h-16 border-b border-[#E6E3EF] dark:border-[#242033] shrink-0 flex items-center ${
            sidebarCollapsed ? 'justify-center px-2' : 'justify-between px-4'
          }`}
        >
          <button
            type="button"
            onClick={() => requestSectionChange('overview')}
            className="flex items-center gap-3 min-w-0 text-left cursor-pointer"
            title="DevMODE · ภาพรวมแอดมิน"
          >
            <img
              src={resolveAppAssetUrl('/assets/aistudio/DevPurple_42de2637.png')}
              alt="DevMODE"
              className="w-8 h-8 rounded-xl object-cover shrink-0"
            />
            {!sidebarCollapsed && (
              <div className="min-w-0">
                <span className="block font-semibold text-sm tracking-tight leading-none">
                  DevMODE
                </span>
                <span className="block text-[11px] text-[#6D6882] dark:text-[#9D97B4] mt-1 truncate">
                  PRIZE FOR DICE Studio
                </span>
              </div>
            )}
          </button>

          {!sidebarCollapsed && (
            <button
              type="button"
              onClick={toggleDesktopSidebar}
              aria-label="ย่อแถบเมนูด้านข้าง"
              title="ย่อแถบเมนู"
              className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-[#78728E] hover:text-[#22212A] dark:hover:text-white hover:bg-[#F5F3FA] dark:hover:bg-[#1E1A2E] transition-colors cursor-pointer shrink-0"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          )}
        </div>

        {renderSidebarNav(false, sidebarCollapsed)}

        <div
          className={`border-t border-[#E6E3EF] dark:border-[#242033] shrink-0 ${
            sidebarCollapsed ? 'p-2 flex flex-col items-center gap-2' : 'p-4 space-y-3'
          }`}
        >
          {sidebarCollapsed ? (
            <>
              <div
                title={`${adminUser?.displayName || ''} (${adminUser?.role || ''})`}
                className="w-9 h-9 rounded-xl bg-[#F1ECFF] dark:bg-[#231C3A] text-[#4930A8] dark:text-[#DFD5FF] text-xs font-bold flex items-center justify-center"
              >
                {userInitial}
              </div>
              <button
                type="button"
                onClick={() => void signOut()}
                aria-label="ออกจากระบบ"
                title="ออกจากระบบ"
                className="w-9 h-9 rounded-lg border border-[#E8E5F1] dark:border-[#2A253B] text-[#5E5973] dark:text-[#B4AECC] inline-flex items-center justify-center hover:border-red-400/70 hover:text-red-500 transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </>
          ) : (
            <>
              <div className="flex items-center gap-2.5 px-1">
                <div className="w-9 h-9 rounded-xl bg-[#F1ECFF] dark:bg-[#231C3A] text-[#4930A8] dark:text-[#DFD5FF] text-xs font-bold flex items-center justify-center shrink-0">
                  {userInitial}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold truncate">{adminUser?.displayName}</p>
                  <p className="text-[11px] text-[#6D4AFF] dark:text-[#C5B6FF] truncate">
                    {adminUser?.role} · {adminUser?.email}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void signOut()}
                className="w-full h-9 rounded-xl border border-[#E8E5F1] dark:border-[#2A253B] text-xs font-medium text-[#5E5973] dark:text-[#B4AECC] inline-flex items-center justify-center gap-1.5 hover:border-red-400/70 hover:text-red-500 transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>ออกจากระบบ</span>
              </button>
            </>
          )}
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileSidebarOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-black/45 backdrop-blur-xs"
          onClick={() => setMobileSidebarOpen(false)}
        >
          <aside
            onClick={(e) => e.stopPropagation()}
            className="w-80 max-w-[88vw] h-full bg-white dark:bg-[#14121C] border-r border-[#E6E3EF] dark:border-[#242033] flex flex-col"
          >
            <div className="h-16 px-4 flex items-center justify-between border-b border-[#E6E3EF] dark:border-[#242033] shrink-0">
              <div className="flex items-center gap-2.5">
                <img
                  src={resolveAppAssetUrl('/assets/aistudio/DevPurple_42de2637.png')}
                  alt="DevMODE"
                  className="w-8 h-8 rounded-xl object-cover shrink-0"
                />
                <div>
                  <span className="block font-semibold text-sm tracking-tight leading-none">
                    DevMODE
                  </span>
                  <span className="block text-[11px] text-[#6D6882] dark:text-[#9D97B4] mt-0.5">
                    PRIZE FOR DICE Studio
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileSidebarOpen(false)}
                aria-label="ปิดเมนู"
                className="w-9 h-9 rounded-lg inline-flex items-center justify-center text-[#5D5870] hover:bg-[#F5F3FA] dark:hover:bg-[#1E1A2E]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {renderSidebarNav(true, false)}
            <div className="p-4 border-t border-[#E6E3EF] dark:border-[#242033] space-y-3 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#F1ECFF] dark:bg-[#231C3A] text-[#4930A8] dark:text-[#DFD5FF] text-xs font-bold flex items-center justify-center shrink-0">
                  {userInitial}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold truncate">{adminUser?.displayName}</p>
                  <p className="text-[11px] text-[#6D4AFF] dark:text-[#C5B6FF] truncate">
                    {adminUser?.role} · {adminUser?.email}
                  </p>
                </div>
              </div>
              <div>
                <p className="text-[11px] font-medium text-[#6D6882] dark:text-[#9D97B4] mb-1.5">
                  ภาษาหน้าแอดมิน (8 ภาษา)
                </p>
                <div className="grid grid-cols-4 gap-1.5" data-no-translate>
                  {LANGUAGE_OPTIONS.map((opt) => (
                    <button
                      key={opt.code}
                      type="button"
                      onClick={() => {
                        setMobileSidebarOpen(false);
                        requestLanguageChange(opt.code);
                      }}
                      className={`h-8 rounded-lg text-[11px] font-mono font-semibold border transition-colors cursor-pointer ${
                        lang === opt.code
                          ? 'bg-[#6D4AFF] border-[#6D4AFF] text-white'
                          : 'border-[#E8E5F1] dark:border-[#2A253B] text-[#5E5973] dark:text-[#B4AECC]'
                      }`}
                    >
                      {opt.shortLabel}
                    </button>
                  ))}
                </div>
              </div>
              <button
                type="button"
                onClick={() => void signOut()}
                className="w-full h-10 rounded-xl border border-[#E8E5F1] dark:border-[#2A253B] text-xs font-medium text-[#5E5973] dark:text-[#B4AECC] inline-flex items-center justify-center gap-1.5 hover:text-red-500 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>ออกจากระบบ</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 px-4 sm:px-6 lg:px-8 border-b border-[#E6E3EF] dark:border-[#242033] bg-white/95 dark:bg-[#14121C]/95 backdrop-blur-md flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="เปิดเมนูผู้ดูแล"
              className="lg:hidden w-9 h-9 rounded-lg border border-[#E6E3EF] dark:border-[#242033] inline-flex items-center justify-center cursor-pointer shrink-0"
            >
              <Menu className="w-4 h-4" />
            </button>
            {sidebarCollapsed && (
              <button
                type="button"
                onClick={toggleDesktopSidebar}
                aria-label="ขยายแถบเมนูด้านข้าง"
                title="ขยายแถบเมนู"
                className="hidden lg:inline-flex w-9 h-9 rounded-lg border border-[#E6E3EF] dark:border-[#242033] items-center justify-center text-[#5D5870] dark:text-[#B0AAC4] hover:text-[#22212A] dark:hover:text-white transition-colors cursor-pointer shrink-0"
              >
                <PanelLeftOpen className="w-4 h-4" />
              </button>
            )}
            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs sm:text-sm truncate">
              <button
                type="button"
                onClick={() => requestSectionChange('overview')}
                className="text-[#6D6882] dark:text-[#9D97B4] hover:text-[#6D4AFF] font-medium cursor-pointer shrink-0"
              >
                DevMODE
              </button>
              <span className="text-[#C6C1D8] dark:text-[#3A3450]">/</span>
              <span className="hidden sm:inline text-[#6D6882] dark:text-[#9D97B4] shrink-0">
                {activeGroup}
              </span>
              <span className="hidden sm:inline text-[#C6C1D8] dark:text-[#3A3450]">/</span>
              <span className="font-semibold text-[#22212A] dark:text-[#F4F3F8] truncate">
                {activeLabel}
              </span>
            </nav>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {justSaved && (
              <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-xs font-medium whitespace-nowrap shrink-0">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>บันทึกแล้ว</span>
              </span>
            )}
            <div className="relative" ref={langMenuRef}>
              <button
                type="button"
                onClick={() => setLangMenuOpen((v) => !v)}
                aria-label="เลือกภาษา (8 ภาษา)"
                aria-expanded={langMenuOpen}
                className="h-9 px-2.5 rounded-lg border border-[#E6E3EF] dark:border-[#242033] inline-flex items-center gap-1.5 text-xs font-medium text-[#4930A8] dark:text-[#DFD5FF] hover:border-[#6D4AFF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                data-no-translate
              >
                <Globe className="w-4 h-4 text-[#6D4AFF]" />
                <span className="font-mono">{getLanguageOption(lang).shortLabel}</span>
              </button>
              {langMenuOpen && (
                <div
                  className="absolute right-0 mt-2 w-48 rounded-xl bg-white dark:bg-[#161322] border border-[#E6E3EF] dark:border-[#2C2640] shadow-xl p-1.5 z-50"
                  data-no-translate
                >
                  {LANGUAGE_OPTIONS.map((opt) => {
                    const active = lang === opt.code;
                    return (
                      <button
                        key={opt.code}
                        type="button"
                        onClick={() => requestLanguageChange(opt.code)}
                        className={`w-full px-3 py-2 rounded-lg text-left text-xs flex items-center justify-between transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#F1ECFF] dark:bg-[#241D3D] text-[#4930A8] dark:text-[#DFD5FF] font-semibold'
                            : 'text-[#4C485C] dark:text-[#CEC9DE] hover:bg-[#F5F3FA] dark:hover:bg-[#1E1A2E]'
                        }`}
                      >
                        <span>
                          <span className="font-mono font-semibold mr-2 text-[#6D4AFF] dark:text-[#B9A7FF]">
                            {opt.shortLabel}
                          </span>
                          {opt.label}
                        </span>
                        {active && <Check className="w-3.5 h-3.5 text-[#6D4AFF]" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={isDark ? 'สลับเป็นโหมดสว่าง' : 'สลับเป็นโหมดมืด'}
              className="w-9 h-9 rounded-lg border border-[#E6E3EF] dark:border-[#242033] inline-flex items-center justify-center text-[#5D5870] dark:text-[#B0AAC4] hover:text-[#22212A] dark:hover:text-[#F4F3F8] transition-colors shrink-0 cursor-pointer"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={requestNavigateHome}
              className="h-9 px-3.5 rounded-lg bg-[#6D4AFF] hover:bg-[#5635E0] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>ดูผลบนหน้าเว็บ</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
          </div>
        </header>

        {syncWarning && (
          <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-4">
            <div className="rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 px-4 py-3 text-xs text-amber-800 dark:text-amber-200 flex items-center justify-between gap-3">
              <span>
                ยังซิงก์ข้อมูลไปยังเซิร์ฟเวอร์ไม่สำเร็จ (ข้อมูลยังอยู่ในเครื่องนี้) — กรุณากด “กดเซฟยืนยันบันทึกลงเว็บไซต์” อีกครั้ง หรือเข้าสู่ระบบแอดมินใหม่
              </span>
              <button
                type="button"
                onClick={() => setSyncWarning(false)}
                className="shrink-0 font-semibold hover:underline cursor-pointer"
              >
                ปิด
              </button>
            </div>
          </div>
        )}

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-7 max-w-7xl w-full mx-auto space-y-6">
          {/* Clean Editorial Sub-Page Header */}
          {activeSection !== 'overview' && activeItem && (
            <div className="rounded-2xl bg-white dark:bg-[#15131E] border border-[#E6E3EF] dark:border-[#282438] px-5 py-4 sm:px-6 sm:py-5 flex flex-wrap items-center justify-between gap-4">
              <div className="min-w-0 space-y-1">
                <p className="text-xs font-semibold text-[#6D4AFF] dark:text-[#C5B6FF]">
                  {activeGroup}
                </p>
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#22212A] dark:text-[#F4F3F8]">
                  {activeItem.label}
                </h1>
                <p className="text-xs sm:text-sm text-[#5D5870] dark:text-[#B0AAC4] leading-relaxed">
                  {activeItem.hint}
                </p>
              </div>
              <button
                type="button"
                onClick={() => requestSectionChange('overview')}
                className="h-9 px-3.5 rounded-xl bg-[#FAF9FD] dark:bg-[#110F18] border border-[#E6E3EF] dark:border-[#282438] text-xs font-semibold text-[#4930A8] dark:text-[#D5C9FF] inline-flex items-center gap-1.5 hover:border-[#6D4AFF] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>กลับหน้าภาพรวม</span>
              </button>
            </div>
          )}

          {activeSection === 'overview' && renderOverview()}
          {activeSection === 'sections' && <AdminHomepageSectionsManager />}
          {activeSection === 'banners' && <AdminHeroBannersManager />}
          {activeSection === 'today-update' && <AdminTodayUpdateManager />}
          {activeSection === 'notifications' && (
            <Suspense
              fallback={
                <SectionLoadingFallback text="กำลังโหลดระบบจัดการการแจ้งเตือนและอัปเดตล่าสุด..." />
              }
            >
              <AdminNotificationManager onJumpSection={(id) => requestSectionChange(id)} />
            </Suspense>
          )}
          {activeSection === 'dice-stage' && <AdminDiceStageManager />}
          {activeSection === 'news' && <AdminNewsManager />}
          {activeSection === 'schedule' && <AdminScheduleManager />}
          {activeSection === 'works' && <AdminWorksManager />}
          {activeSection === 'artists' && <AdminArtistsManager />}
          {activeSection === 'faqs' && <AdminFaqsManager />}
          {activeSection === 'contact-inbox' && (
            <Suspense fallback={<SectionLoadingFallback text="กำลังโหลดกล่องข้อความติดต่อ..." />}>
              <AdminContactInbox />
            </Suspense>
          )}
          {activeSection === 'letter-to-sonray' && (
            <AdminPageBlocksManager fixedPageKey="letter-to-sonray" />
          )}
          {activeSection === 'page-blocks' && <AdminPageBlocksManager />}
          {activeSection === 'ext-chart' && (
            <Suspense fallback={<SectionLoadingFallback text="กำลังโหลดคอนโซลจัดการ DICE CHART..." />}>
              <AdminDiceChartConsole />
            </Suspense>
          )}
          {activeSection === 'ext-live' && (
            <Suspense fallback={<SectionLoadingFallback text="กำลังโหลดระบบจัดการ DICE LIVE COUNT..." />}>
              <AdminMvCounterManager />
            </Suspense>
          )}
          {activeSection === 'menus' && <AdminMenusManager />}
          {activeSection === 'spotlights' && <AdminSpotlightsManager />}
          {activeSection === 'translations' && <AdminTranslationsManager />}
          {activeSection === 'install-tutorial' && (
            <Suspense fallback={<SectionLoadingFallback text="กำลังโหลดสตูดิโอภาพคู่มือติดตั้งแอป..." />}>
              <AdminInstallTutorialStudio />
            </Suspense>
          )}
          {activeSection === 'status-center' && (
            <Suspense fallback={<SectionLoadingFallback text="กำลังโหลดระบบจัดการประกาศและ Changelog..." />}>
              <AdminStatusCenterManager />
            </Suspense>
          )}
          {activeSection === 'audit-backup' && (
            <Suspense fallback={<SectionLoadingFallback text="กำลังโหลดประวัติการแก้ไขและระบบสำรองข้อมูล..." />}>
              <AdminAuditBackupManager />
            </Suspense>
          )}
          {activeSection === 'admin-users' && (
            <Suspense fallback={<SectionLoadingFallback text="กำลังโหลดระบบจัดการบัญชีผู้ใช้..." />}>
              <AdminUsersManager />
            </Suspense>
          )}
          {activeSection === 'settings' && <AdminSiteSettingsManager />}
        </main>
      </div>

      <AdminUnsavedLeaveDialog
        open={pendingLeave !== null}
        onStay={() => setPendingLeave(null)}
        onDiscardAndSwitch={() => {
          const target = pendingLeave;
          setPendingLeave(null);
          if (!target) return;
          setDirty(false);
          if (target.type === 'home') {
            onNavigateHome();
          } else if (target.type === 'lang') {
            setLang(target.lang);
          } else {
            setActiveSection(target.id);
          }
        }}
      />
    </div>
  );
}
