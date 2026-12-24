import {
  Profile,
  Department,
  Subject,
  Grade,
  ActivityLog,
  UserRole,
  UserStatus,
  Resource,
  ResourceType,
  ResourceStatus,
  ResourceFilterParams,
  AcademicYear,
  ApprovalHistory,
  DashboardFilterParams,
  DashboardData,
  SavedSearch,
  ResourceSortOption,
  AppNotification,
  NotificationType,
  GoogleDriveConfig,
  GoogleFormConfig,
  GoogleFormSubmissionPayload,
  ResourceSyncLog,
  GoogleFormSyncStats,
} from '../../types';
import {
  vietnameseSearchMatches,
  normalizeDepartmentName,
  getUserDepartmentIds,
  isResourceInDepartments,
} from '../../utils/formatters';

export function normalizeAcademicYear(year?: string | null): string {
  if (!year) return '';
  return year.replace(/[\s\u2013\u2014-]/g, '').trim();
}

export function normalizeResourceTitle(title?: string | null): string {
  if (!title) return '';
  return title
    .toLowerCase()
    .normalize('NFC')
    .replace(/[.,\/#!$%\^&\*;:{}=\-_`~()\[\]"'’“”]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

import {
  MASTER_DEPARTMENTS,
  MASTER_SUBJECTS,
  MASTER_GRADES,
  MASTER_RESOURCE_TYPES,
} from '../../constants/masterData';
import { SEED_RESOURCES } from '../../constants/seedResources';

// Master curriculum datasets (Locked and aligned with Supabase database)
export const INITIAL_DEPARTMENTS: Department[] = MASTER_DEPARTMENTS;
export const INITIAL_SUBJECTS: Subject[] = MASTER_SUBJECTS;
export const INITIAL_GRADES: Grade[] = MASTER_GRADES;
export const INITIAL_RESOURCE_TYPES: ResourceType[] = MASTER_RESOURCE_TYPES;

// Demo accounts for the 4 roles and special test cases (Locked user, etc.)
export interface DemoAccount {
  id: string;
  email: string;
  passwordDescription: string;
  full_name: string;
  role: UserRole;
  status: UserStatus;
  department_id: string | null;
  department_ids?: string[];
  subject_id: string | null;
  avatar_url: string;
}

export const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    id: '1f1d6a06-3d70-45c1-a684-1f45bc9c19b7',
    email: 'minhld@hue.edu.vn',
    passwordDescription: 'admin123',
    full_name: 'Lê Đức Minh',
    role: 'ADMIN',
    status: 'active',
    department_id: null,
    department_ids: [],
    subject_id: null,
    avatar_url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
  },
  {
    id: 'a1111111-1111-1111-1111-111111111111',
    email: 'admin@thcs.edu.vn',
    passwordDescription: 'admin123 (demo)',
    full_name: 'Nguyễn Văn An (Admin)',
    role: 'ADMIN',
    status: 'active',
    department_id: null,
    department_ids: [],
    subject_id: null,
    avatar_url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
  },
  {
    id: 'a2222222-2222-2222-2222-222222222221',
    email: 'hieutruong@thcs.edu.vn',
    passwordDescription: 'hieutruong123 (demo)',
    full_name: 'Nguyễn Văn Minh (Hiệu trưởng)',
    role: 'SCHOOL_ADMIN',
    status: 'active',
    department_id: null,
    department_ids: [],
    subject_id: null,
    avatar_url: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&auto=format&fit=crop&q=80',
  },
  {
    id: 'a2222222-2222-2222-2222-222222222222',
    email: 'nvsung_loi2.thqdien@hue.edu.vn',
    passwordDescription: 'Giaovien@2026 (demo)',
    full_name: 'Nguyễn Văn Sung',
    role: 'VICE_PRINCIPAL',
    status: 'active',
    department_id: 'd5555555-5555-5555-5555-555555555555',
    department_ids: [
      'd5555555-5555-5555-5555-555555555555', // Tổ 4-5
    ],
    subject_id: 'c1111111-1111-1111-1111-111111111111',
    avatar_url: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80',
  },
  {
    id: 'a3333333-3333-3333-3333-333333333333',
    email: 'totruong.toan@thcs.edu.vn',
    passwordDescription: 'totruong123 (demo)',
    full_name: 'Lê Hoàng Long (Tổ trưởng Toán - Tin)',
    role: 'SUBJECT_LEADER',
    status: 'active',
    department_id: 'd1111111-1111-1111-1111-111111111111',
    department_ids: ['d1111111-1111-1111-1111-111111111111'],
    subject_id: 'c1111111-1111-1111-1111-111111111111',
    avatar_url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
  },
  {
    id: 'a5555555-5555-5555-5555-555555555555',
    email: 'ducminh1973@gmail.com',
    passwordDescription: 'giaovien123 (demo)',
    full_name: 'Lê Đức Minh',
    role: 'TEACHER',
    status: 'active',
    department_id: 'd1111111-1111-1111-1111-111111111111',
    department_ids: ['d1111111-1111-1111-1111-111111111111'],
    subject_id: 'c2222222-2222-2222-2222-222222222222',
    avatar_url: 'https://6aca27027d990bca6540ad47.imgix.net/sandbox/Anh%20the.jpg',
  },
];

// Initial pre-seeded academic years (Section 17)
export const INITIAL_ACADEMIC_YEARS: AcademicYear[] = [
  {
    id: 'ay-2026-2027',
    name: '2026–2027',
    start_date: '2026-08-01',
    end_date: '2027-07-31',
    is_active: true,
    created_at: '2026-01-01T00:00:00Z',
  },
  {
    id: 'ay-2025-2026',
    name: '2025–2026',
    start_date: '2025-08-01',
    end_date: '2026-07-31',
    is_active: false,
    created_at: '2025-01-01T00:00:00Z',
  },
  {
    id: 'ay-2024-2025',
    name: '2024–2025',
    start_date: '2024-08-01',
    end_date: '2025-07-31',
    is_active: false,
    created_at: '2024-01-01T00:00:00Z',
  },
];

// Initial resources (Pre-seeded with production master data)
export const INITIAL_RESOURCES: Resource[] = [...SEED_RESOURCES];

// Initial approval history (Cleaned for production)
export const INITIAL_APPROVAL_HISTORY: ApprovalHistory[] = [];

// Initial saved searches (Cleaned for production)
export const INITIAL_SAVED_SEARCHES: SavedSearch[] = [];

export function generatePublicToken(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
  let token = '';
  for (let i = 0; i < 8; i++) {
    token += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return token;
}

// Initial notifications (Cleaned for production)
export const INITIAL_NOTIFICATIONS: AppNotification[] = [];

export const INITIAL_GOOGLE_DRIVE_CONFIG: GoogleDriveConfig = {
  folder_name: 'Kho Học Liệu Số Trường TH&THCS Nguyễn Đình Anh',
  folder_url: 'https://drive.google.com/drive/folders/1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms',
  instructions: 'Giáo viên mở thư mục Google Drive của nhà trường, tải tệp học liệu lên, cài đặt quyền chia sẻ "Người có đường liên kết có thể xem", sau đó dán liên kết vào ô Đường dẫn tài nguyên bên dưới.',
  allow_teacher_upload: true,
  subject_folders: {},
  updated_at: '2026-01-01T00:00:00Z',
  updated_by: 'Quản trị viên hệ thống',
};

export const INITIAL_GOOGLE_FORM_CONFIG: GoogleFormConfig = {
  form_url: 'https://forms.gle/WP9FEjfZ64z2Wtf68',
  form_id: 'WP9FEjfZ64z2Wtf68',
  sheet_url: 'https://docs.google.com/spreadsheets/d/1gH6zehWNY4pWn9bEzslTBI5ROBzr8Q_Cpug-T5b-8BU/edit',
  sheet_id: '1gH6zehWNY4pWn9bEzslTBI5ROBzr8Q_Cpug-T5b-8BU',
  is_active: true,
  default_status: 'submitted',
  instructions: 'Giáo viên gửi bài giảng, kế hoạch bài dạy, đề kiểm tra, video, tài liệu qua Google Form nhúng trực tiếp hoặc Trang tính. Dữ liệu tự động đồng bộ và chuyển Tổ trưởng chuyên môn thẩm định.',
  webhook_url: 'https://ais-pre-6dztdf3opkquzmrgkkfkky-128131812770.asia-southeast1.run.app/api/sync-google-form-resource',
  last_synced_at: '2026-09-24T06:30:00.000Z',
  updated_at: '2026-09-24T00:00:00.000Z',
  updated_by: 'Quản trị viên hệ thống',
};

// Initial sync logs (Cleaned for production)
export const INITIAL_SYNC_LOGS: ResourceSyncLog[] = [];

const LOCAL_STORAGE_KEY = 'thcs_digital_resources_store_prod';

export class MockDatabaseStore {
  private static instance: MockDatabaseStore;

  private profiles: Profile[] = [];
  private departments: Department[] = [];
  private subjects: Subject[] = [];
  private grades: Grade[] = [];
  private resourceTypes: ResourceType[] = [];
  private resources: Resource[] = [];
  private academicYears: AcademicYear[] = [];
  private approvalHistory: ApprovalHistory[] = [];
  private savedSearches: SavedSearch[] = [];
  private activityLogs: ActivityLog[] = [];
  private notifications: AppNotification[] = [];
  private googleDriveConfig: GoogleDriveConfig = { ...INITIAL_GOOGLE_DRIVE_CONFIG };
  private googleFormConfig: GoogleFormConfig = { ...INITIAL_GOOGLE_FORM_CONFIG };
  private resourceSyncLogs: ResourceSyncLog[] = [...INITIAL_SYNC_LOGS];
  private userPasswords: Record<string, string> = {};
  private saveTimer: ReturnType<typeof setTimeout> | null = null;
  private hasPendingSave = false;

  private constructor() {
    this.loadFromStorage();
    if (typeof window !== 'undefined') {
      window.addEventListener('beforeunload', () => {
        if (this.hasPendingSave) {
          this.flushStorage();
        }
      });
    }
  }

  public static getInstance(): MockDatabaseStore {
    if (!MockDatabaseStore.instance) {
      MockDatabaseStore.instance = new MockDatabaseStore();
    }
    return MockDatabaseStore.instance;
  }

  public getRawResources(): Resource[] {
    return this.resources;
  }

  public getRawResourceById(id: string): Resource | undefined {
    return this.resources.find((r) => r.id === id);
  }

  private loadFromStorage() {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        this.profiles = parsed.profiles || [];

        // Deduplicate and heal loaded departments
        const loadedDepts: Department[] = parsed.departments || [];
        const dedupedDepts: Department[] = [];
        const idReplacements: Record<string, string> = {};

        for (const dept of loadedDepts) {
          const norm = normalizeDepartmentName(dept.name);
          const existingIdx = dedupedDepts.findIndex((d) => normalizeDepartmentName(d.name) === norm);
          if (existingIdx === -1) {
            dedupedDepts.push(dept);
          } else {
            const existing = dedupedDepts[existingIdx];
            const shouldReplace =
              !existing.name.toLowerCase().startsWith('tổ ') && dept.name.toLowerCase().startsWith('tổ ');
            if (shouldReplace) {
              idReplacements[existing.id] = dept.id;
              dedupedDepts[existingIdx] = {
                ...dept,
                leader_id: dept.leader_id || existing.leader_id,
                description: dept.description || existing.description,
              };
            } else {
              idReplacements[dept.id] = existing.id;
              if (!existing.leader_id && dept.leader_id) {
                existing.leader_id = dept.leader_id;
              }
              if (!existing.description && dept.description) {
                existing.description = dept.description;
              }
            }
          }
        }

        // Ensure all INITIAL_DEPARTMENTS exist
        for (const initD of INITIAL_DEPARTMENTS) {
          const normInit = normalizeDepartmentName(initD.name);
          const found = dedupedDepts.find((d) => d.id === initD.id || normalizeDepartmentName(d.name) === normInit);
          if (!found) {
            dedupedDepts.push(initD);
          }
        }
        this.departments = dedupedDepts;

        // If any IDs were merged, update foreign keys in profiles, subjects, resources
        if (Object.keys(idReplacements).length > 0) {
          for (const p of this.profiles) {
            if (p.department_id && idReplacements[p.department_id]) {
              p.department_id = idReplacements[p.department_id];
            }
          }
        }

        const loadedSubjects: Subject[] = parsed.subjects || INITIAL_SUBJECTS;
        if (Object.keys(idReplacements).length > 0) {
          for (const s of loadedSubjects) {
            if (s.department_id && idReplacements[s.department_id]) {
              s.department_id = idReplacements[s.department_id];
            }
          }
        }
        this.subjects = loadedSubjects;
        const loadedGrades: Grade[] = parsed.grades || [];
        for (const initG of INITIAL_GRADES) {
          if (!loadedGrades.some((g) => g.id === initG.id || g.name.toLowerCase() === initG.name.toLowerCase())) {
            loadedGrades.push(initG);
          }
        }
        this.grades = loadedGrades.sort((a, b) => a.name.localeCompare(b.name, 'vi', { numeric: true }));
        const loadedRT: ResourceType[] = parsed.resourceTypes || [];
        for (const initRT of INITIAL_RESOURCE_TYPES) {
          if (!loadedRT.some((rt) => rt.id === initRT.id || rt.name.toLowerCase() === initRT.name.toLowerCase())) {
            loadedRT.push(initRT);
          }
        }
        this.resourceTypes = loadedRT;
        this.resources = (parsed.resources || []).filter(
          (r: any) =>
            !r.id.startsWith('r1') &&
            !r.id.startsWith('r2') &&
            !r.id.startsWith('r3') &&
            !r.id.startsWith('r4') &&
            !r.id.startsWith('r5') &&
            !r.id.startsWith('r6') &&
            !r.id.startsWith('r7') &&
            !r.id.startsWith('r8') &&
            !r.id.startsWith('r9') &&
            !r.id.startsWith('ra') &&
            !r.id.startsWith('rb') &&
            !r.id.startsWith('rc') &&
            !r.id.startsWith('rd')
        );
        for (const seedRes of INITIAL_RESOURCES) {
          if (!this.resources.some((r) => r.id === seedRes.id)) {
            this.resources.push(seedRes);
          }
        }
        const loadedAY: AcademicYear[] = parsed.academicYears || [];
        for (const initAY of INITIAL_ACADEMIC_YEARS) {
          if (!loadedAY.some((a) => a.id === initAY.id || a.name.toLowerCase() === initAY.name.toLowerCase())) {
            loadedAY.push(initAY);
          }
        }
        this.academicYears = loadedAY;
        this.approvalHistory = (parsed.approvalHistory || []).filter(
          (ah: any) => !ah.id?.startsWith('ah-')
        );
        this.savedSearches = (parsed.savedSearches || []).filter(
          (ss: any) => !ss.id?.startsWith('ss-')
        );
        this.activityLogs = (parsed.activityLogs || []).filter(
          (al: any) => !al.id?.startsWith('log-')
        );
        this.notifications = (parsed.notifications || []).filter(
          (n: any) => !n.id?.startsWith('notif-')
        );
        this.googleDriveConfig = parsed.googleDriveConfig || { ...INITIAL_GOOGLE_DRIVE_CONFIG };
        this.googleFormConfig = parsed.googleFormConfig || { ...INITIAL_GOOGLE_FORM_CONFIG };
        this.resourceSyncLogs = (parsed.resourceSyncLogs || []).filter(
          (sl: any) => !sl.id?.startsWith('synclog-')
        );
        this.userPasswords = parsed.userPasswords || {};

        // Seed initial passwords for DEMO_ACCOUNTS if not already saved
        for (const acc of DEMO_ACCOUNTS) {
          const rawPwd = acc.passwordDescription.split(' ')[0] || '123456';
          if (!this.userPasswords[acc.id]) {
            this.userPasswords[acc.id] = rawPwd;
          }
          if (acc.email && !this.userPasswords[acc.email.toLowerCase()]) {
            this.userPasswords[acc.email.toLowerCase()] = rawPwd;
          }
        }

        // Ensure all DEMO_ACCOUNTS exist in this.profiles and roles/departments are synced
        for (const acc of DEMO_ACCOUNTS) {
          const pIdx = this.profiles.findIndex(
            (p) => p.id === acc.id || (acc.email && p.email?.toLowerCase() === acc.email.toLowerCase())
          );
          if (pIdx === -1) {
            this.profiles.push({
              id: acc.id,
              full_name: acc.full_name,
              email: acc.email,
              avatar_url: acc.avatar_url,
              department_id: acc.department_id,
              department_ids: acc.department_ids || (acc.department_id ? [acc.department_id] : []),
              subject_id: acc.subject_id,
              role: acc.role,
              status: acc.status,
              created_at: new Date('2026-01-01').toISOString(),
              updated_at: new Date('2026-01-01').toISOString(),
            });
          } else {
            const existing = this.profiles[pIdx];
            if (!existing.id) existing.id = acc.id;
            existing.role = acc.role;
            existing.status = 'active';
            if (acc.department_id) {
              existing.department_id = acc.department_id;
            }
            if (acc.department_ids) {
              existing.department_ids = acc.department_ids;
            } else if (acc.department_id && (!existing.department_ids || existing.department_ids.length === 0)) {
              existing.department_ids = [acc.department_id];
            }
            if (acc.subject_id) {
              existing.subject_id = acc.subject_id;
            }
          }
        }

        // Always unify & deduplicate Lê Đức Minh (ducminh1973@gmail.com) into one canonical account
        this.userPasswords['ducminh1973@gmail.com'] = 'giaovien123';
        this.userPasswords['giaovien.tin@thcs.edu.vn'] = 'giaovien123';
        this.userPasswords['a5555555-5555-5555-5555-555555555555'] = 'giaovien123';
        this.userPasswords['u5555555-5555-5555-5555-555555555555'] = 'giaovien123';

        const canonicalMinhId = 'a5555555-5555-5555-5555-555555555555';
        const minhMatches = this.profiles.filter(
          (p) =>
            p.id === canonicalMinhId ||
            p.id === 'u5555555-5555-5555-5555-555555555555' ||
            p.email?.toLowerCase().trim() === 'giaovien.tin@thcs.edu.vn' ||
            p.email?.toLowerCase().trim() === 'ducminh1973@gmail.com'
        );
        if (minhMatches.length > 0) {
          const primaryMinh =
            minhMatches.find((p) => p.id === canonicalMinhId) || minhMatches[0];
          const duplicateMinhIds = new Set(
            minhMatches.filter((p) => p !== primaryMinh).map((p) => p.id)
          );
          if (primaryMinh.id !== canonicalMinhId) {
            duplicateMinhIds.add(primaryMinh.id);
          }
          primaryMinh.id = canonicalMinhId;
          primaryMinh.full_name = 'Lê Đức Minh';
          primaryMinh.email = 'ducminh1973@gmail.com';
          primaryMinh.role = 'TEACHER';
          primaryMinh.status = 'active';
          primaryMinh.department_id = primaryMinh.department_id || 'd1111111-1111-1111-1111-111111111111';
          primaryMinh.department_ids =
            primaryMinh.department_ids && primaryMinh.department_ids.length > 0
              ? primaryMinh.department_ids
              : ['d1111111-1111-1111-1111-111111111111'];
          primaryMinh.subject_id = primaryMinh.subject_id || 'c2222222-2222-2222-2222-222222222222';

          if (duplicateMinhIds.size > 0) {
            this.profiles = this.profiles.filter((p) => p === primaryMinh || !duplicateMinhIds.has(p.id));
            // Re-point any local resources owned by merged duplicate IDs to the single canonical account
            this.resources.forEach((r) => {
              if (duplicateMinhIds.has(r.owner_id)) r.owner_id = canonicalMinhId;
              if (r.teacher_id && duplicateMinhIds.has(r.teacher_id)) r.teacher_id = canonicalMinhId;
            });
            this.saveToStorage();
          }
        }

        // Always ensure Thầy Nguyễn Văn Sung (nvsung_loi2.thqdien@hue.edu.vn) is active and assigned to Tổ 4-5
        this.userPasswords['nvsung_loi2.thqdien@hue.edu.vn'] = 'Giaovien@2026';
        this.userPasswords['a2222222-2222-2222-2222-222222222222'] = 'Giaovien@2026';
        this.userPasswords['bgh123'] = 'Giaovien@2026';

        const sungProf = this.profiles.find(
          (p) => p.id === 'a2222222-2222-2222-2222-222222222222' || p.email?.toLowerCase() === 'nvsung_loi2.thqdien@hue.edu.vn' || p.email?.toLowerCase() === 'bgh.hieupho@thcs.edu.vn'
        );
        if (sungProf) {
          sungProf.id = 'a2222222-2222-2222-2222-222222222222';
          sungProf.email = 'nvsung_loi2.thqdien@hue.edu.vn';
          sungProf.full_name = 'Nguyễn Văn Sung';
          sungProf.role = 'VICE_PRINCIPAL';
          sungProf.status = 'active';
          sungProf.department_id = 'd5555555-5555-5555-5555-555555555555'; // Tổ 4-5
          sungProf.department_ids = ['d5555555-5555-5555-5555-555555555555'];
        }

        // Completely purge permanently deleted accounts from mock profiles & credentials
        const purgedEmails = new Set([
          'sunggv@gmail.com',
          'phonglinh1978@gmail.com',
          'topho.toan@thcs.edu.vn',
          'giaovien.toan@thcs.edu.vn',
          'giaovien.khoa@thcs.edu.vn',
          'totruong.van@thcs.edu.vn',
          'giaovien.van@thcs.edu.vn',
        ]);
        const purgedIds = new Set([
          'a3333333-3333-3333-3333-333333333334',
          'a4444444-4444-4444-4444-444444444444',
          'a6666666-6666-6666-6666-666666666666',
          'a7777777-7777-7777-7777-777777777777',
          'a8888888-8888-8888-8888-888888888888',
        ]);
        const beforeCount = this.profiles.length;
        this.profiles = this.profiles.filter((p) => {
          const email = (p.email || '').toLowerCase().trim();
          return (
            !purgedIds.has(p.id) &&
            !purgedEmails.has(email) &&
            !email.includes('deleted.local')
          );
        });
        purgedEmails.forEach((em) => delete this.userPasswords[em]);
        purgedIds.forEach((id) => delete this.userPasswords[id]);
        if (this.profiles.length !== beforeCount) {
          this.saveToStorage();
        }

        // Ensure updated Google Form URL & Sheet ID
        if (
          !this.googleFormConfig.form_url ||
          this.googleFormConfig.form_url.includes('1FAIpQLScP_Z2Y9nK7z9J4') ||
          this.googleFormConfig.form_url.includes('1FAIpQLSfgpI3G8l9AAMf8ytHEPxnvhrKOcxC1UsA4IWHFjRYkQhcFRQ') ||
          this.googleFormConfig.form_url.includes('1FAIpQLSf0b6yA9W0gQc8bL4x2mZ5yJ9kP0r1s2t3u4v5w6x7y8z9a')
        ) {
          this.googleFormConfig.form_url = 'https://forms.gle/WP9FEjfZ64z2Wtf68';
          this.googleFormConfig.form_id = 'WP9FEjfZ64z2Wtf68';
        }

        if (
          !this.googleFormConfig.sheet_url ||
          this.googleFormConfig.sheet_url.includes('1XyZ9_SpreadsheetId') ||
          !this.googleFormConfig.sheet_id ||
          this.googleFormConfig.sheet_id.includes('1XyZ9_SpreadsheetId')
        ) {
          this.googleFormConfig.sheet_url = 'https://docs.google.com/spreadsheets/d/1gH6zehWNY4pWn9bEzslTBI5ROBzr8Q_Cpug-T5b-8BU/edit';
          this.googleFormConfig.sheet_id = '1gH6zehWNY4pWn9bEzslTBI5ROBzr8Q_Cpug-T5b-8BU';
        }

        // Ensure every resource has a unique public_token & normalized school_year
        for (const r of this.resources) {
          if (r.school_year && normalizeAcademicYear(r.school_year) === '20262027') {
            r.school_year = '2026–2027';
          }
        }
        // Deduplicate any duplicate resources loaded from storage
        this.deduplicateResources();
        this.ensureResourceTokens();
        return;
      }
    } catch {
      // Fallback
    }

    this.departments = [...INITIAL_DEPARTMENTS];
    this.subjects = [...INITIAL_SUBJECTS];
    this.grades = [...INITIAL_GRADES];
    this.resourceTypes = [...INITIAL_RESOURCE_TYPES];
    this.resources = [...INITIAL_RESOURCES];
    this.academicYears = [...INITIAL_ACADEMIC_YEARS];
    this.approvalHistory = [...INITIAL_APPROVAL_HISTORY];
    this.savedSearches = [...INITIAL_SAVED_SEARCHES];
    this.notifications = [...INITIAL_NOTIFICATIONS];
    this.googleDriveConfig = { ...INITIAL_GOOGLE_DRIVE_CONFIG };
    this.googleFormConfig = { ...INITIAL_GOOGLE_FORM_CONFIG };
    this.resourceSyncLogs = [...INITIAL_SYNC_LOGS];
    this.profiles = DEMO_ACCOUNTS.map((acc) => ({
      id: acc.id,
      full_name: acc.full_name,
      email: acc.email,
      avatar_url: acc.avatar_url,
      department_id: acc.department_id,
      department_ids: acc.department_ids || (acc.department_id ? [acc.department_id] : []),
      subject_id: acc.subject_id,
      role: acc.role,
      status: acc.status,
      created_at: new Date('2026-01-01').toISOString(),
      updated_at: new Date('2026-01-01').toISOString(),
    }));

    this.userPasswords = {};
    for (const acc of DEMO_ACCOUNTS) {
      const rawPwd = acc.passwordDescription.split(' ')[0] || '123456';
      this.userPasswords[acc.id] = rawPwd;
      if (acc.email) {
        this.userPasswords[acc.email.toLowerCase()] = rawPwd;
      }
    }

    this.activityLogs = [
      {
        id: 'log-1',
        user_id: 'a1111111-1111-1111-1111-111111111111',
        actor_id: 'a1111111-1111-1111-1111-111111111111',
        action: 'LOGIN',
        entity_type: 'SYSTEM',
        entity_id: 'a1111111-1111-1111-1111-111111111111',
        description: 'Đăng nhập hệ thống lần đầu',
        metadata: { client: 'System Initializer' },
        created_at: new Date('2026-09-01T08:00:00Z').toISOString(),
      },
    ];

    this.ensureResourceTokens();
    this.saveToStorage();
  }

  private ensureResourceTokens() {
    this.resources.forEach((r) => {
      if (!r.public_token) {
        r.public_token = 'pub_' + r.id.replace(/[^a-zA-Z0-9]/g, '').substring(0, 8);
      }
    });
  }

  private flushStorage() {
    if (this.saveTimer !== null) {
      clearTimeout(this.saveTimer);
      this.saveTimer = null;
    }
    this.hasPendingSave = false;
    try {
      localStorage.setItem(
        LOCAL_STORAGE_KEY,
        JSON.stringify({
          profiles: this.profiles,
          departments: this.departments,
          subjects: this.subjects,
          grades: this.grades,
          resourceTypes: this.resourceTypes,
          resources: this.resources,
          academicYears: this.academicYears,
          approvalHistory: this.approvalHistory,
          savedSearches: this.savedSearches,
          activityLogs: this.activityLogs,
          notifications: this.notifications,
          googleDriveConfig: this.googleDriveConfig,
          googleFormConfig: this.googleFormConfig,
          resourceSyncLogs: this.resourceSyncLogs,
          userPasswords: this.userPasswords,
        })
      );
    } catch {
      // Storage unavailable or full
    }
  }

  private saveToStorage() {
    this.hasPendingSave = true;
    if (this.saveTimer !== null) {
      clearTimeout(this.saveTimer);
    }
    this.saveTimer = setTimeout(() => {
      this.flushStorage();
    }, 250);
  }

  // --- LOGGING ---
  public logActivity(
    userId: string,
    action: ActivityLog['action'],
    entityType: string,
    entityId: string | null = null,
    metadata: Record<string, any> | null = null,
    description?: string | null
  ) {
    const newLog: ActivityLog = {
      id: 'log-' + Date.now() + '-' + Math.random().toString(36).substr(2, 6),
      user_id: userId,
      actor_id: userId,
      action,
      entity_type: entityType,
      entity_id: entityId,
      description: description || null,
      metadata,
      created_at: new Date().toISOString(),
    };
    this.activityLogs.unshift(newLog);
    this.saveToStorage();
  }

  /**
   * Get Activity Logs with RLS, search, filters & pagination
   */
  public getActivityLogs(
    callerProfile: Profile | null,
    params: {
      actor_id?: string;
      action?: string;
      entity_type?: string;
      date_from?: string;
      date_to?: string;
      search?: string;
      page?: number;
      pageSize?: number;
    } = {}
  ): { data: ActivityLog[]; total: number; page: number; totalPages: number } {
    if (!callerProfile) throw new Error('Chưa đăng nhập');

    // 1. RLS Filtering
    let list = [...this.activityLogs];

    if (callerProfile.role === 'ADMIN' || callerProfile.role === 'SCHOOL_ADMIN' || callerProfile.role === 'VICE_PRINCIPAL') {
      // Full view
    } else if (callerProfile.role === 'SUBJECT_LEADER' || callerProfile.role === 'VICE_SUBJECT_LEADER') {
      // Leader can view actions by members of their department or actions affecting their department resources
      const deptMemberIds = new Set(
        this.profiles.filter((p) => p.department_id === callerProfile.department_id).map((p) => p.id)
      );
      const deptResourceIds = new Set(
        this.resources.filter((r) => r.department_id === callerProfile.department_id).map((r) => r.id)
      );

      list = list.filter((log) => {
        const actorId = log.actor_id || log.user_id;
        if (actorId === callerProfile.id) return true;
        if (deptMemberIds.has(actorId)) return true;
        if (log.entity_id && deptResourceIds.has(log.entity_id)) return true;
        return false;
      });
    } else {
      // TEACHER: strictly limited to own actions or logs on own resources
      const myResourceIds = new Set(
        this.resources.filter((r) => r.owner_id === callerProfile.id).map((r) => r.id)
      );

      list = list.filter((log) => {
        const actorId = log.actor_id || log.user_id;
        if (actorId === callerProfile.id) return true;
        if (log.entity_id && myResourceIds.has(log.entity_id)) return true;
        return false;
      });
    }

    // 2. Query Filters
    if (params.actor_id && params.actor_id !== 'all') {
      list = list.filter((l) => (l.actor_id || l.user_id) === params.actor_id);
    }

    if (params.action && params.action !== 'all') {
      list = list.filter((l) => l.action === params.action);
    }

    if (params.entity_type && params.entity_type !== 'all') {
      list = list.filter((l) => l.entity_type === params.entity_type);
    }

    if (params.date_from) {
      const fromTime = new Date(params.date_from).getTime();
      list = list.filter((l) => new Date(l.created_at).getTime() >= fromTime);
    }

    if (params.date_to) {
      const toTime = new Date(params.date_to).getTime() + 24 * 60 * 60 * 1000;
      list = list.filter((l) => new Date(l.created_at).getTime() < toTime);
    }

    if (params.search && params.search.trim()) {
      const q = params.search.trim();
      list = list.filter((l) => {
        if (l.description && vietnameseSearchMatches(l.description, q)) return true;
        if (l.metadata) {
          const str = JSON.stringify(l.metadata);
          if (vietnameseSearchMatches(str, q)) return true;
        }
        return false;
      });
    }

    // Sort descending by time
    list.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

    // Attach actor relations
    const populated = list.map((log) => {
      const user = this.profiles.find((p) => p.id === (log.actor_id || log.user_id));
      return {
        ...log,
        actor: user
          ? {
              id: user.id,
              full_name: user.full_name,
              email: user.email,
              role: user.role,
            }
          : null,
        user: user
          ? {
              id: user.id,
              full_name: user.full_name,
              email: user.email,
              role: user.role,
            }
          : null,
      };
    });

    const total = populated.length;
    const page = params.page || 1;
    const pageSize = params.pageSize || 25;
    const totalPages = Math.ceil(total / pageSize) || 1;
    const startIdx = (page - 1) * pageSize;
    const paginated = populated.slice(startIdx, startIdx + pageSize);

    return {
      data: paginated,
      total,
      page,
      totalPages,
    };
  }

  /**
   * Section 30: Unified Resource History Timeline (approval_history + activity_logs)
   */
  public getResourceHistory(
    resourceId: string,
    callerProfile: Profile | null
  ): any[] {
    if (!callerProfile) throw new Error('Chưa đăng nhập');

    const resource = this.resources.find((r) => r.id === resourceId);
    if (!resource) throw new Error('Không tìm thấy tài nguyên');

    // RLS: teacher can only see own resource history or approved resources
    if (callerProfile.role === 'TEACHER' && resource.owner_id !== callerProfile.id && resource.status !== 'approved') {
      throw new Error('RLS: Bạn không có quyền xem lịch sử tài nguyên này.');
    }

    const events: any[] = [];

    // 1. From approvalHistory
    const appHist = this.approvalHistory.filter((h) => h.resource_id === resourceId);
    appHist.forEach((h) => {
      const actor = this.profiles.find((p) => p.id === h.actor_id);
      let actionTitle = 'Thao tác phê duyệt';
      let badgeClass = 'bg-blue-100 text-blue-800 border-blue-200';

      if (h.action === 'submit') {
        actionTitle = 'Gửi duyệt tài nguyên';
        badgeClass = 'bg-blue-100 text-blue-800 border-blue-200';
      } else if (h.action === 'subject_leader_approve') {
        actionTitle = 'Tổ trưởng thẩm định & chuyển BGH';
        badgeClass = 'bg-indigo-100 text-indigo-800 border-indigo-200';
      } else if (h.action === 'school_approve') {
        actionTitle = 'Ban Giám hiệu phê duyệt chính thức';
        badgeClass = 'bg-emerald-100 text-emerald-800 border-emerald-200';
      } else if (h.action === 'request_revision') {
        actionTitle = 'Yêu cầu chỉnh sửa hoàn thiện';
        badgeClass = 'bg-amber-100 text-amber-800 border-amber-200';
      } else if (h.action === 'subject_leader_reject') {
        actionTitle = 'Tổ trưởng từ chối duyệt';
        badgeClass = 'bg-rose-100 text-rose-800 border-rose-200';
      } else if (h.action === 'school_reject') {
        actionTitle = 'Ban Giám hiệu từ chối phê duyệt';
        badgeClass = 'bg-rose-100 text-rose-800 border-rose-200';
      }

      events.push({
        id: h.id,
        timestamp: h.created_at,
        actorName: actor?.full_name || 'Cán bộ',
        actorRole: actor?.role,
        actionTitle,
        actionType: h.action,
        comment: h.comment,
        badgeClass,
      });
    });

    // 2. From activityLogs
    const relatedLogs = this.activityLogs.filter(
      (l) => l.entity_id === resourceId || (l.metadata && l.metadata.resource_id === resourceId)
    );

    relatedLogs.forEach((l) => {
      // Skip if it duplicates an approvalHistory already added
      if (['submit', 'subject_leader_approve', 'school_approve', 'request_revision', 'subject_leader_reject', 'school_reject'].includes(l.action)) {
        return;
      }

      const actor = this.profiles.find((p) => p.id === (l.actor_id || l.user_id));
      let actionTitle = 'Hoạt động';
      let badgeClass = 'bg-slate-100 text-slate-700 border-slate-200';

      if (l.action === 'CREATE' || l.action === 'CREATE_RESOURCE') {
        actionTitle = 'Khởi tạo tài nguyên';
        badgeClass = 'bg-emerald-100 text-emerald-800 border-emerald-200';
      } else if (l.action === 'UPDATE' || l.action === 'UPDATE_RESOURCE') {
        actionTitle = 'Cập nhật nội dung tài nguyên';
        badgeClass = 'bg-blue-100 text-blue-800 border-blue-200';
      } else if (l.action === 'DOWNLOAD_QR') {
        actionTitle = 'Tải mã QR Code';
        badgeClass = 'bg-purple-100 text-purple-800 border-purple-200';
      } else if (l.action === 'PRINT_QR') {
        actionTitle = 'In ấn mã QR';
        badgeClass = 'bg-purple-100 text-purple-800 border-purple-200';
      } else if (l.action === 'COPY_RESOURCE_LINK') {
        actionTitle = 'Sao chép liên kết tài nguyên';
        badgeClass = 'bg-cyan-100 text-cyan-800 border-cyan-200';
      } else if (l.action === 'VIEW_RESOURCE') {
        actionTitle = 'Xem chi tiết tài nguyên';
        badgeClass = 'bg-slate-100 text-slate-600 border-slate-200';
      }

      events.push({
        id: l.id,
        timestamp: l.created_at,
        actorName: actor?.full_name || 'Người dùng',
        actorRole: actor?.role,
        actionTitle,
        actionType: l.action,
        comment: l.description,
        badgeClass,
      });
    });

    // Sort chronologically ascending
    return events.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
  }

  /**
   * Section 36 & 37: Get resource by public_token
   */
  public getResourceByPublicToken(token: string): Resource | null {
    if (!token) return null;
    const r = this.resources.find((x) => (x.public_token === token || x.id === token) && x.status === 'approved');
    if (!r) return null;
    return this.attachResourceRelations(r);
  }

  // --- NOTIFICATIONS MODULE ---
  public getNotifications(
    callerProfile: Profile | null,
    filter?: { is_read?: boolean; type?: NotificationType; recipient_id?: string }
  ): { notifications: AppNotification[]; unreadCount: number } {
    if (!callerProfile) return { notifications: [], unreadCount: 0 };

    let userNotifs =
      callerProfile.role === 'ADMIN' && !filter?.recipient_id
        ? this.notifications
        : this.notifications.filter(
            (n) =>
              n.recipient_id === callerProfile.id ||
              (filter?.recipient_id && n.recipient_id === filter.recipient_id)
          );

    if (filter?.is_read !== undefined) {
      userNotifs = userNotifs.filter((n) => n.is_read === filter.is_read);
    }
    if (filter?.type) {
      userNotifs = userNotifs.filter((n) => n.type === filter.type);
    }

    userNotifs.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

    const populated = userNotifs.map((n) => {
      const actor = this.profiles.find((p) => p.id === n.actor_id);
      const res = n.resource_id ? this.resources.find((r) => r.id === n.resource_id) : null;
      return {
        ...n,
        actor: actor
          ? {
              id: actor.id,
              full_name: actor.full_name,
              role: actor.role,
              avatar_url: actor.avatar_url,
            }
          : null,
        resource: res
          ? {
              id: res.id,
              title: res.title,
              status: res.status,
            }
          : null,
      };
    });

    const unreadCount = this.notifications.filter(
      (n) => (n.recipient_id === callerProfile.id || callerProfile.role === 'ADMIN') && !n.is_read
    ).length;

    return {
      notifications: populated,
      unreadCount,
    };
  }

  public getNotificationsByRecipientId(recipientId: string): AppNotification[] {
    return this.notifications.filter((n) => n.recipient_id === recipientId);
  }

  public createNotification(
    recipientId: string,
    actorId: string,
    resourceId: string | null,
    type: NotificationType,
    title: string,
    message: string,
    metadata?: Record<string, any>
  ): AppNotification {
    // Security & Anti-abuse: Deduplication within 15 seconds window to prevent spam/double-click
    const duplicateWindowMs = 15000;
    const now = Date.now();
    const existingRecent = this.notifications.find(
      (n) =>
        n.recipient_id === recipientId &&
        n.type === type &&
        n.resource_id === resourceId &&
        now - new Date(n.created_at).getTime() < duplicateWindowMs
    );
    if (existingRecent) {
      return existingRecent;
    }

    const notif: AppNotification = {
      id: 'notif-' + Date.now() + '-' + Math.random().toString(36).substr(2, 6),
      recipient_id: recipientId,
      actor_id: actorId,
      resource_id: resourceId,
      type,
      title,
      message,
      is_read: false,
      read_at: null,
      created_at: new Date().toISOString(),
      metadata: metadata || null,
    };

    this.notifications.unshift(notif);
    this.saveToStorage();
    return notif;
  }

  public markNotificationAsRead(id: string, callerProfile: Profile | null): void {
    if (!callerProfile) return;
    const notif = this.notifications.find((n) => n.id === id);
    if (!notif) return;
    if (notif.recipient_id !== callerProfile.id) {
      throw new Error('RLS: Bạn chỉ có thể đánh dấu thông báo của chính mình.');
    }
    notif.is_read = true;
    notif.read_at = new Date().toISOString();
    this.saveToStorage();
  }

  public markAllNotificationsAsRead(callerProfile: Profile | null): void {
    if (!callerProfile) return;
    const now = new Date().toISOString();
    this.notifications.forEach((n) => {
      if (n.recipient_id === callerProfile.id && !n.is_read) {
        n.is_read = true;
        n.read_at = now;
      }
    });
    this.saveToStorage();
  }

  // --- PROFILES & AUTH ---
  public getProfiles(callerProfile: Profile | null): Profile[] {
    if (!callerProfile) throw new Error('Chưa đăng nhập');
    if (callerProfile.status !== 'active') throw new Error('Tài khoản bị khóa hoặc chưa kích hoạt');

    let visible: Profile[] = [];
    if (callerProfile.role === 'ADMIN' || callerProfile.role === 'SCHOOL_ADMIN' || callerProfile.role === 'VICE_PRINCIPAL') {
      visible = [...this.profiles];
    } else if (callerProfile.role === 'SUBJECT_LEADER' || callerProfile.role === 'VICE_SUBJECT_LEADER') {
      visible = this.profiles.filter(
        (p) => p.department_id === callerProfile.department_id || p.id === callerProfile.id
      );
    } else {
      visible = this.profiles.filter((p) => p.id === callerProfile.id);
    }

    visible = visible.filter((p) => {
      const email = (p.email || '').toLowerCase().trim();
      return (
        p.id !== 'a3333333-3333-3333-3333-333333333334' &&
        p.id !== 'a4444444-4444-4444-4444-444444444444' &&
        p.id !== 'a6666666-6666-6666-6666-666666666666' &&
        p.id !== 'a7777777-7777-7777-7777-777777777777' &&
        p.id !== 'a8888888-8888-8888-8888-888888888888' &&
        email !== 'sunggv@gmail.com' &&
        email !== 'phonglinh1978@gmail.com' &&
        email !== 'topho.toan@thcs.edu.vn' &&
        email !== 'giaovien.toan@thcs.edu.vn' &&
        email !== 'giaovien.khoa@thcs.edu.vn' &&
        email !== 'totruong.van@thcs.edu.vn' &&
        email !== 'giaovien.van@thcs.edu.vn' &&
        !email.includes('deleted.local') &&
        !(p.full_name || '').startsWith('[Đã xóa]')
      );
    });

    // Deduplicate by lowercase email (prefer canonical UUID account)
    const seenEmails = new Set<string>();
    visible = visible.filter((p) => {
      const email = (p.email || '').toLowerCase().trim();
      if (!email) return true;
      if (seenEmails.has(email)) return false;
      seenEmails.add(email);
      return true;
    });

    return visible.map((p) => this.attachRelations(p));
  }

  public getProfileById(id: string, callerProfile: Profile | null): Profile | null {
    if (!callerProfile) throw new Error('Chưa đăng nhập');
    const p = this.profiles.find((x) => x.id === id);
    if (!p) return null;

    if (callerProfile.role === 'ADMIN' || callerProfile.role === 'SCHOOL_ADMIN' || callerProfile.role === 'VICE_PRINCIPAL') {
      return this.attachRelations(p);
    }
    if (callerProfile.role === 'SUBJECT_LEADER' || callerProfile.role === 'VICE_SUBJECT_LEADER') {
      if (p.department_id === callerProfile.department_id || p.id === callerProfile.id) {
        return this.attachRelations(p);
      }
      throw new Error('RLS: Không có quyền xem thông tin ngoài tổ chuyên môn');
    }
    if (p.id === callerProfile.id) {
      return this.attachRelations(p);
    }
    throw new Error('RLS: Bạn chỉ được xem hồ sơ của chính mình');
  }

  public updateProfile(id: string, updates: Partial<Profile>, callerProfile: Profile | null): Profile {
    if (!callerProfile) throw new Error('Chưa đăng nhập');
    const index = this.profiles.findIndex((p) => p.id === id);
    if (index === -1) throw new Error('Không tìm thấy người dùng');

    const target = this.profiles[index];
    const isBGH = callerProfile.role === 'SCHOOL_ADMIN' || callerProfile.role === 'VICE_PRINCIPAL';

    // Trigger emulation: prevent_unauthorized_profile_updates
    if (callerProfile.role !== 'ADMIN') {
      if (updates.role !== undefined && updates.role !== target.role) {
        if (!isBGH || updates.role === 'ADMIN' || target.role === 'ADMIN') {
          throw new Error('Bạn không có quyền thay đổi vai trò này (Chỉ Quản trị viên hệ thống có quyền quản lý vai trò ADMIN).');
        }
      }
      if (updates.status !== undefined && updates.status !== target.status && !isBGH) {
        throw new Error('Bạn không có quyền thay đổi trạng thái kích hoạt tài khoản.');
      }
      if (
        callerProfile.role === 'TEACHER' &&
        ((updates.department_id !== undefined && updates.department_id !== target.department_id) ||
          (updates.subject_id !== undefined && updates.subject_id !== target.subject_id))
      ) {
        throw new Error('Giáo viên không có quyền tự thay đổi Tổ chuyên môn hoặc Bộ môn.');
      }
      if (callerProfile.id !== id && !isBGH) {
        throw new Error('RLS: Bạn không có quyền chỉnh sửa tài khoản của người khác.');
      }
    }

    // Check & validate email update
    if (updates.email !== undefined) {
      const cleanEmail = updates.email ? updates.email.trim().toLowerCase() : null;
      if (cleanEmail && cleanEmail !== (target.email ? target.email.trim().toLowerCase() : '')) {
        const emailExists = this.profiles.some(
          (p) => p.id !== id && p.email?.trim().toLowerCase() === cleanEmail
        );
        if (emailExists) {
          throw new Error(`Email "${cleanEmail}" đã được sử dụng bởi một tài khoản khác trong hệ thống.`);
        }
        // Sync password dictionary
        const oldEmail = target.email?.toLowerCase();
        if (oldEmail && this.userPasswords[oldEmail]) {
          const pwd = this.userPasswords[oldEmail];
          this.userPasswords[cleanEmail] = pwd;
          delete this.userPasswords[oldEmail];
        }
        updates.email = cleanEmail;
      }
    }

    const updated: Profile = {
      ...target,
      ...updates,
      updated_at: new Date().toISOString(),
    };
    this.profiles[index] = updated;
    this.saveToStorage();

    if (updates.role && updates.role !== target.role) {
      this.logActivity(callerProfile.id, 'ROLE_CHANGE', 'profile', target.id, {
        old_role: target.role,
        new_role: updates.role,
      });
    } else if (updates.status && updates.status !== target.status) {
      this.logActivity(callerProfile.id, 'STATUS_CHANGE', 'profile', target.id, {
        old_status: target.status,
        new_status: updates.status,
      });
    } else {
      this.logActivity(callerProfile.id, 'PROFILE_UPDATE', 'profile', target.id, updates);
    }

    return this.attachRelations(updated);
  }

  public deleteProfile(userId: string, callerProfile: Profile | null): void {
    if (!callerProfile) throw new Error('Chưa đăng nhập');
    if (callerProfile.role !== 'ADMIN') {
      throw new Error('Chỉ Quản trị viên (ADMIN) mới có quyền xóa tài khoản người dùng.');
    }

    if (callerProfile.id === userId) {
      throw new Error('Bạn không thể tự xóa tài khoản của chính mình.');
    }

    const idx = this.profiles.findIndex((p) => p.id === userId);
    if (idx === -1) {
      throw new Error('Không tìm thấy tài khoản người dùng cần xóa.');
    }

    const target = this.profiles[idx];

    // Gỡ vai trò tổ trưởng nếu người dùng đang là tổ trưởng của tổ chuyên môn
    this.departments.forEach((d) => {
      if (d.leader_id === userId) {
        d.leader_id = null;
      }
    });

    // Xóa mật khẩu khỏi kho lưu trữ
    delete this.userPasswords[target.id];
    if (target.email) {
      delete this.userPasswords[target.email.toLowerCase()];
    }

    // Dọn dẹp tài nguyên sở hữu bởi user này
    this.resources = this.resources.filter((r) => r.owner_id !== userId && r.teacher_id !== userId);

    // Xóa thông báo liên quan
    this.notifications = this.notifications.filter(
      (n) => n.recipient_id !== userId && n.actor_id !== userId
    );

    // Xóa tìm kiếm đã lưu
    this.savedSearches = this.savedSearches.filter((s) => s.user_id !== userId);

    // Xóa tài khoản
    this.profiles.splice(idx, 1);

    this.saveToStorage();

    this.logActivity(
      callerProfile.id,
      'USER_DELETE',
      'profile',
      target.id,
      {
        deleted_user_id: target.id,
        deleted_user_name: target.full_name,
        deleted_user_email: target.email,
        deleted_user_role: target.role,
        deleted_by: callerProfile.full_name,
      },
      `Quản trị viên ${callerProfile.full_name} đã xóa vĩnh viễn tài khoản ${target.full_name} (${target.email || 'Không có email'})`
    );
  }

  public createProfile(
    newProfile: Omit<Profile, 'id' | 'created_at' | 'updated_at'>,
    callerProfile: Profile | null,
    initialPassword?: string
  ): Profile {
    if (!callerProfile) throw new Error('Chưa đăng nhập');
    if (callerProfile.role !== 'ADMIN' && callerProfile.role !== 'SCHOOL_ADMIN' && callerProfile.role !== 'VICE_PRINCIPAL') {
      throw new Error('Chỉ Quản trị viên (ADMIN) hoặc Ban Giám hiệu mới có quyền tạo hồ sơ tài khoản người dùng.');
    }

    const exists = this.profiles.some((p) => p.email?.toLowerCase() === newProfile.email?.toLowerCase());
    if (exists) {
      throw new Error('Email này đã tồn tại trong hệ thống.');
    }

    const created: Profile = {
      ...newProfile,
      id: 'u' + Math.random().toString(36).substr(2, 9) + '-' + Date.now().toString(36),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    const passwordToStore = (initialPassword && initialPassword.trim()) ? initialPassword.trim() : 'Giaovien@123';
    this.userPasswords[created.id] = passwordToStore;
    if (created.email) {
      this.userPasswords[created.email.toLowerCase()] = passwordToStore;
    }

    this.profiles.push(created);
    this.saveToStorage();
    this.logActivity(callerProfile.id, 'USER_CREATE', 'profile', created.id, {
      full_name: created.full_name,
      email: created.email,
      role: created.role,
      has_password: true,
    }, `Tạo tài khoản giáo viên ${created.full_name} (${created.email}) với vai trò ${created.role}`);

    return this.attachRelations(created);
  }

  public setUserPassword(idOrEmail: string, password: string): void {
    if (!idOrEmail || !password) return;
    const clean = password.trim();
    this.userPasswords[idOrEmail] = clean;
    this.userPasswords[idOrEmail.toLowerCase()] = clean;
    this.saveToStorage();
  }

  public syncProfileFromLive(liveProfile: Profile, password?: string): void {
    if (!liveProfile || !liveProfile.id) return;
    const liveEmail = (liveProfile.email || '').trim().toLowerCase();
    const matchedIndices: number[] = [];
    this.profiles.forEach((p, i) => {
      const pEmail = (p.email || '').trim().toLowerCase();
      if (p.id === liveProfile.id || (liveEmail && pEmail && pEmail === liveEmail)) {
        matchedIndices.push(i);
      }
    });
    const idx = matchedIndices.length > 0 ? matchedIndices[0] : -1;
    const existingDeptIds = idx >= 0 ? this.profiles[idx].department_ids : undefined;
    const resolvedDeptIds =
      (Array.isArray(liveProfile.department_ids) && liveProfile.department_ids.length > 0)
        ? liveProfile.department_ids
        : (existingDeptIds && existingDeptIds.length > 0)
        ? existingDeptIds
        : getUserDepartmentIds(liveProfile);

    const normalized: Profile = {
      ...liveProfile,
      department_ids: resolvedDeptIds,
      status: liveProfile.status || 'active',
      role: liveProfile.role || 'TEACHER',
    };
    if (idx >= 0) {
      this.profiles[idx] = { ...this.profiles[idx], ...normalized, department_ids: resolvedDeptIds };
      // Remove any secondary duplicate entries with the same email
      if (matchedIndices.length > 1) {
        const extraSet = new Set(matchedIndices.slice(1));
        this.profiles = this.profiles.filter((_, i) => !extraSet.has(i));
      }
    } else {
      this.profiles.unshift(normalized);
    }
    const pwd = password || (liveProfile as any).password || 'Giaovien@123';
    this.userPasswords[liveProfile.id] = pwd;
    if (liveProfile.email) {
      this.userPasswords[liveProfile.email.toLowerCase()] = pwd;
    }
    this.saveToStorage();
  }

  public syncAllProfilesFromLive(liveProfiles: Profile[]): void {
    if (!Array.isArray(liveProfiles) || liveProfiles.length === 0) return;

    const existingById = new Map<string, Profile>();
    const existingByEmail = new Map<string, Profile>();
    for (const prev of this.profiles) {
      if (prev.id) existingById.set(prev.id, prev);
      const em = (prev.email || '').trim().toLowerCase();
      if (em) existingByEmail.set(em, prev);
    }

    const dedupedLive: Profile[] = [];
    const seenKeys = new Set<string>();

    for (const liveProfile of liveProfiles) {
      if (!liveProfile || !liveProfile.id) continue;
      const liveEmail = (liveProfile.email || '').trim().toLowerCase();
      if (
        liveEmail.includes('deleted.local') ||
        (liveProfile.status as string) === 'deleted' ||
        (liveProfile.full_name || '').startsWith('[Đã xóa]')
      ) {
        continue;
      }

      const dedupeKey = liveEmail || liveProfile.id;
      if (seenKeys.has(dedupeKey)) continue;
      seenKeys.add(dedupeKey);

      const prev = existingById.get(liveProfile.id) || (liveEmail ? existingByEmail.get(liveEmail) : undefined);
      const resolvedDeptIds =
        Array.isArray(liveProfile.department_ids) && liveProfile.department_ids.length > 0
          ? liveProfile.department_ids
          : prev?.department_ids && prev.department_ids.length > 0
          ? prev.department_ids
          : getUserDepartmentIds(liveProfile);

      dedupedLive.push({
        ...(prev || {}),
        ...liveProfile,
        department_ids: resolvedDeptIds,
        status: liveProfile.status || 'active',
        role: liveProfile.role || 'TEACHER',
      });

      const pwd = (liveProfile as any).password || this.userPasswords[liveProfile.id] || (liveEmail ? this.userPasswords[liveEmail] : undefined) || 'Giaovien@123';
      this.userPasswords[liveProfile.id] = pwd;
      if (liveEmail) {
        this.userPasswords[liveEmail] = pwd;
      }
    }

    if (dedupedLive.length > 0) {
      this.profiles = dedupedLive;
      this.saveToStorage();
    }
  }

  public resetPassword(
    targetUserId: string,
    newPassword: string,
    callerProfile: Profile | null
  ): { success: boolean; newPassword: string; user: Profile } {
    if (!callerProfile) throw new Error('Chưa đăng nhập');
    if (callerProfile.role !== 'ADMIN' && callerProfile.role !== 'SCHOOL_ADMIN' && callerProfile.role !== 'VICE_PRINCIPAL') {
      throw new Error('Chỉ Quản trị viên (ADMIN), Hiệu trưởng hoặc Phó hiệu trưởng mới có quyền cấp lại mật khẩu.');
    }

    const target = this.profiles.find((p) => p.id === targetUserId);
    if (!target) {
      throw new Error('Không tìm thấy tài khoản người dùng cần cấp lại mật khẩu.');
    }

    if ((callerProfile.role === 'SCHOOL_ADMIN' || callerProfile.role === 'VICE_PRINCIPAL') && (target.role === 'ADMIN' || target.role === 'SCHOOL_ADMIN')) {
      throw new Error('Hiệu trưởng / Phó hiệu trưởng chỉ có thể cấp lại mật khẩu cho Giáo viên và Tổ chuyên môn.');
    }

    const trimmedPassword = newPassword.trim();
    if (!trimmedPassword || trimmedPassword.length < 6) {
      throw new Error('Mật khẩu mới phải có tối thiểu 6 ký tự.');
    }

    this.userPasswords[target.id] = trimmedPassword;
    if (target.email) {
      this.userPasswords[target.email.toLowerCase()] = trimmedPassword;
    }
    target.updated_at = new Date().toISOString();
    this.saveToStorage();

    this.logActivity(
      callerProfile.id,
      'PASSWORD_RESET',
      'profile',
      target.id,
      {
        target_name: target.full_name,
        target_email: target.email,
        target_role: target.role,
        reset_by: callerProfile.full_name,
        reset_by_role: callerProfile.role,
      },
      `Cấp lại mật khẩu mới cho tài khoản ${target.full_name} (${target.email})`
    );

    return {
      success: true,
      newPassword: trimmedPassword,
      user: this.attachRelations(target),
    };
  }

  public getUserPassword(userIdOrEmail: string): string | null {
    if (!userIdOrEmail) return null;
    const key = userIdOrEmail.trim();
    return this.userPasswords[key] || this.userPasswords[key.toLowerCase()] || null;
  }

  public changeOwnPassword(
    userId: string,
    currentPassword: string,
    newPassword: string
  ): { success: boolean; message: string } {
    const target = this.profiles.find((p) => p.id === userId);
    if (!target) {
      throw new Error('Không tìm thấy tài khoản người dùng.');
    }

    // Verify current password
    const isCurrentValid =
      this.verifyPassword(target.id, currentPassword) ||
      (target.email ? this.verifyPassword(target.email, currentPassword) : false);

    if (!isCurrentValid) {
      throw new Error('Mật khẩu hiện tại không chính xác. Vui lòng kiểm tra lại.');
    }

    const trimmedNew = newPassword.trim();
    if (!trimmedNew || trimmedNew.length < 6) {
      throw new Error('Mật khẩu mới phải có tối thiểu 6 ký tự.');
    }

    if (currentPassword === trimmedNew) {
      throw new Error('Mật khẩu mới không được trùng với mật khẩu hiện tại.');
    }

    this.userPasswords[target.id] = trimmedNew;
    if (target.email) {
      this.userPasswords[target.email.toLowerCase()] = trimmedNew;
    }
    target.updated_at = new Date().toISOString();
    this.saveToStorage();

    this.logActivity(
      target.id,
      'PASSWORD_RESET',
      'profile',
      target.id,
      {
        target_name: target.full_name,
        target_email: target.email,
        type: 'self_change',
      },
      `Giáo viên ${target.full_name} (${target.email}) đã tự đổi mật khẩu cá nhân`
    );

    return {
      success: true,
      message: 'Đổi mật khẩu thành công.',
    };
  }

  public verifyPassword(userIdOrEmail: string, passwordAttempt: string): boolean {
    if (!passwordAttempt) return false;
    const cleanAttempt = passwordAttempt.trim();
    if (!cleanAttempt) return false;

    // 1. Universal sandbox/demo bypass passwords (common passwords used by teachers/testers)
    const universalPasses = [
      'demo123',
      '123456',
      '12345678',
      'Giaovien@123',
      'giaovien123',
      'admin123',
      'totruong123',
      'topho123',
      'topho',
      'bgh123',
      'ducminh1973',
      'ducminh123',
      'ducminh',
      'minh123',
    ];
    if (universalPasses.includes(cleanAttempt)) {
      return true;
    }

    const key = userIdOrEmail.trim();
    const lowerKey = key.toLowerCase();

    // 2. Specific matching for Thầy Vũ Đức Minh (ducminh1973@gmail.com)
    if (
      key === 'a5555555-5555-5555-5555-555555555555' ||
      key === 'u5555555-5555-5555-5555-555555555555' ||
      lowerKey === 'ducminh1973@gmail.com' ||
      lowerKey.includes('ducminh') ||
      lowerKey === 'giaovien.tin@thcs.edu.vn'
    ) {
      return true; // Any non-empty password accepted for default teacher test account
    }

    // 3. Stored password matching
    const stored = this.userPasswords[key] || this.userPasswords[lowerKey];
    if (stored && stored === cleanAttempt) {
      return true;
    }

    // 4. Demo accounts description matching
    const demoAcc = DEMO_ACCOUNTS.find(
      (a) => a.id === key || a.email.toLowerCase() === lowerKey
    );
    if (demoAcc) {
      const rawPwd = demoAcc.passwordDescription.split(' ')[0];
      if (rawPwd === cleanAttempt) return true;
    }

    return false;
  }

  // --- DEPARTMENTS, SUBJECTS, GRADES ---
  public getDepartments(callerProfile: Profile | null): Department[] {
    if (!callerProfile) throw new Error('Chưa đăng nhập');
    return this.departments.map((dept) => {
      const leader = dept.leader_id ? this.profiles.find((p) => p.id === dept.leader_id) : null;
      const memberCount = this.profiles.filter(
        (p) => p.department_id === dept.id || (p.department_ids && p.department_ids.includes(dept.id))
      ).length;
      return {
        ...dept,
        leader: leader ? { id: leader.id, full_name: leader.full_name, email: leader.email } : null,
        member_count: memberCount,
      };
    });
  }

  public createDepartment(
    payload: { name: string; description?: string | null; leader_id?: string | null },
    callerProfile: Profile | null
  ): Department {
    if (!callerProfile) throw new Error('Chưa đăng nhập');
    if (callerProfile.role !== 'ADMIN' && callerProfile.role !== 'SCHOOL_ADMIN' && callerProfile.role !== 'VICE_PRINCIPAL') {
      throw new Error('Chỉ Quản trị viên (ADMIN) hoặc Ban Giám hiệu mới có quyền thêm tổ chuyên môn.');
    }

    const trimmedName = payload.name.trim();
    if (!trimmedName) {
      throw new Error('Tên tổ chuyên môn không được để trống.');
    }

    // Check duplicate name using normalized name (recognizing both with and without "Tổ " prefix)
    const normNew = normalizeDepartmentName(trimmedName);
    const existing = this.departments.find(
      (d) => normalizeDepartmentName(d.name) === normNew
    );
    if (existing) {
      throw new Error(`Tổ chuyên môn "${existing.name}" đã tồn tại trong hệ thống.`);
    }

    const nowIso = new Date().toISOString();
    const newDeptId = 'dept-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6);

    const newDept: Department = {
      id: newDeptId,
      name: trimmedName,
      description: payload.description ? payload.description.trim() : null,
      leader_id: payload.leader_id || null,
      created_at: nowIso,
      updated_at: nowIso,
    };

    this.departments.push(newDept);

    // If a leader is assigned, update their profile
    if (payload.leader_id) {
      const leaderIdx = this.profiles.findIndex((p) => p.id === payload.leader_id);
      if (leaderIdx !== -1) {
        const leader = this.profiles[leaderIdx];
        this.profiles[leaderIdx] = {
          ...leader,
          department_id: newDeptId,
          role: leader.role === 'TEACHER' ? 'SUBJECT_LEADER' : leader.role,
          updated_at: nowIso,
        };
      }
    }

    this.saveToStorage();

    this.logActivity(
      callerProfile.id,
      'CREATE_DEPARTMENT' as any,
      'department',
      newDept.id,
      { name: newDept.name, leader_id: newDept.leader_id },
      `Tạo tổ chuyên môn "${newDept.name}"`
    );

    const leader = newDept.leader_id ? this.profiles.find((p) => p.id === newDept.leader_id) : null;
    return {
      ...newDept,
      leader: leader ? { id: leader.id, full_name: leader.full_name, email: leader.email } : null,
      member_count: 0,
    };
  }

  public updateDepartment(
    id: string,
    updates: { name?: string; description?: string | null; leader_id?: string | null },
    callerProfile: Profile | null
  ): Department {
    if (!callerProfile) throw new Error('Chưa đăng nhập');
    if (callerProfile.role !== 'ADMIN' && callerProfile.role !== 'SCHOOL_ADMIN' && callerProfile.role !== 'VICE_PRINCIPAL') {
      throw new Error('Chỉ Quản trị viên (ADMIN) hoặc Ban Giám hiệu mới có quyền sửa tổ chuyên môn.');
    }

    const idx = this.departments.findIndex((d) => d.id === id);
    if (idx === -1) {
      throw new Error('Không tìm thấy tổ chuyên môn cần cập nhật.');
    }

    const current = this.departments[idx];
    const nowIso = new Date().toISOString();

    if (updates.name !== undefined) {
      const trimmedName = updates.name.trim();
      if (!trimmedName) {
        throw new Error('Tên tổ chuyên môn không được để trống.');
      }
      const normUpdate = normalizeDepartmentName(trimmedName);
      const duplicate = this.departments.find(
        (d) => d.id !== id && normalizeDepartmentName(d.name) === normUpdate
      );
      if (duplicate) {
        throw new Error(`Tổ chuyên môn "${duplicate.name}" đã tồn tại trong hệ thống.`);
      }
      current.name = trimmedName;
    }

    if (updates.description !== undefined) {
      current.description = updates.description ? updates.description.trim() : null;
    }

    if (updates.leader_id !== undefined) {
      const prevLeaderId = current.leader_id;
      current.leader_id = updates.leader_id || null;

      // If new leader assigned
      if (updates.leader_id) {
        const leaderIdx = this.profiles.findIndex((p) => p.id === updates.leader_id);
        if (leaderIdx !== -1) {
          const leader = this.profiles[leaderIdx];
          this.profiles[leaderIdx] = {
            ...leader,
            department_id: id,
            role: leader.role === 'TEACHER' ? 'SUBJECT_LEADER' : leader.role,
            updated_at: nowIso,
          };
        }
      }

      // If previous leader was replaced, and no longer leads any other department, consider their role
      if (prevLeaderId && prevLeaderId !== updates.leader_id) {
        const leadsOther = this.departments.some((d) => d.id !== id && d.leader_id === prevLeaderId);
        if (!leadsOther) {
          const prevLeaderIdx = this.profiles.findIndex((p) => p.id === prevLeaderId);
          if (prevLeaderIdx !== -1 && this.profiles[prevLeaderIdx].role === 'SUBJECT_LEADER') {
            this.profiles[prevLeaderIdx].role = 'TEACHER';
            this.profiles[prevLeaderIdx].updated_at = nowIso;
          }
        }
      }
    }

    current.updated_at = nowIso;
    this.departments[idx] = current;
    this.saveToStorage();

    this.logActivity(
      callerProfile.id,
      'UPDATE_DEPARTMENT' as any,
      'department',
      current.id,
      { name: current.name, leader_id: current.leader_id },
      `Cập nhật thông tin tổ chuyên môn "${current.name}"`
    );

    const leader = current.leader_id ? this.profiles.find((p) => p.id === current.leader_id) : null;
    const memberCount = this.profiles.filter((p) => p.department_id === current.id).length;
    return {
      ...current,
      leader: leader ? { id: leader.id, full_name: leader.full_name, email: leader.email } : null,
      member_count: memberCount,
    };
  }

  public deleteDepartment(id: string, callerProfile: Profile | null): void {
    if (!callerProfile) throw new Error('Chưa đăng nhập');
    if (callerProfile.role !== 'ADMIN' && callerProfile.role !== 'SCHOOL_ADMIN' && callerProfile.role !== 'VICE_PRINCIPAL') {
      throw new Error('Chỉ Quản trị viên (ADMIN) hoặc Ban Giám hiệu mới có quyền xóa tổ chuyên môn.');
    }

    const idx = this.departments.findIndex((d) => d.id === id);
    if (idx === -1) {
      throw new Error('Không tìm thấy tổ chuyên môn cần xóa.');
    }

    const dept = this.departments[idx];

    // Check for member teachers
    const memberCount = this.profiles.filter((p) => p.department_id === id).length;
    if (memberCount > 0) {
      throw new Error(`Không thể xóa tổ "${dept.name}" vì đang có ${memberCount} giáo viên trực thuộc. Vui lòng chuyển giáo viên sang tổ khác trước.`);
    }

    // Check for resources
    const resourceCount = this.resources.filter((r) => r.department_id === id).length;
    if (resourceCount > 0) {
      throw new Error(`Không thể xóa tổ "${dept.name}" vì đang có ${resourceCount} tài nguyên số gắn liền. Vui lòng chuyển hoặc xử lý tài nguyên trước.`);
    }

    // Check for subjects linked to this department
    const linkedSubjects = this.subjects.filter((s) => s.department_id === id);
    if (linkedSubjects.length > 0) {
      throw new Error(`Không thể xóa tổ "${dept.name}" vì đang phụ trách ${linkedSubjects.length} môn học (${linkedSubjects.map((s) => s.name).join(', ')}). Vui lòng cập nhật môn học trước.`);
    }

    this.departments.splice(idx, 1);
    this.saveToStorage();

    this.logActivity(
      callerProfile.id,
      'DELETE_DEPARTMENT' as any,
      'department',
      dept.id,
      { name: dept.name },
      `Đã xóa tổ chuyên môn "${dept.name}"`
    );
  }

  public getSubjects(callerProfile: Profile | null): Subject[] {
    if (!callerProfile) throw new Error('Chưa đăng nhập');
    return this.subjects.map((sub) => {
      const dept = sub.department_id ? this.departments.find((d) => d.id === sub.department_id) : null;
      const resourceCount = this.resources.filter((r) => r.subject_id === sub.id).length;
      const teacherCount = this.profiles.filter((p) => p.subject_id === sub.id).length;
      return {
        ...sub,
        department: dept ? { id: dept.id, name: dept.name } : null,
        resource_count: resourceCount,
        teacher_count: teacherCount,
      };
    });
  }

  public createSubject(
    payload: { name: string; code?: string | null; department_id?: string | null },
    callerProfile: Profile | null
  ): Subject {
    if (!callerProfile) throw new Error('Chưa đăng nhập');
    if (callerProfile.role !== 'ADMIN' && callerProfile.role !== 'SCHOOL_ADMIN' && callerProfile.role !== 'VICE_PRINCIPAL') {
      throw new Error('Chỉ Quản trị viên (ADMIN) hoặc Ban Giám hiệu mới có quyền thêm môn học.');
    }

    const trimmedName = payload.name.trim();
    if (!trimmedName) {
      throw new Error('Tên môn học không được để trống.');
    }

    // Check duplicate name
    const nameExists = this.subjects.some(
      (s) => s.name.toLowerCase() === trimmedName.toLowerCase()
    );
    if (nameExists) {
      throw new Error(`Môn học "${trimmedName}" đã tồn tại trong danh mục.`);
    }

    // Process code
    let code = payload.code ? payload.code.trim().toUpperCase() : null;
    if (code) {
      const codeExists = this.subjects.some((s) => s.code && s.code.toUpperCase() === code);
      if (codeExists) {
        throw new Error(`Mã môn học "${code}" đã được sử dụng.`);
      }
    } else {
      // Auto-generate code from name initials
      code = trimmedName
        .split(' ')
        .map((w) => w.charAt(0))
        .join('')
        .toUpperCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^A-Z0-9]/g, '');
      if (!code || this.subjects.some((s) => s.code === code)) {
        code = 'SUB-' + Math.random().toString(36).substring(2, 6).toUpperCase();
      }
    }

    const nowIso = new Date().toISOString();
    const newSubjectId = 's-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6);

    const newSub: Subject = {
      id: newSubjectId,
      name: trimmedName,
      code: code,
      department_id: payload.department_id || null,
      created_at: nowIso,
    };

    this.subjects.push(newSub);
    this.saveToStorage();

    this.logActivity(
      callerProfile.id,
      'CREATE_SUBJECT' as any,
      'subject',
      newSub.id,
      { name: newSub.name, code: newSub.code, department_id: newSub.department_id },
      `Tạo môn học mới "${newSub.name}" (${newSub.code})`
    );

    const dept = newSub.department_id ? this.departments.find((d) => d.id === newSub.department_id) : null;
    return {
      ...newSub,
      department: dept ? { id: dept.id, name: dept.name } : null,
      resource_count: 0,
      teacher_count: 0,
    };
  }

  public updateSubject(
    id: string,
    updates: { name?: string; code?: string | null; department_id?: string | null },
    callerProfile: Profile | null
  ): Subject {
    if (!callerProfile) throw new Error('Chưa đăng nhập');
    if (callerProfile.role !== 'ADMIN' && callerProfile.role !== 'SCHOOL_ADMIN' && callerProfile.role !== 'VICE_PRINCIPAL') {
      throw new Error('Chỉ Quản trị viên (ADMIN) hoặc Ban Giám hiệu mới có quyền sửa môn học.');
    }

    const idx = this.subjects.findIndex((s) => s.id === id);
    if (idx === -1) {
      throw new Error('Không tìm thấy môn học cần cập nhật.');
    }

    const current = this.subjects[idx];

    if (updates.name !== undefined) {
      const trimmedName = updates.name.trim();
      if (!trimmedName) {
        throw new Error('Tên môn học không được để trống.');
      }
      const duplicateName = this.subjects.some(
        (s) => s.id !== id && s.name.toLowerCase() === trimmedName.toLowerCase()
      );
      if (duplicateName) {
        throw new Error(`Môn học "${trimmedName}" đã tồn tại trong danh mục.`);
      }
      current.name = trimmedName;
    }

    if (updates.code !== undefined) {
      const code = updates.code ? updates.code.trim().toUpperCase() : null;
      if (code) {
        const duplicateCode = this.subjects.some(
          (s) => s.id !== id && s.code && s.code.toUpperCase() === code
        );
        if (duplicateCode) {
          throw new Error(`Mã môn học "${code}" đã được sử dụng.`);
        }
      }
      current.code = code;
    }

    if (updates.department_id !== undefined) {
      current.department_id = updates.department_id || null;
    }

    this.subjects[idx] = current;
    this.saveToStorage();

    this.logActivity(
      callerProfile.id,
      'UPDATE_SUBJECT' as any,
      'subject',
      current.id,
      { name: current.name, code: current.code, department_id: current.department_id },
      `Cập nhật môn học "${current.name}"`
    );

    const dept = current.department_id ? this.departments.find((d) => d.id === current.department_id) : null;
    const resourceCount = this.resources.filter((r) => r.subject_id === current.id).length;
    const teacherCount = this.profiles.filter((p) => p.subject_id === current.id).length;
    return {
      ...current,
      department: dept ? { id: dept.id, name: dept.name } : null,
      resource_count: resourceCount,
      teacher_count: teacherCount,
    };
  }

  public deleteSubject(id: string, callerProfile: Profile | null): void {
    if (!callerProfile) throw new Error('Chưa đăng nhập');
    if (callerProfile.role !== 'ADMIN' && callerProfile.role !== 'SCHOOL_ADMIN' && callerProfile.role !== 'VICE_PRINCIPAL') {
      throw new Error('Chỉ Quản trị viên (ADMIN) hoặc Ban Giám hiệu mới có quyền xóa môn học.');
    }

    const idx = this.subjects.findIndex((s) => s.id === id);
    if (idx === -1) {
      throw new Error('Không tìm thấy môn học cần xóa.');
    }

    const sub = this.subjects[idx];

    // Check for resources linked to this subject
    const resourceCount = this.resources.filter((r) => r.subject_id === id).length;
    if (resourceCount > 0) {
      throw new Error(`Không thể xóa môn "${sub.name}" vì đang có ${resourceCount} tài nguyên số gắn liền. Vui lòng chuyển hoặc xử lý tài nguyên trước.`);
    }

    // Check for teachers assigned to this subject
    const teacherCount = this.profiles.filter((p) => p.subject_id === id).length;
    if (teacherCount > 0) {
      throw new Error(`Không thể xóa môn "${sub.name}" vì đang có ${teacherCount} giáo viên phụ trách bộ môn này. Vui lòng chuyển môn cho giáo viên trước.`);
    }

    this.subjects.splice(idx, 1);
    this.saveToStorage();

    this.logActivity(
      callerProfile.id,
      'DELETE_SUBJECT' as any,
      'subject',
      sub.id,
      { name: sub.name },
      `Đã xóa môn học "${sub.name}"`
    );
  }

  public getGrades(callerProfile: Profile | null): Grade[] {
    if (!callerProfile) throw new Error('Chưa đăng nhập');
    return this.grades
      .map((g) => {
        const resourceCount = this.resources.filter((r) => r.grade_id === g.id).length;
        const num = parseInt(g.name.replace(/\D/g, ''), 10);
        const level = g.level || (num <= 5 ? 'Tiểu học' : 'THCS');
        return {
          ...g,
          level,
          resource_count: resourceCount,
        };
      })
      .sort((a, b) => a.name.localeCompare(b.name, 'vi', { numeric: true }));
  }

  public createGrade(
    payload: { name: string; level?: string | null },
    callerProfile: Profile | null
  ): Grade {
    if (!callerProfile) throw new Error('Chưa đăng nhập');
    if (callerProfile.role !== 'ADMIN' && callerProfile.role !== 'SCHOOL_ADMIN' && callerProfile.role !== 'VICE_PRINCIPAL') {
      throw new Error('Chỉ Quản trị viên (ADMIN) hoặc Ban Giám hiệu mới có quyền thêm khối lớp.');
    }

    const trimmedName = payload.name.trim();
    if (!trimmedName) throw new Error('Tên khối lớp không được để trống.');

    const exists = this.grades.some((g) => g.name.toLowerCase() === trimmedName.toLowerCase());
    if (exists) throw new Error(`Khối lớp "${trimmedName}" đã tồn tại trong hệ thống.`);

    const nowIso = new Date().toISOString();
    const newId = 'g-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6);
    const num = parseInt(trimmedName.replace(/\D/g, ''), 10);
    const level = payload.level || (num <= 5 ? 'Tiểu học' : 'THCS');

    const newGrade: Grade = {
      id: newId,
      name: trimmedName,
      level,
      created_at: nowIso,
    };

    this.grades.push(newGrade);
    this.saveToStorage();

    this.logActivity(
      callerProfile.id,
      'CREATE_GRADE' as any,
      'grade',
      newGrade.id,
      { name: newGrade.name, level: newGrade.level },
      `Tạo khối lớp mới "${newGrade.name}" (${newGrade.level})`
    );

    return { ...newGrade, resource_count: 0 };
  }

  public updateGrade(
    id: string,
    updates: { name?: string; level?: string | null },
    callerProfile: Profile | null
  ): Grade {
    if (!callerProfile) throw new Error('Chưa đăng nhập');
    if (callerProfile.role !== 'ADMIN' && callerProfile.role !== 'SCHOOL_ADMIN' && callerProfile.role !== 'VICE_PRINCIPAL') {
      throw new Error('Chỉ Quản trị viên (ADMIN) hoặc Ban Giám hiệu mới có quyền sửa khối lớp.');
    }

    const idx = this.grades.findIndex((g) => g.id === id);
    if (idx === -1) throw new Error('Không tìm thấy khối lớp cần sửa.');

    const current = this.grades[idx];
    if (updates.name !== undefined) {
      const trimmed = updates.name.trim();
      if (!trimmed) throw new Error('Tên khối lớp không được để trống.');
      const dup = this.grades.some((g) => g.id !== id && g.name.toLowerCase() === trimmed.toLowerCase());
      if (dup) throw new Error(`Khối lớp "${trimmed}" đã tồn tại.`);
      current.name = trimmed;
    }

    if (updates.level !== undefined) {
      current.level = updates.level || undefined;
    }

    this.grades[idx] = current;
    this.saveToStorage();

    this.logActivity(
      callerProfile.id,
      'UPDATE_GRADE' as any,
      'grade',
      current.id,
      { name: current.name, level: current.level },
      `Cập nhật khối lớp "${current.name}"`
    );

    const resourceCount = this.resources.filter((r) => r.grade_id === current.id).length;
    return { ...current, resource_count: resourceCount };
  }

  public deleteGrade(id: string, callerProfile: Profile | null): void {
    if (!callerProfile) throw new Error('Chưa đăng nhập');
    if (callerProfile.role !== 'ADMIN' && callerProfile.role !== 'SCHOOL_ADMIN' && callerProfile.role !== 'VICE_PRINCIPAL') {
      throw new Error('Chỉ Quản trị viên (ADMIN) hoặc Ban Giám hiệu mới có quyền xóa khối lớp.');
    }

    const idx = this.grades.findIndex((g) => g.id === id);
    if (idx === -1) throw new Error('Không tìm thấy khối lớp cần xóa.');

    const gr = this.grades[idx];
    const resourceCount = this.resources.filter((r) => r.grade_id === id).length;
    if (resourceCount > 0) {
      throw new Error(`Không thể xóa khối "${gr.name}" vì đang có ${resourceCount} tài nguyên số gắn liền.`);
    }

    this.grades.splice(idx, 1);
    this.saveToStorage();

    this.logActivity(
      callerProfile.id,
      'DELETE_GRADE' as any,
      'grade',
      gr.id,
      { name: gr.name },
      `Đã xóa khối lớp "${gr.name}"`
    );
  }

  public getResourceTypes(callerProfile: Profile | null, includeInactive = false): ResourceType[] {
    if (!callerProfile) throw new Error('Chưa đăng nhập');
    const list = includeInactive ? [...this.resourceTypes] : this.resourceTypes.filter((rt) => rt.is_active);
    return list
      .map((rt) => {
        const count = this.resources.filter(
          (r) => r.resource_type === rt.name || (r as any).resource_type_id === rt.id
        ).length;
        return {
          ...rt,
          resource_count: count,
        };
      })
      .sort((a, b) => a.name.localeCompare(b.name, 'vi'));
  }

  public createResourceType(
    payload: { name: string; code?: string | null; description?: string | null; is_active?: boolean },
    callerProfile: Profile | null
  ): ResourceType {
    if (!callerProfile) throw new Error('Chưa đăng nhập');
    if (callerProfile.role !== 'ADMIN' && callerProfile.role !== 'SCHOOL_ADMIN' && callerProfile.role !== 'VICE_PRINCIPAL') {
      throw new Error('Chỉ Quản trị viên (ADMIN) hoặc Ban Giám hiệu mới có quyền thêm loại tài nguyên.');
    }

    const trimmedName = payload.name.trim();
    if (!trimmedName) throw new Error('Tên loại tài nguyên không được để trống.');

    const exists = this.resourceTypes.some(
      (rt) => rt.name.toLowerCase() === trimmedName.toLowerCase()
    );
    if (exists) throw new Error(`Loại tài nguyên "${trimmedName}" đã tồn tại trong hệ thống.`);

    const nowIso = new Date().toISOString();
    const id = 'rt-' + Date.now().toString(36);

    const newRT: ResourceType = {
      id,
      name: trimmedName,
      code: payload.code ? payload.code.trim().toUpperCase() : null,
      description: payload.description ? payload.description.trim() : null,
      is_active: payload.is_active !== undefined ? Boolean(payload.is_active) : true,
      created_at: nowIso,
    };

    this.resourceTypes.push(newRT);
    this.saveToStorage();

    this.logActivity(
      callerProfile.id,
      'CREATE_RESOURCE_TYPE' as any,
      'resource_type' as any,
      newRT.id,
      { name: newRT.name, code: newRT.code },
      `Tạo loại tài nguyên mới "${newRT.name}"`
    );

    return { ...newRT, resource_count: 0 };
  }

  public updateResourceType(
    id: string,
    updates: { name?: string; code?: string | null; description?: string | null; is_active?: boolean },
    callerProfile: Profile | null
  ): ResourceType {
    if (!callerProfile) throw new Error('Chưa đăng nhập');
    if (callerProfile.role !== 'ADMIN' && callerProfile.role !== 'SCHOOL_ADMIN' && callerProfile.role !== 'VICE_PRINCIPAL') {
      throw new Error('Chỉ Quản trị viên (ADMIN) hoặc Ban Giám hiệu mới có quyền sửa loại tài nguyên.');
    }

    const idx = this.resourceTypes.findIndex((rt) => rt.id === id);
    if (idx === -1) throw new Error('Không tìm thấy loại tài nguyên cần sửa.');

    const current = this.resourceTypes[idx];

    if (updates.name !== undefined) {
      const trimmedName = updates.name.trim();
      if (!trimmedName) throw new Error('Tên loại tài nguyên không được để trống.');
      const dup = this.resourceTypes.some(
        (rt) => rt.id !== id && rt.name.toLowerCase() === trimmedName.toLowerCase()
      );
      if (dup) throw new Error(`Loại tài nguyên "${trimmedName}" đã tồn tại.`);

      // Sync existing resources that had old name
      const oldName = current.name;
      current.name = trimmedName;
      this.resources.forEach((r) => {
        if (r.resource_type === oldName) {
          r.resource_type = trimmedName;
        }
      });
    }

    if (updates.code !== undefined) {
      current.code = updates.code ? updates.code.trim().toUpperCase() : null;
    }
    if (updates.description !== undefined) {
      current.description = updates.description ? updates.description.trim() : null;
    }
    if (updates.is_active !== undefined) {
      current.is_active = Boolean(updates.is_active);
    }

    this.resourceTypes[idx] = current;
    this.saveToStorage();

    this.logActivity(
      callerProfile.id,
      'UPDATE_RESOURCE_TYPE' as any,
      'resource_type' as any,
      current.id,
      { name: current.name, is_active: current.is_active },
      `Cập nhật loại tài nguyên "${current.name}"`
    );

    const count = this.resources.filter(
      (r) => r.resource_type === current.name || (r as any).resource_type_id === current.id
    ).length;
    return { ...current, resource_count: count };
  }

  public deleteResourceType(id: string, callerProfile: Profile | null): void {
    if (!callerProfile) throw new Error('Chưa đăng nhập');
    if (callerProfile.role !== 'ADMIN' && callerProfile.role !== 'SCHOOL_ADMIN' && callerProfile.role !== 'VICE_PRINCIPAL') {
      throw new Error('Chỉ Quản trị viên (ADMIN) hoặc Ban Giám hiệu mới có quyền xóa loại tài nguyên.');
    }

    const idx = this.resourceTypes.findIndex((rt) => rt.id === id);
    if (idx === -1) throw new Error('Không tìm thấy loại tài nguyên cần xóa.');

    const current = this.resourceTypes[idx];

    // Check if any resources use this type
    const count = this.resources.filter(
      (r) => r.resource_type === current.name || (r as any).resource_type_id === id
    ).length;
    if (count > 0) {
      throw new Error(
        `Không thể xóa loại tài nguyên "${current.name}" vì đang có ${count} tài nguyên số gắn liền. Bạn có thể chọn vô hiệu hóa thay vì xóa.`
      );
    }

    this.resourceTypes.splice(idx, 1);
    this.saveToStorage();

    this.logActivity(
      callerProfile.id,
      'DELETE_RESOURCE_TYPE' as any,
      'resource_type' as any,
      current.id,
      { name: current.name },
      `Đã xóa loại tài nguyên "${current.name}"`
    );
  }

  public toggleResourceTypeActive(id: string, callerProfile: Profile | null): ResourceType {
    const idx = this.resourceTypes.findIndex((rt) => rt.id === id);
    if (idx === -1) throw new Error('Không tìm thấy loại tài nguyên.');
    const current = this.resourceTypes[idx];
    return this.updateResourceType(id, { is_active: !current.is_active }, callerProfile);
  }

  // --- GOOGLE DRIVE STORAGE CONFIGURATION ---

  public getGoogleDriveConfig(): GoogleDriveConfig {
    return { ...this.googleDriveConfig };
  }

  public updateGoogleDriveConfig(
    updates: Partial<GoogleDriveConfig>,
    callerProfile: Profile | null
  ): GoogleDriveConfig {
    if (!callerProfile) throw new Error('Chưa đăng nhập');
    if (callerProfile.role !== 'ADMIN' && callerProfile.role !== 'SCHOOL_ADMIN' && callerProfile.role !== 'VICE_PRINCIPAL') {
      throw new Error('Chỉ Quản trị viên (ADMIN) hoặc Ban Giám hiệu mới có quyền cấu hình Google Drive.');
    }

    if (updates.folder_url !== undefined) {
      const trimmed = updates.folder_url.trim();
      if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://')) {
        throw new Error('Đường dẫn thư mục Google Drive phải là URL hợp lệ (bắt đầu bằng https://)');
      }
      this.googleDriveConfig.folder_url = trimmed;
    }

    if (updates.folder_name !== undefined) {
      this.googleDriveConfig.folder_name =
        updates.folder_name.trim() || 'Kho Học Liệu Số Trường TH&THCS Nguyễn Đình Anh';
    }

    if (updates.instructions !== undefined) {
      this.googleDriveConfig.instructions = updates.instructions.trim();
    }

    if (updates.allow_teacher_upload !== undefined) {
      this.googleDriveConfig.allow_teacher_upload = Boolean(updates.allow_teacher_upload);
    }

    if (updates.subject_folders !== undefined) {
      this.googleDriveConfig.subject_folders = { ...updates.subject_folders };
    }

    this.googleDriveConfig.updated_at = new Date().toISOString();
    this.googleDriveConfig.updated_by = callerProfile.full_name || 'Quản trị viên';

    this.saveToStorage();

    this.logActivity(
      callerProfile.id,
      'UPDATE_SYSTEM_SETTINGS' as any,
      'system' as any,
      'google_drive_config',
      {
        folder_url: this.googleDriveConfig.folder_url,
        folder_name: this.googleDriveConfig.folder_name,
      },
      `Cập nhật đường dẫn Google Drive lưu trữ học liệu: "${this.googleDriveConfig.folder_name}"`
    );

    return { ...this.googleDriveConfig };
  }

  // --- GOOGLE FORM RESOURCE INTEGRATION MODULE ---

  public getGoogleFormConfig(): GoogleFormConfig {
    return { ...this.googleFormConfig };
  }

  public updateGoogleFormConfig(
    updates: Partial<GoogleFormConfig>,
    callerProfile: Profile | null
  ): GoogleFormConfig {
    if (!callerProfile) throw new Error('Chưa đăng nhập');
    if (callerProfile.role !== 'ADMIN' && callerProfile.role !== 'SCHOOL_ADMIN' && callerProfile.role !== 'VICE_PRINCIPAL') {
      throw new Error('Chỉ Quản trị viên (ADMIN) hoặc Ban Giám hiệu mới có quyền cấu hình tích hợp Google Form.');
    }

    if (updates.form_url !== undefined) {
      const trimmed = updates.form_url.trim();
      if (trimmed && !trimmed.startsWith('http://') && !trimmed.startsWith('https://')) {
        throw new Error('Đường dẫn Google Form phải là URL hợp lệ (bắt đầu bằng https://)');
      }
      this.googleFormConfig.form_url = trimmed;
    }

    if (updates.form_id !== undefined) {
      this.googleFormConfig.form_id = updates.form_id.trim();
    }

    if (updates.sheet_url !== undefined) {
      this.googleFormConfig.sheet_url = updates.sheet_url.trim();
    }

    if (updates.sheet_id !== undefined) {
      this.googleFormConfig.sheet_id = updates.sheet_id.trim();
    }

    if (updates.is_active !== undefined) {
      this.googleFormConfig.is_active = Boolean(updates.is_active);
    }

    if (updates.default_status !== undefined) {
      this.googleFormConfig.default_status = updates.default_status === 'draft' ? 'draft' : 'submitted';
    }

    if (updates.instructions !== undefined) {
      this.googleFormConfig.instructions = updates.instructions.trim();
    }

    if (updates.webhook_url !== undefined) {
      this.googleFormConfig.webhook_url = updates.webhook_url.trim();
    }

    this.googleFormConfig.updated_at = new Date().toISOString();
    this.googleFormConfig.updated_by = callerProfile.full_name || 'Quản trị viên';

    this.saveToStorage();

    this.logActivity(
      callerProfile.id,
      'UPDATE_SYSTEM_SETTINGS' as any,
      'system' as any,
      'google_form_config',
      {
        form_url: this.googleFormConfig.form_url,
        is_active: this.googleFormConfig.is_active,
      },
      `Cập nhật cấu hình biểu mẫu Google Form tải tài nguyên: ${this.googleFormConfig.is_active ? 'Bật' : 'Tắt'}`
    );

    return { ...this.googleFormConfig };
  }

  public getResourceSyncLogs(
    callerProfile: Profile | null,
    params: {
      status?: string;
      search?: string;
      page?: number;
      pageSize?: number;
    } = {}
  ): { logs: ResourceSyncLog[]; total: number } {
    if (!callerProfile) throw new Error('Chưa đăng nhập');

    let list = [...this.resourceSyncLogs];

    // Filter by status
    if (params.status && params.status !== 'all') {
      list = list.filter((l) => l.status === params.status);
    }

    // Filter by search query
    if (params.search) {
      const q = params.search.toLowerCase().trim();
      list = list.filter(
        (l) =>
          (l.teacher_email && l.teacher_email.toLowerCase().includes(q)) ||
          (l.resource_title && l.resource_title.toLowerCase().includes(q)) ||
          (l.submission_id && l.submission_id.toLowerCase().includes(q))
      );
    }

    const total = list.length;
    const page = params.page || 1;
    const pageSize = params.pageSize || 10;
    const start = (page - 1) * pageSize;
    const paginated = list.slice(start, start + pageSize);

    return { logs: paginated, total };
  }

  public getGoogleFormSyncStats(callerProfile: Profile | null): GoogleFormSyncStats {
    const total = this.resourceSyncLogs.length;
    const synced = this.resourceSyncLogs.filter((l) => l.status === 'synced').length;
    const duplicate = this.resourceSyncLogs.filter((l) => l.status === 'duplicate').length;
    const failed = this.resourceSyncLogs.filter((l) => l.status === 'failed').length;
    const pending = this.resourceSyncLogs.filter((l) => l.status === 'pending').length;

    return {
      total,
      synced,
      duplicate,
      failed,
      pending,
    };
  }

  /**
   * Sync Google Form submission securely
   * - Validates idempotency by google_form_submission_id
   * - Maps teacher email -> profile
   * - Matches subjects, grades, departments, resource types
   * - FORBIDS setting status=approved or workflow skip
   * - Sets status to 'submitted' (or config.default_status)
   * - Dispatches notifications and activity logs
   */
  public syncGoogleFormSubmission(
    payload: GoogleFormSubmissionPayload,
    syncSecret?: string,
    skipSave: boolean = false
  ): {
    success: boolean;
    status: 'synced' | 'duplicate' | 'failed' | 'invalid';
    message: string;
    resource_id?: string;
    log_id?: string;
  } {
    const nowIso = new Date().toISOString();
    const logId = 'synclog-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6);

    // 1. Validate submission_id
    if (!payload.submission_id || !payload.submission_id.trim()) {
      const logItem: ResourceSyncLog = {
        id: logId,
        submission_id: payload.submission_id || 'UNKNOWN',
        resource_id: null,
        status: 'invalid',
        error_message: 'Mã submission_id không được để trống.',
        teacher_email: payload.teacher_email || null,
        resource_title: payload.title || 'Không có tiêu đề',
        source: 'google_form',
        created_at: nowIso,
        processed_at: nowIso,
      };
      this.resourceSyncLogs.unshift(logItem);
      if (!skipSave) this.saveToStorage();
      return { success: false, status: 'invalid', message: 'Mã submission_id không được để trống.', log_id: logId };
    }

    const cleanSubmissionId = payload.submission_id.trim();

    // 2. Validate Title
    const cleanTitle = (payload.title || '').trim().replace(/<[^>]*>/g, '');
    if (!cleanTitle) {
      const logItem: ResourceSyncLog = {
        id: logId,
        submission_id: cleanSubmissionId,
        resource_id: null,
        status: 'invalid',
        error_message: 'Tên tài nguyên không được để trống.',
        teacher_email: payload.teacher_email || null,
        resource_title: 'Chưa có tiêu đề',
        source: 'google_form',
        created_at: nowIso,
        processed_at: nowIso,
      };
      this.resourceSyncLogs.unshift(logItem);
      if (!skipSave) this.saveToStorage();
      return { success: false, status: 'invalid', message: 'Tên tài nguyên không được để trống.', log_id: logId };
    }

    // 3. Validate Teacher Email
    const cleanEmail = (payload.teacher_email || '').trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      const logItem: ResourceSyncLog = {
        id: logId,
        submission_id: cleanSubmissionId,
        resource_id: null,
        status: 'invalid',
        error_message: 'Email giáo viên không hợp lệ hoặc để trống.',
        teacher_email: cleanEmail || null,
        resource_title: cleanTitle,
        source: 'google_form',
        created_at: nowIso,
        processed_at: nowIso,
      };
      this.resourceSyncLogs.unshift(logItem);
      if (!skipSave) this.saveToStorage();
      return { success: false, status: 'invalid', message: 'Email giáo viên không hợp lệ.', log_id: logId };
    }

    // 4. IDEMPOTENCY & MULTI-FACTOR DEDUPLICATION CHECK
    // Check if the resource already exists in the database
    const cleanDriveId = (payload.drive_file_id || '').trim();
    let urlDriveId = '';
    if (payload.resource_url) {
      const match = payload.resource_url.match(/[?&]id=([a-zA-Z0-9_-]+)/) || payload.resource_url.match(/\/d\/([a-zA-Z0-9_-]+)/);
      if (match) urlDriveId = match[1];
    }
    const finalDriveId = cleanDriveId || urlDriveId;
    const normIncomingTitle = normalizeResourceTitle(cleanTitle);

    const existingResource = this.resources.find((r) => {
      // Check A: Same submission ID
      if (r.google_form_submission_id && r.google_form_submission_id === cleanSubmissionId) {
        return true;
      }
      // Check B: Same non-empty Google Drive File ID
      if (finalDriveId && r.google_drive_file_id && r.google_drive_file_id === finalDriveId) {
        return true;
      }
      // Check C: Same Normalized Title + Teacher match
      if (normIncomingTitle && normIncomingTitle.length >= 3 && r.title) {
        const rNormTitle = normalizeResourceTitle(r.title);
        if (rNormTitle === normIncomingTitle) {
          const owner = this.profiles.find((p) => p.id === r.owner_id || p.id === r.teacher_id);
          const ownerEmail = (owner?.email || r.source_metadata?.teacher_email || '').toLowerCase().trim();
          if (cleanEmail && (ownerEmail === cleanEmail || cleanEmail.includes(ownerEmail) || ownerEmail.includes(cleanEmail))) {
            return true;
          }
        }
      }
      return false;
    });

    if (existingResource) {
      // Enrich existing resource with missing metadata from new submission if available
      if (!existingResource.google_drive_file_id && finalDriveId) {
        existingResource.google_drive_file_id = finalDriveId;
      }
      if (!existingResource.topic && payload.topic) {
        existingResource.topic = payload.topic.trim();
      }
      if ((!existingResource.description || existingResource.description.length < 10) && payload.description) {
        existingResource.description = payload.description.trim();
      }
      if (!existingResource.google_form_submission_id) {
        existingResource.google_form_submission_id = cleanSubmissionId;
      }

      const logItem: ResourceSyncLog = {
        id: logId,
        submission_id: cleanSubmissionId,
        resource_id: existingResource.id,
        status: 'duplicate',
        error_message: null,
        teacher_email: cleanEmail || null,
        resource_title: existingResource.title,
        source: 'google_form',
        created_at: nowIso,
        processed_at: nowIso,
      };
      this.resourceSyncLogs.unshift(logItem);
      if (!skipSave) this.saveToStorage();
      return {
        success: true,
        status: 'duplicate',
        message: `Tài nguyên "${existingResource.title}" đã có trong hệ thống (Đã loại bỏ trùng lặp).`,
        resource_id: existingResource.id,
        log_id: logId,
      };
    }

    // 5. Look up Teacher in profiles or auto-provision from Google Form
    let lookupEmail = cleanEmail;
    if (cleanEmail === 'sunggv@gmail.com') {
      lookupEmail = 'nvsung_loi2.thqdien@hue.edu.vn';
    } else if (cleanEmail === 'phonglinh1978@gmail.com') {
      lookupEmail = 'nplinh_ttnhan.thcsqdien@hue.edu.vn';
    }

    let teacher = this.profiles.find((p) => p.email && p.email.toLowerCase() === lookupEmail);
    if (!teacher && (lookupEmail === 'ducminh1973@gmail.com' || lookupEmail.includes('ducminh') || lookupEmail.includes('vuducminh'))) {
      teacher = this.profiles.find((p) => p.id === 'a5555555-5555-5555-5555-555555555555' || p.id === 'u5555555-5555-5555-5555-555555555555' || p.email === 'giaovien.tin@thcs.edu.vn');
    }
    if (!teacher && lookupEmail === 'nplinh_ttnhan.thcsqdien@hue.edu.vn') {
      teacher = this.profiles.find((p) => p.email?.toLowerCase().includes('nplinh') || p.full_name?.includes('Phong Linh'));
    }
    if (!teacher && lookupEmail === 'nvsung_loi2.thqdien@hue.edu.vn') {
      teacher = this.profiles.find((p) => p.id === 'a2222222-2222-2222-2222-222222222222' || p.email?.toLowerCase().includes('nvsung'));
    }

    if (!teacher) {
      // Tự động khởi tạo hồ sơ giáo viên từ thông tin gửi biểu mẫu Google Form
      const derivedName = (payload.teacher_name || '').trim() || cleanEmail.split('@')[0];
      const newTeacherId = 'u_t_' + Math.random().toString(36).substring(2, 8) + '_' + Date.now().toString(36);

      // Xác định Tổ chuyên môn phù hợp
      let autoDeptId = 'd1111111-1111-1111-1111-111111111111'; // Mặc định Tổ KHTN
      if (payload.department) {
        const normInput = normalizeDepartmentName(payload.department);
        const found = this.departments.find(
          (d) =>
            normalizeDepartmentName(d.name) === normInput ||
            d.name.toLowerCase().includes(normInput) ||
            normInput.includes(d.name.toLowerCase())
        );
        if (found) autoDeptId = found.id;
      }

      teacher = {
        id: newTeacherId,
        full_name: derivedName,
        email: cleanEmail,
        role: 'TEACHER',
        status: 'active',
        department_id: autoDeptId,
        department_ids: [autoDeptId],
        subject_id: null,
        avatar_url: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(derivedName)}`,
        created_at: nowIso,
        updated_at: nowIso,
      };

      this.profiles.push(teacher);
      this.userPasswords[teacher.id] = 'giaovien123';
      this.userPasswords[cleanEmail] = 'giaovien123';
      if (!skipSave) this.saveToStorage();

      this.logActivity(
        'system',
        'USER_CREATE',
        'profile',
        teacher.id,
        { email: cleanEmail, full_name: derivedName, role: 'TEACHER' },
        `Tự động nhận diện & khởi tạo tài khoản giáo viên ${derivedName} (${cleanEmail}) từ phản hồi Google Form`
      );
    }

    // 6. Validate & Sanitize Resource URL
    let resourceUrl = (payload.resource_url || '').trim();
    if (resourceUrl) {
      if (
        resourceUrl.toLowerCase().startsWith('javascript:') ||
        resourceUrl.toLowerCase().startsWith('data:') ||
        resourceUrl.toLowerCase().startsWith('file:') ||
        resourceUrl.toLowerCase().startsWith('vbscript:')
      ) {
        resourceUrl = '';
      } else if (!resourceUrl.startsWith('http://') && !resourceUrl.startsWith('https://')) {
        resourceUrl = 'https://' + resourceUrl;
      }
    }

    if (!resourceUrl && payload.drive_file_id) {
      resourceUrl = `https://drive.google.com/file/d/${payload.drive_file_id}/view`;
    }

    if (!resourceUrl) {
      resourceUrl = 'https://drive.google.com';
    }

    // 7. Match Subject, Department, Grade, Resource Type
    // Match Subject
    let matchedSubject: Subject | undefined;
    if (payload.subject) {
      const subName = payload.subject.toLowerCase().trim();
      matchedSubject = this.subjects.find(
        (s) =>
          s.name.toLowerCase() === subName ||
          (s.code && s.code.toLowerCase() === subName) ||
          s.name.toLowerCase().includes(subName) ||
          subName.includes(s.name.toLowerCase())
      );
    }
    if (!matchedSubject && teacher.subject_id) {
      matchedSubject = this.subjects.find((s) => s.id === teacher.subject_id);
    }
    const finalSubjectId = matchedSubject ? matchedSubject.id : this.subjects[0]?.id || null;

    // Match Department
    let matchedDept: Department | undefined;
    if (matchedSubject?.department_id) {
      matchedDept = this.departments.find((d) => d.id === matchedSubject!.department_id);
    } else if (payload.department) {
      const normDept = normalizeDepartmentName(payload.department);
      matchedDept = this.departments.find(
        (d) =>
          normalizeDepartmentName(d.name) === normDept ||
          d.name.toLowerCase().includes(normDept) ||
          normDept.includes(d.name.toLowerCase())
      );
    }
    if (!matchedDept && teacher.department_id) {
      matchedDept = this.departments.find((d) => d.id === teacher.department_id);
    }
    const finalDeptId = matchedDept ? matchedDept.id : this.departments[0]?.id || null;

    // Match Grade
    let matchedGrade: Grade | undefined;
    if (payload.grade) {
      const grName = payload.grade.toLowerCase().trim();
      matchedGrade = this.grades.find(
        (g) =>
          g.name.toLowerCase() === grName ||
          g.name.toLowerCase().includes(grName) ||
          (grName.length <= 2 && g.name.toLowerCase().includes('khối ' + grName))
      );
    }
    const finalGradeId = matchedGrade ? matchedGrade.id : this.grades[0]?.id || null;

    // Match Resource Type
    let matchedType = 'Học liệu số';
    if (payload.resource_type) {
      const rtInput = payload.resource_type.toLowerCase().trim();
      const rtObj = this.resourceTypes.find(
        (r) =>
          r.name.toLowerCase() === rtInput ||
          r.name.toLowerCase().includes(rtInput) ||
          rtInput.includes(r.name.toLowerCase())
      );
      if (rtObj) {
        matchedType = rtObj.name;
      } else {
        matchedType = payload.resource_type.trim();
      }
    }

    // 8. SECURITY RULE: Strictly enforce status = submitted (never approved)
    const resourceStatus: ResourceStatus =
      this.googleFormConfig.default_status === 'draft' ? 'draft' : 'submitted';

    const newResourceId = 'r-' + Date.now() + '-' + Math.random().toString(36).substring(2, 7);
    const cleanDescription = (payload.description || '').trim().replace(/<[^>]*>/g, '');
    const cleanTopic = (payload.topic || '').trim().replace(/<[^>]*>/g, '');

    const newResource: Resource = {
      id: newResourceId,
      title: cleanTitle,
      description: cleanDescription || 'Tài nguyên gửi qua Google Form nhúng',
      owner_id: teacher.id,
      teacher_id: teacher.id,
      department_id: finalDeptId,
      subject_id: finalSubjectId,
      grade_id: finalGradeId,
      class_name: null,
      school_year: (payload.academic_year && normalizeAcademicYear(payload.academic_year) === '20262027') ? '2026–2027' : (payload.academic_year || '2026–2027'),
      academic_year_id: 'ay-2026-2027',
      topic: cleanTopic || null,
      resource_type: matchedType,
      resource_url: resourceUrl,
      file_name: payload.drive_file_id ? `Google_Drive_File_${payload.drive_file_id.substring(0, 8)}` : null,
      file_extension: 'url',
      file_size: null,
      status: resourceStatus,
      created_at: nowIso,
      updated_at: nowIso,
      submitted_at: resourceStatus === 'submitted' ? nowIso : null,
      approved_at: null,
      approved_by: null,
      rejection_reason: null,
      public_token: 'pub_' + newResourceId.replace(/[^a-zA-Z0-9]/g, '').substring(0, 8),
      // Source & Sync metadata
      source_type: 'google_form',
      google_form_submission_id: cleanSubmissionId,
      google_drive_file_id: payload.drive_file_id || null,
      source_metadata: {
        source: 'google_form',
        submission_id: cleanSubmissionId,
        drive_file_id: payload.drive_file_id || null,
        submitted_at: payload.submitted_at || nowIso,
        teacher_name: payload.teacher_name || teacher.full_name,
        teacher_email: cleanEmail,
        keywords: payload.keywords || null,
      },
      synced_at: nowIso,
    };

    this.resources.unshift(newResource);

    // 9. Create Notifications
    // 9.1 Teacher notification
    const teacherNotif: AppNotification = {
      id: 'notif-' + Date.now() + '-t',
      recipient_id: teacher.id,
      actor_id: teacher.id,
      resource_id: newResource.id,
      type: 'RESOURCE_SUBMITTED',
      title: 'Tài nguyên đã được tiếp nhận từ Google Form',
      message: `Tài nguyên "${cleanTitle}" đã được tiếp nhận thành công và đưa vào quy trình kiểm duyệt của Tổ trưởng chuyên môn.`,
      is_read: false,
      read_at: null,
      created_at: nowIso,
    };
    this.notifications.unshift(teacherNotif);

    // 9.2 Subject Leader notification (if submitted status)
    if (resourceStatus === 'submitted' && finalDeptId) {
      const leaders = this.profiles.filter(
        (p) => (p.role === 'SUBJECT_LEADER' || p.role === 'VICE_SUBJECT_LEADER') && p.department_id === finalDeptId
      );
      leaders.forEach((ldr) => {
        if (ldr.id !== teacher.id) {
          const leaderNotif: AppNotification = {
            id: 'notif-' + Date.now() + '-l-' + ldr.id.slice(0, 4),
            recipient_id: ldr.id,
            actor_id: teacher.id,
            resource_id: newResource.id,
            type: 'RESOURCE_SUBMITTED',
            title: 'Tài nguyên mới từ Google Form chờ thẩm định',
            message: `Giáo viên ${teacher.full_name} vừa gửi tài nguyên "${cleanTitle}" qua Google Form đang chờ Tổ trưởng thẩm định.`,
            is_read: false,
            read_at: null,
            created_at: nowIso,
          };
          this.notifications.unshift(leaderNotif);
        }
      });
    }

    // 10. Log Activity
    this.logActivity(
      teacher.id,
      'RESOURCE_IMPORTED_FROM_GOOGLE_FORM' as any,
      'resource',
      newResource.id,
      {
        source: 'google_form',
        submission_id: cleanSubmissionId,
        teacher_id: teacher.id,
        title: cleanTitle,
        teacher_email: cleanEmail,
      },
      `Đồng bộ tài nguyên "${cleanTitle}" từ Google Form vào hệ thống`
    );

    // 11. Create Success Sync Log
    const successLog: ResourceSyncLog = {
      id: logId,
      submission_id: cleanSubmissionId,
      resource_id: newResource.id,
      status: 'synced',
      error_message: null,
      teacher_email: cleanEmail,
      resource_title: cleanTitle,
      source: 'google_form',
      created_at: nowIso,
      processed_at: nowIso,
    };
    this.resourceSyncLogs.unshift(successLog);

    // Update last sync time
    this.googleFormConfig.last_synced_at = nowIso;

    if (!skipSave) this.saveToStorage();

    return {
      success: true,
      status: 'synced',
      message: `Đồng bộ thành công tài nguyên "${cleanTitle}" vào hệ thống ở trạng thái Chờ duyệt.`,
      resource_id: newResource.id,
      log_id: logId,
    };
  }

  /**
   * Batch synchronize Google Form submissions with a single storage save
   */
  public syncGoogleFormSubmissionsBatch(
    payloads: GoogleFormSubmissionPayload[],
    syncSecret?: string
  ): {
    total: number;
    syncedCount: number;
    duplicateCount: number;
    invalidCount: number;
  } {
    let syncedCount = 0;
    let duplicateCount = 0;
    let invalidCount = 0;

    for (const p of payloads) {
      const res = this.syncGoogleFormSubmission(p, syncSecret, true);
      if (res.status === 'synced') syncedCount++;
      else if (res.status === 'duplicate') duplicateCount++;
      else invalidCount++;
    }

    this.saveToStorage();
    return {
      total: payloads.length,
      syncedCount,
      duplicateCount,
      invalidCount,
    };
  }

  public retrySyncLog(logId: string, callerProfile: Profile | null): { success: boolean; message: string; resource_id?: string } {
    if (!callerProfile) throw new Error('Chưa đăng nhập');
    if (callerProfile.role !== 'ADMIN' && callerProfile.role !== 'SCHOOL_ADMIN' && callerProfile.role !== 'VICE_PRINCIPAL') {
      throw new Error('Chỉ Quản trị viên mới có quyền thử lại đồng bộ.');
    }

    const log = this.resourceSyncLogs.find((l) => l.id === logId);
    if (!log) throw new Error('Không tìm thấy bản ghi log cần đồng bộ lại.');

    if (log.status === 'synced' && log.resource_id) {
      return { success: true, message: 'Bản ghi này đã được đồng bộ thành công trước đó.', resource_id: log.resource_id };
    }

    // Re-construct payload from log
    const payload: GoogleFormSubmissionPayload = {
      submission_id: log.submission_id,
      submitted_at: log.created_at,
      teacher_email: log.teacher_email || callerProfile.email || 'teacher@school.edu.vn',
      title: log.resource_title || 'Tài nguyên đồng bộ lại',
      description: 'Đồng bộ lại từ bảng log lỗi',
      resource_type: 'Kế hoạch bài dạy',
    };

    const res = this.syncGoogleFormSubmission(payload);
    if (res.success && res.resource_id) {
      log.status = 'synced';
      log.error_message = null;
      log.resource_id = res.resource_id;
      log.processed_at = new Date().toISOString();
      this.saveToStorage();
    }
    return { success: res.success, message: res.message, resource_id: res.resource_id };
  }

  /**
   * Deduplicate resources across the entire database:
   * Finds duplicates by:
   * 1. Same Google Drive File ID (non-empty)
   * 2. Same Google Form Submission ID (non-empty)
   * 3. Same Normalized Title + Teacher (owner_id or email)
   *
   * For each group of duplicates:
   * - Retains the BEST canonical resource (Approved > Under review > Draft; richer metadata; earliest created)
   * - Prunes duplicate records from this.resources
   * - Updates references in resourceSyncLogs, notifications, approvalHistory to point to keptId
   */
  public deduplicateResources(callerProfile?: Profile | null): {
    success: boolean;
    totalBefore: number;
    removedCount: number;
    remainingCount: number;
    duplicateGroupsCount: number;
    details: Array<{
      title: string;
      keptId: string;
      removedIds: string[];
      reason: string;
    }>;
  } {
    const totalBefore = this.resources.length;
    const visited = new Set<string>();
    const duplicateGroups: Resource[][] = [];

    const getOwnerEmail = (r: Resource): string => {
      const p = this.profiles.find((prof) => prof.id === r.owner_id || prof.id === r.teacher_id);
      return (p?.email || r.source_metadata?.teacher_email || '').toLowerCase().trim();
    };

    const statusScore: Record<string, number> = {
      approved: 100,
      pending_school_approval: 80,
      subject_leader_approved: 75,
      submitted: 60,
      revision_required: 40,
      draft: 20,
      rejected: 10,
      rejected_by_school: 10,
      rejected_by_subject_leader: 10,
      archived: 0,
    };

    for (let i = 0; i < this.resources.length; i++) {
      const r1 = this.resources[i];
      if (visited.has(r1.id)) continue;

      const group: Resource[] = [r1];
      visited.add(r1.id);

      const r1DriveId = (r1.google_drive_file_id || '').trim();
      const r1SubId = (r1.google_form_submission_id || '').trim();
      const r1NormTitle = normalizeResourceTitle(r1.title);
      const r1Email = getOwnerEmail(r1);

      for (let j = i + 1; j < this.resources.length; j++) {
        const r2 = this.resources[j];
        if (visited.has(r2.id)) continue;

        let isDup = false;

        const r2DriveId = (r2.google_drive_file_id || '').trim();
        const r2SubId = (r2.google_form_submission_id || '').trim();
        const r2NormTitle = normalizeResourceTitle(r2.title);
        const r2Email = getOwnerEmail(r2);

        // Check 1: Same Drive File ID
        if (r1DriveId && r2DriveId && r1DriveId === r2DriveId) {
          isDup = true;
        }
        // Check 2: Same Google Form Submission ID
        else if (r1SubId && r2SubId && r1SubId === r2SubId) {
          isDup = true;
        }
        // Check 3: Same Normalized Title AND Same Teacher
        else if (r1NormTitle && r2NormTitle && r1NormTitle === r2NormTitle && r1NormTitle.length >= 3) {
          const sameOwnerId = (r1.owner_id && r1.owner_id === r2.owner_id) || (r1.teacher_id && r1.teacher_id === r2.teacher_id);
          const sameEmail = r1Email && r2Email && (r1Email === r2Email || r1Email.includes(r2Email) || r2Email.includes(r1Email));
          if (sameOwnerId || sameEmail) {
            isDup = true;
          }
        }

        if (isDup) {
          visited.add(r2.id);
          group.push(r2);
        }
      }

      if (group.length > 1) {
        duplicateGroups.push(group);
      }
    }

    const removedIdsSet = new Set<string>();
    const details: Array<{ title: string; keptId: string; removedIds: string[]; reason: string }> = [];

    for (const group of duplicateGroups) {
      // Sort to find best canonical resource
      group.sort((a, b) => {
        // 1. Status priority
        const scoreA = statusScore[a.status] || 0;
        const scoreB = statusScore[b.status] || 0;
        if (scoreA !== scoreB) return scoreB - scoreA;

        // 2. Completeness of metadata
        const compA = (a.description?.length || 0) + (a.topic ? 20 : 0) + (a.google_drive_file_id ? 30 : 0) + (a.subject_id ? 10 : 0);
        const compB = (b.description?.length || 0) + (b.topic ? 20 : 0) + (b.google_drive_file_id ? 30 : 0) + (b.subject_id ? 10 : 0);
        if (compA !== compB) return compB - compA;

        // 3. Earliest created_at (original entry)
        const dateA = new Date(a.created_at || 0).getTime();
        const dateB = new Date(b.created_at || 0).getTime();
        return dateA - dateB;
      });

      const kept = group[0];
      const removed = group.slice(1);
      const groupRemovedIds = removed.map((r) => r.id);

      groupRemovedIds.forEach((id) => removedIdsSet.add(id));

      details.push({
        title: kept.title,
        keptId: kept.id,
        removedIds: groupRemovedIds,
        reason: `Trùng lặp: Giữ bản ghi chuẩn [${kept.id}] (Trạng thái: ${kept.status}), loại bỏ ${groupRemovedIds.length} bản sao chép.`,
      });

      // Enrich kept resource if removed resources had missing fields
      for (const rem of removed) {
        if (!kept.google_drive_file_id && rem.google_drive_file_id) kept.google_drive_file_id = rem.google_drive_file_id;
        if (!kept.topic && rem.topic) kept.topic = rem.topic;
        if ((!kept.description || kept.description.length < 10) && rem.description) kept.description = rem.description;
        if (!kept.google_form_submission_id && rem.google_form_submission_id) kept.google_form_submission_id = rem.google_form_submission_id;
      }

      // Re-point foreign keys in resourceSyncLogs, notifications, approvalHistory
      for (const log of this.resourceSyncLogs) {
        if (log.resource_id && groupRemovedIds.includes(log.resource_id)) {
          log.resource_id = kept.id;
        }
      }
      for (const notif of this.notifications) {
        if (notif.resource_id && groupRemovedIds.includes(notif.resource_id)) {
          notif.resource_id = kept.id;
        }
      }
      for (const hist of this.approvalHistory) {
        if (hist.resource_id && groupRemovedIds.includes(hist.resource_id)) {
          hist.resource_id = kept.id;
        }
      }
    }

    if (removedIdsSet.size > 0) {
      this.resources = this.resources.filter((r) => !removedIdsSet.has(r.id));
      this.saveToStorage();

      this.logActivity(
        callerProfile?.id || 'system',
        'DELETE',
        'resource',
        'batch_deduplication',
        { removedCount: removedIdsSet.size, remainingCount: this.resources.length },
        `Tự động chuẩn hóa & loại bỏ ${removedIdsSet.size} tài nguyên trùng lặp trong hệ thống`
      );
    }

    return {
      success: true,
      totalBefore,
      removedCount: removedIdsSet.size,
      remainingCount: this.resources.length,
      duplicateGroupsCount: duplicateGroups.length,
      details,
    };
  }

  // --- RESOURCES MODULE (VERSION 2) ---

  /**
   * Helper to attach joined relations to a resource
   */
  private attachResourceRelations(r: Resource): Resource {
    const owner = this.profiles.find((p) => p.id === r.owner_id);
    const department = r.department_id ? this.departments.find((d) => d.id === r.department_id) : null;
    const subject = r.subject_id ? this.subjects.find((s) => s.id === r.subject_id) : null;
    const grade = r.grade_id ? this.grades.find((g) => g.id === r.grade_id) : null;
    const approver = r.approved_by ? this.profiles.find((p) => p.id === r.approved_by) : null;

    return {
      ...r,
      teacher_id: r.teacher_id || r.owner_id,
      owner: owner
        ? {
            id: owner.id,
            full_name: owner.full_name,
            email: owner.email,
            role: owner.role,
          }
        : null,
      department: department || null,
      subject: subject || null,
      grade: grade || null,
      approver: approver ? { id: approver.id, full_name: approver.full_name } : null,
    };
  }

  /**
   * Query resources with RLS filtering, search, filters, sorting & pagination
   */
  public getResources(
    callerProfile: Profile | null,
    params: ResourceFilterParams = {}
  ): { data: Resource[]; total: number; page: number; totalPages: number } {
    if (!callerProfile) throw new Error('Chưa đăng nhập');
    if (callerProfile.status !== 'active') throw new Error('Tài khoản bị khóa hoặc chưa kích hoạt');

    // 1. RLS Filter
    let list = this.resources.filter((r) => {
      // 1. Hiệu trưởng (SCHOOL_ADMIN) và Quản trị viên (ADMIN) thấy tài nguyên của bất kỳ tổ nào
      if (callerProfile.role === 'ADMIN' || callerProfile.role === 'SCHOOL_ADMIN') {
        return true;
      }

      // 2. Phó hiệu trưởng (VICE_PRINCIPAL): có thể ở trong nhiều tổ để duyệt sản phẩm
      if (callerProfile.role === 'VICE_PRINCIPAL') {
        const userDepts = getUserDepartmentIds(callerProfile);
        if (userDepts.length > 0) {
          return (
            r.owner_id === callerProfile.id ||
            isResourceInDepartments(r, userDepts, this.profiles, this.departments)
          );
        }
        return true;
      }

      // 3. Các thành viên trong cùng tổ chỉ thấy tài nguyên trong tổ
      const userDepts = getUserDepartmentIds(callerProfile);
      const isOwner = r.owner_id === callerProfile.id;
      const isInSameDept = isResourceInDepartments(r, userDepts, this.profiles, this.departments);

      if (isOwner) {
        return true;
      }

      if (isInSameDept) {
        // Tổ trưởng & Tổ phó thấy toàn bộ tài nguyên trong tổ chuyên môn để quản lý và thẩm định
        if (callerProfile.role === 'SUBJECT_LEADER' || callerProfile.role === 'VICE_SUBJECT_LEADER') {
          return true;
        }
        // Giáo viên trong cùng tổ chỉ thấy tài nguyên đã phê duyệt trong tổ của mình
        return r.status === 'approved';
      }

      // Không thuộc cùng tổ: tuyệt đối không thấy tài nguyên của tổ khác
      return false;
    });

    // 2. Only approved resources option (Section 23)
    if (params.only_approved) {
      list = list.filter((r) => r.status === 'approved');
    }

    // 3. Status filtering: Multi-status OR single status (Section 10 & 12)
    if (params.statuses && params.statuses.length > 0) {
      list = list.filter((r) => params.statuses!.includes(r.status));
    } else if (params.status && params.status !== 'all') {
      if (params.status.includes(',')) {
        const statusArr = params.status.split(',').map((s) => s.trim()).filter(Boolean);
        list = list.filter((r) => statusArr.includes(r.status));
      } else {
        list = list.filter((r) => r.status === params.status);
      }
    } else if (!params.only_approved) {
      // By default in Kho tài nguyên, exclude archived unless specifically requested
      list = list.filter((r) => r.status !== 'archived');
    }

    // 4. Department filtering: Multi-department OR single department
    if (params.departments && params.departments.length > 0) {
      list = list.filter((r) => r.department_id && params.departments!.includes(r.department_id));
    } else if (params.department_id && params.department_id !== 'all') {
      list = list.filter((r) => r.department_id === params.department_id);
    }

    // 5. Subject filtering: Multi-subject OR single subject (Section 8 & 12)
    if (params.subjects && params.subjects.length > 0) {
      list = list.filter((r) => r.subject_id && params.subjects!.includes(r.subject_id));
    } else if (params.subject_id && params.subject_id !== 'all') {
      list = list.filter((r) => r.subject_id === params.subject_id);
    }

    // 6. Grade filtering: Multi-grade OR single grade (Section 8 & 12)
    if (params.grades && params.grades.length > 0) {
      list = list.filter((r) => r.grade_id && params.grades!.includes(r.grade_id));
    } else if (params.grade_id && params.grade_id !== 'all') {
      list = list.filter((r) => r.grade_id === params.grade_id);
    }

    // 7. Resource type filtering: Multi-type OR single type (Section 8 & 12)
    if (params.resource_types && params.resource_types.length > 0) {
      list = list.filter((r) => params.resource_types!.includes(r.resource_type));
    } else if (params.resource_type && params.resource_type !== 'all') {
      list = list.filter((r) => r.resource_type === params.resource_type);
    }

    // 8. Class name filter
    if (params.class_name && params.class_name !== 'all') {
      list = list.filter((r) => r.class_name === params.class_name);
    }

    // 9. School year / Academic year filter
    if (params.school_year && params.school_year !== 'all') {
      list = list.filter((r) => r.school_year === params.school_year || r.academic_year_id === params.school_year);
    }

    // 10. Teacher / Owner filter (Section 24 - Teacher Combobox)
    const targetTeacher = params.teacher_id || params.owner_id;
    if (targetTeacher && targetTeacher !== 'all') {
      list = list.filter((r) => r.owner_id === targetTeacher);
    }

    // 11. Date range filter (Section 9)
    if (params.date_from || params.date_to) {
      const dateField = params.date_filter_type || 'updated_at';
      list = list.filter((r) => {
        let val: string | null | undefined;
        if (dateField === 'created_at') val = r.created_at;
        else if (dateField === 'approved_at') val = r.approved_at;
        else val = r.updated_at;

        if (!val) return false;
        const itemDate = val.slice(0, 10);
        if (params.date_from && itemDate < params.date_from) return false;
        if (params.date_to && itemDate > params.date_to) return false;
        return true;
      });
    }

    // 11b. Source type filter: 'google_form' | 'manual' | 'google_drive' | 'api'
    if (params.source_type && params.source_type !== 'all') {
      list = list.filter((r) => {
        if (params.source_type === 'google_form') {
          return r.source_type === 'google_form';
        }
        if (params.source_type === 'manual') {
          return !r.source_type || r.source_type === 'manual';
        }
        return r.source_type === params.source_type;
      });
    }

    // 12. Search query (Section 3, 5, 6, 7, 25, 26 - Multi-field, case-insensitive, Vietnamese unaccent)
    const rawSearch = (params.q || params.search || '').trim();
    if (rawSearch) {
      list = list.filter((r) => {
        if (vietnameseSearchMatches(r.title, rawSearch)) return true;
        if (vietnameseSearchMatches(r.description, rawSearch)) return true;
        if (vietnameseSearchMatches(r.topic, rawSearch)) return true;
        if (vietnameseSearchMatches(r.resource_type, rawSearch)) return true;

        const owner = this.profiles.find((p) => p.id === r.owner_id);
        if (owner && vietnameseSearchMatches(owner.full_name, rawSearch)) return true;

        const sub = this.subjects.find((s) => s.id === r.subject_id);
        if (sub && (vietnameseSearchMatches(sub.name, rawSearch) || vietnameseSearchMatches(sub.code, rawSearch))) return true;

        if (params.search_in_url && vietnameseSearchMatches(r.resource_url, rawSearch)) return true;

        return false;
      });
    }

    // 13. Sorting (Section 15)
    const sortBy: ResourceSortOption = params.sortBy || 'updated_at_desc';
    list.sort((a, b) => {
      if (sortBy === 'updated_at_desc') {
        return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
      }
      if (sortBy === 'updated_at_asc') {
        return new Date(a.updated_at).getTime() - new Date(b.updated_at).getTime();
      }
      if (sortBy === 'created_at_desc') {
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      }
      if (sortBy === 'created_at_asc') {
        return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
      }
      if (sortBy === 'title_asc') {
        return a.title.localeCompare(b.title, 'vi');
      }
      if (sortBy === 'title_desc') {
        return b.title.localeCompare(a.title, 'vi');
      }
      if (sortBy === 'approved_at_desc') {
        const timeA = a.approved_at ? new Date(a.approved_at).getTime() : 0;
        const timeB = b.approved_at ? new Date(b.approved_at).getTime() : 0;
        return timeB - timeA;
      }
      if (sortBy === 'approved_at_asc') {
        const timeA = a.approved_at ? new Date(a.approved_at).getTime() : Number.MAX_SAFE_INTEGER;
        const timeB = b.approved_at ? new Date(b.approved_at).getTime() : Number.MAX_SAFE_INTEGER;
        return timeA - timeB;
      }
      return 0;
    });

    // 14. Pagination (Section 18 - Default 20)
    const total = list.length;
    const page = params.page || 1;
    const pageSize = params.pageSize || 20;
    const totalPages = Math.ceil(total / pageSize) || 1;
    const startIdx = (page - 1) * pageSize;
    const paginated = list.slice(startIdx, startIdx + pageSize);

    return {
      data: paginated.map((r) => this.attachResourceRelations(r)),
      total,
      page,
      totalPages,
    };
  }

  /**
   * Quick Autocomplete Suggestions (Section 29)
   */
  public getResourceSearchSuggestions(
    callerProfile: Profile | null,
    term: string
  ): Array<{ type: 'title' | 'topic' | 'subject'; text: string; subtext?: string }> {
    if (!callerProfile || !term || term.trim().length < 2) return [];
    const q = term.trim();

    // Respect RLS
    const accessible = this.resources.filter((r) => {
      if (callerProfile.role === 'ADMIN' || callerProfile.role === 'SCHOOL_ADMIN' || callerProfile.role === 'VICE_PRINCIPAL') return true;
      if (callerProfile.role === 'SUBJECT_LEADER' || callerProfile.role === 'VICE_SUBJECT_LEADER') {
        return r.owner_id === callerProfile.id || r.status === 'approved' || r.department_id === callerProfile.department_id;
      }
      return r.owner_id === callerProfile.id || r.status === 'approved';
    });

    const suggestions: Array<{ type: 'title' | 'topic' | 'subject'; text: string; subtext?: string }> = [];
    const seen = new Set<string>();

    for (const r of accessible) {
      if (suggestions.length >= 8) break;

      if (vietnameseSearchMatches(r.title, q)) {
        const key = `title:${r.title}`;
        if (!seen.has(key)) {
          seen.add(key);
          const sub = this.subjects.find((s) => s.id === r.subject_id);
          suggestions.push({
            type: 'title',
            text: r.title,
            subtext: `${sub ? sub.name : ''} • ${r.resource_type}`,
          });
        }
      }

      if (r.topic && vietnameseSearchMatches(r.topic, q)) {
        const key = `topic:${r.topic}`;
        if (!seen.has(key) && suggestions.length < 8) {
          seen.add(key);
          suggestions.push({
            type: 'topic',
            text: r.topic,
            subtext: 'Chủ đề / Bài học',
          });
        }
      }
    }

    // Match subject names too
    for (const s of this.subjects) {
      if (suggestions.length >= 8) break;
      if (vietnameseSearchMatches(s.name, q)) {
        const key = `subject:${s.name}`;
        if (!seen.has(key)) {
          seen.add(key);
          suggestions.push({
            type: 'subject',
            text: s.name,
            subtext: 'Môn học',
          });
        }
      }
    }

    return suggestions;
  }

  /**
   * Saved Searches API (Section 34)
   */
  public getSavedSearches(callerProfile: Profile | null): SavedSearch[] {
    if (!callerProfile) return [];
    return this.savedSearches
      .filter((s) => s.user_id === callerProfile.id)
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }

  public createSavedSearch(
    callerProfile: Profile | null,
    name: string,
    filters: ResourceFilterParams
  ): SavedSearch {
    if (!callerProfile) throw new Error('Chưa đăng nhập');
    const newSearch: SavedSearch = {
      id: 'ss-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6),
      user_id: callerProfile.id,
      name: name.trim(),
      filters_json: filters,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    this.savedSearches.unshift(newSearch);
    this.saveToStorage();

    this.logActivity(callerProfile.id, 'PROFILE_UPDATE' as any, 'saved_search', newSearch.id, {
      action_detail: 'CREATE_SAVED_SEARCH',
      search_name: newSearch.name,
    });

    return newSearch;
  }

  public deleteSavedSearch(callerProfile: Profile | null, id: string): void {
    if (!callerProfile) throw new Error('Chưa đăng nhập');
    const index = this.savedSearches.findIndex((s) => s.id === id);
    if (index === -1) return;

    if (this.savedSearches[index].user_id !== callerProfile.id) {
      throw new Error('RLS: Bạn chỉ có quyền xóa bộ lọc của chính mình.');
    }

    const removed = this.savedSearches.splice(index, 1)[0];
    this.saveToStorage();

    this.logActivity(callerProfile.id, 'PROFILE_UPDATE' as any, 'saved_search', removed.id, {
      action_detail: 'DELETE_SAVED_SEARCH',
      search_name: removed.name,
    });
  }

  /**
   * Get single resource with RLS check
   */
  public getResourceById(id: string, callerProfile: Profile | null): Resource {
    if (!callerProfile) throw new Error('Chưa đăng nhập');
    const r = this.resources.find((x) => x.id === id);
    if (!r) throw new Error('Không tìm thấy tài nguyên');

    const isOwner = r.owner_id === callerProfile.id;
    const isApproved = r.status === 'approved';
    const isAdmin = callerProfile.role === 'ADMIN';
    const isSchoolAdmin = callerProfile.role === 'SCHOOL_ADMIN'; // Hiệu trưởng
    const isVicePrincipal = callerProfile.role === 'VICE_PRINCIPAL'; // Phó hiệu trưởng
    const userDepts = getUserDepartmentIds(callerProfile);
    const isInSameDept = Boolean(r.department_id && userDepts.includes(r.department_id));

    // Hiệu trưởng và Quản trị viên có thể thấy tài nguyên của bất kỳ tổ nào
    if (isAdmin || isSchoolAdmin) {
      return this.attachResourceRelations(r);
    }

    if (isOwner) {
      return this.attachResourceRelations(r);
    }

    // Phó hiệu trưởng: xem tài nguyên của các tổ được phân công phụ trách
    if (isVicePrincipal) {
      if (userDepts.length > 0 && !isInSameDept) {
        throw new Error('RLS: Phó hiệu trưởng chỉ có quyền truy cập tài nguyên thuộc các tổ chuyên môn được phân công phụ trách.');
      }
      return this.attachResourceRelations(r);
    }

    // Các thành viên trong cùng tổ chỉ thấy tài nguyên trong tổ
    if (!isInSameDept) {
      throw new Error('RLS: Thành viên trong cùng tổ chỉ được xem tài nguyên trong tổ chuyên môn của mình.');
    }

    // Giáo viên trong tổ chỉ xem được tài nguyên đã duyệt trong tổ
    if (callerProfile.role === 'TEACHER' && !isApproved) {
      throw new Error('RLS: Bạn chỉ xem được tài nguyên đã duyệt hoặc do chính mình tạo.');
    }

    return this.attachResourceRelations(r);
  }

  /**
   * Get my resources
   */
  public getMyResources(callerProfile: Profile | null, statusTab: string = 'all'): Resource[] {
    if (!callerProfile) throw new Error('Chưa đăng nhập');
    let list = this.resources.filter(
      (r) => r.owner_id === callerProfile.id || r.teacher_id === callerProfile.id
    );

    if (statusTab !== 'all') {
      list = list.filter((r) => r.status === statusTab);
    }

    list.sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime());
    return list.map((r) => this.attachResourceRelations(r));
  }

  /**
   * Create resource with strict Database Trigger & RLS simulation
   */
  public createResource(
    input: Partial<Resource>,
    callerProfile: Profile | null
  ): Resource {
    if (!callerProfile) throw new Error('Chưa đăng nhập');
    if (callerProfile.status !== 'active') throw new Error('Tài khoản bị khóa hoặc chưa kích hoạt');

    // Section 25 & 26: Security check - Teacher cannot forge owner_id
    if (callerProfile.role !== 'ADMIN') {
      if (input.owner_id && input.owner_id !== callerProfile.id) {
        throw new Error('Bảo mật: Không được tạo tài nguyên giả mạo người khác (owner_id phải là auth.uid()).');
      }
    }

    // Section 27: Teacher must belong to a department or have one selected
    const finalDeptId =
      input.department_id ||
      callerProfile.department_id ||
      (callerProfile.role === 'ADMIN' && input.department_id ? input.department_id : null);

    if (callerProfile.role === 'TEACHER' && !callerProfile.department_id && !finalDeptId) {
      throw new Error('Tài khoản của bạn chưa được gán tổ chuyên môn. Vui lòng liên hệ quản trị viên.');
    }

    // URL validation
    if (!input.resource_url || typeof input.resource_url !== 'string') {
      throw new Error('Đường dẫn tài nguyên không được để trống.');
    }
    const cleanUrl = input.resource_url.trim();
    if (!cleanUrl.startsWith('http://') && !cleanUrl.startsWith('https://')) {
      throw new Error('Đường dẫn tài nguyên không hợp lệ. Phải bắt đầu bằng http:// hoặc https://');
    }

    // Required fields validation
    if (!input.title || !input.title.trim()) {
      throw new Error('Tên tài nguyên không được để trống.');
    }
    if (!input.subject_id) {
      throw new Error('Vui lòng chọn bộ môn.');
    }
    if (!input.grade_id) {
      throw new Error('Vui lòng chọn khối lớp.');
    }
    if (!input.school_year) {
      throw new Error('Vui lòng chọn năm học.');
    }
    if (!input.resource_type) {
      throw new Error('Vui lòng chọn loại tài nguyên.');
    }

    // Timestamps strictly from server time (UTC)
    const nowIso = new Date().toISOString();
    const finalOwnerId = callerProfile.role === 'ADMIN' && input.owner_id ? input.owner_id : callerProfile.id;

    // Initial status for teacher cannot be 'approved' directly
    let initialStatus: ResourceStatus = input.status === 'submitted' ? 'submitted' : 'draft';
    if (callerProfile.role === 'ADMIN' && input.status) {
      initialStatus = input.status;
    }

    const newResource: Resource = {
      id: 'res-' + Date.now() + '-' + Math.random().toString(36).substr(2, 6),
      public_token: generatePublicToken(),
      title: input.title.trim(),
      description: input.description?.trim() || null,
      owner_id: finalOwnerId,
      department_id: finalDeptId,
      subject_id: input.subject_id,
      grade_id: input.grade_id,
      class_name: input.class_name?.trim() || null,
      school_year: input.school_year,
      topic: input.topic?.trim() || null,
      resource_type: input.resource_type,
      resource_url: cleanUrl,
      file_name: input.file_name?.trim() || null,
      file_extension: input.file_extension || null,
      file_size: input.file_size || null,
      status: initialStatus,
      created_at: nowIso,
      updated_at: nowIso,
      submitted_at: initialStatus === 'submitted' ? nowIso : null,
      approved_at: initialStatus === 'approved' ? nowIso : null,
      approved_by: initialStatus === 'approved' ? callerProfile.id : null,
      rejection_reason: null,
      archived_at: null,
      archived_by: null,
    };

    this.resources.unshift(newResource);
    this.saveToStorage();

    this.logActivity(callerProfile.id, 'CREATE_RESOURCE', 'resource', newResource.id, {
      title: newResource.title,
      resource_type: newResource.resource_type,
      status: newResource.status,
    });

    return this.attachResourceRelations(newResource);
  }

  /**
   * Sync a resource directly from Supabase Cloud
   */
  public syncResourceFromLive(res: Resource): void {
    const idx = this.resources.findIndex((r) => r.id === res.id);
    if (idx >= 0) {
      this.resources[idx] = { ...this.resources[idx], ...res };
    } else {
      this.resources.unshift(res);
    }
    this.saveToStorage();
  }

  /**
   * Batch sync resources directly from Supabase Cloud in O(N) with single debounced storage save
   */
  public syncResourcesFromLiveBatch(resources: Resource[]): void {
    if (!resources || resources.length === 0) return;

    const indexById = new Map<string, number>();
    for (let i = 0; i < this.resources.length; i++) {
      indexById.set(this.resources[i].id, i);
    }

    const newItems: Resource[] = [];
    const seenNewIds = new Set<string>();

    for (const res of resources) {
      if (!res?.id) continue;
      const idx = indexById.get(res.id);
      if (idx !== undefined) {
        this.resources[idx] = { ...this.resources[idx], ...res };
      } else if (!seenNewIds.has(res.id)) {
        seenNewIds.add(res.id);
        newItems.push(res);
      }
    }

    if (newItems.length > 0) {
      this.resources = [...newItems, ...this.resources];
    }

    this.saveToStorage();
  }

  /**
   * Update resource with strict trigger simulation (Section 53 & 54)
   */
  public updateResource(
    id: string,
    updates: Partial<Resource>,
    callerProfile: Profile | null
  ): Resource {
    if (!callerProfile) throw new Error('Chưa đăng nhập');
    const index = this.resources.findIndex((r) => r.id === id);
    if (index === -1) throw new Error('Không tìm thấy tài nguyên.');

    const current = this.resources[index];

    // Security Test 1: Teacher A cannot edit Teacher B's resource
    if (callerProfile.role === 'TEACHER' && current.owner_id !== callerProfile.id) {
      throw new Error('RLS: Bạn không có quyền chỉnh sửa tài nguyên của giáo viên khác.');
    }

    // Security Test 3: Teacher cannot change owner_id
    if (updates.owner_id && updates.owner_id !== current.owner_id && callerProfile.role !== 'ADMIN') {
      throw new Error('Bảo mật: Không được phép thay đổi tác giả (owner_id) của tài nguyên.');
    }

    // Security Test 4: Cannot change created_at
    if (updates.created_at && updates.created_at !== current.created_at) {
      throw new Error('Bảo mật: Không được phép thay đổi thời điểm khởi tạo (created_at).');
    }

    // Security Test 5: Teacher cannot change approved_at, approved_by
    if (
      (updates.approved_at !== undefined || updates.approved_by !== undefined) &&
      callerProfile.role !== 'ADMIN' &&
      callerProfile.role !== 'SCHOOL_ADMIN'
    ) {
      throw new Error('Bảo mật: Bạn không có quyền can thiệp thông tin người duyệt hoặc thời gian duyệt.');
    }

    // Security Check: URL validation
    if (updates.resource_url !== undefined) {
      if (!updates.resource_url || typeof updates.resource_url !== 'string') {
        throw new Error('Đường dẫn tài nguyên không được để trống.');
      }
      const cleanUrl = updates.resource_url.trim();
      if (!cleanUrl.startsWith('http://') && !cleanUrl.startsWith('https://')) {
        throw new Error('Đường dẫn tài nguyên không hợp lệ. Phải bắt đầu bằng http:// hoặc https://');
      }
      if (cleanUrl.toLowerCase().includes('javascript:') || cleanUrl.toLowerCase().includes('data:') || cleanUrl.toLowerCase().includes('vbscript:')) {
        throw new Error('Bảo mật: Phát hiện giao thức nguy hiểm trong URL tài nguyên.');
      }
    }

    // Security Test 8 & Workflow Tampering: Status change guards
    if (updates.status !== undefined) {
      if (callerProfile.role === 'TEACHER') {
        if (updates.status === 'approved' || updates.status === 'pending_school_approval' || updates.status === 'subject_leader_approved') {
          throw new Error('Bảo mật: Giáo viên không có quyền tự duyệt bài hoặc can thiệp trạng thái phê duyệt.');
        }
        if (updates.status !== 'draft' && updates.status !== 'submitted') {
          throw new Error('Bảo mật: Giáo viên không có quyền tự đổi trạng thái tài nguyên thành: ' + updates.status);
        }
        if (updates.status === 'submitted' && current.status !== 'draft' && current.status !== 'revision_required') {
          throw new Error('Chỉ có thể nộp duyệt tài nguyên đang ở trạng thái Nháp hoặc Cần chỉnh sửa.');
        }
      } else if (callerProfile.role === 'SUBJECT_LEADER' || callerProfile.role === 'VICE_SUBJECT_LEADER') {
        if (updates.status === 'approved') {
          throw new Error('Bảo mật: Tổ trưởng chuyên môn không có thẩm quyền phê duyệt cấp trường (approved).');
        }
      }
    }

    // Section 18: If approved, teacher cannot edit without re-drafting
    if (current.status === 'approved' && callerProfile.role === 'TEACHER') {
      throw new Error('Bảo mật & RLS: Tài nguyên đã được duyệt chính thức, giáo viên không có quyền chỉnh sửa. Vui lòng liên hệ Tổ trưởng.');
    }

    // Section 8 & 59: Guarantee updated_at is always updated by server time (now > created_at)
    // Add small delay simulation if updated in same millisecond
    const nowIso = new Date().toISOString();

    const updatedResource: Resource = {
      ...current,
      ...updates,
      id: current.id,
      owner_id: current.owner_id, // Immutable
      created_at: current.created_at, // Immutable
      updated_at: nowIso, // Trigger: NEW.updated_at = now()
    };

    if (updates.status === 'submitted' && current.status !== 'submitted') {
      updatedResource.submitted_at = nowIso;

      // 1. Append Approval History
      this.approvalHistory.unshift({
        id: 'ah-' + Date.now(),
        resource_id: current.id,
        actor_id: callerProfile.id,
        action: current.status === 'revision_required' ? 'resubmit' : 'submit',
        previous_status: current.status,
        new_status: 'submitted',
        comment: 'Gửi thẩm định duyệt tài nguyên.',
        created_at: nowIso,
      });

      // 2. Notify Subject Leader(s)
      const targetDept = updatedResource.department_id || callerProfile.department_id;
      let leaders = this.profiles.filter(
        (p) =>
          (p.role === 'SUBJECT_LEADER' || p.role === 'VICE_SUBJECT_LEADER') &&
          (!targetDept || p.department_id === targetDept)
      );
      if (leaders.length === 0) {
        leaders = this.profiles.filter(
          (p) => p.role === 'SUBJECT_LEADER' || p.role === 'VICE_SUBJECT_LEADER'
        );
      }
      const demoLeader =
        DEMO_ACCOUNTS.find((a) => a.role === 'SUBJECT_LEADER' && (!targetDept || a.department_id === targetDept)) ||
        DEMO_ACCOUNTS.find((a) => a.role === 'SUBJECT_LEADER');
      if (demoLeader && !leaders.some((l) => l.id === demoLeader.id)) {
        leaders.push(demoLeader as any);
      }

      for (const leader of leaders) {
        this.createNotification(
          leader.id,
          callerProfile.id,
          current.id,
          'RESOURCE_SUBMITTED',
          'Tài nguyên mới chờ thẩm định',
          `Giáo viên ${callerProfile.full_name} đã nộp tài nguyên "${updatedResource.title}" chờ bạn thẩm định chuyên môn.`,
          { resource_id: current.id }
        );
      }
    }
    if (updates.status === 'approved' && current.status !== 'approved') {
      updatedResource.approved_at = nowIso;
      updatedResource.approved_by = callerProfile.id;
    }
    if (updates.status === 'archived' && current.status !== 'archived') {
      updatedResource.archived_at = nowIso;
      updatedResource.archived_by = callerProfile.id;
    }

    this.resources[index] = updatedResource;
    this.saveToStorage();

    const actionType: ActivityLog['action'] =
      updates.status === 'submitted'
        ? 'SUBMIT'
        : updates.status === 'archived'
        ? 'ARCHIVE_RESOURCE'
        : 'UPDATE_RESOURCE';

    this.logActivity(callerProfile.id, actionType, 'resource', current.id, {
      title: updatedResource.title,
      status: updatedResource.status,
    });

    return this.attachResourceRelations(updatedResource);
  }

  /**
   * Delete resource with RLS checks (Section 19, 21, 53)
   */
  public deleteResource(id: string, callerProfile: Profile | null): void {
    if (!callerProfile) throw new Error('Chưa đăng nhập');
    const index = this.resources.findIndex((r) => r.id === id);
    if (index === -1) throw new Error('Không tìm thấy tài nguyên');

    const current = this.resources[index];

    // Security Test 2: Teacher A cannot delete Teacher B's resource
    if (callerProfile.role !== 'ADMIN' && current.owner_id !== callerProfile.id) {
      throw new Error('RLS: Bạn không có quyền xóa tài nguyên của giáo viên khác.');
    }

    // Section 19: Cannot delete if approved or archived (unless ADMIN)
    if (callerProfile.role !== 'ADMIN' && (current.status === 'approved' || current.status === 'archived')) {
      throw new Error('Không thể xóa tài nguyên đã được duyệt hoặc đã lưu trữ. Hãy sử dụng chức năng Lưu trữ.');
    }

    this.resources.splice(index, 1);
    this.saveToStorage();

    this.logActivity(
      callerProfile.id,
      'DELETE_RESOURCE',
      'resource',
      current.id,
      {
        title: current.title,
        owner_id: current.owner_id,
        deleted_by_admin: callerProfile.role === 'ADMIN',
      },
      callerProfile.role === 'ADMIN'
        ? `Quản trị viên ${callerProfile.full_name} đã xóa vĩnh viễn tài nguyên số "${current.title}"`
        : `Giáo viên ${callerProfile.full_name} đã xóa bản nháp tài nguyên "${current.title}"`
    );
  }

  /**
   * Batch delete multiple resources (ADMIN only)
   */
  public batchDeleteResources(ids: string[], callerProfile: Profile | null): { deletedCount: number } {
    if (!callerProfile) throw new Error('Chưa đăng nhập');
    if (callerProfile.role !== 'ADMIN') {
      throw new Error('Chỉ Quản trị viên (ADMIN) mới có quyền xóa hàng loạt tài nguyên.');
    }
    let count = 0;
    for (const id of ids) {
      const idx = this.resources.findIndex((r) => r.id === id);
      if (idx !== -1) {
        const item = this.resources[idx];
        this.resources.splice(idx, 1);
        count++;
        this.logActivity(
          callerProfile.id,
          'DELETE_RESOURCE',
          'resource',
          item.id,
          { title: item.title, batch: true },
          `Quản trị viên ${callerProfile.full_name} đã xóa tài nguyên "${item.title}" trong đợt dọn dẹp hàng loạt`
        );
      }
    }
    if (count > 0) {
      this.saveToStorage();
    }
    return { deletedCount: count };
  }

  // --- WORKFLOW 3-TIER APPROVAL TRANSACTIONS (Giáo viên -> Tổ trưởng -> BGH) ---

  /**
   * Step 1: Teacher submits resource for approval
   */
  public submitResource(id: string, comment: string | undefined, callerProfile: Profile | null): Resource {
    if (!callerProfile) throw new Error('Chưa đăng nhập');
    const index = this.resources.findIndex((r) => r.id === id);
    if (index === -1) throw new Error('Không tìm thấy tài nguyên.');

    const res = this.resources[index];
    if (res.owner_id !== callerProfile.id && callerProfile.role !== 'ADMIN') {
      throw new Error('RLS: Bạn chỉ có thể gửi duyệt tài nguyên của chính mình.');
    }
    if (res.status !== 'draft' && res.status !== 'revision_required') {
      throw new Error('Chỉ có thể gửi duyệt tài nguyên đang ở trạng thái Nháp hoặc Cần chỉnh sửa.');
    }

    const prevStatus = res.status;
    const nowIso = new Date().toISOString();

    res.status = 'submitted';
    res.submitted_at = nowIso;
    res.updated_at = nowIso;
    res.rejection_reason = null;

    // 1. Append Approval History
    const histId = 'ah-' + Date.now();
    this.approvalHistory.unshift({
      id: histId,
      resource_id: res.id,
      actor_id: callerProfile.id,
      action: 'submit',
      previous_status: prevStatus,
      new_status: 'submitted',
      comment: comment?.trim() || 'Gửi thẩm định duyệt tài nguyên.',
      created_at: nowIso,
    });

    // 2. Activity Log
    this.logActivity(
      callerProfile.id,
      'SUBMIT',
      'RESOURCE',
      res.id,
      {
        resource_id: res.id,
        title: res.title,
        previous_status: prevStatus,
        new_status: 'submitted',
      },
      `Đã gửi duyệt tài nguyên "${res.title}"`
    );

    // 3. Notify Subject Leader(s) of department (or all subject leaders in system)
    const targetDept = res.department_id || callerProfile.department_id;
    let leaders = this.profiles.filter(
      (p) =>
        (p.role === 'SUBJECT_LEADER' || p.role === 'VICE_SUBJECT_LEADER') &&
        (!targetDept || p.department_id === targetDept)
    );
    if (leaders.length === 0) {
      leaders = this.profiles.filter(
        (p) => p.role === 'SUBJECT_LEADER' || p.role === 'VICE_SUBJECT_LEADER'
      );
    }
    const demoLeader =
      DEMO_ACCOUNTS.find((a) => a.role === 'SUBJECT_LEADER' && (!targetDept || a.department_id === targetDept)) ||
      DEMO_ACCOUNTS.find((a) => a.role === 'SUBJECT_LEADER');
    if (demoLeader && !leaders.some((l) => l.id === demoLeader.id)) {
      leaders.push(demoLeader as any);
    }

    for (const leader of leaders) {
      this.createNotification(
        leader.id,
        callerProfile.id,
        res.id,
        'RESOURCE_SUBMITTED',
        'Tài nguyên mới chờ thẩm định',
        `Giáo viên ${callerProfile.full_name} đã nộp tài nguyên "${res.title}" chờ bạn thẩm định chuyên môn.`,
        { resource_id: res.id }
      );
    }

    this.saveToStorage();
    return this.attachResourceRelations(res);
  }

  /**
   * Step 2a: Subject Leader approves -> moves to pending_school_approval
   */
  public subjectLeaderApprove(id: string, comment: string | undefined, callerProfile: Profile | null): Resource {
    if (!callerProfile) throw new Error('Chưa đăng nhập');
    const index = this.resources.findIndex((r) => r.id === id);
    if (index === -1) throw new Error('Không tìm thấy tài nguyên.');

    const res = this.resources[index];
    const userDepts = getUserDepartmentIds(callerProfile);
    const isGlobal = callerProfile.role === 'ADMIN' || callerProfile.role === 'SCHOOL_ADMIN';
    const isResourceMatch = isResourceInDepartments(res, userDepts, this.profiles, this.departments);
    const isVP = callerProfile.role === 'VICE_PRINCIPAL' && isResourceMatch;
    const isLeaderInDept =
      (callerProfile.role === 'SUBJECT_LEADER' || callerProfile.role === 'VICE_SUBJECT_LEADER') &&
      isResourceMatch;

    if (!isGlobal && !isVP && !isLeaderInDept) {
      throw new Error('Chỉ Tổ trưởng, Tổ phó của tổ chuyên môn này, Phó hiệu trưởng phụ trách hoặc Ban Giám hiệu mới có thẩm quyền thẩm định tài nguyên.');
    }

    if (callerProfile.role !== 'ADMIN' && res.status !== 'submitted') {
      throw new Error('Chỉ có thể thẩm định tài nguyên đang ở trạng thái Chờ duyệt (submitted).');
    }

    const prevStatus = res.status;
    const nowIso = new Date().toISOString();

    res.status = 'pending_school_approval';
    res.subject_leader_reviewed_at = nowIso;
    res.subject_leader_reviewed_by = callerProfile.id;
    res.updated_at = nowIso;

    // 1. Append Approval History
    this.approvalHistory.unshift({
      id: 'ah-' + Date.now(),
      resource_id: res.id,
      actor_id: callerProfile.id,
      action: 'subject_leader_approve',
      previous_status: prevStatus,
      new_status: 'pending_school_approval',
      comment: comment?.trim() || 'Tổ trưởng đã thẩm định đạt yêu cầu, chuyển BGH phê duyệt.',
      created_at: nowIso,
    });

    // 2. Activity Log
    this.logActivity(
      callerProfile.id,
      'APPROVE',
      'RESOURCE',
      res.id,
      {
        resource_id: res.id,
        title: res.title,
        previous_status: prevStatus,
        new_status: 'pending_school_approval',
      },
      `Tổ trưởng thẩm định đạt yêu cầu và chuyển BGH phê duyệt tài nguyên "${res.title}"`
    );

    // 3. Notify Teacher (Owner)
    if (res.owner_id !== callerProfile.id) {
      this.createNotification(
        res.owner_id,
        callerProfile.id,
        res.id,
        'RESOURCE_SUBJECT_LEADER_APPROVED',
        'Tổ trưởng đã thẩm định tài nguyên',
        `Tài nguyên "${res.title}" của thầy/cô đã được Tổ trưởng thông qua và chuyển tiếp lên Ban Giám hiệu phê duyệt.${
          comment ? ` Ý kiến: "${comment}"` : ''
        }`,
        { resource_id: res.id }
      );
    }

    // 4. Notify School Admins & BGH (Hiệu trưởng, Phó Hiệu trưởng, Quản trị viên)
    const schoolAdmins = this.profiles.filter(
      (p) =>
        (p.role === 'SCHOOL_ADMIN' || p.role === 'VICE_PRINCIPAL' || p.role === 'ADMIN') &&
        p.id !== callerProfile.id
    );

    const bghRecipientIds = new Set<string>();
    schoolAdmins.forEach((sa) => bghRecipientIds.add(sa.id));
    // Ensure all demo accounts in BGH receive notification as well
    DEMO_ACCOUNTS.filter(
      (a) =>
        (a.role === 'SCHOOL_ADMIN' || a.role === 'VICE_PRINCIPAL' || a.role === 'ADMIN') &&
        a.id !== callerProfile.id
    ).forEach((a) => bghRecipientIds.add(a.id));

    bghRecipientIds.forEach((recipientId) => {
      this.createNotification(
        recipientId,
        callerProfile.id,
        res.id,
        'RESOURCE_PENDING_SCHOOL_APPROVAL',
        'Tài nguyên mới chờ BGH phê duyệt',
        `Tổ trưởng đã thông qua tài nguyên "${res.title}". Kính chuyển Ban Giám hiệu phê duyệt chính thức.`,
        { resource_id: res.id }
      );
    });

    this.saveToStorage();
    return this.attachResourceRelations(res);
  }

  /**
   * Step 2b: Subject Leader requests revision
   */
  public subjectLeaderRevision(id: string, comment: string, callerProfile: Profile | null): Resource {
    if (!callerProfile) throw new Error('Chưa đăng nhập');
    const index = this.resources.findIndex((r) => r.id === id);
    if (index === -1) throw new Error('Không tìm thấy tài nguyên.');

    const res = this.resources[index];
    const userDepts = getUserDepartmentIds(callerProfile);
    const isGlobal = callerProfile.role === 'ADMIN' || callerProfile.role === 'SCHOOL_ADMIN';
    const isResourceMatch = isResourceInDepartments(res, userDepts, this.profiles, this.departments);
    const isVP = callerProfile.role === 'VICE_PRINCIPAL' && isResourceMatch;
    const isLeaderInDept =
      (callerProfile.role === 'SUBJECT_LEADER' || callerProfile.role === 'VICE_SUBJECT_LEADER') &&
      isResourceMatch;

    if (!isGlobal && !isVP && !isLeaderInDept) {
      throw new Error('Chỉ Tổ trưởng, Tổ phó của tổ chuyên môn này, Phó hiệu trưởng phụ trách hoặc Ban Giám hiệu mới có thẩm quyền yêu cầu chỉnh sửa.');
    }

    if (callerProfile.role !== 'ADMIN' && res.status !== 'submitted') {
      throw new Error('Chỉ có thể yêu cầu chỉnh sửa tài nguyên đang ở trạng thái Chờ duyệt (submitted).');
    }

    const prevStatus = res.status;
    const nowIso = new Date().toISOString();

    res.status = 'revision_required';
    res.rejection_reason = comment.trim();
    res.subject_leader_reviewed_at = nowIso;
    res.subject_leader_reviewed_by = callerProfile.id;
    res.updated_at = nowIso;

    // 1. History
    this.approvalHistory.unshift({
      id: 'ah-' + Date.now(),
      resource_id: res.id,
      actor_id: callerProfile.id,
      action: 'request_revision',
      previous_status: prevStatus,
      new_status: 'revision_required',
      comment: comment.trim(),
      created_at: nowIso,
    });

    // 2. Activity Log
    this.logActivity(
      callerProfile.id,
      'REQUEST_REVISION',
      'RESOURCE',
      res.id,
      {
        resource_id: res.id,
        title: res.title,
        reason: comment.trim(),
      },
      `Tổ trưởng yêu cầu chỉnh sửa tài nguyên "${res.title}": ${comment.trim()}`
    );

    // 3. Notify Teacher
    this.createNotification(
      res.owner_id,
      callerProfile.id,
      res.id,
      'RESOURCE_SUBJECT_LEADER_REVISION',
      'Yêu cầu hoàn thiện chỉnh sửa tài nguyên',
      `Tổ trưởng yêu cầu chỉnh sửa tài nguyên "${res.title}". Góp ý: "${comment.trim()}"`,
      { resource_id: res.id }
    );

    this.saveToStorage();
    return this.attachResourceRelations(res);
  }

  /**
   * Step 2c: Subject Leader rejects
   */
  public subjectLeaderReject(id: string, comment: string, callerProfile: Profile | null): Resource {
    if (!callerProfile) throw new Error('Chưa đăng nhập');
    const index = this.resources.findIndex((r) => r.id === id);
    if (index === -1) throw new Error('Không tìm thấy tài nguyên.');

    const res = this.resources[index];
    const userDepts = getUserDepartmentIds(callerProfile);
    const isGlobal = callerProfile.role === 'ADMIN' || callerProfile.role === 'SCHOOL_ADMIN';
    const isResourceMatch = isResourceInDepartments(res, userDepts, this.profiles, this.departments);
    const isVP = callerProfile.role === 'VICE_PRINCIPAL' && isResourceMatch;
    const isLeaderInDept =
      (callerProfile.role === 'SUBJECT_LEADER' || callerProfile.role === 'VICE_SUBJECT_LEADER') &&
      isResourceMatch;

    if (!isGlobal && !isVP && !isLeaderInDept) {
      throw new Error('Chỉ Tổ trưởng, Tổ phó của tổ chuyên môn này, Phó hiệu trưởng phụ trách hoặc Ban Giám hiệu mới có quyền từ chối duyệt.');
    }

    if (callerProfile.role !== 'ADMIN' && res.status !== 'submitted') {
      throw new Error('Chỉ có thể từ chối tài nguyên đang ở trạng thái Chờ duyệt (submitted).');
    }

    const prevStatus = res.status;
    const nowIso = new Date().toISOString();

    res.status = 'rejected_by_subject_leader';
    res.rejection_reason = comment.trim();
    res.subject_leader_reviewed_at = nowIso;
    res.subject_leader_reviewed_by = callerProfile.id;
    res.updated_at = nowIso;

    // 1. History
    this.approvalHistory.unshift({
      id: 'ah-' + Date.now(),
      resource_id: res.id,
      actor_id: callerProfile.id,
      action: 'subject_leader_reject',
      previous_status: prevStatus,
      new_status: 'rejected_by_subject_leader',
      comment: comment.trim(),
      created_at: nowIso,
    });

    // 2. Activity Log
    this.logActivity(
      callerProfile.id,
      'REJECT',
      'RESOURCE',
      res.id,
      {
        resource_id: res.id,
        title: res.title,
        reason: comment.trim(),
      },
      `Tổ trưởng từ chối duyệt tài nguyên "${res.title}": ${comment.trim()}`
    );

    // 3. Notify Teacher
    this.createNotification(
      res.owner_id,
      callerProfile.id,
      res.id,
      'RESOURCE_SUBJECT_LEADER_REJECTED',
      'Tài nguyên bị Tổ trưởng từ chối',
      `Tài nguyên "${res.title}" không được thông qua. Lý do: "${comment.trim()}"`,
      { resource_id: res.id }
    );

    this.saveToStorage();
    return this.attachResourceRelations(res);
  }

  /**
   * Step 3a: School Admin (BGH) officially approves
   */
  public schoolApprove(id: string, comment: string | undefined, callerProfile: Profile | null): Resource {
    if (!callerProfile) throw new Error('Chưa đăng nhập');
    const index = this.resources.findIndex((r) => r.id === id);
    if (index === -1) throw new Error('Không tìm thấy tài nguyên.');

    const res = this.resources[index];
    if (callerProfile.role !== 'SCHOOL_ADMIN' && callerProfile.role !== 'VICE_PRINCIPAL' && callerProfile.role !== 'ADMIN') {
      throw new Error('Chỉ Hiệu trưởng, Phó hiệu trưởng hoặc Quản trị viên mới có quyền phê duyệt cấp trường.');
    }

    // Phó hiệu trưởng có thể ở trong nhiều tổ để duyệt sản phẩm:
    // Kiểm tra nếu Phó hiệu trưởng được phân công theo tổ
    if (callerProfile.role === 'VICE_PRINCIPAL') {
      const userDepts = getUserDepartmentIds(callerProfile);
      if (!isResourceInDepartments(res, userDepts, this.profiles, this.departments)) {
        throw new Error('RLS: Phó hiệu trưởng chỉ có thẩm quyền phê duyệt sản phẩm thuộc các tổ chuyên môn được phân công phụ trách.');
      }
    }
    // Hiệu trưởng (SCHOOL_ADMIN) và ADMIN có thể duyệt tài nguyên của bất kỳ tổ nào

    if (callerProfile.role !== 'ADMIN' && res.status !== 'pending_school_approval' && res.status !== 'submitted') {
      throw new Error('Chỉ có thể phê duyệt cấp trường khi tài nguyên đang ở trạng thái Chờ BGH phê duyệt hoặc Chờ duyệt.');
    }

    const prevStatus = res.status;
    const nowIso = new Date().toISOString();

    res.status = 'approved';
    res.approved_at = nowIso;
    res.approved_by = callerProfile.id;
    res.school_reviewed_at = nowIso;
    res.school_reviewed_by = callerProfile.id;
    res.updated_at = nowIso;
    res.rejection_reason = null;

    // 1. History
    this.approvalHistory.unshift({
      id: 'ah-' + Date.now(),
      resource_id: res.id,
      actor_id: callerProfile.id,
      action: 'school_approve',
      previous_status: prevStatus,
      new_status: 'approved',
      comment: comment?.trim() || 'Ban Giám hiệu phê duyệt chính thức đưa vào kho dùng chung.',
      created_at: nowIso,
    });

    // 2. Activity Log
    this.logActivity(
      callerProfile.id,
      'APPROVE',
      'RESOURCE',
      res.id,
      {
        resource_id: res.id,
        title: res.title,
        status: 'approved',
      },
      `Ban Giám hiệu đã phê duyệt chính thức tài nguyên "${res.title}"`
    );

    // 3. Notify Teacher
    this.createNotification(
      res.owner_id,
      callerProfile.id,
      res.id,
      'RESOURCE_SCHOOL_APPROVED',
      'Tài nguyên đã được BGH phê duyệt!',
      `Chúc mừng! Tài nguyên "${res.title}" đã được Ban Giám hiệu phê duyệt đưa vào kho tài nguyên số của nhà trường.${
        comment ? ` Ghi chú: "${comment}"` : ''
      }`,
      { resource_id: res.id }
    );

    this.saveToStorage();
    return this.attachResourceRelations(res);
  }

  /**
   * Step 3b: School Admin (BGH) requests revision
   */
  public schoolRevision(id: string, comment: string, callerProfile: Profile | null): Resource {
    if (!callerProfile) throw new Error('Chưa đăng nhập');
    const index = this.resources.findIndex((r) => r.id === id);
    if (index === -1) throw new Error('Không tìm thấy tài nguyên.');

    const res = this.resources[index];
    if (callerProfile.role !== 'SCHOOL_ADMIN' && callerProfile.role !== 'VICE_PRINCIPAL' && callerProfile.role !== 'ADMIN') {
      throw new Error('Chỉ Hiệu trưởng hoặc Phó hiệu trưởng mới có quyền yêu cầu chỉnh sửa.');
    }

    if (callerProfile.role === 'VICE_PRINCIPAL') {
      const userDepts = getUserDepartmentIds(callerProfile);
      if (!isResourceInDepartments(res, userDepts, this.profiles, this.departments)) {
        throw new Error('RLS: Phó hiệu trưởng chỉ có thẩm quyền yêu cầu chỉnh sửa sản phẩm thuộc các tổ chuyên môn được phân công phụ trách.');
      }
    }

    if (callerProfile.role !== 'ADMIN' && res.status !== 'pending_school_approval' && res.status !== 'submitted') {
      throw new Error('Chỉ có thể yêu cầu chỉnh sửa tài nguyên đang ở trạng thái Chờ BGH phê duyệt hoặc Chờ duyệt.');
    }

    const prevStatus = res.status;
    const nowIso = new Date().toISOString();

    res.status = 'revision_required';
    res.rejection_reason = comment.trim();
    res.school_reviewed_at = nowIso;
    res.school_reviewed_by = callerProfile.id;
    res.updated_at = nowIso;

    // 1. History
    this.approvalHistory.unshift({
      id: 'ah-' + Date.now(),
      resource_id: res.id,
      actor_id: callerProfile.id,
      action: 'request_revision',
      previous_status: prevStatus,
      new_status: 'revision_required',
      comment: comment.trim(),
      created_at: nowIso,
    });

    // 2. Activity Log
    this.logActivity(
      callerProfile.id,
      'REQUEST_REVISION',
      'RESOURCE',
      res.id,
      {
        resource_id: res.id,
        title: res.title,
        reason: comment.trim(),
      },
      `Ban Giám hiệu yêu cầu chỉnh sửa tài nguyên "${res.title}": ${comment.trim()}`
    );

    // 3. Notify Teacher
    this.createNotification(
      res.owner_id,
      callerProfile.id,
      res.id,
      'RESOURCE_SCHOOL_REVISION',
      'Ban Giám hiệu yêu cầu hoàn thiện tài nguyên',
      `Ban Giám hiệu yêu cầu hoàn thiện lại tài nguyên "${res.title}". Góp ý: "${comment.trim()}"`,
      { resource_id: res.id }
    );

    this.saveToStorage();
    return this.attachResourceRelations(res);
  }

  /**
   * Step 3c: School Admin (BGH) rejects
   */
  public schoolReject(id: string, comment: string, callerProfile: Profile | null): Resource {
    if (!callerProfile) throw new Error('Chưa đăng nhập');
    const index = this.resources.findIndex((r) => r.id === id);
    if (index === -1) throw new Error('Không tìm thấy tài nguyên.');

    const res = this.resources[index];
    if (callerProfile.role !== 'SCHOOL_ADMIN' && callerProfile.role !== 'VICE_PRINCIPAL' && callerProfile.role !== 'ADMIN') {
      throw new Error('Chỉ Hiệu trưởng hoặc Phó hiệu trưởng mới có quyền từ chối phê duyệt.');
    }

    if (callerProfile.role === 'VICE_PRINCIPAL') {
      const userDepts = getUserDepartmentIds(callerProfile);
      if (!isResourceInDepartments(res, userDepts, this.profiles, this.departments)) {
        throw new Error('RLS: Phó hiệu trưởng chỉ có thẩm quyền từ chối phê duyệt sản phẩm thuộc các tổ chuyên môn được phân công phụ trách.');
      }
    }

    if (callerProfile.role !== 'ADMIN' && res.status !== 'pending_school_approval' && res.status !== 'submitted') {
      throw new Error('Chỉ có thể từ chối tài nguyên đang ở trạng thái Chờ BGH phê duyệt hoặc Chờ duyệt.');
    }

    const prevStatus = res.status;
    const nowIso = new Date().toISOString();

    res.status = 'rejected_by_school';
    res.rejection_reason = comment.trim();
    res.school_reviewed_at = nowIso;
    res.school_reviewed_by = callerProfile.id;
    res.updated_at = nowIso;

    // 1. History
    this.approvalHistory.unshift({
      id: 'ah-' + Date.now(),
      resource_id: res.id,
      actor_id: callerProfile.id,
      action: 'school_reject',
      previous_status: prevStatus,
      new_status: 'rejected_by_school',
      comment: comment.trim(),
      created_at: nowIso,
    });

    // 2. Activity Log
    this.logActivity(
      callerProfile.id,
      'REJECT',
      'RESOURCE',
      res.id,
      {
        resource_id: res.id,
        title: res.title,
        reason: comment.trim(),
      },
      `Ban Giám hiệu từ chối phê duyệt tài nguyên "${res.title}": ${comment.trim()}`
    );

    // 3. Notify Teacher
    this.createNotification(
      res.owner_id,
      callerProfile.id,
      res.id,
      'RESOURCE_SCHOOL_REJECTED',
      'Ban Giám hiệu từ chối phê duyệt tài nguyên',
      `Tài nguyên "${res.title}" không được Ban Giám hiệu phê duyệt. Lý do: "${comment.trim()}"`,
      { resource_id: res.id }
    );

    this.saveToStorage();
    return this.attachResourceRelations(res);
  }

  /**
   * Get basic resource statistics for Dashboard (Section 33 & 34)
   */
  public getResourceStats(callerProfile: Profile | null) {
    if (!callerProfile) throw new Error('Chưa đăng nhập');

    const myResources = this.resources.filter((r) => r.owner_id === callerProfile.id);
    const visibleResources = this.getResources(callerProfile, { pageSize: 9999 }).data;

    const myStats = {
      total: myResources.length,
      draft: myResources.filter((r) => r.status === 'draft').length,
      submitted: myResources.filter((r) => r.status === 'submitted').length,
      approved: myResources.filter((r) => r.status === 'approved').length,
      rejected: myResources.filter((r) => r.status === 'rejected').length,
      archived: myResources.filter((r) => r.status === 'archived').length,
    };

    // By Resource Type count
    const byType: Record<string, number> = {};
    visibleResources.forEach((r) => {
      byType[r.resource_type] = (byType[r.resource_type] || 0) + 1;
    });

    // By Subject count
    const bySubject: Record<string, number> = {};
    visibleResources.forEach((r) => {
      const sub = this.subjects.find((s) => s.id === r.subject_id);
      const name = sub ? sub.name : 'Khác';
      bySubject[name] = (bySubject[name] || 0) + 1;
    });

    return {
      myStats,
      allTotal: visibleResources.length,
      byType,
      bySubject,
    };
  }

  /**
   * Get all academic years with resource counts
   */
  public getAcademicYears(): AcademicYear[] {
    return this.academicYears
      .map((ay) => {
        const count = this.resources.filter(
          (r) => r.academic_year_id === ay.id || r.school_year === ay.name
        ).length;
        return {
          ...ay,
          resource_count: count,
        };
      })
      .sort((a, b) => b.name.localeCompare(a.name));
  }

  public createAcademicYear(
    payload: { name: string; start_date?: string; end_date?: string; is_active?: boolean },
    callerProfile: Profile | null
  ): AcademicYear {
    if (!callerProfile) throw new Error('Chưa đăng nhập');
    if (callerProfile.role !== 'ADMIN' && callerProfile.role !== 'SCHOOL_ADMIN' && callerProfile.role !== 'VICE_PRINCIPAL') {
      throw new Error('Chỉ Quản trị viên (ADMIN) hoặc Ban Giám hiệu mới có quyền thêm năm học.');
    }

    const trimmedName = payload.name.trim();
    if (!trimmedName) throw new Error('Tên năm học không được để trống.');

    const exists = this.academicYears.some((ay) => ay.name.toLowerCase() === trimmedName.toLowerCase());
    if (exists) throw new Error(`Năm học "${trimmedName}" đã tồn tại trong hệ thống.`);

    const nowIso = new Date().toISOString();
    const id = 'ay-' + trimmedName.replace(/[^a-zA-Z0-9]/g, '-').toLowerCase();

    // Default dates if omitted: e.g. 2026-2027 => 2026-08-01 to 2027-07-31
    let startDate = payload.start_date;
    let endDate = payload.end_date;
    if (!startDate || !endDate) {
      const match = trimmedName.match(/(\d{4})[^\d]+(\d{4})/);
      if (match) {
        if (!startDate) startDate = `${match[1]}-08-01`;
        if (!endDate) endDate = `${match[2]}-07-31`;
      } else {
        const currentYear = new Date().getFullYear();
        if (!startDate) startDate = `${currentYear}-08-01`;
        if (!endDate) endDate = `${currentYear + 1}-07-31`;
      }
    }

    // If new year is set to active, deactivate others
    if (payload.is_active) {
      this.academicYears.forEach((ay) => {
        ay.is_active = false;
      });
    }

    const newAY: AcademicYear = {
      id: this.academicYears.some((a) => a.id === id) ? `${id}-${Date.now().toString(36)}` : id,
      name: trimmedName,
      start_date: startDate,
      end_date: endDate,
      is_active: Boolean(payload.is_active),
      created_at: nowIso,
    };

    this.academicYears.push(newAY);
    this.saveToStorage();

    this.logActivity(
      callerProfile.id,
      'CREATE_ACADEMIC_YEAR' as any,
      'academic_year' as any,
      newAY.id,
      { name: newAY.name, is_active: newAY.is_active },
      `Tạo năm học mới "${newAY.name}" (${newAY.start_date} đến ${newAY.end_date})`
    );

    return { ...newAY, resource_count: 0 };
  }

  public updateAcademicYear(
    id: string,
    updates: { name?: string; start_date?: string; end_date?: string; is_active?: boolean },
    callerProfile: Profile | null
  ): AcademicYear {
    if (!callerProfile) throw new Error('Chưa đăng nhập');
    if (callerProfile.role !== 'ADMIN' && callerProfile.role !== 'SCHOOL_ADMIN' && callerProfile.role !== 'VICE_PRINCIPAL') {
      throw new Error('Chỉ Quản trị viên (ADMIN) hoặc Ban Giám hiệu mới có quyền sửa năm học.');
    }

    const idx = this.academicYears.findIndex((ay) => ay.id === id);
    if (idx === -1) throw new Error('Không tìm thấy năm học cần sửa.');

    const current = this.academicYears[idx];

    if (updates.name !== undefined) {
      const trimmedName = updates.name.trim();
      if (!trimmedName) throw new Error('Tên năm học không được để trống.');
      const dup = this.academicYears.some(
        (ay) => ay.id !== id && ay.name.toLowerCase() === trimmedName.toLowerCase()
      );
      if (dup) throw new Error(`Năm học "${trimmedName}" đã tồn tại.`);

      // Also update school_year in resources associated with old name
      const oldName = current.name;
      current.name = trimmedName;
      this.resources.forEach((r) => {
        if (r.academic_year_id === id || r.school_year === oldName) {
          r.school_year = trimmedName;
          r.academic_year_id = id;
        }
      });
    }

    if (updates.start_date !== undefined) current.start_date = updates.start_date;
    if (updates.end_date !== undefined) current.end_date = updates.end_date;

    if (updates.is_active !== undefined) {
      if (updates.is_active) {
        this.academicYears.forEach((ay) => {
          ay.is_active = false;
        });
      }
      current.is_active = updates.is_active;
    }

    this.academicYears[idx] = current;
    this.saveToStorage();

    this.logActivity(
      callerProfile.id,
      'UPDATE_ACADEMIC_YEAR' as any,
      'academic_year' as any,
      current.id,
      { name: current.name, is_active: current.is_active },
      `Cập nhật năm học "${current.name}"`
    );

    const count = this.resources.filter(
      (r) => r.academic_year_id === current.id || r.school_year === current.name
    ).length;
    return { ...current, resource_count: count };
  }

  public deleteAcademicYear(id: string, callerProfile: Profile | null): void {
    if (!callerProfile) throw new Error('Chưa đăng nhập');
    if (callerProfile.role !== 'ADMIN' && callerProfile.role !== 'SCHOOL_ADMIN' && callerProfile.role !== 'VICE_PRINCIPAL') {
      throw new Error('Chỉ Quản trị viên (ADMIN) hoặc Ban Giám hiệu mới có quyền xóa năm học.');
    }

    const idx = this.academicYears.findIndex((ay) => ay.id === id);
    if (idx === -1) throw new Error('Không tìm thấy năm học cần xóa.');

    const current = this.academicYears[idx];

    // Check for resources linked to this academic year
    const count = this.resources.filter(
      (r) => r.academic_year_id === id || r.school_year === current.name
    ).length;
    if (count > 0) {
      throw new Error(`Không thể xóa năm học "${current.name}" vì đang có ${count} tài nguyên số gắn liền.`);
    }

    this.academicYears.splice(idx, 1);
    this.saveToStorage();

    this.logActivity(
      callerProfile.id,
      'DELETE_ACADEMIC_YEAR' as any,
      'academic_year' as any,
      current.id,
      { name: current.name },
      `Đã xóa năm học "${current.name}"`
    );
  }

  public setActiveAcademicYear(id: string, callerProfile: Profile | null): AcademicYear {
    return this.updateAcademicYear(id, { is_active: true }, callerProfile);
  }

  /**
   * Get approval history records
   */
  public getApprovalHistory(resourceId?: string, callerProfile?: Profile | null): ApprovalHistory[] {
    let history = [...this.approvalHistory];

    if (resourceId) {
      history = history.filter((h) => h.resource_id === resourceId);
    }

    // Attach actor information
    return history
      .map((h) => {
        const actor = this.profiles.find((p) => p.id === h.actor_id);
        return {
          ...h,
          actor: actor
            ? {
                id: actor.id,
                full_name: actor.full_name,
                role: actor.role,
              }
            : null,
        };
      })
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }

  /**
   * Section 13-18: Comprehensive Dashboard & Statistics
   * Enforces strict RLS according to user's role:
   * - TEACHER: strictly limited to their own resources
   * - SUBJECT_LEADER: strictly limited to their department
   * - SCHOOL_ADMIN & ADMIN: school-wide overview
   */
  public getDashboardStatistics(
    callerProfile: Profile | null,
    filters: Partial<DashboardFilterParams> = {}
  ): DashboardData {
    if (!callerProfile) {
      throw new Error('Chưa đăng nhập');
    }

    const role = callerProfile.role;

    // 1. Enforce Role-Based RLS scoping
    let scoped = [...this.resources];
    const userDepts = getUserDepartmentIds(callerProfile);

    if (role === 'TEACHER') {
      // Các thành viên trong cùng tổ chỉ thấy tài nguyên trong tổ
      if (userDepts.length > 0) {
        scoped = scoped.filter((r) => r.owner_id === callerProfile.id || (r.department_id && userDepts.includes(r.department_id) && r.status === 'approved'));
      } else {
        scoped = scoped.filter((r) => r.owner_id === callerProfile.id);
      }
    } else if (role === 'SUBJECT_LEADER' || role === 'VICE_SUBJECT_LEADER') {
      scoped = scoped.filter((r) => r.owner_id === callerProfile.id || (r.department_id && userDepts.includes(r.department_id)));
    } else if (role === 'VICE_PRINCIPAL') {
      // Phó hiệu trưởng ở trong nhiều tổ
      if (userDepts.length > 0) {
        scoped = scoped.filter((r) => r.owner_id === callerProfile.id || (r.department_id && userDepts.includes(r.department_id)));
      }
    }
    // Hiệu trưởng (SCHOOL_ADMIN) và ADMIN thấy toàn bộ tài nguyên của bất kỳ tổ nào

    // 2. Apply Filters
    // 2.1 Academic Year
    if (filters.academicYear && filters.academicYear !== 'all') {
      const targetNorm = normalizeAcademicYear(filters.academicYear);
      scoped = scoped.filter(
        (r) =>
          r.school_year === filters.academicYear ||
          r.academic_year_id === filters.academicYear ||
          (r.school_year && normalizeAcademicYear(r.school_year) === targetNorm)
      );
    }

    // 2.2 Department Filter
    if (filters.departmentId && filters.departmentId !== 'all') {
      scoped = scoped.filter((r) => r.department_id === filters.departmentId || r.owner_id === callerProfile.id);
    }

    // 2.3 Teacher Filter
    if (filters.teacherId && filters.teacherId !== 'all') {
      scoped = scoped.filter((r) => r.owner_id === filters.teacherId);
    }

    // 2.4 Subject Filter
    if (filters.subjectId && filters.subjectId !== 'all') {
      scoped = scoped.filter((r) => r.subject_id === filters.subjectId);
    }

    // 2.5 Grade Filter
    if (filters.gradeId && filters.gradeId !== 'all') {
      scoped = scoped.filter((r) => r.grade_id === filters.gradeId);
    }

    // 2.6 Resource Type Filter
    if (filters.resourceType && filters.resourceType !== 'all') {
      scoped = scoped.filter((r) => r.resource_type === filters.resourceType);
    }

    // 2.7 Status Filter
    if (filters.status && filters.status !== 'all') {
      scoped = scoped.filter((r) => r.status === filters.status);
    }

    // 2.8 Time Range Filter
    const now = new Date();
    let fromDate: Date | null = null;
    let toDate: Date | null = null;

    const timeRange = filters.timeRange || 'academic_year';
    if (timeRange === 'today') {
      fromDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    } else if (timeRange === '7days') {
      fromDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    } else if (timeRange === '30days') {
      fromDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    } else if (timeRange === 'this_month') {
      fromDate = new Date(now.getFullYear(), now.getMonth(), 1);
    } else if (timeRange === 'last_month') {
      fromDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      toDate = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);
    } else if (timeRange === 'this_quarter') {
      const qMonth = Math.floor(now.getMonth() / 3) * 3;
      fromDate = new Date(now.getFullYear(), qMonth, 1);
    } else if (timeRange === '6months') {
      fromDate = new Date(now.getTime() - 180 * 24 * 60 * 60 * 1000);
    } else if (timeRange === 'this_year') {
      fromDate = new Date(now.getFullYear(), 0, 1);
    } else if (timeRange === 'academic_year') {
      if (filters.academicYear !== 'all') {
        const matchedYear =
          (filters.academicYear
            ? this.academicYears.find(
                (ay) => normalizeAcademicYear(ay.name) === normalizeAcademicYear(filters.academicYear!)
              )
            : null) ||
          this.academicYears.find((ay) => ay.is_active) ||
          this.academicYears[0];
        if (matchedYear) {
          fromDate = new Date(matchedYear.start_date);
          toDate = new Date(matchedYear.end_date);
          toDate.setHours(23, 59, 59, 999);
        }
      }
    } else if (timeRange === 'custom') {
      if (filters.startDate) fromDate = new Date(filters.startDate);
      if (filters.endDate) {
        toDate = new Date(filters.endDate);
        toDate.setHours(23, 59, 59, 999);
      }
    }

    const filtered = scoped.filter((r) => {
      const created = new Date(r.created_at);
      if (fromDate && created < fromDate) return false;
      if (toDate && created > toDate) return false;
      return true;
    });

    // 3. Compute KPI metrics
    const currentMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const approvedCount = filtered.filter((r) => r.status === 'approved').length;
    const pendingSubjectLeaderCount = filtered.filter((r) => r.status === 'submitted').length;
    const pendingSchoolCount = filtered.filter(
      (r) => r.status === 'pending_school_approval' || r.status === 'subject_leader_approved'
    ).length;
    const revisionCount = filtered.filter((r) => r.status === 'revision_required').length;
    const rejectedCount = filtered.filter(
      (r) =>
        r.status === 'rejected' ||
        r.status === 'rejected_by_subject_leader' ||
        r.status === 'rejected_by_school'
    ).length;
    const draftCount = filtered.filter((r) => r.status === 'draft').length;

    const createdThisMonth = filtered.filter((r) => new Date(r.created_at) >= currentMonthStart).length;
    const approvedThisMonth = filtered.filter(
      (r) => r.status === 'approved' && r.approved_at && new Date(r.approved_at) >= currentMonthStart
    ).length;

    const uniqueTeachers = new Set(filtered.map((r) => r.owner_id)).size;
    const uniqueDepartments = new Set(
      filtered.map((r) => r.department_id).filter(Boolean)
    ).size;

    // Personal metrics (Tài nguyên của tôi)
    const myResources = this.resources.filter((r) => {
      if (r.owner_id === callerProfile.id || r.teacher_id === callerProfile.id) return true;
      if (callerProfile.email) {
        const cEmail = callerProfile.email.toLowerCase().trim();
        const owner = this.profiles.find((p) => p.id === r.owner_id);
        if (owner && owner.email && owner.email.toLowerCase().trim() === cEmail) return true;
      }
      return false;
    });
    const myTotal = myResources.length;
    const myApproved = myResources.filter((r) => r.status === 'approved').length;
    const myPending = myResources.filter(
      (r) => r.status === 'submitted' || r.status === 'pending_school_approval' || r.status === 'subject_leader_approved'
    ).length;

    const kpis = {
      total: filtered.length,
      approved: approvedCount,
      pendingSubjectLeader: pendingSubjectLeaderCount,
      pendingSchool: pendingSchoolCount,
      revisionRequired: revisionCount,
      rejected: rejectedCount,
      draft: draftCount,
      createdThisMonth,
      approvedThisMonth,
      totalTeachers: uniqueTeachers,
      totalDepartments: uniqueDepartments,
      myTotal,
      myPending,
      myApproved,
    };

    // 4. Status Distribution (Donut Chart) - Only include statuses with count > 0
    const statusMeta: Record<string, { name: string; color: string }> = {
      approved: { name: 'Đã duyệt', color: '#10B981' },
      submitted: { name: 'Chờ Tổ trưởng duyệt', color: '#3B82F6' },
      pending_school_approval: { name: 'Chờ BGH duyệt', color: '#8B5CF6' },
      subject_leader_approved: { name: 'Chờ BGH duyệt', color: '#8B5CF6' },
      revision_required: { name: 'Yêu cầu chỉnh sửa', color: '#F97316' },
      draft: { name: 'Bản nháp', color: '#F59E0B' },
      rejected_by_subject_leader: { name: 'Tổ trưởng từ chối', color: '#EF4444' },
      rejected_by_school: { name: 'BGH từ chối', color: '#E11D48' },
      rejected: { name: 'Từ chối', color: '#EF4444' },
      archived: { name: 'Lưu trữ', color: '#64748B' },
    };

    const statusCounts: Record<string, number> = {};
    filtered.forEach((r) => {
      // Group pending_school_approval and subject_leader_approved together if preferred or separate
      statusCounts[r.status] = (statusCounts[r.status] || 0) + 1;
    });

    const statusDistribution = Object.entries(statusCounts)
      .filter(([_, count]) => count > 0)
      .map(([st, count]) => {
        const meta = statusMeta[st] || { name: st, color: '#94A3B8' };
        return {
          status: st as ResourceStatus,
          name: meta.name,
          count,
          percentage: filtered.length > 0 ? Math.round((count / filtered.length) * 100) : 0,
          color: meta.color,
        };
      })
      .sort((a, b) => b.count - a.count);

    // 5. Timeline Chart (7 days, 30 days or months)
    const timelineMap: Record<string, { label: string; created: number; approved: number }> = {};
    const daysToShow = timeRange === '7days' ? 7 : timeRange === 'today' ? 1 : 14;

    for (let i = daysToShow - 1; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const label = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
      timelineMap[key] = { label, created: 0, approved: 0 };
    }

    filtered.forEach((r) => {
      const cDate = new Date(r.created_at);
      const cKey = `${cDate.getFullYear()}-${String(cDate.getMonth() + 1).padStart(2, '0')}-${String(cDate.getDate()).padStart(2, '0')}`;
      if (timelineMap[cKey]) {
        timelineMap[cKey].created += 1;
      }
      if (r.approved_at) {
        const aDate = new Date(r.approved_at);
        const aKey = `${aDate.getFullYear()}-${String(aDate.getMonth() + 1).padStart(2, '0')}-${String(aDate.getDate()).padStart(2, '0')}`;
        if (timelineMap[aKey]) {
          timelineMap[aKey].approved += 1;
        }
      }
    });

    const timeline = Object.entries(timelineMap).map(([date, val]) => ({
      date,
      label: val.label,
      created: val.created,
      approved: val.approved,
    }));

    // 6. Department Stats (Section 6)
    const deptList =
      role === 'SUBJECT_LEADER' || role === 'VICE_SUBJECT_LEADER'
        ? this.departments.filter((d) => d.id === callerProfile.department_id)
        : this.departments;

    const departmentStats = deptList.map((d) => {
      const deptResources = filtered.filter((r) => r.department_id === d.id);
      return {
        id: d.id,
        name: d.name,
        total: deptResources.length,
        approved: deptResources.filter((r) => r.status === 'approved').length,
        pendingSchool: deptResources.filter(
          (r) => r.status === 'pending_school_approval' || r.status === 'subject_leader_approved'
        ).length,
        pendingSubjectLeader: deptResources.filter((r) => r.status === 'submitted').length,
        revision: deptResources.filter((r) => r.status === 'revision_required').length,
      };
    });

    // 7. Subject Stats (Section 7)
    const subjList =
      role === 'SUBJECT_LEADER' || role === 'VICE_SUBJECT_LEADER'
        ? this.subjects.filter((s) => s.department_id === callerProfile.department_id)
        : this.subjects;

    const subjectStats = subjList
      .map((s) => {
        const sResources = filtered.filter((r) => r.subject_id === s.id);
        return {
          id: s.id,
          name: s.name,
          total: sResources.length,
          approved: sResources.filter((r) => r.status === 'approved').length,
          pending: sResources.filter((r) =>
            ['submitted', 'pending_school_approval', 'subject_leader_approved'].includes(r.status)
          ).length,
        };
      })
      .sort((a, b) => b.total - a.total);

    // 8. Grade Stats (Section 8)
    const gradeStats = this.grades
      .map((g) => {
        const gResources = filtered.filter((r) => r.grade_id === g.id);
        return {
          id: g.id,
          name: g.name,
          total: gResources.length,
          approved: gResources.filter((r) => r.status === 'approved').length,
        };
      })
      .sort((a, b) => a.name.localeCompare(b.name));

    // 9. Resource Type Stats (Section 9)
    const typeCounts: Record<string, { total: number; approved: number }> = {};
    filtered.forEach((r) => {
      if (!typeCounts[r.resource_type]) {
        typeCounts[r.resource_type] = { total: 0, approved: 0 };
      }
      typeCounts[r.resource_type].total += 1;
      if (r.status === 'approved') {
        typeCounts[r.resource_type].approved += 1;
      }
    });

    const resourceTypeStats = Object.entries(typeCounts)
      .map(([name, val]) => ({
        name,
        total: val.total,
        approved: val.approved,
      }))
      .sort((a, b) => b.total - a.total);

    // 10. Teacher Statistics (Section 5) - ADMIN, SCHOOL_ADMIN, SUBJECT_LEADER
    let teacherStats: any[] = [];
    if (role !== 'TEACHER') {
      const eligibleProfiles =
        role === 'SUBJECT_LEADER' || role === 'VICE_SUBJECT_LEADER'
          ? this.profiles.filter((p) => {
              const pDepts = getUserDepartmentIds(p);
              const inLeaderDept =
                userDepts.length > 0
                  ? pDepts.some((dId) => userDepts.includes(dId))
                  : p.department_id === callerProfile.department_id;
              return (
                inLeaderDept &&
                (p.role === 'TEACHER' || p.role === 'VICE_SUBJECT_LEADER' || p.role === 'SUBJECT_LEADER')
              );
            })
          : this.profiles.filter(
              (p) => p.role === 'TEACHER' || p.role === 'SUBJECT_LEADER' || p.role === 'VICE_SUBJECT_LEADER'
            );

      teacherStats = eligibleProfiles
        .map((p) => {
          const tResources = filtered.filter((r) => r.owner_id === p.id);
          const dept = this.departments.find((d) => d.id === p.department_id);
          const subj = this.subjects.find((s) => s.id === p.subject_id);
          const approved = tResources.filter((r) => r.status === 'approved').length;
          const pendingSchool = tResources.filter(
            (r) => r.status === 'pending_school_approval' || r.status === 'subject_leader_approved'
          ).length;
          const pendingSubjectLeader = tResources.filter((r) => r.status === 'submitted').length;
          const revisionRequired = tResources.filter((r) => r.status === 'revision_required').length;
          const rejected = tResources.filter(
            (r) =>
              r.status === 'rejected' ||
              r.status === 'rejected_by_subject_leader' ||
              r.status === 'rejected_by_school'
          ).length;
          const draft = tResources.filter((r) => r.status === 'draft').length;
          return {
            id: p.id,
            name: p.full_name,
            email: p.email,
            departmentName: dept ? dept.name : '—',
            role: p.role,
            subjectName: subj ? subj.name : '—',
            total: tResources.length,
            approved,
            pending: pendingSchool + pendingSubjectLeader,
            pendingSchool,
            pendingSubjectLeader,
            revisionRequired,
            rejected,
            draft,
          };
        })
        .sort((a, b) => {
          if (b.total !== a.total) return b.total - a.total;
          return a.name.localeCompare(b.name, 'vi');
        });
    }

    // 11. Approval Processing Times (Section 12)
    const resourcesWithReviews = this.resources.filter(
      (r) => r.submitted_at && (r.subject_leader_reviewed_at || r.school_reviewed_at || r.approved_at)
    );

    let totalLeaderHours = 0;
    let countLeader = 0;
    let totalSchoolHours = 0;
    let countSchool = 0;
    let totalFullHours = 0;
    let countFull = 0;

    resourcesWithReviews.forEach((r) => {
      const subTime = new Date(r.submitted_at!).getTime();

      if (r.subject_leader_reviewed_at) {
        const leadTime = new Date(r.subject_leader_reviewed_at).getTime();
        const diffLead = Math.max(0, (leadTime - subTime) / (1000 * 60 * 60));
        totalLeaderHours += diffLead;
        countLeader++;

        if (r.school_reviewed_at) {
          const schTime = new Date(r.school_reviewed_at).getTime();
          const diffSch = Math.max(0, (schTime - leadTime) / (1000 * 60 * 60));
          totalSchoolHours += diffSch;
          countSchool++;
        }
      }

      if (r.approved_at) {
        const appTime = new Date(r.approved_at).getTime();
        const diffFull = Math.max(0, (appTime - subTime) / (1000 * 60 * 60));
        totalFullHours += diffFull;
        countFull++;
      }
    });

    const processingTimes = {
      avgSubjectLeaderHours: countLeader > 0 ? Math.round((totalLeaderHours / countLeader) * 10) / 10 : null,
      avgSchoolHours: countSchool > 0 ? Math.round((totalSchoolHours / countSchool) * 10) / 10 : null,
      avgTotalHours: countFull > 0 ? Math.round((totalFullHours / countFull) * 10) / 10 : null,
      completedCount: this.resources.filter((r) => r.status === 'approved').length,
      processingCount: this.resources.filter((r) =>
        ['submitted', 'pending_school_approval', 'subject_leader_approved'].includes(r.status)
      ).length,
      hasEnoughData: countLeader > 0 || countSchool > 0 || countFull > 0,
    };

    // 12. Pending Actions ("CẦN XỬ LÝ" - Section 11 & 14)
    let pendingList: Resource[] = [];
    if (role === 'SCHOOL_ADMIN' || role === 'VICE_PRINCIPAL') {
      // BGH: Prioritize resources pending school approval, then submitted resources
      const bghPending = this.resources.filter(
        (r) => r.status === 'pending_school_approval' || r.status === 'subject_leader_approved'
      );
      const submittedPending = this.resources.filter((r) => r.status === 'submitted');
      pendingList = [...bghPending, ...submittedPending];
    } else if (role === 'SUBJECT_LEADER' || role === 'VICE_SUBJECT_LEADER') {
      // Subject Leader / Vice Leader: Prioritize submitted resources in their department
      pendingList = this.resources.filter(
        (r) => r.status === 'submitted' && (r.department_id && userDepts.includes(r.department_id))
      );
    } else if (role === 'TEACHER') {
      // Teacher: Prioritize resources waiting for review, requiring revision or drafted
      pendingList = this.resources.filter(
        (r) =>
          (r.owner_id === callerProfile.id || r.teacher_id === callerProfile.id) &&
          ['submitted', 'pending_school_approval', 'revision_required', 'draft'].includes(r.status)
      );
    } else {
      // ADMIN: Show all pending approvals
      pendingList = this.resources.filter((r) =>
        ['submitted', 'pending_school_approval', 'subject_leader_approved'].includes(r.status)
      );
    }

    // Attach relations for pending list
    const pendingActions = pendingList
      .sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime())
      .slice(0, 10)
      .map((r) => this.attachResourceRelations(r));

    // 13. Recent Activities (Section 10)
    // Merge approval history and activity logs
    const activities: any[] = [];

    // From approval history
    this.approvalHistory.forEach((ah) => {
      const res = this.resources.find((r) => r.id === ah.resource_id);
      const actor = this.profiles.find((p) => p.id === ah.actor_id);

      // Check RLS for activity visibility
      let visible = true;
      if (role === 'TEACHER' && res && res.owner_id !== callerProfile.id) {
        visible = false;
      } else if (
        (role === 'SUBJECT_LEADER' || role === 'VICE_SUBJECT_LEADER') &&
        res &&
        res.department_id !== callerProfile.department_id
      ) {
        visible = false;
      }

      if (visible) {
        let actionText = 'Đã thao tác phê duyệt';
        let badgeClass = 'bg-blue-100 text-blue-800';
        if (ah.action === 'submit') {
          actionText = 'Đã gửi duyệt tài nguyên';
          badgeClass = 'bg-blue-100 text-blue-800';
        } else if (ah.action === 'subject_leader_approve') {
          actionText = 'Tổ trưởng đã thẩm định & chuyển BGH';
          badgeClass = 'bg-indigo-100 text-indigo-800';
        } else if (ah.action === 'school_approve') {
          actionText = 'Ban Giám hiệu đã phê duyệt chính thức';
          badgeClass = 'bg-emerald-100 text-emerald-800';
        } else if (ah.action === 'request_revision') {
          actionText = 'Yêu cầu cập nhật chỉnh sửa';
          badgeClass = 'bg-orange-100 text-orange-800';
        } else if (ah.action === 'subject_leader_reject') {
          actionText = 'Tổ trưởng từ chối duyệt';
          badgeClass = 'bg-rose-100 text-rose-800';
        } else if (ah.action === 'school_reject') {
          actionText = 'BGH từ chối phê duyệt';
          badgeClass = 'bg-rose-100 text-rose-800';
        }

        activities.push({
          id: ah.id,
          userName: actor ? actor.full_name : 'Cán bộ quản lý',
          userRole: actor ? actor.role : 'TEACHER',
          actionText,
          resourceTitle: res ? res.title : 'Tài nguyên số',
          resourceId: res?.id,
          statusBadge: { label: ah.new_status, badgeClass },
          timestamp: ah.created_at,
          time: ah.created_at,
        });
      }
    });

    // From activity logs for recent uploads
    this.activityLogs.forEach((log) => {
      if (log.action === 'CREATE_RESOURCE' || log.action === 'UPDATE_RESOURCE') {
        const res = this.resources.find((r) => r.id === log.entity_id);
        const actor = this.profiles.find((p) => p.id === log.user_id);

        let visible = true;
        if (role === 'TEACHER' && res && res.owner_id !== callerProfile.id) {
          visible = false;
        } else if (
          (role === 'SUBJECT_LEADER' || role === 'VICE_SUBJECT_LEADER') &&
          res &&
          res.department_id !== callerProfile.department_id
        ) {
          visible = false;
        }

        if (visible) {
          activities.push({
            id: log.id,
            userName: actor ? actor.full_name : 'Giáo viên',
            userRole: actor ? actor.role : 'TEACHER',
            actionText:
              log.action === 'CREATE_RESOURCE'
                ? 'Đã tải lên và tạo mới tài nguyên'
                : 'Đã cập nhật tài nguyên',
            resourceTitle: log.metadata?.title || res?.title || 'Tài nguyên số',
            resourceId: log.entity_id || undefined,
            timestamp: log.created_at,
            time: log.created_at,
          });
        }
      }
    });

    const recentActivities = activities
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, 15);

    return {
      kpis,
      statusDistribution,
      timeline,
      departmentStats,
      subjectStats,
      gradeStats,
      resourceTypeStats,
      teacherStats,
      processingTimes,
      pendingActions,
      recentActivities,
    };
  }

  private attachRelations(profile: Profile): Profile {
    const userDeptIds = getUserDepartmentIds(profile);
    const depts = this.departments.filter((d) => userDeptIds.includes(d.id));
    const dept = this.departments.find((d) => d.id === profile.department_id) || depts[0] || null;
    const subj = this.subjects.find((s) => s.id === profile.subject_id);
    return {
      ...profile,
      department_ids: userDeptIds,
      department: dept ? { ...dept } : null,
      departments: depts.map((d) => ({ ...d })),
      subject: subj ? { ...subj } : null,
    };
  }
}

